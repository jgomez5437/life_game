import { state, clearGameState } from '../../public/src/core/state.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { parseActionArgs, routeHandlers } from '../../public/src/core/actionRouter.js';
import { harvestLifeProfile } from '../../public/src/core/eulogyGenerator.js';
import { getSlotsStore, migrateState } from '../../public/src/core/saveSlotManager.js';
import { renderDeathScreen, continueAsChild } from '../../public/src/features/player/mainScreen.js';

function parent(relationships, fields = {}) {
    const user = {
        username: 'Morgan', age: 72, gender: 'female', city: 'Chicago', country: 'United States',
        lifeStatus: 'Deceased', deathCause: 'old age', money: 101, generation: 1,
        assets: [], relationships, ...fields
    };
    state.gameState = {
        _slotId: 'slot_2', user, assets: user.assets, snapshots: [{ age: 68 }],
        pendingTenantEvents: [{ propertyId: 7 }], lifeLog: []
    };
    return user;
}

function options(user) {
    renderDeathScreen(user, user.deathCause);
    return [...document.querySelectorAll('[data-action="continueAsChild"]')];
}

beforeEach(() => {
    clearGameState();
    localStorage.clear();
    document.body.innerHTML = '<div id="game-container"></div><div id="avatar-container"></div>';
});

afterEach(() => clearGameState());

test.each([
    { isDead: true }, { lifeStatus: 'Deceased' }, { isAlive: false },
    { deathCause: 'illness' }, { deathAge: 0 }, { health: 0 }, { stats: { health: 0 } }
])('death marker %j excludes an NPC from the estate, takeover, dependents and family', marker => {
    const user = parent([
        { id: 'dead', type: 'Son', age: 12, name: 'Alex', ...marker },
        { id: 'deadSpouse', category: 'spouse', type: 'Husband', name: 'Pat', ...marker },
        { id: 'live', type: 'Daughter', name: 'Sam', age: 18 }
    ]);
    expect(GameLogic.calculateChildMonthlyOutflow(user.relationships)).toBe(500);
    expect(harvestLifeProfile(user)).toMatchObject({ childrenCount: 1, hasSpouse: false });
    const buttons = options(user);
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toContain('Sam');
    continueAsChild(0, 1234567);
    expect(state.gameState.user).toMatchObject({ username: 'Sam', money: 101, relationships: [] });
});

test('odd dollars, a legacy spouse and category-only children carry through the router, snapshot and reload', async () => {
    const user = parent([
        { id: 's', type: 'Husband', name: 'Jo', age: 70, netWorth: 10 },
        { id: 'a', category: 'child', name: 'Robin', age: 31, health: 82, gender: 'female' },
        { id: 'b', type: 'Child', name: 'Lee', age: 29, netWorth: 100 },
        { id: 'g', type: 'Granddaughter', name: 'Lou', parentChildId: 'a', age: 5 },
        { id: 'x', category: 'ex', type: 'Husband', name: 'Ex', age: 70 }
    ], { assets: [{ category: 'property', value: 100, mortgage: { remainingBalance: 100 } }] });
    const buttons = options(user);
    expect(buttons).toHaveLength(2);
    expect(buttons[0].textContent).toContain('$26');
    expect(buttons[1].textContent).toContain('$25');
    const args = parseActionArgs(buttons[0].dataset.args);
    expect(args).toHaveLength(1);
    await routeHandlers.continueAsChild(...args);
    await routeHandlers.continueAsChild(...args);
    const game = state.gameState;
    expect(game._slotId).toBe('slot_2');
    expect(game.assets).toEqual([]);
    expect(game.pendingTenantEvents).toEqual([]);
    expect(game.snapshots).toHaveLength(1);
    const reloaded = getSlotsStore({ includeCurrent: false }).slots.slot_2.data;
    for (const current of [game, game.snapshots[0].data, reloaded]) {
        expect(current.user).toMatchObject({ username: 'Robin', age: 31, health: 82, money: 26, generation: 2, assets: [] });
        expect(current.user.pastLives[0]).toMatchObject({ finalNetWorth: 101, inheritedMoney: 26 });
        expect(current.user.relationships).toHaveLength(3);
        expect(current.user.relationships).toEqual(expect.arrayContaining([
            expect.objectContaining({ name: 'Jo', type: 'Father', netWorth: 60 }),
            expect.objectContaining({ name: 'Lee', netWorth: 125 }),
            expect.objectContaining({ name: 'Lou', type: 'Daughter', category: 'child' })
        ]));
    }
    expect(user.relationships[0].netWorth).toBe(10);
});

