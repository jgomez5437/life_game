import { sql } from '@vercel/postgres';

let purchaseSchemaPromise = null;

/**
 * Determines whether database failures must fail closed (return HTTP 500)
 * instead of degrading gracefully for mockless local unit tests.
 */
export function shouldFailClosedDb() {
    return Boolean(
        process.env.POSTGRES_URL ||
        process.env.DATABASE_URL ||
        (process.env.NODE_ENV === 'production' && !process.env.JEST_WORKER_ID)
    );
}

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
        return result.rows.map(row => row.pack_id);
    } catch (err) {
        if (err?.code === '42703') {
            const legacyResult = await sql`
                SELECT DISTINCT pack_id
                FROM user_purchases
                WHERE auth0_id = ${auth0Id};
            `;
            return legacyResult.rows.map(row => row.pack_id);
        }
        if (err?.code === '42P01') {
            return [];
        }
        throw err;
    }
}

/**
 * Checks whether auth0Id currently holds an active entitlement for packId.
 * Falls back for unmigrated status column (42703).
 */
export async function hasActivePurchase(auth0Id, packId) {
    try {
        const existing = await sql`
            SELECT id FROM user_purchases
            WHERE auth0_id = ${auth0Id}
              AND pack_id = ${packId}
              AND (status IS NULL OR status = 'active')
            LIMIT 1;
        `;
        return Boolean(existing?.rows?.length > 0);
    } catch (err) {
        if (err?.code === '42703') {
            const legacyExisting = await sql`
                SELECT id FROM user_purchases
                WHERE auth0_id = ${auth0Id} AND pack_id = ${packId}
                LIMIT 1;
            `;
            return Boolean(legacyExisting?.rows?.length > 0);
        }
        throw err;
    }
}

/**
 * Checks whether a Stripe checkout session has been soft-revoked.
 * Prevents replay of refunded or disputed sessions via verify-checkout-session.
 */
export async function isSessionRevoked(stripeSessionId) {
    try {
        const result = await sql`
            SELECT status FROM user_purchases
            WHERE stripe_session_id = ${stripeSessionId}
            LIMIT 1;
        `;
        return result?.rows?.[0]?.status === 'revoked';
    } catch (err) {
        if (err?.code === '42P01' || err?.code === '42703') {
            return false;
        }
        if (shouldFailClosedDb()) {
            throw err;
        }
        return false;
    }
}
