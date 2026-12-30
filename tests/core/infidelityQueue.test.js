import { jest } from '@jest/globals';
import { state, clearGameState } from '../../public/src/core/state.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { EventManager, LIFE_EVENTS } from '../../public/src/core/eventManager.js';
import { INFIDELITY_EVENT, queueDiscovery } from '../../public/src/core/logic/infidelityLogic.js';
import { checkNavigationLock } from '../../public/src/core/navigationLocks.js';
import { getSlotsStore, migrateState } from '../../public/src/core/saveSlotManager.js';
import { ageUp, renderLifeDashboard } from '../../public/src/features/player/mainScreen.js';
import { UI } from '../../public/src/ui/ui.js';
import { finishLifeEvent, selectLifeEventChoice } from '../../public/src/features/life/lifeEventModal.js';
import {
    handleCheatingConfrontationChoice as answer, handleEndAffair, renderSteamyHookupModal,
    confirmHookupChoice
} from '../../public/src/features/relationships/intimacyInfidelityModals.js';
import { donateBody, respondNewTeacher } from '../../public/src/features/relationships/funeralScreen.js';
import { demandTenantRentPayment, forgiveTenantDamage } from '../../public/src/features/assets/assetsLandlordModals.js';

const title = () => document.getElementById('modal-title').textContent;
const saved = () => getSlotsStore({ includeCurrent: false }).slots.slot_1.data;
const discovery = { partnerId: 0, affairName: 'Jo <Lee>' };
const regularEvent = () => ({ eventId: 'get_ahead_financially', npcId: null });
let user, partner, affair;

beforeEach(() => {
    clearGameState();
    localStorage.clear();
    document.body.innerHTML = `
        <div id="game-container"></div><div id="avatar-container"></div>
        <div id="modal-overlay" class="hidden"><div role="dialog" tabindex="-1">
            <h2 id="modal-title"></h2><button id="modal-close-btn"></button>
            <div id="modal-content"></div><div id="modal-actions"></div>
        </div></div>`;
    partner = { id: 0, name: 'Taylor', age: 32, type: 'Wife', category: 'spouse', status: 95, gender: 'female' };
    affair = { id: 'a', name: 'Jo <Lee>', age: 31, type: 'Secret Affair', category: 'friend', status: 75, gender: 'female' };
    user = {
        username: 'Sam', age: 32, gender: 'male', country: 'United States', city: 'Chicago',
        health: 100, happiness: 90, looks: 70, smarts: 80, money: 100000, purchases: [],
        assets: [], relationships: [partner, affair], marriedAtAge: 28
    };
    state.gameState = {
        _slotId: 'slot_1', user, snapshots: [], lifeLog: [{ age: 32, events: [] }], pendingEvents: []
    };
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
});

afterEach(() => {
    UI.closeAllModals();
    jest.restoreAllMocks();
    clearGameState();
});

test('the annual snapshot and reload keep both choices with a single discovery penalty and gift charge', async () => {
    jest.spyOn(GameLogic, 'checkAgeUpInfidelityDiscovery').mockReturnValue(discovery);
    jest.spyOn(EventManager, 'evaluateAgeUpEvents').mockImplementation((u, game) => game.pendingEvents.push(regularEvent()));
    await ageUp();
    expect(title()).toBe('Get Ahead Financially');
    const game = state.gameState;
    expect(game.pendingEvents.map(e => e.eventId)).toEqual(['get_ahead_financially', INFIDELITY_EVENT]);
    expect(checkNavigationLock(game, 'handleCheatingConfrontationChoice').allowed).toBe(false);
    answer('gift');
    await ageUp();
    expect(user.age).toBe(33);
    expect(partner.status).toBe(30);
    expect(game.snapshots[0].data.pendingEvents[1]).toMatchObject({ npcId: '0', affairName: discovery.affairName });
    expect(game.snapshots[0].data.user.happiness).toBe(user.happiness);
    selectLifeEventChoice('get_ahead_financially', 'keep', null);
    expect(title()).toBe('Event Outcome');
    expect(saved().pendingEvents.map(e => e.eventId)).toEqual([INFIDELITY_EVENT]);
    await finishLifeEvent();
    expect(title()).toBe('Cheating Discovered!');
    const { happiness, money } = user;
    const { cashDelta, netWorthDelta, statDeltas } = game.lifeLog.find(entry => entry.age === user.age).summary;
    UI.closeAllModals();
    state.gameState = saved();
    await renderLifeDashboard();
    await renderLifeDashboard();
    expect(title()).toBe('Cheating Discovered!');
    expect(document.getElementById('modal-content').textContent).toContain('Jo <Lee>');
    expect(document.getElementById('modal-content').querySelector('lee')).toBeNull();
    expect(state.gameState.user.happiness).toBe(happiness);
    expect(state.gameState.user.relationships[0].status).toBe(30);
    expect(checkNavigationLock(state.gameState, 'ageUp').allowed).toBe(false);
    expect(checkNavigationLock(state.gameState, 'handleCheatingConfrontationChoice').allowed).toBe(true);
    const gift = document.querySelector('[data-action="handleCheatingConfrontationChoice"][data-args*="gift"]');
    gift.click();
    gift.click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(title()).toContain('Gift Accepted');
    expect(saved().user.money).toBe(money - 5000);
    expect(saved().user.happiness).toBe(happiness - 10);
    expect(saved().lifeLog.find(entry => entry.age === user.age).summary).toMatchObject({
        cashDelta: cashDelta - 5000,
        netWorthDelta: netWorthDelta - 5000,
        statDeltas: { happiness: statDeltas.happiness - 10 }
    });
    expect(saved().user.relationships[0].status).toBe(45);
    expect(saved().pendingEvents).toEqual([]);
    document.getElementById('modal-btn').click();
    expect(UI.isModalOpen()).toBe(false);
});

