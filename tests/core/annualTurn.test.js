import { jest } from '@jest/globals';
import { state, clearGameState } from '../../public/src/core/state.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { getSlotsStore } from '../../public/src/core/saveSlotManager.js';
import { MODULE_REGISTRY, _resetLoaderForTesting } from '../../public/src/core/moduleLoader.js';
import { ageUp } from '../../public/src/features/player/mainScreen.js';

function player(fields = {}) {
    const user = {
        username: 'Jordan', gender: 'male', age: 30, health: 100, happiness: 90, smarts: 80, looks: 70,
        city: 'Chicago', country: 'United States', money: 100000, diet: 'junk',
        assets: [], relationships: [], purchases: [], ...fields
    };
    state.gameState = { _slotId: 'slot_1', user, lifeLog: [{ age: user.age, events: [] }], snapshots: [] };
    return user;
}

function loans() {
    return [
        { category: 'property', name: 'Home', value: 60000, condition: 85,
            mortgage: { remainingBalance: 1300, annualRate: 0, monthlyPayment: 100 } },
        { category: 'vehicle', name: 'Car', value: 10000, condition: 90,
            loan: { remainingBalance: 625, annualRate: 0, monthlyPayment: 50 } }
    ];
}

beforeEach(() => {
    clearGameState();
    localStorage.clear();
    document.body.innerHTML = '<div id="game-container"></div><div id="avatar-container"></div>';
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
});

afterEach(() => {
    jest.restoreAllMocks();
    _resetLoaderForTesting();
    clearGameState();
});

test('prison and release each collect a year of installments and save the same balances as the snapshot', async () => {
    const user = player({
        inPrison: true, prisonSentenceRemaining: 2, cellmate: { name: 'Joe' },
        jobTitle: 'Old job', jobSalary: 85000, assets: loans(), investments: { savings: 10000 }
    });
    await Promise.all([ageUp(), ageUp()]);
    expect(user.age).toBe(31);
    expect(user.money).toBe(98200);
    expect(user.investments.savings).toBe(10350);
    expect(user.assets[0].mortgage.remainingBalance).toBe(100);
    expect(user.assets[1].loan.remainingBalance).toBe(25);
    expect(user.assets[1].condition).toBe(90);
    expect(state.gameState.snapshots).toHaveLength(1);
    expect(getSlotsStore().slots.slot_1.data.user.money).toBe(98200);

    const forecast = GameLogic.calculateFinancialBreakdown(user).cashflow;
    expect(forecast.annualOutflow).toBe(125);
    expect(forecast.annualIncome).toBe(362);
    expect(user.assets[1].loan.remainingBalance).toBe(25);
    await ageUp();
    expect(user.inPrison).toBe(false);
    expect(user.money).toBe(98200 - 125 + 250);
    expect(user.investments.savings).toBe(10712);
    for (const saved of [user, state.gameState.snapshots[1].data.user, getSlotsStore().slots.slot_1.data.user]) {
        expect(saved.money).toBe(user.money);
        expect(saved.assets[0].mortgage).toBeNull();
        expect(saved.assets[1].loan).toBeNull();
    }
});

test('normal years collect each installment once even with concurrent age-up requests', async () => {
    const user = player({ assets: loans() });
    const investments = jest.spyOn(GameLogic, 'processInvestmentsAgeUp');
    await Promise.all([ageUp(), ageUp()]);
    expect(user.age).toBe(31);
    expect(user.assets[0].mortgage.remainingBalance).toBe(100);
    expect(user.assets[1].loan.remainingBalance).toBe(25);
    expect(user.assets[1].condition).toBeLessThan(90);
    expect(investments).toHaveBeenCalledTimes(1);
    expect(state.gameState.snapshots).toHaveLength(1);
});

test('a release birthday clears limits, offers and interaction flags without running the property market', async () => {
    const home = { category: 'property', condition: 90, listedThisYear: true, renovatedThisYear: true, activeOffer: {} };
    const user = player({
        inPrison: true, prisonSentenceRemaining: 1, assets: [home],
        relationships: [{ name: 'Jo', type: 'Friend', status: 90, age: 25, interactedThisYear: true }],
        schoolActions: 3, lotteryTicketsBoughtThisYear: 5, hasMetSomeoneThisYear: true, hasSpentTimeWithAll: true,
        athleteEndorsementThisYear: true, athleteGamesThisYear: 4, socialOutingsCountThisYear: 2,
        politicalCareer: { speakingToursThisYear: 2, postOfficeGigsThisYear: 1, actionsThisYear: 3 }
    });
    await ageUp();
    expect(user).toMatchObject({
        inPrison: false, schoolActions: 0, lotteryTicketsBoughtThisYear: 0, hasMetSomeoneThisYear: false,
        hasSpentTimeWithAll: false, athleteEndorsementThisYear: false, athleteGamesThisYear: 0,
        socialOutingsCountThisYear: 0, politicalCareer: { speakingToursThisYear: 0, postOfficeGigsThisYear: 0, actionsThisYear: 0 }
    });
    expect(user.relationships[0].interactedThisYear).toBe(false);
    expect(home).toMatchObject({ condition: 90, listedThisYear: false, renovatedThisYear: false });
    expect(home.activeOffer).toBeUndefined();
});

