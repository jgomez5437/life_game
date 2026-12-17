import { jest } from '@jest/globals';
import { initPrisonState, processPrisonAgeUp } from '../../../public/src/core/logic/prisonSimulationLogic.js';
import { candidate, employee } from '../../../public/src/core/clubPeople.js';
import { progressNPCOccupation } from '../../../public/src/core/logic/npcOccupationLogic.js';
import { state } from '../../../public/src/core/state.js';
import { migrateState } from '../../../public/src/core/stateMigration.js';
import { checkClubMembership, changeStaff, finishStaffYear } from '../../../public/src/core/clubMembership.js';
import { roles, payroll, spaLimit, gymLimit, savingsRate } from '../../../public/src/core/clubBenefits.js';
import { calculateFinancialBreakdown, calculateNetWorth } from '../../../public/src/core/logic/cashflowTaxLogic.js';
import { calculateAnnualTaxBreakdown } from '../../../public/src/core/logic/taxEngineLogic.js';
import { processInvestmentsAgeUp } from '../../../public/src/core/logic/investmentsLogic.js';
import { processAnnualDiseases } from '../../../public/src/core/logic/diseasesLogic.js';
import { calculateTripOutcome } from '../../../public/src/core/logic/casinoLotteryLogic.js';
import { purchase, quote, retreats } from '../../../public/src/features/more/clubOffers.js';
import { clubIcon } from '../../../public/src/ui/clubIcons.js';

function life(money = 50000000) {
    state.gameState = migrateState({ user: { age: 30, money, health: 70, happiness: 50, looks: 50, city: 'Miami' } });
    return state.gameState;
}

test.each([
    [1, 2500000], [2, 10000000], [3, 50000000],
    [4, 250000000], [5, 1000000000], [6, 10000000000]
])('tier %i is cosmetic and keeps staff, prices and visit limits identical', (rank, threshold) => {
    const game = life(threshold - 1);
    const { user } = game;
    expect(user.clubTier).toBe(rank - 1);
    user.money++;
    checkClubMembership(game);
    expect(user.clubTier).toBe(Math.max(1, rank - 1));
    user.age++;
    checkClubMembership(game, { birthday: true });
    expect(user.clubTier).toBe(rank);
    expect(spaLimit(user)).toBe(2);
    expect(quote(user, retreats[0]).price).toBe(15000);
    expect(purchase(user, 301)).toBe(true);
    for (const role of roles) {
        expect(changeStaff(user, role.id, true)).toBe(true);
        expect(changeStaff(user, role.id, true)).toBe(false);
    }
    expect(user.money).toBe(threshold - 15000 - 1190000);
    const restored = migrateState(game);
    expect(restored.user.clubTier).toBe(rank);
    expect(payroll(restored.user)).toBe(1190000);
    expect(restored.lifeLog[0].events.length).toBe(game.lifeLog[0].events.length);
    restored.user.money = 0;
    restored.user.age++;
    checkClubMembership(restored, { birthday: true });
    expect(restored.user.clubTier).toBe(1);
    expect(restored.user.clubMember).toBe(true);
    expect(restored.user.clubStaff).toEqual(roles.map(role => role.id));
});

test('annual reviews can move several ranks in either direction without staff', () => {
    const game = life(1e10);
    game.user.money = 10000000;
    expect(migrateState(game).user.clubTier).toBe(6);
    game.user.age++;
    checkClubMembership(game, { birthday: true });
    expect(game.user.clubTier).toBe(2);
    game.user.money = 1000000000;
    checkClubMembership(game);
    expect(game.user.clubTier).toBe(2);
    game.user.age++;
    checkClubMembership(game, { birthday: true });
    expect(game.user.clubTier).toBe(5);
});

test('legacy membership grants Gold and invalid contracts are discarded', () => {
    const { user } = migrateState({ user: { age: 25, money: 5, clubMember: true, clubStaff: ['chef', 'chef', 'advisor', 'missing'] } });
    expect(user.clubTier).toBe(1);
    expect(user.clubStaff).toEqual(['chef', 'advisor']);
    expect(changeStaff(user, 'trainer', true)).toBe(false);
    user.money = 250000;
    expect(changeStaff(user, 'guard', true)).toBe(true);
    expect(changeStaff(user, 'chef', true)).toBe(false);
    expect(changeStaff(user, 'chef', false)).toBe(true);
    user.age = 17;
    expect(changeStaff(user, 'chef', true)).toBe(false);
    expect(user.money).toBe(70000);
});