test('a stale selection never switches to another child, and the payout uses current balances', () => {
    const first = { type: 'Son', name: 'Alex', age: 30 };
    const second = { type: 'Daughter', name: 'Lee', age: 20 };
    const user = parent([first, second, { type: 'Mother', name: 'May', age: 90 }]);
    const buttons = options(user);
    first.isAlive = false;
    user.money = 250;
    continueAsChild(buttons[0].dataset.args);
    expect(state.gameState.user).toBe(user);
    continueAsChild(buttons[1].dataset.args);
    expect(state.gameState.user.money).toBe(250);
    expect(state.gameState.user.relationships).toMatchObject([{ type: 'Grandmother' }]);
});

test('an active life or an invalid heir selection leaves the timeline untouched', () => {
    const user = parent([{ type: 'Son', age: 8, name: 'Sam' }], { lifeStatus: 'Adult', deathCause: null });
    continueAsChild(0, 999999);
    expect(state.gameState.user).toBe(user);
    user.lifeStatus = 'Deceased';
    for (const choice of [undefined, null, -1, 0.5, 'length', 'constructor', 1]) {
        continueAsChild(choice);
        expect(state.gameState.user).toBe(user);
    }
    expect(localStorage.getItem('life_game_slots')).toBeNull();
});

test('a dollar is assigned once, and zero net worth does not imply debt or missing heirs', () => {
    const user = parent([{ type: 'Son', age: 3, name: 'Sam' }, { type: 'Daughter', age: 0, name: 'Lee' }], { money: 1 });
    expect(GameLogic.calculateEstateDistribution(user).childShares).toEqual([1, 0]);
    expect(options(user)).toHaveLength(2);
    expect(document.body.textContent).not.toContain('no heirs');
    user.money = 0;
    expect(options(user)).toHaveLength(2);
    expect(document.body.textContent).toContain('no money left');
    expect(GameLogic.calculateEstateDistribution(user).isInsolvent).toBe(false);
    continueAsChild(1, 1000);
    expect(state.gameState.user).toMatchObject({ age: 0, money: 0 });
});

test('ledger, estate, eulogy and heir use one valuation including legacy assets, shares and debt', () => {
    const user = parent([{ type: 'Son', name: 'Kai', age: 23 }], {
        money: -200, studentLoans: 100, hasBusiness: true, compCash: 5000, corporateDebt: { principal: 2000 },
        assets: [
            { category: 'property', value: 30000, mortgage: { remainingBalance: 24000 } },
            { category: 'vehicle', value: 6000, loan: { remainingBalance: 1000 } },
            { category: 'jewelry', value: 80 }, { value: 20 }
        ],
        investments: { savings: 1000, stocks: { ABC: { shares: 2 } },
            stockMarket: [null, { symbol: 'ABC', price: 100 }, { symbol: 'ABC', price: 100 }] }
    });
    expect(GameLogic.calculateFinancialBreakdown(user).netWorth.netWorth).toBe(15000);
    expect(GameLogic.calculateNetWorth(user)).toBe(15000);
    expect(harvestLifeProfile(user).totalEstate).toBe(15000);
    expect(GameLogic.calculateEstateDistribution(user).totalEstate).toBe(15000);
    continueAsChild(0, -1);
    expect(state.gameState.user.money).toBe(15000);
});

test.each([{ deathAge: 65 }, { isAlive: false }])('legacy death flags and zero-valued family IDs survive migration (%j)', marker => {
    state.gameState = migrateState({ user: {
        username: 'Pat', age: 65, money: 50, ...marker,
        relationships: [
            { id: 0, type: 'Son', name: 'Bo', age: 32 },
            { id: 1, type: 'Granddaughter', parentChildId: 0, name: 'Kai', age: 3 }
        ]
    } });
    expect(state.gameState.user.lifeStatus).toBe('Deceased');
    continueAsChild(0);
    expect(state.gameState.user.relationships[0]).toMatchObject({ name: 'Kai', category: 'child' });
});
