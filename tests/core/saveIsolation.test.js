import { jest } from '@jest/globals';
import { state, clearGameState } from '../../public/src/core/state.js';
import { initGame, saveGame, flushPendingSave, updateGameInfo, routeHandlers } from '../../public/src/core/main.js';
import { saveToSlot, getSlotsStore } from '../../public/src/core/saveSlotManager.js';
import { checkNavigationLock } from '../../public/src/core/navigationLocks.js';
import { submitCharacter } from '../../public/src/features/player/charCreationScreen.js';
import { UI } from '../../public/src/ui/ui.js';
import { Utils } from '../../public/src/ui/utils.js';

const owner = 'account-1';
const originalFetch = global.fetch;
const life = (username, age, dead = false) => ({
    user: { username, age, health: 90, lifeStatus: dead ? 'Deceased' : 'Adult', isDead: dead }
});
const account = (revision = 'rev1', age = 35, dead = false) => ({
    auth0_id: owner,
    game_data: {
        _saveRevision: revision,
        activeSlotId: 'slot_2',
        purchases: ['time_machine'],
        accountAchievements: { founder: { unlocked: true } },
        slots: {
            slot_1: { lastSaved: 100, name: 'Other', data: life('Other', 23) },
            slot_2: { lastSaved: 100, name: 'Cloud', data: life('Cloud', age, dead) }
        }
    }
});
const ok = data => ({ ok: true, status: 200, json: async () => data });
const writes = () => global.fetch.mock.calls.filter(([url]) => url === '/api/saveGame')
    .map(([, req]) => JSON.parse(req.body));

beforeEach(() => {
    clearGameState();
    localStorage.clear();
    document.body.innerHTML = '<div id="game-container"></div><div id="avatar-container"></div>';
    state.auth0Client = {
        isAuthenticated: async () => true,
        getUser: async () => ({ sub: owner }),
        getIdTokenClaims: async () => ({ __raw: 'test', exp: Date.now() })
    };
    global.fetch = jest.fn(async url => {
        if (url.startsWith('/api/load')) return ok(account());
        if (url === '/api/saveGame') return ok({ revision: 'rev2' });
        return ok({ purchases: [] });
    });
    jest.spyOn(UI, 'showConfirm').mockImplementation(() => {});
    jest.spyOn(UI, 'showModal').mockImplementation(() => {});
});

afterEach(() => {
    clearGameState();
    global.fetch = originalFetch;
    jest.restoreAllMocks();
});

test('death screen can load a sibling slot and starting over replaces only the active one', async () => {
    await updateGameInfo(account('rev1', 65, true));
    expect(document.querySelector('[data-action="openSaveSlotManager"]')).toBeTruthy();
    for (const action of ['openSaveSlotManager', 'loadSaveSlot']) {
        expect(checkNavigationLock(state.gameState, action).allowed).toBe(true);
    }
    await routeHandlers.resetGame();
    expect(getSlotsStore().slots.slot_2.data.user.isDead).toBe(true);
    document.querySelector('#inp-name').value = 'Fresh Start';
    await submitCharacter();
    const last = writes().at(-1);
    expect(last.game_data.activeSlotId).toBe('slot_2');
    expect(last.game_data.slots.slot_1.data.user.username).toBe('Other');
    expect(last.game_data.slots.slot_2.data.user.username).toBe('Fresh Start');
    expect(last.game_data.accountAchievements.founder.unlocked).toBe(true);
    expect(state.verifiedPurchases).toContain('time_machine');
    expect(writes().every(write => write.game_data.slots.slot_1)).toBe(true);
});

test.each([false, true])('unowned guest cannot save after a failed cloud load (deceased = %s)', async dead => {
    state.gameState = life('Guest', 60, dead);
    saveToSlot();
    global.fetch.mockResolvedValue({ ok: false, status: 401 });
    jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    await initGame();
    await flushPendingSave();
    expect(state.gameState).toBeNull();
    expect(Utils.guestStorage.loadGame().user.username).toBe('Guest');
    expect(writes()).toEqual([]);
});

test('deceased guest in slots alone requires an explicit choice even if newer than the cloud', async () => {
    state.gameState = life('Guest', 60, true);
    saveToSlot('slot_2');
    Utils.guestStorage.clearSave();
    localStorage.removeItem('life_game_save');
    await initGame();
    expect(UI.showConfirm.mock.calls[0][0]).toBe('Save Conflict Detected');
    await flushPendingSave();
    expect(writes()).toEqual([]);
    await UI.showConfirm.mock.calls[0][5]();
    expect(state.gameState.user.username).toBe('Cloud');
    expect(writes()).toEqual([]);
});