test('a lethal final year in solitary never awards gate money and aging cannot repeat the death', async () => {
    const user = player({ inPrison: true, prisonSentenceRemaining: 1, prisonStats: { solitaryTurns: 1 }, health: 9 });
    await ageUp();
    expect(user.isDead).toBe(true);
    expect(user.inPrison).toBe(true);
    expect(user.money).toBe(100000);
    const age = user.age;
    await ageUp();
    expect(user.age).toBe(age);
    expect(user.money).toBe(100000);
});

test.each([true, false])('previously deceased relatives do not age or trigger additional payouts (prison %s)', async inPrison => {
    const rel = { name: 'Sam', type: 'Father', age: 90, deathCause: 'old age', health: 0 };
    const user = player({ inPrison, prisonSentenceRemaining: 2, relationships: [rel] });
    await ageUp();
    expect(rel.age).toBe(90);
    expect(user.relationships).toContain(rel);
    expect(state.gameState.pendingFunerals || []).toHaveLength(0);
});

test('a business paused in Q3 resumes for two quarters, then pays a full year only on the next birthday', async () => {
    const user = player({
        inPrison: true, prisonSentenceRemaining: 1, hasBusiness: true, industry: 'tech_saas',
        companyYear: 1, companyQuarter: 3, lastBusinessAge: 30, quartersProcessedThisAge: 2,
        compCash: 10000000, ceoSalary: 10000, employees: 1, salaryOffer: 3000,
        businessHistory: [], businessReputation: 50, sellingPrice: 50, productionTarget: 0
    });
    await ageUp();
    expect(user.businessHistory).toHaveLength(0);
    expect(GameLogic.getRemainingQuartersForAge(user)).toBe(2);
    await ageUp();
    expect(user.businessHistory.map(q => [q.year, q.quarter])).toEqual([[1, 3], [1, 4]]);
    expect(user.lastAnnualTaxPaid).toBe(GameLogic.calculateProgressiveIncomeTax(60000, user.country).taxAmount);
    expect(user._ceoWagesPaidThisYear).toBeUndefined();
    await ageUp();
    expect(user.businessHistory.map(q => q.quarter)).toEqual([3, 4, 1, 2, 3, 4]);
    expect(user.lastAnnualTaxPaid).toBe(GameLogic.calculateProgressiveIncomeTax(120000, user.country).taxAmount);
});

test('switching slots while business code loads cancels the old birthday before any payment', async () => {
    const autoProcessBusinessQuarter = jest.fn();
    jest.spyOn(MODULE_REGISTRY, 'businessDashboard').mockResolvedValue({ autoProcessBusinessQuarter });
    const oldUser = player({ hasBusiness: true, assets: loans() });
    const turn = ageUp();
    const newUser = player({ age: 42 });
    await turn;
    expect(oldUser.age).toBe(30);
    expect(oldUser.assets[0].mortgage.remainingBalance).toBe(1300);
    expect(newUser.age).toBe(42);
    expect(autoProcessBusinessQuarter).not.toHaveBeenCalled();
    expect(state.gameState.snapshots).toHaveLength(0);
});

test.each([
    [false, false, 2500, 2400],
    [true, false, 2500, 2400],
    [true, false, 350, 350],
    [true, true, 2500, 0]
])('student debt follows eligibility and payoff caps (prison %s, enrolled %s, balance %i)', async (inPrison, isStudent, studentLoans, payment) => {
    const user = player({ inPrison, isStudent, studentLoans, prisonSentenceRemaining: 2 });
    const forecast = GameLogic.calculateFinancialBreakdown(user).cashflow;
    expect(forecast.expenseItems.find(item => item.id === 'student_loans').annual).toBe(payment);
    await ageUp();
    expect(user.studentLoans).toBe(studentLoans - payment);
    if (inPrison) expect(user.money).toBe(100000 - payment);
});

test('a manually closed fiscal year pays no extra quarters and taxes accumulated wages once', async () => {
    const user = player({
        hasBusiness: true, lastCompletedFiscalYearAge: 30, lastBusinessAge: 30, quartersProcessedThisAge: 4,
        companyYear: 2, companyQuarter: 1, businessHistory: [], compCash: 1000000,
        ceoSalary: 5000, _ceoWagesPaidThisYear: 60000
    });
    await ageUp();
    expect(user.compCash).toBe(1000000);
    expect(user.businessHistory).toHaveLength(0);
    expect(user.lastAnnualTaxPaid).toBe(GameLogic.calculateProgressiveIncomeTax(60000, user.country).taxAmount);
    expect(user._ceoWagesPaidThisYear).toBeUndefined();
});

test('a trial blocks a new birthday until resolved', async () => {
    const user = player({ pendingTrial: { crime: 'theft' }, assets: loans() });
    await ageUp();
    expect(user.age).toBe(30);
    expect(user.assets[0].mortgage.remainingBalance).toBe(1300);
    expect(state.gameState.snapshots).toHaveLength(0);
});
