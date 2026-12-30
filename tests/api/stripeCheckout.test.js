/**
 * @jest-environment node
 */
import { jest } from '@jest/globals';
import Stripe from 'stripe';
import { PACK_CATALOG, PRICE_TO_PACK, getPackById, getPackByPriceId, resolvePack, VALID_PACK_IDS } from '../../api/_lib/validation.js';

import { clearRateLimits } from '../../api/_lib/rateLimit.js';
import { setTestAuthVerifier } from '../../api/_lib/verifyAuth.js';

import { Readable } from 'stream';

const sql = jest.fn(async () => ({ rows: [] }));
jest.unstable_mockModule('@vercel/postgres', () => ({ sql }));
const { default: checkoutHandler, resolveOrigin } = await import('../../api/create-checkout-session.js');
const { default: webhookHandler } = await import('../../api/stripe-webhook.js');

function createMockReqRes({ method = 'POST', body = null, rawPayload = null, headers = {}, ip = '127.0.0.1' } = {}) {
    const rawString = rawPayload !== null ? rawPayload : (body !== null ? JSON.stringify(body) : '');
    const bodyBuffer = Buffer.from(rawString);
    let parsedBody = body;
    if (parsedBody === null && rawString) {
        try {
            parsedBody = JSON.parse(rawString);
        } catch (_) {}
    }

    const stream = Readable.from(bodyBuffer);
    const req = Object.assign(stream, {
        method,
        body: parsedBody || {},
        headers: {
            ...headers,
            'x-forwarded-for': ip
        },
        socket: { remoteAddress: ip }
    });

    const resHeaders = {};
    let statusCode = 200;
    let jsonBody = null;
    let sentText = null;

    const res = {
        setHeader: (k, v) => { resHeaders[k.toLowerCase()] = String(v); },
        getHeader: (k) => resHeaders[k.toLowerCase()],
        status: (code) => {
            statusCode = code;
            return res;
        },
        json: (data) => {
            jsonBody = data;
            return data;
        },
        send: (text) => {
            sentText = text;
            return text;
        },
        _getStatusCode: () => statusCode,
        _getJsonBody: () => jsonBody,
        _getSentText: () => sentText
    };

    return { req, res };
}