test('a failed guest replacement retains the guest for recovery', async () => {
    state.gameState = life('Guest', 25);
    saveToSlot();
    await initGame();
    global.fetch.mockResolvedValue({ ok: false, status: 503 });
    await UI.showConfirm.mock.calls[0][3]();
    expect(writes()[0].baseRevision).toBe('rev1');
    expect(Utils.guestStorage.loadGame().user.username).toBe('Guest');
    global.fetch.mockResolvedValueOnce(ok({ revision: 'rev2' }));
    expect(await saveGame(true)).toBe(true);
    expect(Utils.guestStorage.loadGame()).toBeNull();
});

test('a guest can go back to the old life during creation without losing any slots', async () => {
    state.auth0Client = null;
    state.gameState = life('Other', 19);
    saveToSlot('slot_1');
    state.gameState = life('Original', 36, true);
    saveToSlot('slot_2');
    await routeHandlers.resetGame();
    const back = document.querySelector('[data-action="loadSaveSlot"]');
    expect(back.dataset.args).toBe('slot_2');
    await routeHandlers.loadSaveSlot(back.dataset.args);
    expect(state.gameState.user.username).toBe('Original');
    expect(state.gameState.user.isDead).toBe(true);
    await routeHandlers.loadSaveSlot('slot_1');
    expect(state.gameState.user.username).toBe('Other');
    expect(writes()).toHaveLength(0);
});

test('an owned offline cache stays playable but cannot overwrite a changed cloud save on reconnect', async () => {
    await updateGameInfo(account());
    clearGameState();
    global.fetch.mockResolvedValue({ ok: false, status: 401 });
    await initGame();
    state.gameState.user.age = 75;
    expect(await saveGame(true)).toBe(false);
    expect(getSlotsStore().slots.slot_2.data.user.age).toBe(75);
    await updateGameInfo(account('rev2', 12));
    expect(state.gameState.user.age).toBe(12);
    expect(writes()).toEqual([]);
});

test('a stale tab closing after a newer local write cannot replace either copy', async () => {
    await updateGameInfo(account());
    const staleTab = { saveSession: state.saveSession, gameState: state.gameState };
    await updateGameInfo(account());
    state.gameState.user.age = 45;
    expect(await saveGame(true)).toBe(true);
    Object.assign(state, staleTab);
    expect(await flushPendingSave()).toBe(false);
    expect(getSlotsStore().slots.slot_2.data.user.age).toBe(45);
    expect(writes()).toHaveLength(1);
    expect(UI.showConfirm.mock.calls[0][0]).toBe('Save Conflict');
});

test('a queued write waits for the preceding server revision and a 409 stops all later flushes', async () => {
    await updateGameInfo(account());
    let release;
    const started = new Promise(resolve => {
        global.fetch.mockImplementationOnce(() => new Promise(done => { release = done; resolve(); }));
    });
    const first = saveGame(true);
    await started;
    state.gameState.user.age++;
    const second = saveGame(true);
    global.fetch.mockResolvedValueOnce({ ok: false, status: 409 });
    release(ok({ revision: 'rev-next' }));
    expect(await Promise.all([first, second])).toEqual([true, false]);
    expect(await flushPendingSave()).toBe(false);
    expect(writes().map(write => write.baseRevision)).toEqual(['rev1', 'rev-next']);
    expect(UI.showConfirm).toHaveBeenCalledTimes(1);
    await updateGameInfo(account('rev-remote', 19));
    expect(state.gameState.user.age).toBe(19);
});

test.each([[404, null], [200, 'legacy']])('first write distinguishes a missing row from an existing unversioned save (%s)', async (status, expected) => {
    const legacy = account();
    delete legacy.game_data._saveRevision;
    global.fetch.mockResolvedValueOnce(status === 404 ? { status } : ok(legacy));
    await initGame();
    if (status === 404) state.gameState = life('New', 0);
    await saveGame(true);
    expect(writes()[0].baseRevision).toBe(expected);
});

