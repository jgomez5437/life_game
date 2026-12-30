import { jest } from '@jest/globals';
import { state } from '../../public/src/core/state.js';
import { ageUp, renderLifeDashboard } from '../../public/src/features/player/mainScreen.js';
import { saveToSlot, getSlotsStore, hydrateSlotsStoreFromCloud, persistSlotsStore } from '../../public/src/core/saveSlotManager.js';
import { saveGame, updateGameInfo, flushPendingSave } from '../../public/src/core/main.js';
import { Utils } from '../../public/src/ui/utils.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';

describe('Age Up State Persistence & Refresh Protection', () => {
    beforeEach(() => {
        localStorage.clear();
        state.gameState = null;
        state.userAuthId = null;
        state.userEmail = null;
        state.verifiedPurchases = null;

        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="avatar-container"></div>
            <div id="header-user-info">
                <span id="header-name">Player</span>
                <span id="header-age">18</span>
            </div>
            <div id="header-bank">$0</div>
            <div id="ui-health">100%</div>
            <div id="modal-overlay" class="hidden">
                <div id="modal-title"></div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
            </div>
        `;
    });

    afterEach(() => {
        localStorage.clear();
        jest.restoreAllMocks();
    });

    test('a paid staff contract renews on age-up and survives the slot save', async () => {
        state.gameState = {
            user: { username: 'Club', age: 30, money: 3000000, health: 100, happiness: 100,
                city: 'Miami', assets: [], relationships: [], clubMember: true, clubTier: 6, clubStaff: ['chef'] },
            lifeLog: [], snapshots: [], _slotId: 'slot_1'
        };
        await ageUp();
        const saved = getSlotsStore().slots.slot_1.data;
        expect(saved.user).toMatchObject({ clubTier: 1, clubProcessedAge: 31, clubStaff: ['chef'] });
        expect(saved.lifeLog.flatMap(row => row.events).filter(event => event.msg.includes('for renewals'))).toHaveLength(1);
    });

    test('ageUp increments age and immediately persists to life_game_slots, life_game_save, and guestStorage', async () => {
        state.gameState = {
            user: {
                username: 'TestHero',
                age: 20,
                health: 100,
                happiness: 100,
                smarts: 80,
                looks: 80,
                money: 5000,
                city: 'New York',
                gender: 'male',
                lifeStatus: 'Adult',
                relationships: [],
                assets: [],
                purchases: []
            },
            lifeLog: [{ age: 20, events: [{ msg: 'Started year 20', color: 'text-white' }] }],
            snapshots: [],
            _slotId: 'slot_1'
        };

        saveToSlot('slot_1', 'TestHero');

        // Age up to 21
        state.gameState.user.clubRetreats = 2;
        await ageUp();

        expect(state.gameState.user.age).toBe(21);
        expect(state.gameState.user.clubRetreats).toBe(0);

        // Check life_game_slots in localStorage
        const storeRaw = localStorage.getItem('life_game_slots');
        expect(storeRaw).toBeTruthy();
        const store = JSON.parse(storeRaw);
        expect(store.slots['slot_1'].data.user.age).toBe(21);

        // Check legacy life_game_save in localStorage
        const legacyRaw = localStorage.getItem('life_game_save');
        expect(legacyRaw).toBeTruthy();
        const legacy = JSON.parse(legacyRaw);
        expect(legacy.user.age).toBe(21);

        // Check Utils.guestStorage (startALife_saveData)
        const guestRaw = localStorage.getItem(Utils.guestStorage.SAVE_KEY);
        expect(guestRaw).toBeTruthy();
        const guest = JSON.parse(guestRaw);
        expect(guest.user.age).toBe(21);
    });

    test('hydrateSlotsStoreFromCloud preserves newer local slot when cloud data has an older age', () => {
        // Setup local store with Age 25 (saved recently)
        const localStore = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Hero',
                    lastSaved: 2000,
                    data: {
                        user: { username: 'Hero', age: 25, health: 100, lifeStatus: 'Adult' },
                        lifeLog: [],
                        snapshots: [],
                        _slotId: 'slot_1'
                    }
                }
            }
        };
        persistSlotsStore(localStore);

        // Cloud payload has older Age 24
        const cloudPayload = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Hero',
                    lastSaved: 1000,
                    data: {
                        user: { username: 'Hero', age: 24, health: 100, lifeStatus: 'Adult' },
                        lifeLog: [],
                        snapshots: [],
                        _slotId: 'slot_1'
                    }
                }
            }
        };

        const hydrated = hydrateSlotsStoreFromCloud(cloudPayload);

        // Should preserve local Age 25 and flag needsCloudSync
        expect(hydrated.slots['slot_1'].data.user.age).toBe(25);
        expect(hydrated._needsCloudSync).toBe(true);
    });

    test('hydrateSlotsStoreFromCloud adopts cloud slot when cloud data is newer or has higher age', () => {
        // Local store has older Age 18
        const localStore = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Hero',
                    lastSaved: 1000,
                    data: {
                        user: { username: 'Hero', age: 18, health: 100, lifeStatus: 'Teen' },
                        lifeLog: [],
                        snapshots: [],
                        _slotId: 'slot_1'
                    }
                }
            }
        };
        persistSlotsStore(localStore);

        // Cloud payload has newer Age 20
        const cloudPayload = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Hero',
                    lastSaved: 2000,
                    data: {
                        user: { username: 'Hero', age: 20, health: 100, lifeStatus: 'Adult' },
                        lifeLog: [],
                        snapshots: [],
                        _slotId: 'slot_1'
                    }
                }
            }
        };

        const hydrated = hydrateSlotsStoreFromCloud(cloudPayload);

        expect(hydrated.slots['slot_1'].data.user.age).toBe(20);
        expect(hydrated._needsCloudSync).toBe(false);
    });

    test('hydrateSlotsStoreFromCloud preserves local-only branch slots created offline', () => {
        // Local store has slot_1 and newly branched slot_2
        const localStore = {
            activeSlotId: 'slot_2',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Main',
                    lastSaved: 2000,
                    data: { user: { username: 'Main', age: 30, lifeStatus: 'Adult' }, lifeLog: [], snapshots: [], _slotId: 'slot_1' }
                },
                slot_2: {
                    id: 'slot_2',
                    name: 'Branch Life',
                    lastSaved: 2050,
                    data: { user: { username: 'Branch Life', age: 20, lifeStatus: 'Adult' }, lifeLog: [], snapshots: [], _slotId: 'slot_2' }
                }
            }
        };
        persistSlotsStore(localStore);

        // Cloud payload only has slot_1
        const cloudPayload = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Main',
                    lastSaved: 2000,
                    data: { user: { username: 'Main', age: 30, lifeStatus: 'Adult' }, lifeLog: [], snapshots: [], _slotId: 'slot_1' }
                }
            }
        };

        const hydrated = hydrateSlotsStoreFromCloud(cloudPayload);

        expect(hydrated.slots['slot_1']).toBeDefined();
        expect(hydrated.slots['slot_2']).toBeDefined();
        expect(hydrated.slots['slot_2'].name).toBe('Branch Life');
        expect(hydrated._needsCloudSync).toBe(true);
    });

    test('updateGameInfo loads state and triggers saveGame when local is newer', async () => {
        state.userAuthId = 'auth0|user123';
        // Setup local store with Age 35
        const localStore = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Hero',
                    lastSaved: 5000,
                    data: {
                        user: { username: 'Hero', age: 35, health: 100, lifeStatus: 'Adult', relationships: [] },
                        lifeLog: [{ age: 35, events: [{ msg: 'Year 35', color: 'text-white' }] }],
                        snapshots: [],
                        _slotId: 'slot_1'
                    }
                }
            }
        };
        persistSlotsStore(localStore);

        // Cloud payload has older Age 34
        const dbUser = {
            auth0_id: 'auth0|user123',
            email: 'hero@example.com',
            game_data: {
                activeSlotId: 'slot_1',
                slots: {
                    slot_1: {
                        id: 'slot_1',
                        name: 'Hero',
                        lastSaved: 4000,
                        data: {
                            user: { username: 'Hero', age: 34, health: 100, lifeStatus: 'Adult', relationships: [] },
                            lifeLog: [],
                            snapshots: [],
                            _slotId: 'slot_1'
                        }
                    }
                }
            }
        };

        updateGameInfo(dbUser);

        expect(state.gameState.user.age).toBe(35);
        expect(state.userAuthId).toBe('auth0|user123');
    });

    test('Guest reload simulation restores correct age from local slots store', async () => {
        // Simulate guest creating character at Age 18
        state.gameState = {
            user: {
                username: 'GuestAlex',
                age: 18,
                health: 100,
                happiness: 100,
                smarts: 75,
                looks: 75,
                money: 1000,
                city: 'Chicago',
                gender: 'female',
                lifeStatus: 'Young Adult',
                relationships: [],
                assets: [],
                purchases: []
            },
            lifeLog: [{ age: 18, events: [{ msg: 'Turned 18', color: 'text-white' }] }],
            snapshots: [],
            _slotId: 'slot_1'
        };

        saveToSlot('slot_1', 'GuestAlex');

        // Keep these three birthdays free of random choices. Unresolved events block aging.
        jest.spyOn(Math, 'random').mockReturnValue(0.5);
        await ageUp();
        await ageUp();
        await ageUp();

        expect(state.gameState.user.age).toBe(21);

        // Simulate page refresh in guest mode: clear in-memory state and reload from storage
        state.gameState = null;

        const rawSlots = localStorage.getItem('life_game_slots');
        expect(rawSlots).toBeTruthy();
        const slotsStore = JSON.parse(rawSlots);
        const activeId = slotsStore.activeSlotId || 'slot_1';
        const reloaded = slotsStore.slots[activeId].data;

        expect(reloaded.user.age).toBe(21);
    });

    test('Retired user under age 65 with pension logs pension receipt and never logs Unemployed. Savings are dwindling.', async () => {
        state.gameState = {
            user: {
                username: 'RetiredExec',
                age: 58,
                health: 95,
                happiness: 90,
                smarts: 90,
                looks: 70,
                money: 5000000,
                city: 'San Francisco',
                gender: 'male',
                lifeStatus: 'Adult',
                jobTitle: null,
                isRetired: true,
                retiredFromJobTitle: 'Engineering Director',
                retirementPension: 791000,
                relationships: [],
                assets: [],
                purchases: []
            },
            lifeLog: [],
            snapshots: [],
            _slotId: 'slot_1'
        };

        saveToSlot('slot_1', 'RetiredExec');
        jest.spyOn(GameLogic, 'checkMortality').mockReturnValue({ isDead: false });

        await ageUp();

        expect(state.gameState.user.age).toBe(59);
        const yearLog = state.gameState.lifeLog.find(l => l.age === 59);
        expect(yearLog).toBeDefined();
        const messages = yearLog.events.map(e => e.msg);
        expect(messages.some(m => m.includes('pension') && m.includes('$791,000'))).toBe(true);
        expect(messages.some(m => m.includes('Unemployed. Savings are dwindling.'))).toBe(false);
    });

    test('Unemployed adult under age 65 with no job does not log Unemployed. Savings are dwindling. on ageUp', async () => {
        state.gameState = {
            user: {
                username: 'JoblessJoe',
                age: 29,
                health: 95,
                happiness: 80,
                smarts: 75,
                looks: 70,
                money: 5000,
                city: 'Chicago',
                gender: 'male',
                lifeStatus: 'Adult',
                jobTitle: null,
                isRetired: false,
                relationships: [],
                assets: [],
                purchases: []
            },
            lifeLog: [],
            snapshots: [],
            _slotId: 'slot_1'
        };

        saveToSlot('slot_1', 'JoblessJoe');
        jest.spyOn(GameLogic, 'checkMortality').mockReturnValue({ isDead: false });

        await ageUp();

        const yearLog = state.gameState.lifeLog.find(l => l.age === 30);
        expect(yearLog).toBeDefined();
        const messages = yearLog.events.map(e => e.msg);
        expect(messages.some(m => m.includes('Unemployed. Savings are dwindling.'))).toBe(false);
    });

    test('handleMarket enforces 5-year cooldown on auto market crash and inflation logs', async () => {
        const { handleMarket } = await import('../../public/src/features/player/ageUpHandlers.js');
        state.gameState = {
            user: {
                username: 'DriverDan',
                age: 25,
                money: 10000,
                assets: [],
                lifeEventFlags: {}
            },
            lifeLog: []
        };
        const user = state.gameState.user;

        const simSpy = jest.spyOn(GameLogic, 'simulateVehicleMarket').mockReturnValue(-0.08);

        // Age 25: first crash logs and sets lastAutoMarketEventAge = 25
        handleMarket(user);
        expect(user.lifeEventFlags.lastAutoMarketEventAge).toBe(25);
        expect(state.gameState.lifeLog[0].events.some(e => e.msg.includes('Auto market crash!'))).toBe(true);

        // Ages 26..29: within 5-year cooldown -> allowShock: false and no log
        user.age = 26;
        handleMarket(user);
        expect(simSpy).toHaveBeenLastCalledWith({ allowShock: false });
        expect(state.gameState.lifeLog.find(l => l.age === 26)).toBeUndefined();

        // Age 30: cooldown elapsed (30 - 25 >= 5) -> allowShock: true and inflation can log
        simSpy.mockReturnValue(0.08);
        user.age = 30;
        handleMarket(user);
        expect(simSpy).toHaveBeenLastCalledWith({ allowShock: true });
        expect(user.lifeEventFlags.lastAutoMarketEventAge).toBe(30);
        expect(state.gameState.lifeLog.find(l => l.age === 30).events.some(e => e.msg.includes('Inflation hits the auto market!'))).toBe(true);
    });
});
