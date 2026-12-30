import { jest } from '@jest/globals';
import { state, clearGameState } from '../../public/src/core/state.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { handleFinances } from '../../public/src/features/player/ageUpHandlers.js';
import { ageUp } from '../../public/src/features/player/mainScreen.js';

function player(fields) {
    const user = {
        username: 'Taylor', age: 35, health: 100, happiness: 90, smarts: 80, looks: 70,
        city: 'Chicago', country: 'United States', money: 100000, diet: 'junk',
        assets: [], relationships: [], purchases: [], ...fields
    };
    state.gameState = { user, lifeLog: [{ age: user.age, events: [] }], snapshots: [] };
    return user;
}

function expectPayment(user, paid, taxable = paid) {
    const expectedTax = GameLogic.calculateProgressiveIncomeTax(taxable, user.country).taxAmount;
    const spending = GameLogic.addLivingExpenses(user.age, user.isStudent, user.city) +
        GameLogic.calculateActiveHealthCosts(user);
    expect(user.lastAnnualTaxPaid).toBe(expectedTax);
    expect(user.money).toBe(100000 + paid - expectedTax - spending);
}

beforeEach(() => {
    clearGameState();
    localStorage.clear();
    document.body.innerHTML = '<div id="game-container"></div><div id="avatar-container"></div>';
    jest.spyOn(Math, 'random').mockReturnValue(0.5);
});

afterEach(() => {
    jest.restoreAllMocks();
    clearGameState();
});

test.each([
    ['promotion', { yearsInRole: 3, jobPerformance: 98 }, 1],
    ['demotion', { careerLevel: 1, jobPerformance: 10, consecutivePoorYears: 1 }, 0],
    ['annual raise', { jobPerformance: 88 }, 0],
    ['dismissal', { jobPerformance: 10, consecutivePoorYears: 1 }, null]
])('%s uses the salary already paid and leaves the new salary for the next year', async (_, fields, level) => {
    const user = player({
        jobTitle: 'Developer', jobSalary: 61000, careerTrack: 'software_eng', careerLevel: 0, ...fields
    });
    await handleFinances(user);
    expect(user.jobSalary).not.toBe(61000);
    if (level === null) expect(user.jobTitle).toBeNull();
    else expect(user.careerLevel).toBe(level);
    expectPayment(user, 61000);
    expect(GameLogic.calculateAnnualTaxBreakdown(user).taxableIncome).toBe(user.jobSalary);
});

function politician(overrides) {
    return player({
        jobTitle: 'President', jobSalary: 400000, careerTrack: 'politician',
        politicalCareer: {
            officeKey: 'head_of_state', officeTitle: 'President', officeCountry: 'United States',
            tier: 6, termYear: 4, termLength: 4, consecutiveTerms: 2, ...overrides
        }
    });
}

test('a final presidential salary is taxed once and pension taxation starts with the first pension payment', async () => {
    const user = politician();
    await handleFinances(user);
    expect(user.isRetired).toBe(true);
    expectPayment(user, 400000);
    user.money = 100000;
    user.age++;
    await handleFinances(user);
    expectPayment(user, 200000);
});

test('impeachment after service does not cancel income tax on salary already received', async () => {
    const user = politician({ scandalHeat: 100 });
    await handleFinances(user);
    expect(user.politicalCareer.impeached).toBe(true);
    expect(user.jobSalary).toBe(0);
    expectPayment(user, 400000);
});

test('an expired term without service pays only the new pension', async () => {
    const user = politician({ reelectionDue: true });
    await handleFinances(user);
    expect(user.isRetired).toBe(true);
    expectPayment(user, 200000);
});

test('a former head of state with a new job pays tax on both salary and stipend', async () => {
    const user = player({
        jobTitle: 'Writer', jobSalary: 50000, jobPerformance: 55,
        politicalCareer: { retiredHeadOfState: true, headOfStatePensionGranted: true }
    });
    await handleFinances(user);
    expectPayment(user, 250000);
});

test('age-up pays dividends once at the closing price and taxes only interest earned on the opening balance', async () => {
    const user = player({
        investments: {
            savings: 1000000,
            stocks: { TEST: { shares: 10000 } },
            stockMarket: [{ symbol: 'TEST', price: 100, dividendYield: 0.05, volatility: 0.2 }]
        }
    });
    const invest = jest.spyOn(GameLogic, 'processInvestmentsAgeUp');
    await ageUp();
    expect(invest).toHaveBeenCalledTimes(1);
    const stock = user.investments.stockMarket.find(s => s.symbol === 'TEST');
    expect(stock.price).not.toBe(100);
    const dividends = Math.floor(10000 * stock.price * 0.05);
    expect(user.investments.savings).toBe(1035000);
    expectPayment(user, dividends, dividends + 35000);
});

test('syndicate income remains excluded from legal salary taxes', async () => {
    const user = player({ jobTitle: 'Associate', jobSalary: 85000, careerTrack: 'mafia_syndicate', mafiaCrimesThisYear: 3 });
    await handleFinances(user);
    expectPayment(user, 85000, 0);
});