test('a new slot is created only on submit, and Back restores the previous slot', async () => {
    await updateGameInfo(account());
    routeHandlers.startNewSlotLife();
    await window.renderCharCreation();
    const back = document.querySelector('[data-action="loadSaveSlot"]');
    expect(back.dataset.args).toBe('slot_2');
    expect(getSlotsStore().activeSlotId).toBe('slot_2');
    await routeHandlers.loadSaveSlot(back.dataset.args);
    expect(state.pendingNewSlotId).toBeNull();
    expect(state.gameState.user.username).toBe('Cloud');
    routeHandlers.startNewSlotLife();
    await window.renderCharCreation();
    document.querySelector('#inp-name').value = 'New Player';
    await submitCharacter();
    const store = getSlotsStore();
    expect(Object.keys(store.slots)).toHaveLength(3);
    expect(store.slots.slot_2.data.user.username).toBe('Cloud');
    expect(store.slots[store.activeSlotId].data.user.username).toBe('New Player');
    expect(writes().at(-1).game_data.activeSlotId).toBe(store.activeSlotId);
});

test('a stale tab cannot start over, change slots, or delete a newer cache on logout', async () => {
    const { logout } = await import('../../public/src/auth/auth.js');
    await updateGameInfo(account());
    const staleTab = { saveSession: state.saveSession, gameState: state.gameState };
    await updateGameInfo(account());
    state.gameState.user.age = 65;
    await saveGame(true);
    Object.assign(state, staleTab);
    await routeHandlers.resetGame();
    await routeHandlers.loadSaveSlot('slot_1');
    expect(state.gameState.user.age).toBe(35);
    expect(state.saveSession.status).toBe('conflict');
    state.auth0Client.logout = jest.fn();
    await logout();
    expect(JSON.parse(localStorage.getItem('life_game_slots')).slots.slot_2.data.user.age).toBe(65);
});

test('a rejected large save warns once, keeps all lives and can retry against the same revision', async () => {
    await updateGameInfo(account());
    const toast = jest.spyOn(UI, 'showToast').mockImplementation(() => {});
    global.fetch.mockResolvedValue({ ok: false, status: 413 });
    state.gameState.user.age = 49;
    expect(await saveGame(true)).toBe(false);
    expect(await saveGame(true)).toBe(false);
    expect(toast).toHaveBeenCalledTimes(1);
    expect(state.saveSession.sizeWarning).toMatch(/too large/);
    expect(getSlotsStore().slots.slot_2.data.user.age).toBe(49);
    expect(getSlotsStore().slots.slot_1.data.user.username).toBe('Other');
    global.fetch.mockResolvedValueOnce(ok({ revision: 'rev2' }));
    expect(await saveGame(true)).toBe(true);
    expect(writes().at(-1).baseRevision).toBe('rev1');
    expect(state.saveSession.sizeWarning).toBeUndefined();
});

test('a successful guest migration cannot remove a different guest saved while the request was pending', async () => {
    state.gameState = life('Guest', 25);
    saveToSlot();
    await initGame();
    global.fetch.mockImplementationOnce(async () => {
        localStorage.setItem(Utils.guestStorage.SAVE_KEY, JSON.stringify(life('Later', 11)));
        return ok({ revision: 'rev2' });
    });
    await UI.showConfirm.mock.calls[0][3]();
    expect(Utils.guestStorage.loadGame().user.username).toBe('Later');
});

test('offline cloud status and backup controls stay available on the death screen', async () => {
    await updateGameInfo(account('rev1', 85, true));
    state.saveSession.status = 'offline';
    const modal = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    await routeHandlers.openSaveSlotManager();
    const html = modal.mock.calls.at(-1)[0].content;
    expect(html).toContain('Cloud sync is paused');
    for (const action of ['exportSaveJson', 'triggerManualSave']) {
        expect(checkNavigationLock(state.gameState, action).allowed).toBe(true);
        expect(html).toContain('data-action="' + action + '"');
    }
    expect(writes()).toEqual([]);
});

test('without browser compression a large life stays local and the player gets backup instructions', async () => {
    const toast = jest.spyOn(UI, 'showToast').mockImplementation(() => {});
    await updateGameInfo(account());
    state.gameState.lifeLog = [{ age: 35, events: [{ msg: '🏠'.repeat(140000) }] }];
    expect(await saveGame(true)).toBe(false);
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ text: expect.stringContaining('Export a backup') }));
    expect(writes()).toHaveLength(0);
    expect(getSlotsStore().slots.slot_2.data.lifeLog[0].events[0].msg).toHaveLength(280000);
    expect(state.saveSession.revision).toBe('rev1');
});
