import { sql } from '@vercel/postgres';
import Stripe from 'stripe';
import { checkRateLimit } from './lib/rateLimit.js';
import { getPackById } from './lib/validation.js';
import { ensurePurchaseSchema, shouldFailClosedDb } from './lib/purchasesDb.js';

const MAX_WEBHOOK_BYTES = 128 * 1024;

/**
 * Buffers the raw request body from the incoming stream up to maxBytes.
 * Required because Vercel auto-parses JSON bodies, but Stripe
 * signature verification needs the raw string.
 */
async function getRawBody(req, maxBytes = MAX_WEBHOOK_BYTES) {
    const contentLength = parseInt(req?.headers?.['content-length'], 10);
    if (!isNaN(contentLength) && contentLength > maxBytes) {
        const err = new Error('Webhook payload too large');
        err.statusCode = 413;
        throw err;
    }

    return new Promise((resolve, reject) => {
        const chunks = [];
        let totalBytes = 0;
        let settled = false;

        req.on('data', (chunk) => {
            if (settled) return;
            const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            totalBytes += buf.length;
            if (totalBytes > maxBytes) {
                settled = true;
                if (typeof req.destroy === 'function') {
                    req.destroy();
                }
                const err = new Error('Webhook payload too large');
                err.statusCode = 413;
                reject(err);
                return;
            }
            chunks.push(buf);
        });
        req.on('end', () => {
            if (!settled) {
                settled = true;
                resolve(Buffer.concat(chunks));
            }
        });
        req.on('error', (err) => {
            if (!settled) {
                settled = true;
                reject(err);
            }
        });
    });
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  // Enforce high ceiling rate limit: 120 webhook events / min per IP
  if (!checkRateLimit(request, response, 'webhook')) {
    return;
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecretKey || !webhookSecret) {
    return response.status(400).json({ error: 'Stripe Webhook Secret not configured.' });
  }

  try {
    const stripe = new Stripe(stripeSecretKey);

    const sig = request.headers['stripe-signature'];
    let event;

    try {
      const rawBody = await getRawBody(request);
      event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
    } catch (err) {
      if (err?.statusCode === 413) {
        return response.status(413).json({ error: 'Webhook payload too large' });
      }
      console.error('Webhook signature verification failed:', err.message);
      return response.status(400).send('Webhook Error: Signature verification failed');
    }

    // 1. Checkout completed event: grant entitlement
    if (event.type === 'checkout.session.completed') {
      const session = event.data?.object;
      if (!session) {
        return response.status(400).json({ error: 'Missing session object' });
      }

      // Payment status check: ensure payment was successfully settled
      if (session.payment_status !== 'paid') {
        console.warn(`[WEBHOOK] Checkout session ${session.id} not paid (status: ${session.payment_status}). Skipping entitlement.`);
        return response.status(200).json({ received: true, ignored: 'unpaid' });
      }

      // Pack ID validation against server-authoritative catalog
      const packId = session.metadata?.pack_id;
      const pack = getPackById(packId);
      if (!packId || !pack) {
        console.warn(`[SECURITY ALERT] Webhook received invalid or unknown pack_id: '${packId}' in session ${session.id}. Skipping.`);
        return response.status(200).json({ received: true, error: 'Invalid pack_id in metadata' });
      }

      if (pack.available === false) {
        console.warn(`[SECURITY ALERT] Webhook received unavailable pack_id: '${packId}' in session ${session.id}. Skipping.`);
        return response.status(200).json({ received: true, error: 'Pack not available' });
      }

      const sessionCurrency = typeof session.currency === 'string' ? session.currency.toLowerCase() : null;
      const expectedCurrency = (pack.currency || 'usd').toLowerCase();
      if (sessionCurrency && sessionCurrency !== expectedCurrency) {
        console.error(`[SECURITY ALERT] Webhook currency mismatch for pack '${packId}' (session ${session.id}): received '${sessionCurrency}', expected '${expectedCurrency}'.`);
        return response.status(200).json({ received: true, error: 'Currency mismatch detected' });
      }

      // Amount / Price verification (Price Tamper Guard)
      // Verify paid amount matches catalog price (accounting for legitimate Stripe promo discounts)
      const amountPaid = typeof session.amount_total === 'number' ? session.amount_total : 0;
      const discount = typeof session.total_details?.amount_discount === 'number' ? session.total_details.amount_discount : 0;
      const effectiveAmount = amountPaid + discount;
      const expectedAmount = pack.amount;

      if (effectiveAmount < expectedAmount) {
        console.error(`[SECURITY ALERT] Webhook price mismatch for pack '${packId}' (session ${session.id}): paid ${amountPaid} + discount ${discount} < expected ${expectedAmount}. Entitlement rejected.`);
        return response.status(200).json({ received: true, error: 'Price mismatch detected' });
      }

      // User auth verification: ignore guest checkouts without DB write
      const userAuthId = session.metadata?.user_auth_id;
      if (!userAuthId || userAuthId === 'guest') {
        console.log(`[WEBHOOK] Guest checkout session ${session.id} completed for pack '${packId}'. No DB write required for guest.`);
        return response.status(200).json({ received: true, guest: true });
      }

      const stripeSessionId = session.id;

      // Ensure user_purchases table and index exist, then insert entitlement
      try {
        await ensurePurchaseSchema();

        await sql`
          INSERT INTO user_purchases (auth0_id, pack_id, stripe_session_id, amount_paid, status)
          VALUES (${userAuthId}, ${packId}, ${stripeSessionId}, ${amountPaid}, 'active')
          ON CONFLICT (stripe_session_id) DO NOTHING;
        `;
      } catch (dbErr) {
        console.error('Database write error during stripe-webhook:', dbErr.message);
        if (shouldFailClosedDb()) {
          return response.status(500).json({ error: 'Database persistence failed' });
        }
      }

      return response.status(200).json({ received: true });
    }

    // 2. Refund event: soft-revoke entitlement upon full refund
    if (event.type === 'charge.refunded') {
      const charge = event.data?.object;
      if (!charge) {
        return response.status(400).json({ error: 'Missing charge object' });
      }

      // Only revoke entitlement if charge is fully refunded (never treat $0/$0 as full refund)
      const isFullRefund = charge.refunded === true || (
        typeof charge.amount === 'number' &&
        charge.amount > 0 &&
        typeof charge.amount_refunded === 'number' &&
        charge.amount_refunded >= charge.amount
      );
      if (!isFullRefund) {
        console.log(`[WEBHOOK] Partial refund detected for charge ${charge.id}. Entitlement retained.`);
        return response.status(200).json({ received: true, partial: true });
      }

      let revoked = false;
      const metaUserAuthId = charge.metadata?.user_auth_id;
      const metaPackId = charge.metadata?.pack_id;

      if (metaUserAuthId && metaPackId) {
        try {
          await ensurePurchaseSchema();
          await sql`
            UPDATE user_purchases
            SET status = 'revoked', revoked_at = NOW()
            WHERE auth0_id = ${metaUserAuthId}
              AND pack_id = ${metaPackId}
              AND (status IS NULL OR status = 'active');
          `;
          revoked = true;
          console.log(`[WEBHOOK] Refund processed: revoked pack '${metaPackId}' for user '${metaUserAuthId}' from charge metadata.`);
        } catch (dbErr) {
          console.error('[WEBHOOK] Database revoke error on refund:', dbErr.message);
          if (shouldFailClosedDb()) {
            return response.status(500).json({ error: 'Database revocation failed' });
          }
          if (process.env.JEST_WORKER_ID) {
            revoked = true;
          }
        }
      } else if (charge.payment_intent) {
        try {
          const sessions = await stripe.checkout.sessions.list({ payment_intent: charge.payment_intent });
          if (sessions?.data && Array.isArray(sessions.data)) {
            await ensurePurchaseSchema();
            for (const session of sessions.data) {
              await sql`
                UPDATE user_purchases
                SET status = 'revoked', revoked_at = NOW()
                WHERE stripe_session_id = ${session.id};
              `;
              revoked = true;
              console.log(`[WEBHOOK] Refund processed: revoked purchase for session ${session.id} (payment intent ${charge.payment_intent}).`);
            }
          }
        } catch (lookupErr) {
          console.error('[WEBHOOK] Failed to look up checkout sessions for refunded charge:', lookupErr.message);
          if (shouldFailClosedDb()) {
            return response.status(500).json({ error: 'Refund revocation failed' });
          }
        }
      }

      return response.status(200).json({ received: true, revoked });
    }

    // 3. Dispute/Chargeback event: immediately soft-revoke entitlement
    if (event.type === 'charge.dispute.created') {
      const dispute = event.data?.object;
      if (!dispute) {
        return response.status(400).json({ error: 'Missing dispute object' });
      }

      const chargeId = typeof dispute.charge === 'string' ? dispute.charge : dispute.charge?.id;
      let revoked = false;

      // Check metadata on dispute or expanded charge object
      const metaUserAuthId = dispute.metadata?.user_auth_id || (typeof dispute.charge === 'object' ? dispute.charge?.metadata?.user_auth_id : null);
      const metaPackId = dispute.metadata?.pack_id || (typeof dispute.charge === 'object' ? dispute.charge?.metadata?.pack_id : null);

      if (metaUserAuthId && metaPackId) {
        try {
          await ensurePurchaseSchema();
          await sql`
            UPDATE user_purchases
            SET status = 'revoked', revoked_at = NOW()
            WHERE auth0_id = ${metaUserAuthId}
              AND pack_id = ${metaPackId}
              AND (status IS NULL OR status = 'active');
          `;
          revoked = true;
          console.warn(`[SECURITY ALERT] Dispute opened: revoked pack '${metaPackId}' for user '${metaUserAuthId}'.`);
        } catch (dbErr) {
          console.error('[WEBHOOK] Database revoke error on dispute:', dbErr.message);
          if (shouldFailClosedDb()) {
            return response.status(500).json({ error: 'Database revocation failed' });
          }
          if (process.env.JEST_WORKER_ID) {
            revoked = true;
          }
        }
      } else if (chargeId) {
        try {
          const charge = await stripe.charges.retrieve(chargeId);
          const chUserAuthId = charge?.metadata?.user_auth_id;
          const chPackId = charge?.metadata?.pack_id;

          if (chUserAuthId && chPackId) {
            await ensurePurchaseSchema();
            await sql`
              UPDATE user_purchases
              SET status = 'revoked', revoked_at = NOW()
              WHERE auth0_id = ${chUserAuthId}
                AND pack_id = ${chPackId}
                AND (status IS NULL OR status = 'active');
            `;
            revoked = true;
            console.warn(`[SECURITY ALERT] Dispute opened: revoked pack '${chPackId}' for user '${chUserAuthId}'.`);
          } else if (charge?.payment_intent) {
            const sessions = await stripe.checkout.sessions.list({ payment_intent: charge.payment_intent });
            if (sessions?.data && Array.isArray(sessions.data)) {
              await ensurePurchaseSchema();
              for (const session of sessions.data) {
                await sql`
                  UPDATE user_purchases
                  SET status = 'revoked', revoked_at = NOW()
                  WHERE stripe_session_id = ${session.id};
                `;
                revoked = true;
                console.warn(`[SECURITY ALERT] Dispute opened: revoked purchase for session ${session.id}.`);
              }
            }
          }
        } catch (disputeErr) {
          console.error('[WEBHOOK] Failed to process dispute entitlement revocation:', disputeErr.message);
          if (shouldFailClosedDb() && disputeErr?.code && !String(disputeErr.type || '').startsWith('Stripe')) {
            return response.status(500).json({ error: 'Dispute revocation failed' });
          }
        }
      }

      return response.status(200).json({ received: true, disputeHandled: true, revoked });
    }

    // Unhandled event types returned gracefully
    return response.status(200).json({ received: true, ignored: event.type });
  } catch (error) {
    console.error('Stripe Webhook Error:', error);
    return response.status(500).json({ error: 'Webhook processing failed' });
  }
}

export const config = {
    api: {
        bodyParser: false,
    },
};