test('prepaid staff earn the last year of benefits and renew once in hiring order', () => {
    const game = life();
    const { user } = game;
    for (const role of roles) expect(changeStaff(user, role.id, true)).toBe(true);
    expect(payroll(user)).toBe(1190000);
    const { cashflow } = calculateFinancialBreakdown(user);
    expect(cashflow.expenseItems.find(row => row.id === 'club_staff')).toMatchObject({ annual: 1190000, monthly: 99167 });
    user.money = 220000;
    user.age++;
    finishStaffYear(game);
    expect(user).toMatchObject({ health: 100, happiness: 55, looks: 73, money: 0, clubStaff: ['chef', 'stylist'] });
    const restored = migrateState(game);
    finishStaffYear(restored);
    expect(restored.user.happiness).toBe(55);
    expect(restored.user.clubStaff).toEqual(['chef', 'stylist']);
    expect(game.lifeLog[0].events.some(event => event.msg.includes('Bodyguard left'))).toBe(true);
});

test('assistant grants extra visits without resetting usage on dismissal or reload', () => {
    const game = life(1e10);
    const { user } = game;
    changeStaff(user, 'assistant', true);
    expect(gymLimit(user)).toBe(6);
    for (let i = 0; i < 3; i++) expect(purchase(user, 301)).toBe(true);
    expect(purchase(user, 301)).toBe(false);
    changeStaff(user, 'assistant', false);
    expect(gymLimit(user)).toBe(4);
    const restored = migrateState(game).user;
    expect(restored.clubRetreats).toBe(3);
    expect(purchase(restored, 301)).toBe(false);
});

test('advisor affects interest, cash flow and tax together and pauses in prison', () => {
    const game = life();
    const { user } = game;
    changeStaff(user, 'advisor', true);
    user.investments = { savings: 100000 };
    expect(calculateAnnualTaxBreakdown(user).taxableIncome).toBe(5000);
    expect(calculateFinancialBreakdown(user).cashflow.incomeItems.some(row => row.annual === 5000)).toBe(true);
    processInvestmentsAgeUp(user);
    expect(user.investments.savings).toBe(105000);
    user.inPrison = true;
    const before = user.money;
    finishStaffYear(game);
    expect(user.money).toBe(before);
    expect(payroll(user)).toBe(0);
    expect(savingsRate(user)).toBe(0.035);
    user.inPrison = false;
    processInvestmentsAgeUp(user, { prisonYear: true });
    expect(user.investments.savings).toBe(108675);
    expect(payroll(user)).toBe(250000);
});

test('physician halves illness odds and bodyguards prevent only vacation attacks and theft', () => {
    const { user } = life();
    const rolls = { contractionRoll: 0.08, pickRoll: 0, durationRoll: 0 };
    expect(processAnnualDiseases({ ...user, diseases: [] }, rolls).contracted).toBeTruthy();
    changeStaff(user, 'physician', true);
    expect(processAnnualDiseases(user, rolls).contracted).toBeNull();
    for (const roll of [0.26, 0.51]) {
        expect(calculateTripOutcome(3, roll, true)).toMatchObject({ moneyChange: 0, healthChange: 15, happinessChange: 35 });
    }
    expect(calculateTripOutcome(3, 0.4, true)).toEqual(calculateTripOutcome(3, 0.4));
});

test('all staff and tier illustrations are distinct SVGs', () => {
    const images = [...roles.map(role => role.id), 'staff', ...[1,2,3,4,5,6].map(n => 'tier' + n)].map(clubIcon);
    expect(new Set(images).size).toBe(14);
    for (const svg of images) expect(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement.localName).toBe('svg');
});

