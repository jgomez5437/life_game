import { prepareLoadedGameData, sanitizeEntitlements, injectVerifiedPurchases, VALID_PACK_IDS, getPackById, checkPayloadSize, MAX_SAVE_PAYLOAD_BYTES } from '../../api/_lib/validation.js';

describe('Save Endpoint Entitlement Validation (C-2 Fix)', () => {

    // --- VALID_PACK_IDS & getPackById Prototype Safety ---

    test('VALID_PACK_IDS contains all expected pack IDs', () => {
        const expected = [
            'god_mode', 'instant_diplomas', 'time_machine', 'vip_supporter',
            'mafia_syndicate', 'mafia_expansion', 'artist_pack', 'athlete_pack', 'politician_pack'
        ];
        for (const id of expected) {
            expect(VALID_PACK_IDS.has(id)).toBe(true);
        }
        expect(VALID_PACK_IDS.size).toBe(expected.length);
    });

    test('getPackById and VALID_PACK_IDS reject Object prototype property names', () => {
        const protoKeys = ['toString', 'valueOf', 'constructor', '__proto__', 'hasOwnProperty', 'isPrototypeOf'];
        for (const key of protoKeys) {
            expect(VALID_PACK_IDS.has(key)).toBe(false);
            expect(getPackById(key)).toBe(null);
        }
    });

    // --- sanitizeEntitlements ---

    test('sanitizeEntitlements strips top-level purchases array', () => {
        const gameData = {
            purchases: ['god_mode', 'time_machine'],
            user: { username: 'Test' },
            lifeLog: []
        };
        sanitizeEntitlements(gameData);
        expect(gameData.purchases).toBeUndefined();
        // Other fields preserved
        expect(gameData.user.username).toBe('Test');
        expect(gameData.lifeLog).toEqual([]);
    });

    test('sanitizeEntitlements strips user.purchases', () => {
        const gameData = {
            user: {
                username: 'Test',
                purchases: ['god_mode', 'vip_supporter', 'instant_diplomas']
            }
        };
        sanitizeEntitlements(gameData);
        expect(gameData.user.purchases).toBeUndefined();
        expect(gameData.user.username).toBe('Test');
    });

    test('sanitizeEntitlements strips purchases inside save slots', () => {
        const gameData = {
            user: { username: 'Test', purchases: ['god_mode'] },
            slots: {
                'slot_1': {
                    id: 'slot_1',
                    data: {
                        user: { username: 'Slot1User', purchases: ['god_mode', 'time_machine'] },
                        lifeLog: []
                    }
                },
                'slot_2': {
                    id: 'slot_2',
                    data: {
                        purchases: ['vip_supporter'],  // top-level data.purchases variant
                        lifeLog: []
                    }
                }
            }
        };
        sanitizeEntitlements(gameData);

        expect(gameData.user.purchases).toBeUndefined();
        expect(gameData.slots['slot_1'].data.user.purchases).toBeUndefined();
        expect(gameData.slots['slot_1'].data.user.username).toBe('Slot1User');
        expect(gameData.slots['slot_2'].data.purchases).toBeUndefined();
        expect(gameData.slots['slot_2'].data.lifeLog).toEqual([]);
    });

    test('sanitizeEntitlements handles missing/null game_data gracefully', () => {
        expect(sanitizeEntitlements(null)).toBe(null);
        expect(sanitizeEntitlements(undefined)).toBe(undefined);
        expect(sanitizeEntitlements(42)).toBe(42);
    });

    test('sanitizeEntitlements handles game_data with no purchases fields', () => {
        const gameData = {
            user: { username: 'Test', health: 100 },
            lifeLog: []
        };
        sanitizeEntitlements(gameData);
        // Should not throw and should preserve existing fields
        expect(gameData.user.username).toBe('Test');
        expect(gameData.user.health).toBe(100);
    });

    test('sanitizeEntitlements handles empty slots object', () => {
        const gameData = { user: { purchases: ['god_mode'] }, slots: {} };
        sanitizeEntitlements(gameData);
        expect(gameData.user.purchases).toBeUndefined();
    });

    test('sanitizeEntitlements handles slots with null/invalid data', () => {
        const gameData = {
            user: { purchases: ['god_mode'] },
            slots: {
                'slot_1': null,
                'slot_2': { id: 'slot_2' },  // no data property
                'slot_3': { id: 'slot_3', data: null }
            }
        };
        // Should not throw
        sanitizeEntitlements(gameData);
        expect(gameData.user.purchases).toBeUndefined();
    });

    // --- injectVerifiedPurchases ---

    test('injectVerifiedPurchases sets purchases on user object', () => {
        const gameData = { user: { username: 'Test' } };
        injectVerifiedPurchases(gameData, ['god_mode']);
        expect(gameData.user.purchases).toEqual(['god_mode']);
    });

    test('injectVerifiedPurchases sets top-level purchases when no user object', () => {
        const gameData = { lifeLog: [] };
        injectVerifiedPurchases(gameData, ['time_machine']);
        expect(gameData.purchases).toEqual(['time_machine']);
    });

    test('injectVerifiedPurchases sets purchases in all save slots', () => {
        const gameData = {
            user: { username: 'Test' },
            slots: {
                'slot_1': { id: 'slot_1', data: { user: { username: 'S1' } } },
                'slot_2': { id: 'slot_2', data: { lifeLog: [] } }  // no user subobject
            }
        };
        injectVerifiedPurchases(gameData, ['god_mode', 'vip_supporter']);

        expect(gameData.user.purchases).toEqual(['god_mode', 'vip_supporter']);
        expect(gameData.slots['slot_1'].data.user.purchases).toEqual(['god_mode', 'vip_supporter']);
        expect(gameData.slots['slot_2'].data.purchases).toEqual(['god_mode', 'vip_supporter']);
    });

    test('injectVerifiedPurchases uses empty array for non-array input', () => {
        const gameData = { user: { username: 'Test' } };
        injectVerifiedPurchases(gameData, null);
        expect(gameData.user.purchases).toEqual([]);

        injectVerifiedPurchases(gameData, undefined);
        expect(gameData.user.purchases).toEqual([]);

        injectVerifiedPurchases(gameData, 'not_an_array');
        expect(gameData.user.purchases).toEqual([]);
    });

    test('injectVerifiedPurchases handles null/invalid game_data gracefully', () => {
        expect(injectVerifiedPurchases(null, ['god_mode'])).toBe(null);
        expect(injectVerifiedPurchases(undefined, ['god_mode'])).toBe(undefined);
    });

    // --- Integration: strip-and-replace flow ---

    test('full strip-and-replace: injected entitlements are replaced with verified ones', () => {
        // Simulate a malicious save payload with self-granted entitlements
        const gameData = {
            user: {
                username: 'Hacker',
                purchases: ['god_mode', 'time_machine', 'vip_supporter', 'fake_pack'],
                money: 999999999,
                health: 100
            },
            purchases: ['god_mode'],  // top-level injection too
            slots: {
                'slot_1': {
                    id: 'slot_1',
                    data: {
                        user: {
                            username: 'Hacker',
                            purchases: ['god_mode', 'time_machine', 'vip_supporter']
                        }
                    }
                }
            }
        };

        // Step 1: Strip all client-sent purchases
        sanitizeEntitlements(gameData);

        // Verify everything is stripped
        expect(gameData.user.purchases).toBeUndefined();
        expect(gameData.purchases).toBeUndefined();
        expect(gameData.slots['slot_1'].data.user.purchases).toBeUndefined();

        // Step 2: Inject only what the DB says the user actually paid for
        const dbPurchases = ['god_mode'];  // user only actually bought god_mode
        injectVerifiedPurchases(gameData, dbPurchases);

        // Verify only legitimate purchases are present
        expect(gameData.user.purchases).toEqual(['god_mode']);
        expect(gameData.slots['slot_1'].data.user.purchases).toEqual(['god_mode']);

        // Verify other fields are untouched
        expect(gameData.user.username).toBe('Hacker');
        expect(gameData.user.money).toBe(999999999);
        expect(gameData.user.health).toBe(100);
    });

    test('sanitizeEntitlements thoroughly strips godMode, purchasedPacks, isVIP, and vipLevel from all levels', () => {
        const maliciousPayload = {
            godMode: true,
            purchasedPacks: ['god_mode', 'time_machine'],
            isVIP: true,
            vipLevel: 10,
            purchases: ['god_mode'],
            user: {
                username: 'Cheater',
                godMode: true,
                purchasedPacks: ['god_mode'],
                isVIP: true,
                vipLevel: 5,
                purchases: ['god_mode']
            },
            slots: {
                'slot_1': {
                    data: {
                        godMode: true,
                        purchasedPacks: ['time_machine'],
                        isVIP: true,
                        vipLevel: 2,
                        user: {
                            godMode: true,
                            purchasedPacks: ['time_machine'],
                            isVIP: true,
                            vipLevel: 2
                        }
                    }
                }
            },
            snapshots: [
                {
                    age: 20,
                    data: {
                        godMode: true,
                        purchasedPacks: ['god_mode'],
                        user: { godMode: true }
                    }
                }
            ]
        };

        sanitizeEntitlements(maliciousPayload);

        // Top level
        expect(maliciousPayload.godMode).toBeUndefined();
        expect(maliciousPayload.purchasedPacks).toBeUndefined();
        expect(maliciousPayload.isVIP).toBeUndefined();
        expect(maliciousPayload.vipLevel).toBeUndefined();
        expect(maliciousPayload.purchases).toBeUndefined();

        // User level
        expect(maliciousPayload.user.godMode).toBeUndefined();
        expect(maliciousPayload.user.purchasedPacks).toBeUndefined();
        expect(maliciousPayload.user.isVIP).toBeUndefined();
        expect(maliciousPayload.user.vipLevel).toBeUndefined();
        expect(maliciousPayload.user.purchases).toBeUndefined();

        // Slot level
        expect(maliciousPayload.slots['slot_1'].data.godMode).toBeUndefined();
        expect(maliciousPayload.slots['slot_1'].data.purchasedPacks).toBeUndefined();
        expect(maliciousPayload.slots['slot_1'].data.user.godMode).toBeUndefined();
        expect(maliciousPayload.slots['slot_1'].data.user.purchasedPacks).toBeUndefined();

        // Snapshot level
        expect(maliciousPayload.snapshots[0].data.godMode).toBeUndefined();
        expect(maliciousPayload.snapshots[0].data.purchasedPacks).toBeUndefined();
        expect(maliciousPayload.snapshots[0].data.user.godMode).toBeUndefined();
    });

    test('full strip-and-replace with zero verified purchases strips all entitlements', () => {
        const gameData = {
            user: {
                username: 'Cheater',
                purchases: ['god_mode', 'time_machine', 'vip_supporter', 'mafia_syndicate'],
                godMode: true,
                purchasedPacks: ['god_mode']
            }
        };

        sanitizeEntitlements(gameData);
        injectVerifiedPurchases(gameData, []);  // no purchases in DB

        expect(gameData.user.purchases).toEqual([]);
        expect(gameData.user.godMode).toBeUndefined();
        expect(gameData.user.purchasedPacks).toBeUndefined();
    });
});

