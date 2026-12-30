import { uniquePackIds } from '../../shared/purchaseIds.js';
import { sql } from '@vercel/postgres';

let purchaseSchemaPromise = null;

/**
 * Ensures user_purchases exists with soft-revocation columns and index.
 * Idempotent across fresh and legacy databases.
 */
export async function ensurePurchaseSchema() {
    if (!purchaseSchemaPromise) {
        purchaseSchemaPromise = (async () => {
            await sql`
                CREATE TABLE IF NOT EXISTS user_purchases (
                    id SERIAL PRIMARY KEY,
                    auth0_id VARCHAR(255) NOT NULL,
                    pack_id VARCHAR(100) NOT NULL,
                    stripe_session_id VARCHAR(255) UNIQUE,
                    amount_paid INT,
                    status VARCHAR(20) NOT NULL DEFAULT 'active',
                    revoked_at TIMESTAMP WITH TIME ZONE,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                );
            `;
            await sql`
                ALTER TABLE user_purchases
                ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'active';
            `;
            await sql`
                ALTER TABLE user_purchases
                ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMP WITH TIME ZONE;
            `;
            await sql`
                CREATE INDEX IF NOT EXISTS idx_user_purchases_auth0 ON user_purchases (auth0_id);
            `;
        })().catch((err) => {
            purchaseSchemaPromise = null;
            throw err;
        });
    }
    return purchaseSchemaPromise;
}

/**
 * Returns distinct active pack IDs owned by auth0Id.
 * Falls back gracefully only for missing table (42P01) or unmigrated status column (42703).
 */
export async function getActivePurchases(auth0Id) {
    try {
        const result = await sql`
            SELECT DISTINCT pack_id
            FROM user_purchases
            WHERE auth0_id = ${auth0Id}
              AND (status IS NULL OR status = 'active');
        `;
        return uniquePackIds(result.rows.map(row => row.pack_id));
    } catch (err) {
        if (err?.code === '42703') {
            const legacyResult = await sql`
                SELECT DISTINCT pack_id
                FROM user_purchases
                WHERE auth0_id = ${auth0Id};
            `;
            return uniquePackIds(legacyResult.rows.map(row => row.pack_id));
        }
        if (err?.code === '42P01') {
            return [];
        }
        throw err;
    }
}

// Both Stripe return paths may deliver the same session. Never reactivate a
// revoked row, even if the original checkout event arrives after the refund.
export async function recordPurchase(session) {
    await ensurePurchaseSchema();
    await sql`
        INSERT INTO user_purchases (auth0_id, pack_id, stripe_session_id, amount_paid, status)
        VALUES (${session.metadata.user_auth_id}, ${session.metadata.pack_id}, ${session.id}, ${session.amount_total}, 'active')
        ON CONFLICT (stripe_session_id) DO NOTHING;
    `;
}

export async function isSessionRevoked(stripeSessionId) {
    const result = await sql`
        SELECT status FROM user_purchases
        WHERE stripe_session_id = ${stripeSessionId}
        LIMIT 1;
    `;
    return result.rows[0]?.status === 'revoked';
}

export async function revokePurchase(session) {
    const { user_auth_id: owner, pack_id: pack } = session.metadata || {};
    if (!owner || owner === 'guest' || !pack) return false;

    await ensurePurchaseSchema();
    await sql`
        INSERT INTO user_purchases (auth0_id, pack_id, stripe_session_id, amount_paid, status, revoked_at)
        VALUES (${owner}, ${pack}, ${session.id}, ${session.amount_total}, 'revoked', NOW())
        ON CONFLICT (stripe_session_id) DO UPDATE
        SET status = 'revoked', revoked_at = COALESCE(user_purchases.revoked_at, NOW());
    `;
    return true;
}

export function isFullRefund(charge) {
    return charge.refunded === true ||
        (charge.amount > 0 && charge.amount_refunded >= charge.amount);
}