test('a child with ID zero waits for the queued university decision across a reload', async () => {
    const child = { id: 0, name: 'Max', type: 'Son', category: 'child', age: 17, status: 90,
        occupation: 'High School Student', occupationType: 'school', health: 100 };
    user.relationships = [child];
    user.age = 42;
    await ageUp();
    expect(title()).toBe('University Major Consultation');
    expect(child.occupation).toBe('High School Graduate');
    expect(child.proposedMajor).toBeTruthy();
    expect(saved().snapshots[0].data.user.relationships[0].proposedMajor).toBe(child.proposedMajor);
    Math.random.mockReturnValue(0.25);
    UI.closeAllModals();
    state.gameState = saved();
    await renderLifeDashboard();
    expect(title()).toBe('University Major Consultation');
    expect(state.gameState.user.relationships[0].proposedMajor).toBe(child.proposedMajor);
    selectLifeEventChoice('child_major_approval', 'approve_dream', '0');
    expect(saved().user.relationships[0].majorConsulted).toBe(true);
    expect(saved().user.relationships[0].occupation).toMatch(/^University Student/);
});

test('a funeral payout and teacher replacement survive a reload before confrontation', async () => {
    const game = state.gameState;
    game.pendingFunerals = [{ id: 'f', name: 'Chris', type: 'Father', category: 'family', age: 70 }];
    game.pendingTeacherReplacements = [{ deceasedTeacherName: 'Carter' }];
    const inheritance = jest.spyOn(GameLogic, 'calculateInheritance').mockReturnValue(25000);
    queueDiscovery(game, discovery);
    await renderLifeDashboard();
    expect(checkNavigationLock(game, 'respondNewTeacher').allowed).toBe(false);
    expect(checkNavigationLock(game, 'handleCheatingConfrontationChoice').allowed).toBe(false);
    state.gameState = saved();
    await renderLifeDashboard();
    expect(inheritance).toHaveBeenCalledTimes(1);
    await donateBody();
    expect(saved().user.money).toBe(125000);
    expect(saved().pendingFunerals).toEqual([]);
    expect(saved().pendingTeacherReplacements[0].newTeacher.name).toBeTruthy();
    expect(checkNavigationLock(state.gameState, 'handleCheatingConfrontationChoice').allowed).toBe(false);
    await respondNewTeacher('hello');
    expect(title()).toBe('Cheating Discovered!');
    answer('walk_away');
    expect(saved().pendingEvents).toEqual([]);
    expect(saved().user.relationships[0].category).toBe('ex');
    expect(GameLogic.getPartner(saved().user)).toBeNull();
    expect(GameLogic.calculateEstateDistribution(saved().user).spouse).toBeNull();
});