describe('Save Endpoint Payload Size Validation (C-3 Fix)', () => {

    test('MAX_SAVE_PAYLOAD_BYTES is 512 KB', () => {
        expect(MAX_SAVE_PAYLOAD_BYTES).toBe(512 * 1024);
    });

    test('checkPayloadSize accepts payload under limit via Content-Length header', () => {
        const request = { headers: { 'content-length': '1024' }, body: {} };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(true);
        expect(result.size).toBe(1024);
    });

    test('checkPayloadSize rejects payload over limit via Content-Length header', () => {
        const oversize = MAX_SAVE_PAYLOAD_BYTES + 1;
        const request = { headers: { 'content-length': String(oversize) }, body: {} };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(false);
        expect(result.size).toBe(oversize);
    });

    test('checkPayloadSize accepts payload at exactly the limit', () => {
        const request = { headers: { 'content-length': String(MAX_SAVE_PAYLOAD_BYTES) }, body: {} };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(true);
        expect(result.size).toBe(MAX_SAVE_PAYLOAD_BYTES);
    });

    test('checkPayloadSize falls back to body estimation when no Content-Length', () => {
        const smallBody = { user: { username: 'Test' } };
        const request = { headers: {}, body: smallBody };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(true);
        expect(result.size).toBeGreaterThan(0);
    });

    test('checkPayloadSize rejects large body when no Content-Length', () => {
        // Create a body that exceeds 512KB when serialized
        const largeBody = { data: 'x'.repeat(MAX_SAVE_PAYLOAD_BYTES + 1) };
        const request = { headers: {}, body: largeBody };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(false);
        expect(result.size).toBeGreaterThan(MAX_SAVE_PAYLOAD_BYTES);
    });

    test('checkPayloadSize returns ok for missing body and headers', () => {
        const request = { headers: {} };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(true);
        expect(result.size).toBe(0);
    });

    test('checkPayloadSize handles null headers gracefully', () => {
        const request = { body: { test: true } };
        const result = checkPayloadSize(request);
        expect(result.ok).toBe(true);
        expect(result.size).toBeGreaterThan(0);
    });
});