describe('C-6 Stripe Checkout & Webhook Security Hardening', () => {

    beforeEach(() => {
        clearRateLimits();
    });

    describe('Server-Authoritative PACK_CATALOG and Lookups', () => {
        test('PACK_CATALOG has all required fields for each pack', () => {
            for (const [key, pack] of Object.entries(PACK_CATALOG)) {
                expect(pack.id).toBe(key);
                expect(typeof pack.name).toBe('string');
                expect(typeof pack.amount).toBe('number');
                expect(pack.amount).toBeGreaterThan(0);
                expect(pack.currency).toBe('usd');
                expect(typeof pack.available).toBe('boolean');
            }
        });

        test('VALID_PACK_IDS reflects all packs in PACK_CATALOG', () => {
            expect(VALID_PACK_IDS.has('god_mode')).toBe(true);
            expect(VALID_PACK_IDS.has('instant_diplomas')).toBe(true);
            expect(VALID_PACK_IDS.has('time_machine')).toBe(true);
            expect(VALID_PACK_IDS.has('vip_supporter')).toBe(true);
            expect(VALID_PACK_IDS.has('mafia_syndicate')).toBe(true);
            expect(VALID_PACK_IDS.has('artist_pack')).toBe(true);
            expect(VALID_PACK_IDS.size).toBe(Object.keys(PACK_CATALOG).length);
        });

        test('getPackById returns pack for valid IDs and null for invalid', () => {
            expect(getPackById('god_mode')).not.toBeNull();
            expect(getPackById('god_mode').amount).toBe(299);
            expect(getPackById('invalid_pack_id')).toBeNull();
            expect(getPackById(null)).toBeNull();
            expect(getPackById(123)).toBeNull();
        });

        test('getPackByPriceId returns pack for mapped price IDs and null for unknown', () => {
            expect(getPackByPriceId('price_god_mode')).not.toBeNull();
            expect(getPackByPriceId('price_god_mode').id).toBe('god_mode');
            expect(getPackByPriceId('price_unknown_12345')).toBeNull();
            expect(getPackByPriceId(null)).toBeNull();
        });
    });

    describe('resolvePack Cross-Parameter Resolution', () => {
        test('resolves pack when only packId is provided', () => {
            const result = resolvePack('god_mode');
            expect(result.pack).toBeDefined();
            expect(result.pack.id).toBe('god_mode');
            expect(result.pack.amount).toBe(299);
            expect(result.error).toBeUndefined();
        });

        test('resolves pack when only priceId is provided', () => {
            const result = resolvePack(null, 'price_time_machine');
            expect(result.pack).toBeDefined();
            expect(result.pack.id).toBe('time_machine');
            expect(result.pack.amount).toBe(199);
        });

        test('resolves pack when matching packId and priceId are provided', () => {
            const result = resolvePack('god_mode', 'price_god_mode');
            expect(result.pack).toBeDefined();
            expect(result.pack.id).toBe('god_mode');
            expect(result.error).toBeUndefined();
        });

        test('rejects mismatched packId and priceId (Price Tampering Prevention)', () => {
            // Attacker sends cheap price with expensive pack
            const result = resolvePack('god_mode', 'price_time_machine');
            expect(result.error).toBe('Price ID does not match pack ID');
            expect(result.status).toBe(400);
            expect(result.pack).toBeUndefined();
        });

        test('rejects missing both packId and priceId', () => {
            const result = resolvePack(null, null);
            expect(result.error).toBe('Missing packId or priceId');
            expect(result.status).toBe(400);
        });

        test('rejects invalid packId', () => {
            const result = resolvePack('nonexistent_pack');
            expect(result.error).toContain('pack not found');
            expect(result.status).toBe(400);
        });

        test('rejects invalid priceId', () => {
            const result = resolvePack(null, 'price_fake_999');
            expect(result.error).toContain('price not found');
            expect(result.status).toBe(400);
        });

        test('rejects unreleased/coming_soon packs and accepts activated politician_pack', () => {
            const artistResult = resolvePack('artist_pack');
            expect(artistResult.error).toContain('not currently available');
            expect(artistResult.status).toBe(400);

            const politicianResult = resolvePack('politician_pack');
            expect(politicianResult.error).toBeUndefined();
            expect(politicianResult.pack?.id).toBe('politician_pack');
            expect(politicianResult.pack?.available).toBe(true);
            expect(politicianResult.pack?.amount).toBe(399);
        });
    });

    describe('create-checkout-session Endpoint', () => {
        const originalEnv = process.env.STRIPE_SECRET_KEY;

        beforeEach(() => {
            setTestAuthVerifier((req) => {
                const authHeader = req.headers?.['authorization'] || req.headers?.['Authorization'];
                if (!authHeader || !authHeader.startsWith('Bearer ')) {
                    throw new Error('Missing or invalid Authorization header');
                }
                return 'auth0|test_user_123';
            });
        });

        afterEach(() => {
            process.env.STRIPE_SECRET_KEY = originalEnv;
            setTestAuthVerifier(null);
        });

        test.each([
            ['mafia_expansion', 'mafia_syndicate'],
            ['mafia_syndicate', 'mafia_expansion']
        ])('ownership of %s prevents another checkout for %s', async (owned, requested) => {
            process.env.STRIPE_SECRET_KEY = 'sk_test_123';
            sql.mockResolvedValueOnce({ rows: [{ pack_id: owned }] });
            const { req, res } = createMockReqRes({
                headers: { authorization: 'Bearer test' },
                body: { packId: requested }
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(409);
            expect(res._getJsonBody()).toMatchObject({ alreadyOwned: true, packId: requested });
        });

        test('rejects non-POST HTTP methods', async () => {
            const { req, res } = createMockReqRes({ method: 'GET' });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(405);
            expect(res._getJsonBody()).toEqual({ error: 'Method Not Allowed' });
        });

        test('rejects unauthenticated requests with 401 (Authentication Required)', async () => {
            // No Authorization header provided
            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: {},
                body: { packId: 'god_mode' }
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(401);
            expect(res._getJsonBody().error).toBe('Authentication required to start checkout session');
        });

        test('rejects requests with missing packId/priceId for authenticated users', async () => {
            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'authorization': 'Bearer mock_valid_token' },
                body: {}
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(400);
            expect(res._getJsonBody().error).toBe('Missing packId or priceId');
        });

        test('rejects requests with mismatched priceId and packId for authenticated users', async () => {
            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'authorization': 'Bearer mock_valid_token' },
                body: { packId: 'god_mode', priceId: 'price_time_machine' }
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(400);
            expect(res._getJsonBody().error).toBe('Price ID does not match pack ID');
        });

        test('rejects requests for coming soon packs for authenticated users', async () => {
            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'authorization': 'Bearer mock_valid_token' },
                body: { packId: 'artist_pack' }
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(400);
            expect(res._getJsonBody().error).toContain('not currently available');
        });

        test('returns sandbox response gracefully if STRIPE_SECRET_KEY is missing for authenticated users', async () => {
            delete process.env.STRIPE_SECRET_KEY;
            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'authorization': 'Bearer mock_valid_token' },
                body: { packId: 'god_mode' }
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().sandbox).toBe(true);
        });

        test('does not start a second checkout when the ownership lookup fails', async () => {
            process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
            sql.mockRejectedValueOnce(new Error('Unavailable'));
            const { req, res } = createMockReqRes({
                headers: { authorization: 'Bearer mock_valid_token' },
                body: { packId: 'god_mode' }
            });
            await checkoutHandler(req, res);
            expect(res._getStatusCode()).toBe(503);
        });

        test('creates Stripe checkout session with server-defined price amount and authenticated user metadata', async () => {
            process.env.STRIPE_SECRET_KEY = 'sk_test_123';
            let createdSessionArgs = null;

            const tempStripe = new Stripe('sk_test_123');
            const sessionsProto = Object.getPrototypeOf(tempStripe.checkout.sessions);
            const originalCreate = sessionsProto.create;

            sessionsProto.create = async function (args) {
                createdSessionArgs = args;
                return { url: 'https://checkout.stripe.com/c/pay/cs_test_mock' };
            };

            try {
                const { req, res } = createMockReqRes({
                    method: 'POST',
                    headers: { 'authorization': 'Bearer mock_valid_token' },
                    body: { packId: 'god_mode' }
                });
                await checkoutHandler(req, res);

                expect(res._getStatusCode()).toBe(200);
                expect(res._getJsonBody().url).toBe('https://checkout.stripe.com/c/pay/cs_test_mock');
                expect(createdSessionArgs).not.toBeNull();
                // Verify server-authoritative amount ($2.99 = 299 cents) is enforced
                expect(createdSessionArgs.line_items[0].price_data.unit_amount).toBe(299);
                expect(createdSessionArgs.line_items[0].price_data.product_data.name).toBe('God Mode & Stat Editor');
                expect(createdSessionArgs.metadata.pack_id).toBe('god_mode');
                expect(createdSessionArgs.metadata.user_auth_id).toBe('auth0|test_user_123');
                expect(createdSessionArgs.payment_intent_data?.metadata?.pack_id).toBe('god_mode');
                expect(createdSessionArgs.payment_intent_data?.metadata?.user_auth_id).toBe('auth0|test_user_123');
                expect(createdSessionArgs.success_url).toContain('session_id={CHECKOUT_SESSION_ID}');
            } finally {
                sessionsProto.create = originalCreate;
            }
        });

        test('resolveOrigin extracts origin, strips referer paths, and restricts to whitelist', () => {
            expect(resolveOrigin({ headers: { origin: 'http://localhost:5173' } })).toBe('http://localhost:5173');
            expect(resolveOrigin({ headers: { referer: 'http://localhost:5173/store?tab=career' } })).toBe('http://localhost:5173');
            expect(resolveOrigin({ headers: { referer: 'https://preview-123.vercel.app/test' } })).toBe('https://preview-123.vercel.app');
            expect(resolveOrigin({ headers: { origin: 'https://malicious-site.com' } })).toBe('https://startalife.app');
            expect(resolveOrigin({})).toBe('https://startalife.app');
        });
    });

    describe('stripe-webhook Endpoint Price & Tampering Verification', () => {
        const webhookSecret = 'whsec_test_mock_secret_key_123';
        const originalSecret = process.env.STRIPE_SECRET_KEY;
        const originalWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

        beforeEach(() => {
            process.env.STRIPE_SECRET_KEY = 'sk_test_mock';
            process.env.STRIPE_WEBHOOK_SECRET = webhookSecret;
        });

        afterEach(() => {
            process.env.STRIPE_SECRET_KEY = originalSecret;
            process.env.STRIPE_WEBHOOK_SECRET = originalWebhookSecret;
        });

        test('rejects non-POST HTTP methods', async () => {
            const { req, res } = createMockReqRes({ method: 'GET' });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(405);
        });

        test('returns 400 if Stripe Webhook Secret is not configured', async () => {
            delete process.env.STRIPE_WEBHOOK_SECRET;
            const { req, res } = createMockReqRes({ method: 'POST', body: {} });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(400);
            expect(res._getJsonBody().error).toContain('not configured');
        });

        test('returns 400 if webhook signature verification fails', async () => {
            const rawPayload = JSON.stringify({ type: 'checkout.session.completed' });
            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': 't=12345,v1=invalidsig' },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(400);
            expect(res._getSentText()).toContain('Webhook Error:');
        });

        test('ignores checkout session when payment_status is not paid', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_unpaid_1',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_unpaid',
                        payment_status: 'unpaid',
                        amount_total: 299,
                        metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().ignored).toBe('unpaid');
        });

        test('rejects underpaid session (Price Tampering Prevention)', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_underpaid_1',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_underpaid',
                        payment_status: 'paid',
                        amount_total: 99, // Paid $0.99 for a $2.99 pack
                        metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().error).toBe('Price mismatch detected');
        });

        test('rejects tampered or invalid pack_id in metadata', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_fake_pack_1',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_fake_pack',
                        payment_status: 'paid',
                        amount_total: 299,
                        metadata: { pack_id: 'nonexistent_pack_cheat', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().error).toBe('Invalid pack_id in metadata');
        });

        test('handles guest checkout session without database error or invalid DB insert', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_guest_1',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_guest',
                        payment_status: 'paid',
                        amount_total: 299,
                        metadata: { pack_id: 'god_mode', user_auth_id: 'guest' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().guest).toBe(true);
        });

        test('accepts paid session with legitimate discount', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_discounted_1',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_discounted',
                        payment_status: 'paid',
                        amount_total: 199,
                        total_details: { amount_discount: 100 }, // 199 + 100 = 299
                        metadata: { pack_id: 'god_mode', user_auth_id: 'guest' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().received).toBe(true);
        });

        const stripe = new Stripe('sk_test_mock');
        const sessions = Object.getPrototypeOf(stripe.checkout.sessions);
        const charges = Object.getPrototypeOf(stripe.charges);
        const originalSession = {
            id: 'cs_test_original', amount_total: 299,
            metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
        };
        afterEach(() => jest.restoreAllMocks());

        test('revokes only the original checkout session even if a newer purchase has identical metadata', async () => {
            const list = jest.spyOn(sessions, 'list').mockResolvedValue({ data: [originalSession] });
            const rawPayload = JSON.stringify({
                id: 'evt_refund_1',
                object: 'event',
                type: 'charge.refunded',
                data: {
                    object: {
                        id: 'ch_test_refunded',
                        payment_intent: 'pi_original',
                        refunded: true,
                        amount: 299,
                        amount_refunded: 299,
                        metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().received).toBe(true);
            expect(res._getJsonBody().revoked).toBe(true);
            expect(list).toHaveBeenCalledWith({ payment_intent: 'pi_original' });
            const [query, owner, pack, sessionId] = sql.mock.calls.at(-1);
            expect(query.join('?')).toMatch(/ON CONFLICT \(stripe_session_id\) DO UPDATE/);
            expect([owner, pack, sessionId]).toEqual(['auth0|123', 'god_mode', 'cs_test_original']);
        });

        test('handles partial refund without revoking entitlement', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_partial_refund_1',
                object: 'event',
                type: 'charge.refunded',
                data: {
                    object: {
                        id: 'ch_test_partial',
                        refunded: false,
                        amount: 299,
                        amount_refunded: 50,
                        metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().received).toBe(true);
            expect(res._getJsonBody().partial).toBe(true);
        });

        test('handles delayed payment success and requests a retry on failed dispute lookup', async () => {
            const list = jest.spyOn(sessions, 'list').mockRejectedValue(new Error('Stripe unavailable'));
            const deliver = async (type, object) => {
                const rawPayload = JSON.stringify({ type, data: { object } });
                const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });
                const { req, res } = createMockReqRes({ rawPayload, headers: { 'stripe-signature': sig } });
                await webhookHandler(req, res);
                return res._getStatusCode();
            };
            expect(await deliver('checkout.session.async_payment_succeeded', {
                ...originalSession, payment_status: 'paid', currency: 'usd'
            })).toBe(200);
            expect(sql.mock.calls.at(-1)[0].join('?')).toContain('ON CONFLICT (stripe_session_id) DO NOTHING');
            expect(await deliver('charge.dispute.created', { payment_intent: 'pi_original' })).toBe(500);
            expect(list).toHaveBeenCalledWith({ payment_intent: 'pi_original' });
        });

        test('handles charge dispute event gracefully', async () => {
            jest.spyOn(charges, 'retrieve').mockResolvedValue({ payment_intent: 'pi_original' });
            jest.spyOn(sessions, 'list').mockResolvedValue({ data: [originalSession] });
            const rawPayload = JSON.stringify({
                id: 'evt_dispute_1',
                object: 'event',
                type: 'charge.dispute.created',
                data: {
                    object: {
                        id: 'dp_test_1',
                        charge: 'ch_fake_charge_id'
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().disputeHandled).toBe(true);
            expect(res._getJsonBody().revoked).toBe(true);
        });

        test('rejects webhook session with mismatched currency', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_currency_mismatch',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_wrong_currency',
                        payment_status: 'paid',
                        currency: 'jpy',
                        amount_total: 299,
                        metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().error).toBe('Currency mismatch detected');
        });

        test('rejects webhook session for unavailable pack', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_unavailable_pack',
                object: 'event',
                type: 'checkout.session.completed',
                data: {
                    object: {
                        id: 'cs_test_unavailable',
                        payment_status: 'paid',
                        currency: 'usd',
                        amount_total: 399,
                        metadata: { pack_id: 'artist_pack', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().error).toBe('Pack not available');
        });

        test('does not treat zero-amount charge as full refund when refunded flag is false', async () => {
            const rawPayload = JSON.stringify({
                id: 'evt_zero_refund',
                object: 'event',
                type: 'charge.refunded',
                data: {
                    object: {
                        id: 'ch_test_zero',
                        refunded: false,
                        amount: 0,
                        amount_refunded: 0,
                        metadata: { pack_id: 'god_mode', user_auth_id: 'auth0|123' }
                    }
                }
            });
            const sig = Stripe.webhooks.generateTestHeaderString({ payload: rawPayload, secret: webhookSecret });

            const { req, res } = createMockReqRes({
                method: 'POST',
                headers: { 'stripe-signature': sig },
                rawPayload
            });
            await webhookHandler(req, res);
            expect(res._getStatusCode()).toBe(200);
            expect(res._getJsonBody().partial).toBe(true);
        });
    });
});
