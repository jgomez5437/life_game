import Stripe from 'stripe';
import { checkRateLimit } from './_lib/rateLimit.js';
import { getPackById } from './_lib/validation.js';
import { recordPurchase, revokePurchase, isFullRefund } from './_lib/purchasesDb.js';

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
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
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
      const amountPaid = session.amount_total;
      const discount = typeof session.total_details?.amount_discount === 'number' ? session.total_details.amount_discount : 0;
      const effectiveAmount = amountPaid + discount;
      const expectedAmount = pack.amount;

      if (!Number.isInteger(amountPaid) || amountPaid < 0 || !Number.isInteger(discount) || discount < 0 || effectiveAmount < expectedAmount) {
        console.error(`[SECURITY ALERT] Webhook price mismatch for pack '${packId}' (session ${session.id}): paid ${amountPaid} + discount ${discount} < expected ${expectedAmount}. Entitlement rejected.`);
        return response.status(200).json({ received: true, error: 'Price mismatch detected' });
      }

      // User auth verification: ignore guest checkouts without DB write
      const userAuthId = session.metadata?.user_auth_id;
      if (!userAuthId || userAuthId === 'guest') {
        console.log(`[WEBHOOK] Guest checkout session ${session.id} completed for pack '${packId}'. No DB write required for guest.`);
        return response.status(200).json({ received: true, guest: true });
      }

      await recordPurchase(session);
      return response.status(200).json({ received: true });
    }

    // The same user can buy a pack again after a refund. Only the Checkout
    // Session tied to this payment intent should lose its entitlement.
    const dispute = event.type === 'charge.dispute.created';
    if (event.type === 'charge.refunded' || dispute) {
      const object = event.data?.object;
      if (!object) return response.status(400).json({ error: 'Missing event object' });
      if (!dispute && !isFullRefund(object)) {
        return response.status(200).json({ received: true, partial: true });
      }

      let intent = object.payment_intent || object.charge?.payment_intent;
      if (!intent && dispute && object.charge) {
        const charge = await stripe.charges.retrieve(object.charge.id || object.charge);
        intent = charge.payment_intent;
      }

      let revoked = false;
      if (intent) {
        // Let lookup and database errors reach the 500 handler so Stripe retries.
        const sessions = await stripe.checkout.sessions.list({ payment_intent: intent.id || intent });
        for (const session of sessions.data) {
          if (await revokePurchase(session)) revoked = true;
        }
      }
      return response.status(200).json({ received: true, revoked, ...(dispute && { disputeHandled: true }) });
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