describe('Wiped and Reset Game State Payload Validation', () => {
    test('validateGameStateSchema accepts empty object (wiped cloud save)', () => {
        const wipedPayload = {};
        expect(sanitizeEntitlements(wipedPayload)).toEqual({});
    });

    test('character detection accurately distinguishes wiped save from active save', () => {
        const isCharacterActive = (rawGameData) => {
            return !!(rawGameData && typeof rawGameData === 'object' && (
                rawGameData.user ||
                rawGameData.stats ||
                rawGameData.name ||
                (rawGameData.slots && typeof rawGameData.slots === 'object' && Object.values(rawGameData.slots).some(s => s && s.data && (s.data.user || s.data.name || s.data.stats)))
            ));
        };

        // Wiped state with purchases only -> NOT active character
        expect(isCharacterActive({})).toBe(false);
        expect(isCharacterActive({ purchases: ['god_mode'] })).toBe(false);
        expect(isCharacterActive({ purchases: [], activeSlotId: 'slot_1', slots: {} })).toBe(false);
        expect(isCharacterActive(null)).toBe(false);

        // Active saves -> TRUE
        expect(isCharacterActive({ user: { username: 'John' } })).toBe(true);
        expect(isCharacterActive({ name: 'Jane', stats: { age: 10 } })).toBe(true);
        expect(isCharacterActive({ slots: { slot_1: { data: { user: { username: 'John' } } } } })).toBe(true);
    });
});

