import { jest } from '@jest/globals';
import { getAuthToken } from '../../../public/src/auth/auth.js';
import { state } from '../../../public/src/core/state.js';
import { UI } from '../../../public/src/ui/ui.js';
import { buyPack, restorePurchases } from '../../../public/src/features/store/storeScreen.js';

describe('Auth0 Token Lifecycle & Checkout Authentication Resilience', () => {

    beforeEach(() => {
        jest.restoreAllMocks();
        state.saveSession = null;
        localStorage.clear();
        document.body.innerHTML = '';
        state.verifiedPurchases = [];
        state.gameState = {
            user: {
                username: 'TestPlayer',
                purchases: []
            }
        };
        state.userAuthId = 'auth0|test_player_id';
        state.auth0Client = null;
        global.fetch = jest.fn();
    });

    describe('getAuthToken Expiration & Silent Refresh', () => {
        test('returns empty string when auth0Client is not initialized', async () => {
            state.auth0Client = null;
            const token = await getAuthToken();
            expect(token).toBe('');
        });

        test('returns active cached ID token when expiration is in the future', async () => {
            const futureExp = Math.floor(Date.now() / 1000) + 3600; // 1 hour in future
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'valid.active.jwt.token',
                    exp: futureExp,
                    sub: 'auth0|12345'
                }),
                getTokenSilently: jest.fn()
            };

            const token = await getAuthToken();
            expect(token).toBe('valid.active.jwt.token');
            expect(state.auth0Client.getIdTokenClaims).toHaveBeenCalled();
            expect(state.auth0Client.getTokenSilently).not.toHaveBeenCalled();
        });

        test('triggers silent refresh when cached ID token is expired', async () => {
            const pastExp = Math.floor(Date.now() / 1000) - 300; // 5 minutes in past
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'expired.old.jwt.token',
                    exp: pastExp,
                    sub: 'auth0|12345'
                }),
                getTokenSilently: jest.fn().mockResolvedValue({
                    id_token: 'freshly.refreshed.jwt.token',
                    access_token: 'access_token_123'
                })
            };

            const token = await getAuthToken();
            expect(state.auth0Client.getTokenSilently).toHaveBeenCalledWith({ detailedResponse: true });
            expect(token).toBe('freshly.refreshed.jwt.token');
        });

        test('triggers silent refresh when cached ID token is expiring within 60s safety buffer', async () => {
            const nearExp = Math.floor(Date.now() / 1000) + 20; // 20s left (< 60s buffer)
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'almost.expired.jwt.token',
                    exp: nearExp,
                    sub: 'auth0|12345'
                }),
                getTokenSilently: jest.fn().mockResolvedValue({
                    id_token: 'new.fresh.jwt.token'
                })
            };

            const token = await getAuthToken();
            expect(state.auth0Client.getTokenSilently).toHaveBeenCalled();
            expect(token).toBe('new.fresh.jwt.token');
        });

        test('falls back gracefully to claims if silent refresh throws error', async () => {
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'fallback.jwt.token',
                    exp: Math.floor(Date.now() / 1000) - 100
                }),
                getTokenSilently: jest.fn().mockRejectedValue(new Error('Network error or cookies blocked'))
            };

            const token = await getAuthToken();
            expect(token).toBe('fallback.jwt.token');
        });
    });

    describe('buyPack 401 Session Expiration UX', () => {
        test('shows session refresh modal with "Sign In / Refresh Session" button when API returns 401', async () => {
            const futureExp = Math.floor(Date.now() / 1000) + 3600;
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'jwt.token.string',
                    exp: futureExp
                }),
                getTokenSilently: jest.fn()
            };

            // Simulate backend returning 401 Unauthorized
            global.fetch = jest.fn().mockResolvedValue({
                ok: false,
                status: 401,
                json: async () => ({ error: 'Authentication required to start checkout session' })
            });

            const customModalSpy = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});

            await buyPack('mafia_syndicate');

            expect(customModalSpy).toHaveBeenCalled();
            const modalArg = customModalSpy.mock.calls[0][0];
            expect(modalArg.title).toBe('Authentication Required');
            expect(modalArg.confirmText).toBe('Sign In / Refresh Session');
            expect(modalArg.content).toContain('Mafia Crime Syndicate Career');
            expect(modalArg.content).toContain('Login Session Refresh Needed');

            customModalSpy.mockRestore();
        });

        test('initiates Stripe checkout session with valid token on 200 response', async () => {
            const futureExp = Math.floor(Date.now() / 1000) + 3600;
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'valid.token',
                    exp: futureExp
                }),
                getTokenSilently: jest.fn()
            };

            global.fetch = jest.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => ({ url: 'https://checkout.stripe.com/c/pay/cs_test_mock_url' })
            });

            // Suppress jsdom navigation error in test environment
            const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

            await buyPack('mafia_syndicate');

            expect(global.fetch).toHaveBeenCalledWith('/api/create-checkout-session', expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({
                    'Authorization': 'Bearer valid.token'
                }),
                body: JSON.stringify({ packId: 'mafia_syndicate' })
            }));

            consoleErrorSpy.mockRestore();
        });

        test('shows Already Owned modal and updates state when API returns 409', async () => {
            const futureExp = Math.floor(Date.now() / 1000) + 3600;
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'jwt.token.string',
                    exp: futureExp
                }),
                getTokenSilently: jest.fn()
            };

            global.fetch = jest.fn().mockResolvedValue({
                ok: false,
                status: 409,
                json: async () => ({ error: 'You already own this expansion pack.', alreadyOwned: true, packId: 'mafia_syndicate' })
            });

            const showModalSpy = jest.spyOn(UI, 'showModal').mockImplementation(() => {});

            await buyPack('mafia_syndicate');

            expect(showModalSpy).toHaveBeenCalledWith('Already Owned', expect.stringContaining('already own'));
            expect(state.verifiedPurchases).toContain('mafia_syndicate');

            showModalSpy.mockRestore();
        });
    });

    describe('Checkout and restore coordination', () => {
        beforeEach(() => {
            state.auth0Client = { getIdTokenClaims: async () => ({ __raw: 'token', exp: Date.now() }) };
            jest.spyOn(UI, 'showModal').mockImplementation(() => {});
        });

        test('serializes clicks before requesting a token and releases controls after failure', async () => {
            document.body.innerHTML = '<button data-action="buyPack"></button><button data-action="restorePurchases"></button>';
            global.fetch.mockRejectedValue(new Error('offline'));
            const first = buyPack('god_mode');
            expect(document.querySelectorAll('button:disabled')).toHaveLength(2);
            await Promise.all([first, buyPack('god_mode'), buyPack('vip_supporter'), restorePurchases()]);
            expect(global.fetch).toHaveBeenCalledTimes(1);
            expect(state.verifiedPurchases).toEqual([]);
            expect(UI.showModal).toHaveBeenCalledWith('Connection Error', expect.any(String));
            expect(document.querySelectorAll('button:enabled')).toHaveLength(2);
            await buyPack('god_mode');
            expect(global.fetch).toHaveBeenCalledTimes(2);
        });

        test.each([503, 409])('does not leave for checkout after a failed save (%i)', async status => {
            const confirm = jest.spyOn(UI, 'showConfirm').mockImplementation(() => {});
            state.saveSession = { owner: state.userAuthId, status: 'ready', revision: 'rev1' };
            global.fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ url: '#stripe' }) })
                .mockResolvedValueOnce({ ok: false, status, json: async () => ({}) });
            await buyPack('time_machine');
            expect(global.fetch.mock.calls.map(([url]) => url)).toEqual(['/api/create-checkout-session', '/api/saveGame']);
            expect(window.location.hash).toBe('');
            if (status === 409) {
                expect(confirm.mock.calls[0][0]).toBe('Save Conflict');
                expect(UI.showModal).not.toHaveBeenCalled();
            } else {
                expect(UI.showModal).toHaveBeenCalledWith('Checkout Paused', expect.any(String));
            }
        });

        test('checkout redirects after the active life is saved', async () => {
            global.fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ url: '#stripe' }) })
                .mockResolvedValueOnce({ ok: true, json: async () => ({ revision: 'rev2' }) });
            await buyPack('time_machine');
            expect(global.fetch.mock.calls.map(([url]) => url)).toEqual(['/api/create-checkout-session', '/api/saveGame']);
            expect(window.location.hash).toBe('#stripe');
            window.history.replaceState({}, '', '/');
        });

        test('a new session for the same account ignores a late restore', async () => {
            global.fetch.mockResolvedValue({ ok: true, json: async () => {
                state.saveSession = { owner: state.userAuthId, status: 'ready' };
                return { purchases: ['god_mode'] };
            } });
            await restorePurchases();
            expect(state.verifiedPurchases).toEqual([]);
            expect(UI.showModal).not.toHaveBeenCalled();
        });

        test('restore counts legacy and current Mafia purchases as one and leaves other screens alone', async () => {
            const render = jest.spyOn(UI, 'renderScreen');
            global.fetch.mockResolvedValue({ ok: true, json: async () => ({
                purchases: ['mafia_expansion', 'mafia_syndicate']
            }) });
            await restorePurchases();
            expect(state.gameState.user.purchases).toEqual(['mafia_syndicate']);
            expect(UI.showModal).toHaveBeenCalledWith('Purchases Restored', 'Restored 1 purchased pack.');
            expect(render).not.toHaveBeenCalled();
            await buyPack('mafia_syndicate');
            expect(global.fetch).toHaveBeenCalledTimes(1);
        });
    });

    describe('restorePurchases State Synchronization', () => {
        test.each(['restore', 'checkout'])('ignores a late %s response after switching accounts', async operation => {
            state.auth0Client = { getIdTokenClaims: async () => ({ __raw: 'token', exp: Date.now() }) };
            const modal = jest.spyOn(UI, 'showModal').mockImplementation(() => {});
            global.fetch.mockResolvedValue({
                status: operation === 'restore' ? 200 : 409,
                ok: operation === 'restore',
                json: async () => {
                    state.userAuthId = 'auth0|another';
                    return { alreadyOwned: true, packId: 'god_mode', purchases: ['god_mode'] };
                }
            });
            if (operation === 'restore') await restorePurchases();
            else await buyPack('god_mode');
            expect(global.fetch).toHaveBeenCalledTimes(1);
            expect(state.verifiedPurchases).toEqual([]);
            expect(modal).not.toHaveBeenCalled();
        });

        test('an unavailable store preserves current access and reports failed restore', async () => {
            state.verifiedPurchases = ['god_mode'];
            state.auth0Client = { getIdTokenClaims: async () => ({ __raw: 'token', exp: Date.now() }) };
            const modal = jest.spyOn(UI, 'showModal').mockImplementation(() => {});
            global.fetch.mockResolvedValue({ ok: false, status: 503 });
            await restorePurchases();
            expect(state.verifiedPurchases).toEqual(['god_mode']);
            expect(modal).toHaveBeenCalledWith('Restore Failed', expect.any(String));
        });

        test('updates state.verifiedPurchases and game state when /api/getPurchases returns packs', async () => {
            state.userAuthId = 'auth0|test_user';
            state.auth0Client = {
                getIdTokenClaims: jest.fn().mockResolvedValue({
                    __raw: 'valid.jwt.token',
                    exp: Math.floor(Date.now() / 1000) + 3600
                }),
                getTokenSilently: jest.fn()
            };
            state.verifiedPurchases = [];
            state.gameState = {
                user: {
                    username: 'Tester',
                    purchases: []
                }
            };

            global.fetch = jest.fn().mockResolvedValue({
                ok: true,
                status: 200,
                json: async () => ({ purchases: ['god_mode', 'vip_supporter'] })
            });

            const showModalSpy = jest.spyOn(UI, 'showModal').mockImplementation(() => {});

            await restorePurchases();

            expect(state.verifiedPurchases).toEqual(['god_mode', 'vip_supporter']);
            expect(state.gameState.user.purchases).toEqual(['god_mode', 'vip_supporter']);
            expect(showModalSpy).toHaveBeenCalledWith('Purchases Restored', expect.stringContaining('2'));

            showModalSpy.mockRestore();
        });
    });
});