test('tenant decisions cannot skip, duplicate or change the scheduled payment', async () => {
    const game = state.gameState;
    user.assets.push({ id: 'p', category: 'property', name: 'Flat', value: 80000, condition: 90,
        isRented: true, tenant: { id: 't', name: 'Max', monthlyRent: 800 } });
    const base = { propertyId: 'p', tenantId: 't', tenantName: 'Max', propertyName: 'Flat' };
    game.pendingTenantEvents = [{ ...base, eventType: 'overdue', missedAmount: 1600 },
        { ...base, eventType: 'damage', repairCost: 500 }];
    queueDiscovery(game, discovery);
    await renderLifeDashboard();
    expect(title()).toContain('Tenant Overdue');
    expect(checkNavigationLock(game, 'handleCheatingConfrontationChoice').allowed).toBe(false);
    demandTenantRentPayment('p', 'old tenant', 99999);
    forgiveTenantDamage('p', 't');
    expect(game.pendingTenantEvents).toHaveLength(2);
    demandTenantRentPayment('p', 't', 99999);
    demandTenantRentPayment('p', 't', 99999);
    expect(user.money).toBe(101600);
    expect(game.pendingTenantEvents).toHaveLength(1);
    document.getElementById('modal-btn').click();
    expect(title()).toContain('Tenant Damage');
    forgiveTenantDamage('p', 't');
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(title()).toBe('Cheating Discovered!');
    expect(user.assets[0].condition).toBe(80);
});

test.each([{ category: 'ex' }, { isAlive: false }, { health: 0 }, { deathAge: 31 }])(
    'stale partner %j is skipped without penalizing a replacement', async patch => {
        const game = state.gameState;
        queueDiscovery(game, discovery);
        Object.assign(partner, patch);
        const replacement = { id: 'new', name: 'Robin', category: 'partner', status: 90, age: 30 };
        user.relationships.push(replacement);
        game.pendingEvents.push(regularEvent());
        await renderLifeDashboard();
        expect(title()).toBe('Get Ahead Financially');
        expect(game.pendingEvents).toEqual([regularEvent()]);
        answer('gift');
        expect(replacement.status).toBe(90);
        expect(user.money).toBe(100000);
    }
);

test('an invalid or unaffordable choice leaves the original decision open', async () => {
    user.money = 4999;
    queueDiscovery(state.gameState, discovery);
    await renderLifeDashboard();
    answer('invalid');
    answer('gift');
    expect(user.money).toBe(4999);
    expect(user.happiness).toBe(70);
    expect(state.gameState.pendingEvents).toHaveLength(1);
    answer('walk_away');
    answer('walk_away');
    expect(user.happiness).toBe(45);
    expect(user.marriedAtAge).toBeUndefined();
    expect(state.gameState.pendingEvents).toHaveLength(0);
});

test('a discovery excludes a romantic getaway while leaving other annual stories eligible', () => {
    const game = state.gameState;
    jest.spyOn(Math, 'random').mockReturnValue(0);
    Object.assign(user, { jobTitle: 'Teacher', studentLoans: 2000 });
    expect(LIFE_EVENTS.spouse_surprise_getaway.condition(user)).toBe(true);
    EventManager.evaluateAgeUpEvents(user, game, { infidelityDiscovered: true });
    expect(game.pendingEvents).toHaveLength(1);
    expect(LIFE_EVENTS[game.pendingEvents[0].eventId].category).not.toBe('romance');
    game.pendingEvents = [];
    user.jobTitle = null;
    EventManager.evaluateAgeUpEvents(user, game);
    expect(game.pendingEvents[0].eventId).toBe('spouse_surprise_getaway');
});

test('an ended affair can be discovered once in the same year with a legacy partner', () => {
    partner.category = 'friend';
    user.hadUnfaithfulHookupThisYear = true;
    handleEndAffair(affair.id);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    expect(GameLogic.checkAgeUpInfidelityDiscovery(user)).toMatchObject({ partnerId: 0, affairName: 'someone else' });
    expect(GameLogic.checkAgeUpInfidelityDiscovery(user)).toBeNull();
    expect(GameLogic.getAvailableInteractions(affair, user).map(i => i.key)).not.toContain('ask_out');
});

test('an old hookup modal cannot affect another life with the same NPC IDs', () => {
    renderSteamyHookupModal(affair);
    state.gameState = migrateState(state.gameState);
    confirmHookupChoice('no_protection');
    expect(state.gameState.user.relationships[1].status).toBe(75);
    expect(state.gameState.user.hadUnfaithfulHookupThisYear).toBe(false);
});
