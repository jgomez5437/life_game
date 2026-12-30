import { jest } from '@jest/globals';
import { state, clearGameState } from '../../public/src/core/state.js';
import '../../public/src/core/main.js';
import { UI } from '../../public/src/ui/ui.js';
import { saveGame, fetchCloudSave, flushPendingSave } from '../../public/src/core/cloudSync.js';
import {
    getSlotsStore,
    saveToSlot,
    startNewLifeInNewSlot,
    hydrateSlotsStoreFromCloud,
    persistSlotsStore,
    migrateState
} from '../../public/src/core/saveSlotManager.js';
import { checkMortality } from '../../public/src/core/logic/healthMortalityLogic.js';
import { harvestLifeProfile } from '../../public/src/core/logic/eulogyProfileLogic.js';
import { capturePreAgeSnapshot, buildYearSummary } from '../../public/src/features/player/lifeLogRenderer.js';
import { continueAsChild, renderLifeDashboard } from '../../public/src/features/player/mainScreen.js';
import { renderGraveyardModal, showAncestorEulogy } from '../../public/src/features/player/graveyardScreen.js';
import { checkNavigationLock } from '../../public/src/core/navigationLocks.js';

describe('Phase 1 Interaction Polish & Phase 2 Persistence/Engine Regressions', () => {
    beforeEach(() => {
        localStorage.clear();
        clearGameState();
        state.userAuthId = null;
        state.userEmail = null;
        state.verifiedPurchases = null;
        state.auth0Client = null;
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="avatar-container"></div>
            <div id="header-user-info"><span id="header-name">Player</span><span id="header-age">20</span></div>
            <div id="header-bank">$0</div>
            <div id="ui-health">100%</div>
            <div id="modal-overlay" class="hidden">
                <div id="modal-header">
                    <h2 id="modal-title"></h2>
                    <button id="modal-close-btn"></button>
                </div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
            </div>
        `;
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
        delete window.saveGame;
        delete window.renderCharCreation;
    });

    test('fetchCloudSave returns no_save directly on 404 without calling /api/login', async () => {
        state.auth0Client = {
            getIdTokenClaims: jest.fn().mockResolvedValue({ __raw: 'tok_123', exp: Math.floor(Date.now() / 1000) + 3600 }),
            getTokenSilently: jest.fn().mockResolvedValue({ id_token: 'tok_123' })
        };
        const fetchSpy = jest.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) });
        global.fetch = fetchSpy;

        const res = await fetchCloudSave({ sub: 'auth0|new_user', email: 'new@example.com' });
        expect(res).toEqual({ status: 'no_save' });
        expect(fetchSpy).toHaveBeenCalledTimes(1);
        expect(fetchSpy.mock.calls[0][0]).toContain('/api/load');
    });

    test('saveGame uses keepalive: false when serialized payload exceeds 60 KB', async () => {
        state.userAuthId = 'auth0|big_save';
        state.auth0Client = { getTokenSilently: jest.fn().mockResolvedValue('tok_big') };
        const hugeEvents = Array.from({ length: 1200 }, (_, i) => ({
            msg: `Event #${i} `.padEnd(60, 'x'),
            color: 'text-white'
        }));
        state.gameState = {
            user: { username: 'Big Save', age: 40, health: 100, happiness: 100, money: 5000, lifeStatus: 'Adult' },
            lifeLog: [{ age: 40, events: hugeEvents }],
            _slotId: 'slot_1'
        };
        const fetchSpy = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
        global.fetch = fetchSpy;

        const ok = await saveGame(true);
        expect(ok).toBe(true);
        const [, opts] = fetchSpy.mock.calls[0];
        expect(opts.body.length).toBeGreaterThan(60000);
        expect(opts.keepalive).toBe(false);
    });

    test('rapid debounced saveGame(false) calls all resolve without leaking promises', async () => {
        jest.useFakeTimers();
        state.userAuthId = 'auth0|debounce_user';
        state.auth0Client = { getTokenSilently: jest.fn().mockResolvedValue('tok_db') };
        state.gameState = {
            user: { username: 'Debouncer', age: 25, health: 100, happiness: 100, money: 1000, lifeStatus: 'Adult' },
            lifeLog: [],
            _slotId: 'slot_1'
        };
        const fetchSpy = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
        global.fetch = fetchSpy;

        const p1 = saveGame(false);
        const p2 = saveGame(false);
        const p3 = saveGame(false);

        jest.advanceTimersByTime(450);
        const results = await Promise.all([p1, p2, p3]);
        expect(results).toEqual([true, true, true]);
        expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    test('flushPendingSave resolves queued debounced callers immediately', async () => {
        state.userAuthId = 'auth0|flush_user';
        state.auth0Client = { getTokenSilently: jest.fn().mockResolvedValue('tok_fl') };
        state.gameState = {
            user: { username: 'Flusher', age: 22, health: 100, happiness: 100, money: 500, lifeStatus: 'Adult' },
            lifeLog: [],
            _slotId: 'slot_1'
        };
        global.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });

        const p1 = saveGame(false);
        const flushRes = await flushPendingSave();
        expect(flushRes).toBe(true);
        await expect(p1).resolves.toBe(true);
    });

    test('UI.showCustomModal invokes onCancel when cancel button is clicked', () => {
        const onCancel = jest.fn();
        const onConfirm = jest.fn();
        UI.showCustomModal({
            title: 'Cloud Error',
            content: '<p>Test</p>',
            confirmText: 'Retry',
            cancelText: 'Sign In Again',
            onConfirm,
            onCancel
        });
        document.getElementById('custom-modal-cancel').click();
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onConfirm).not.toHaveBeenCalled();
    });

    test('startNewLifeInNewSlot syncs the original life and keeps it active while drafting', () => {
        state.userAuthId = 'auth0|slot_user';
        state.verifiedPurchases = ['time_machine'];
        state.gameState = {
            user: { username: 'Slot One', age: 35, money: 25000, health: 90, happiness: 90, purchases: ['time_machine'] },
            lifeLog: [],
            snapshots: [],
            _slotId: 'slot_1'
        };
        saveToSlot('slot_1', 'Slot One');

        let savedSlotIdDuringSync = null;
        window.saveGame = jest.fn(() => {
            savedSlotIdDuringSync = getSlotsStore().activeSlotId;
        });
        window.renderCharCreation = jest.fn();

        startNewLifeInNewSlot();

        expect(savedSlotIdDuringSync).toBe('slot_1');
        expect(window.saveGame).toHaveBeenCalledTimes(1);
        expect(window.saveGame).toHaveBeenCalledWith(true);
        const store = getSlotsStore();
        expect(store.activeSlotId).toBe('slot_1');
        expect(store.slots.slot_1.data.user.username).toBe('Slot One');
        expect(state.pendingNewSlotId).toMatch(/^slot_\d+$/);
        expect(store.slots[state.pendingNewSlotId]).toBeUndefined();
        expect(state.gameState).toBeNull();
    });

    test('hydrateSlotsStoreFromCloud prefers newer timestamp even when age is lower (rewind/heir)', () => {
        const localStore = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Old Age',
                    lastSaved: 1000,
                    data: { user: { username: 'Hero', age: 60, health: 80, lifeStatus: 'Adult' }, lifeLog: [], snapshots: [], _slotId: 'slot_1' }
                }
            }
        };
        persistSlotsStore(localStore);

        const cloudRewound = {
            activeSlotId: 'slot_1',
            slots: {
                slot_1: {
                    id: 'slot_1',
                    name: 'Rewound',
                    lastSaved: 5000,
                    data: { user: { username: 'Hero', age: 22, health: 100, lifeStatus: 'Young Adult' }, lifeLog: [], snapshots: [], _slotId: 'slot_1' }
                }
            }
        };
        const hydrated = hydrateSlotsStoreFromCloud(cloudRewound);
        expect(hydrated.slots.slot_1.data.user.age).toBe(22);
        expect(hydrated._needsCloudSync).toBe(false);
    });

    test('migrateState preserves careerActionTaken bool, extended user fields, statDeltas, and top-level queues', () => {
        const migrated = migrateState({
            user: {
                username: 'Tester',
                age: 30,
                health: 80,
                happiness: 80,
                careerActionTaken: true,
                criminalRecord: [{ crime: 'Pickpocket', year: 25 }],
                pendingTrial: { crime: { name: 'Burglary' }, stage: 'arraignment', evidenceRating: 55 },
                everInPrison: true,
                deceasedFamily: [{ name: 'Old Dad', type: 'Father' }],
                lateSpouse: { name: 'Late Partner', type: 'Wife' },
                attractionPreference: 'women',
                totalYearsWorked: 12,
                lastCareerTrack: 'tech',
                retiredCareerTrack: 'finance',
                retiredCareerLevel: 3,
                retiredJobTitle: 'VP',
                retiredYearsInCareer: 20,
                lotteryTicketsBoughtThisYear: 4,
                megaJackpotAmount: 25000000,
                socialOutingsCountThisYear: 2,
                hasMetSomeoneThisYear: true,
                hasSpentTimeWithAll: true
            },
            lifeLog: [{
                age: 30,
                events: [{ msg: 'Year 30', color: 'text-white' }],
                summary: { cashDelta: 5000, netWorthDelta: 8000, taxPaid: 1200, bizDelta: 300, statDeltas: { health: -2, happiness: 5, smarts: 1, looks: 0 } }
            }],
            pendingFunerals: [{ id: 'f1', name: 'Uncle' }],
            pendingTenantEvents: [{ eventType: 'overdue', propertyId: 'p1' }],
            currentEulogy: 'A memorable life.'
        });

        expect(migrated.user.careerActionTaken).toBe(true);
        expect(migrated.user.criminalRecord).toHaveLength(1);
        expect(migrated.user.pendingTrial.stage).toBe('arraignment');
        expect(migrated.user.everInPrison).toBe(true);
        expect(migrated.user.deceasedFamily).toHaveLength(1);
        expect(migrated.user.lateSpouse.name).toBe('Late Partner');
        expect(migrated.user.attractionPreference).toBe('women');
        expect(migrated.user.totalYearsWorked).toBe(12);
        expect(migrated.user.lastCareerTrack).toBe('tech');
        expect(migrated.user.retiredJobTitle).toBe('VP');
        expect(migrated.user.lotteryTicketsBoughtThisYear).toBe(4);
        expect(migrated.user.megaJackpotAmount).toBe(25000000);
        expect(migrated.user.hasMetSomeoneThisYear).toBe(true);
        expect(migrated.user.hasSpentTimeWithAll).toBe(true);
        expect(migrated.lifeLog[0].summary.statDeltas).toEqual({ health: -2, happiness: 5, smarts: 1, looks: 0 });
        expect(migrated.pendingFunerals).toHaveLength(1);
        expect(migrated.pendingTenantEvents).toHaveLength(1);
        expect(migrated.currentEulogy).toBe('A memorable life.');
    });

    test('legacy numeric IDs and career actions survive migration without locking malformed trials', () => {
        const restored = migrateState({
            user: { username: 'Player', careerActionTaken: 1, pendingTrial: {}, relationships: [{ id: 42 }] },
            pendingEvents: [{ eventId: 'child_major_approval', npcId: 42 }],
            completedEventsHistory: [{ eventId: 'child_major_approval', npcId: 42 }]
        });
        expect(restored.user.careerActionTaken).toBe(true);
        expect(restored.user.pendingTrial).toBeNull();
        expect(restored.pendingEvents[0].npcId).toBe(restored.user.relationships[0].id);
        expect(restored.completedEventsHistory[0].npcId).toBe('42');
    });

    test('checkMortality handles NaN age safely and returns lethal for 0 HP', () => {
        expect(() => checkMortality(NaN, 100)).not.toThrow();
        const dead = checkMortality(25, 0, [{ id: 'cancer', name: 'Cancer', fatalWeight: 5 }]);
        expect(dead.isDead).toBe(true);
        expect(dead.cause).toContain('Cancer');
        expect(checkMortality(25, 0)).toEqual({ isDead: true, cause: 'health failure.' });
    });

    test('continueAsChild guards out-of-bounds index and clears pendingTenantEvents and currentEulogy', () => {
        state.gameState = {
            user: {
                username: 'Parent',
                age: 70,
                lifeStatus: 'Deceased',
                money: 10000,
                city: 'New York',
                relationships: [{ id: 'c1', name: 'Heir', type: 'Son', age: 25 }]
            },
            lifeLog: [],
            pendingTenantEvents: [{ eventType: 'overdue' }],
            currentEulogy: 'Old eulogy',
            _slotId: 'slot_1'
        };

        continueAsChild(99, 5000);
        expect(state.gameState.user.username).toBe('Parent');

        continueAsChild(0, 5000);
        expect(state.gameState.user.username).toBe('Heir');
        expect(state.gameState.pendingTenantEvents).toEqual([]);
        expect(state.gameState.currentEulogy).toBeNull();
    });

    test('lifeLogRenderer bizDelta reads user.compCash', () => {
        const user = { money: 10000, health: 90, happiness: 90, smarts: 80, looks: 80, hasBusiness: true, compCash: 100000 };
        const pre = capturePreAgeSnapshot(user);
        user.compCash = 175000;
        const summary = buildYearSummary(pre, user);
        expect(summary.bizDelta).toBe(75000);
    });

    test('harvestLifeProfile deducts mortgages, auto loans, and student loans from totalEstate', () => {
        const profile = harvestLifeProfile({
            username: 'Debtor',
            gender: 'male',
            age: 50,
            money: 100000,
            studentLoans: 50000,
            assets: [
                { category: 'property', value: 500000, mortgage: { remainingBalance: 300000 } },
                { category: 'vehicle', value: 40000, loan: { remainingBalance: 20000 } }
            ]
        });
        expect(profile.totalEstate).toBe(270000);
    });

    test('graveyard hides reincarnateAncestor button when in prison', () => {
        state.verifiedPurchases = ['time_machine'];
        state.gameState = {
            user: {
                username: 'Inmate',
                age: 35,
                inPrison: true,
                pastLives: [{ id: 'a1', name: 'Old Hero', ageAtDeath: 80, causeOfDeath: 'Old Age', finalNetWorth: 100000, generation: 1 }]
            }
        };
        renderGraveyardModal();
        expect(document.getElementById('modal-content').innerHTML).not.toContain('data-action="reincarnateAncestor"');
        expect(document.getElementById('modal-content').innerHTML).toContain('Unavailable while in prison');

        showAncestorEulogy('a1');
        expect(document.getElementById('modal-content').innerHTML).not.toContain('data-action="reincarnateAncestor"');
    });

    test('checkNavigationLock blocks outside actions when pendingTenantEvents is non-empty', () => {
        const gs = {
            user: { lifeStatus: 'Adult' },
            pendingTenantEvents: [{ eventType: 'overdue', propertyId: 'p1' }]
        };
        expect(checkNavigationLock(gs, 'renderAssets')).toEqual({ allowed: false, reason: 'pendingTenantEvent' });
        expect(checkNavigationLock(gs, 'forgiveTenantRent')).toEqual({ allowed: true });
    });

    test('renderLifeDashboard routes pendingTrial state to arrest/court flow instead of normal dashboard', async () => {
        state.gameState = {
            user: {
                username: 'Arrested',
                age: 28,
                health: 90,
                happiness: 50,
                money: 1000,
                lifeStatus: 'Adult',
                pendingTrial: { crime: { name: 'Shoplifting' }, stage: 'arraignment', evidenceRating: 60 }
            },
            lifeLog: []
        };
        renderLifeDashboard();
        await new Promise(r => setTimeout(r, 80));
        expect(document.getElementById('game-container').innerHTML).not.toContain('life-history-card');
    });

    test('actionRouter shows toast instead of silently re-rendering behind open modal for blocked prison action', () => {
        state.gameState = {
            user: { username: 'Inmate', age: 30, inPrison: true, lifeStatus: 'Adult' },
            lifeLog: []
        };
        UI.showModal('Open Modal', '<button id="blocked-btn" data-action="renderAssets">Assets</button>');
        document.getElementById('blocked-btn').dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const toast = document.getElementById('action-error-toast');
        expect(toast).not.toBeNull();
        expect(toast.textContent).toContain('not available while in prison');
    });
});