import { sanitizeAccountAchievements, mergeServerAchievements } from '../../api/_lib/validation.js';

describe('Account-Wide Achievements Sanitization & Union Merge', () => {
    test('sanitizeAccountAchievements rejects dangerous keys and malformed achievement IDs', () => {
        const malicious = JSON.parse('{"__proto__":{"unlocked":true},"constructor":{"unlocked":true},"BAD_ID":{"unlocked":true},"unearned":{"unlocked":false},"centenarian":{"unlocked":true,"unlockedAt":"2026-01-15T12:00:00.000Z","characterName":"Alice","generation":2}}');
        const clean = sanitizeAccountAchievements(malicious);
        expect(Object.keys(clean)).toEqual(['centenarian']);
        expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
        expect(clean.centenarian).toEqual({
            id: 'centenarian',
            unlocked: true,
            unlockedAt: '2026-01-15T12:00:00.000Z',
            characterName: 'Alice',
            generation: 2
        });
    });

    test('sanitizeAccountAchievements enforces 100-entry maximum cap', () => {
        const huge = {};
        for (let i = 0; i < 130; i++) {
            huge[`ach_${i}`] = { unlocked: true, unlockedAt: '2026-01-01T00:00:00.000Z' };
        }
        const clean = sanitizeAccountAchievements(huge);
        expect(Object.keys(clean).length).toBe(100);
    });

    test('mergeServerAchievements performs non-destructive union keeping earliest timestamp per ID', () => {
        const serverExisting = {
            centenarian: {
                id: 'centenarian',
                unlocked: true,
                unlockedAt: '2025-05-01T00:00:00.000Z',
                characterName: 'Founder Gen 1',
                generation: 1
            },
            mega_jackpot: {
                id: 'mega_jackpot',
                unlocked: true,
                unlockedAt: '2025-06-01T00:00:00.000Z',
                characterName: 'Founder Gen 1',
                generation: 1
            }
        };
        const staleNewLifePayload = {
            centenarian: {
                id: 'centenarian',
                unlocked: true,
                unlockedAt: '2026-09-01T00:00:00.000Z',
                characterName: 'New Life Child',
                generation: 3
            },
            unicorn_tycoon: {
                id: 'unicorn_tycoon',
                unlocked: true,
                unlockedAt: '2026-09-02T00:00:00.000Z',
                characterName: 'New Life Child',
                generation: 3
            }
        };

        const merged = mergeServerAchievements(serverExisting, staleNewLifePayload);
        expect(Object.keys(merged).sort()).toEqual(['centenarian', 'mega_jackpot', 'unicorn_tycoon']);
        expect(merged.centenarian.characterName).toBe('Founder Gen 1');
        expect(merged.centenarian.unlockedAt).toBe('2025-05-01T00:00:00.000Z');
        expect(merged.mega_jackpot.unlocked).toBe(true);
        expect(merged.unicorn_tycoon.unlocked).toBe(true);
    });
});

describe('Shared login and load normalization', () => {
    test('a stringified legacy save gets only the current account purchases', () => {
        const raw = JSON.stringify({ user: { username: 'Player', purchases: ['god_mode'] } });
        expect(prepareLoadedGameData(raw, ['time_machine']).user).toEqual({
            username: 'Player', purchases: ['time_machine']
        });
    });

    test('empty accounts retain their packs and malformed saves fail safely', () => {
        expect(prepareLoadedGameData(null, ['vip_supporter'])).toEqual({ purchases: ['vip_supporter'] });
        expect(() => prepareLoadedGameData('broken JSON', [])).toThrow();
        expect(() => prepareLoadedGameData([], [])).toThrow();
    });
});
