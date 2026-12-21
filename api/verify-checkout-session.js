import { sql } from '@vercel/postgres';
import Stripe from 'stripe';
import { verifyAuth } from './lib/verifyAuth.js';
import { checkRateLimit, checkPreAuthRateLimit } from './lib/rateLimit.js';
import { getPackById, VALID_PACK_IDS } from './lib/validation.js';
import { ensurePurchaseSchema, isSessionRevoked, shouldFailClosedDb } from './lib/purchasesDb.js';

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Method Not Allowed' });
  }

  const { sessionId } = request.body || {};

  if (!sessionId || typeof sessionId !== 'string' || !/^cs_(test_|live_)?[a-zA-Z0-9_-]{3,200}$/.test(sessionId.trim())) {
    return response.status(400).json({ error: 'Missing or invalid sessionId parameter' });
  }

  if (!checkPreAuthRateLimit(request, response, 'checkout')) {
    return;
  }

  // Attempt optional Auth verification (used for rate-limiting identifier and session ownership check)
  let authUserId = null;
  try {
    authUserId = await verifyAuth(request);
  } catch (e) {
    // Unauthenticated or guest request
  }

  // Enforce rate limiting: 10 checkout verifications / min per user/IP
  if (!checkRateLimit(request, response, 'checkout', null, authUserId)) {
    return;
  }

  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

  if (!stripeSecretKey) {
    return response.status(500).json({ error: 'Stripe secret key not configured on backend' });
  }

  try {
    const stripe = new Stripe(stripeSecretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId.trim(), {
      expand: ['payment_intent.latest_charge']
    });

    if (!session || session.payment_status !== 'paid') {
      return response.status(400).json({
        verified: false,
        error: 'Payment not completed or invalid checkout session.'
      });
    }

    // Reject sessions whose underlying charge has been refunded or disputed
    const latestCharge = session.payment_intent && typeof session.payment_intent === 'object'
      ? session.payment_intent.latest_charge
      : null;
    if (latestCharge && typeof latestCharge === 'object') {
      const hasRefund = latestCharge.refunded === true ||
        (typeof latestCharge.amount_refunded === 'number' && latestCharge.amount_refunded > 0);
      const hasDispute = latestCharge.disputed === true;
      if (hasRefund || hasDispute) {
        return response.status(400).json({
          verified: false,
          error: 'Payment was refunded or disputed and cannot be verified.'
        });
      }
    }

    // Server-authoritative session ownership verification:
    // If the checkout session was created by an authenticated user, the verifying request
    // MUST be authenticated as that exact same user.
    const sessionOwnerId = session.metadata?.user_auth_id || 'guest';

    if (sessionOwnerId !== 'guest') {
      if (!authUserId) {
        return response.status(401).json({
          verified: false,
          error: 'Authentication required to verify this checkout session.'
        });
      }
      if (authUserId !== sessionOwnerId) {
        return response.status(403).json({
          verified: false,
          error: 'Session belongs to a different authenticated user.'
        });
      }
    }

    // Validate pack ID against authoritative server catalog and canonical valid pack IDs
    const rawPackId = session.metadata?.pack_id;
    const packId = typeof rawPackId === 'string' ? rawPackId.trim() : null;

    if (!packId || !VALID_PACK_IDS.has(packId)) {
      return response.status(400).json({
        verified: false,
        error: 'Invalid or unknown pack_id in checkout session metadata.'
      });
    }

    const pack = getPackById(packId);

    if (!pack || pack.available === false) {
      return response.status(400).json({
        verified: false,
        error: 'Pack is not available or unrecognized in catalog.'
      });
    }

    // Currency Tamper Guard: Verify session currency matches expected pack currency
    const sessionCurrency = typeof session.currency === 'string' ? session.currency.toLowerCase() : null;
    const expectedCurrency = (pack.currency || 'usd').toLowerCase();

    if (sessionCurrency && sessionCurrency !== expectedCurrency) {
      return response.status(400).json({
        verified: false,
        error: `Currency mismatch detected: received '${sessionCurrency}', expected '${expectedCurrency}'.`
      });
    }

    // Price Tamper Guard: Verify amount paid matches catalog price (accounting for discounts)
    const amountPaid = typeof session.amount_total === 'number' ? session.amount_total : NaN;
    const discount = typeof session.total_details?.amount_discount === 'number' ? session.total_details.amount_discount : 0;

    if (!Number.isInteger(amountPaid) || amountPaid < 0 || !Number.isInteger(discount) || discount < 0) {
      return response.status(400).json({
        verified: false,
        error: 'Invalid payment amounts detected in checkout session.'
      });
    }

    const effectiveAmount = amountPaid + discount;
    const expectedAmount = pack.amount;

    if (effectiveAmount < expectedAmount) {
      return response.status(400).json({
        verified: false,
        error: 'Price mismatch detected: paid amount does not match catalog price.'
      });
    }

    // Session metadata is strictly authoritative; guest sessions cannot be claimed into user accounts
    const resolvedUserId = sessionOwnerId;

    if (resolvedUserId !== 'guest') {
      try {
        await ensurePurchaseSchema();

        if (await isSessionRevoked(session.id)) {
          return response.status(400).json({
            verified: false,
            error: 'Entitlement for this checkout session has been revoked.'
          });
        }

        await sql`
          INSERT INTO user_purchases (auth0_id, pack_id, stripe_session_id, amount_paid, status)
          VALUES (${resolvedUserId}, ${packId}, ${session.id}, ${amountPaid}, 'active')
          ON CONFLICT (stripe_session_id) DO NOTHING;
        `;
      } catch (dbErr) {
        console.error('Database write error during verify-checkout-session:', dbErr);
        if (shouldFailClosedDb()) {
          return response.status(500).json({
            verified: false,
            error: 'Failed to persist purchase entitlement.'
          });
        }
      }
    }

    return response.status(200).json({
      success: true,
      verified: true,
      packId: packId,
      amountPaid: amountPaid
    });
  } catch (error) {
    console.error('Stripe Session Verification Error:', error);
    return response.status(500).json({ error: 'Failed to verify checkout session' });
  }
}