test('staff keep their identity, appearance and friendship across birthdays, reloads and dismissal', () => {
    const game = life();
    const { user } = game;
    const preview = candidate(user, roles[0]);
    changeStaff(user, 'chef', true);
    const hired = employee(user, 'chef');
    expect(hired).toEqual(preview);
    hired.status = 85;
    hired.age++;
    expect(progressNPCOccupation(hired, user.age, user.city, () => 0)).toBeNull();
    const loaded = migrateState(game).user;
    expect(employee(loaded, 'chef')).toMatchObject({
        id: preview.id, name: preview.name, appearance: preview.appearance,
        occupation: 'Private Chef', income: 120000, status: 85, age: preview.age + 1
    });
    expect(changeStaff(loaded, 'chef', false)).toBe(true);
    expect(loaded.relationships.find(r => r.id === hired.id)).toMatchObject({ status: 85, income: 0 });
    expect(employee(loaded, 'chef')).toBeUndefined();
    expect(changeStaff(loaded, 'chef', true)).toBe(true);
    expect(employee(loaded, 'chef').id).not.toBe(hired.id);
    expect(loaded.relationships).toHaveLength(2);
});

test('old contracts gain one stable employee and removed people cannot be charged or resurrected', () => {
    const legacy = { user: { clubMember: true, age: 27, money: 400000, clubStaff: ['advisor'] } };
    const game = migrateState(legacy);
    expect(game.user.relationships).toEqual(migrateState(legacy).user.relationships);
    expect(migrateState(game).user.relationships).toHaveLength(1);
    game.user.relationships = [];
    finishStaffYear(game);
    expect(game.user.money).toBe(400000);
    expect(game.user.clubStaff).toEqual([]);
    expect(migrateState(game).user.relationships).toEqual([]);
});

test('the annual summary and membership use the same net worth as the financial screen', () => {
    const { user } = life(-1000);
    user.studentLoans = 25000;
    user.assets = [{ category: 'property', value: 3000000, mortgage: { remainingBalance: 500000 } }];
    user.investments = { savings: 25000, stocks: { ABC: { shares: 10 } }, stockMarket: [{ symbol: 'ABC', price: 100 }] };
    expect(calculateNetWorth(user)).toBe(2500000);
    expect(calculateFinancialBreakdown(user).netWorth.netWorth).toBe(calculateNetWorth(user));
    checkClubMembership(state.gameState);
    expect(user.clubTier).toBe(1);
});

test('a prison sentence pauses the contract without deleting the employee on a friendship drop', () => {
    const game = life();
    const { user } = game;
    changeStaff(user, 'chef', true);
    const original = employee(user, 'chef');
    initPrisonState(user, { sentenceYears: 3, crime: { id: 'pickpocket', category: 'petty' }, fine: 0 });
    const cash = user.money;
    // Keep mortality and random prison events out of this contract lifecycle test.
    const random = jest.spyOn(Math, 'random').mockReturnValue(0.95);
    try {
        let saved = game;
        for (let year = 1; year <= 3; year++) {
            saved.user.age++;
            const result = processPrisonAgeUp(saved.user);
            expect(result.released).toBe(year === 3);
            saved = migrateState(saved);
            const chef = employee(saved.user, 'chef');
            expect(chef?.id).toBe(original.id);
            expect(chef.status).toBe(Math.max(0, 25 - year * 20));
            if (!result.released) {
                finishStaffYear(saved);
                expect(saved.user.money).toBe(cash);
                expect(payroll(saved.user)).toBe(0);
            }
        }
        expect(payroll(saved.user)).toBe(120000);
        const afterRelease = saved.user.money;
        saved.user.age++;
        finishStaffYear(saved);
        expect(saved.user.money).toBe(afterRelease - 120000);
    } finally {
        random.mockRestore();
    }
});

test.each([{ deathAge: 42 }, { health: 0 }, { isAlive: false }])(
    'a deceased employee marked by %j is removed from payroll on restore', flags => {
        const game = life();
        changeStaff(game.user, 'advisor', true);
        Object.assign(employee(game.user, 'advisor'), flags);
        const restored = migrateState(game).user;
        expect(employee(restored, 'advisor')).toBeUndefined();
        expect(payroll(restored)).toBe(0);
        expect(savingsRate(restored)).toBe(0.035);
    }
);
