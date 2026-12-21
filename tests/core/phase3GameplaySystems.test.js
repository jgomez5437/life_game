import { jest } from '@jest/globals';
import { state, clearGameState } from '../../public/src/core/state.js';
import '../../public/src/core/main.js';
import { migrateState } from '../../public/src/core/saveSlotManager.js';
import { handleArrestAction } from '../../public/src/core/logic/crimePrisonLogic.js';
import { handleArrestChoice } from '../../public/src/features/more/crimeScreen.js';
import {
    calculateCompanyValuation,
    calculateAnnualRaise,
    processRaiseRequest
} from '../../public/src/core/logic/businessFinanceLogic.js';
import { calculateAnnualTaxBreakdown } from '../../public/src/core/logic/taxEngineLogic.js';
import { calculateUserMonthlyIncome } from '../../public/src/core/logic/cashflowTaxLogic.js';
import { processInvestmentsAgeUp } from '../../public/src/core/logic/investmentsLogic.js';
import { canAffordMortgage } from '../../public/src/core/logic/realEstateLandlordLogic.js';
import { calculateTradeInValue } from '../../public/src/core/logic/vehiclesJewelryLogic.js';
import { createAccount, accessIssue } from '../../public/src/core/logic/socialMediaLogic.js';
import {
    attemptAthleteDraft,
    attemptAthleteTryout,
    signAthleteContract,
    generateAthleteContract
} from '../../public/src/core/logic/athleteCareerLogic.js';
import {
    getPoliticalEligibility,
    startPoliticalCampaign,
    resolveElectionDay,
    vacatePoliticalOffice,
    ensurePoliticalCareer
} from '../../public/src/core/logic/politicianCareerLogic.js';
import {
    getCurrentEducationStatus,
    checkLifeStatus
} from '../../public/src/core/logic/educationLogic.js';
import {
    breakUpWithPartner,
    checkAgeUpInfidelityDiscovery,
    moveCountry
} from '../../public/src/core/logic/relationshipsNpcLogic.js';
import {
    processPrisonAgeUp,
    workoutPrisonYard,
    interactCellmate,
    doSolitaryActivity,
    interactYardInmate
} from '../../public/src/core/logic/prisonSimulationLogic.js';
import {
    playRoulette,
    playLotteryTicket,
    spinSlotMachine
} from '../../public/src/core/logic/casinoLotteryLogic.js';
import { runHorseRace } from '../../public/src/core/logic/horseRacingLogic.js';
import { finishStaffYear } from '../../public/src/core/clubMembership.js';

function makeUser(overrides = {}) {
    return {
        username: 'Jordan Taylor',
        age: 28,
        gender: 'female',
        country: 'United States',
        city: 'Chicago',
        money: 100000,
        health: 90,
        happiness: 80,
        smarts: 75,
        looks: 70,
        isAlive: true,
        lifeStatus: 'Alive',
        assets: [],
        relationships: [],
        investments: { savings: 0, stocks: {}, stockMarket: [] },
        skills: {},
        ...overrides
    };
}

describe('Phase 2 Interaction Polish & Phase 3 Gameplay Systems', () => {
    beforeEach(() => {
        localStorage.clear();
        clearGameState();
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="avatar-container"></div>
            <div id="header-user-info"><span id="header-name">Jordan</span><span id="header-age">28</span></div>
            <div id="header-bank">$100,000</div>
            <div id="ui-health">90%</div>
            <div id="modal-overlay" class="hidden">
                <div id="modal-header"><h2 id="modal-title"></h2><button id="modal-close-btn"></button></div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
            </div>
        `;
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('Phase 2 Interaction Polish', () => {
        test('handleArrestAction transitions pendingTrial.stage from arrest to court on comply', () => {
            const user = makeUser({
                pendingTrial: { crime: { id: 'shoplift', name: 'Shoplifting', category: 'petty' }, stage: 'arrest' }
            });
            const res = handleArrestAction(user, 'comply');
            expect(res).toBeDefined();
            expect(user.pendingTrial.stage).toBe('court');
        });

        test('migrateState preserves marriedAtAge', () => {
            const migrated = migrateState({
                user: makeUser({ marriedAtAge: 25 }),
                lifeLog: []
            });
            expect(migrated.user.marriedAtAge).toBe(25);
        });

        test('crimeScreen lethal flee clears pendingTrial and triggers player death', () => {
            const user = makeUser({
                health: 5,
                pendingTrial: { crime: { id: 'shoplift', name: 'Shoplifting', category: 'petty' }, stage: 'arrest' }
            });
            state.gameState = { user, lifeLog: [], pendingEvents: [] };
            jest.spyOn(Math, 'random').mockReturnValue(0.99);
            handleArrestChoice('flee');
            expect(state.gameState.user.health).toBe(0);
            expect(state.gameState.user.pendingTrial).toBeNull();
            expect(state.gameState.user.isAlive).toBe(false);
            const store = JSON.parse(localStorage.getItem('life_game_slots'));
            expect(store.slots[store.activeSlotId].data.user.lifeStatus).toBe('Deceased');
        });
    });

    describe('Business, Tax & Cashflow', () => {
        test('calculateCompanyValuation deducts corporateDebt and gates 1.5x floor on 4+ quarters', () => {
            const young = makeUser({
                hasBusiness: true,
                businessStartupCost: 100000,
                compCash: 80000,
                corporateDebt: { principal: 50000 },
                businessHistory: [{ revenue: 10000, profit: 0 }]
            });
            expect(calculateCompanyValuation(young)).toBeLessThan(150000);

            const mature = makeUser({
                hasBusiness: true,
                businessStartupCost: 100000,
                compCash: 10000,
                corporateDebt: { principal: 0 },
                businessHistory: [
                    { revenue: 1000, profit: 0 },
                    { revenue: 1000, profit: 0 },
                    { revenue: 1000, profit: 0 },
                    { revenue: 1000, profit: 0 }
                ]
            });
            expect(calculateCompanyValuation(mature)).toBeGreaterThanOrEqual(150000);
        });

        test('calculateAnnualTaxBreakdown honors ceoAnnualOverride and rentalAnnualOverride', () => {
            const user = makeUser({
                hasBusiness: true,
                ceoSalary: 100000,
                assets: [{ category: 'property', name: 'Duplex', value: 200000, isRented: true, monthlyRent: 2000 }]
            });
            const overridden = calculateAnnualTaxBreakdown(user, { ceoAnnualOverride: 0, rentalAnnualOverride: 0 });
            expect(overridden.taxableIncome).toBe(0);
            expect(overridden.incomeTax).toBe(0);
            expect(overridden.totalAnnualTax).toBe(overridden.propertyTax);
        });

        test('calculateUserMonthlyIncome includes Former Head of State stipend', () => {
            const user = makeUser({
                jobTitle: null,
                jobSalary: 0,
                isRetired: false,
                politicalCareer: { retiredHeadOfState: true, headOfStatePensionGranted: true }
            });
            expect(calculateUserMonthlyIncome(user)).toBeGreaterThanOrEqual(Math.floor(200000 / 12));
        });

        test('calculateAnnualRaise and processRaiseRequest exclude politicians', () => {
            const pol = makeUser({ careerTrack: 'politician', jobTitle: 'Mayor', jobSalary: 120000, jobPerformance: 95 });
            expect(calculateAnnualRaise(pol).amount || 0).toBe(0);
            expect(processRaiseRequest(pol).success).toBe(false);
        });
    });

    describe('Investments, Real Estate, Vehicles & Social Media', () => {
        test('processInvestmentsAgeUp runs at age 14+', () => {
            const teen = makeUser({
                age: 14,
                investments: { savings: 10000, stocks: {}, stockMarket: [] }
            });
            processInvestmentsAgeUp(teen);
            expect(teen.investments.savings).toBeGreaterThanOrEqual(10000);
        });

        test('canAffordMortgage accounts for existing auto loan monthly outflow', () => {
            const user = makeUser({
                jobTitle: 'Analyst',
                jobSalary: 60000,
                assets: [{ category: 'vehicle', name: 'Sedan', value: 25000, loan: { monthlyPayment: 1800, remainingBalance: 20000 } }]
            });
            const res = canAffordMortgage(user, 1000);
            expect(res.allowed).toBe(false);
        });

        test('calculateTradeInValue returns netEquity 0 and positive shortfall for underwater vehicle', () => {
            const trade = calculateTradeInValue({
                category: 'vehicle',
                value: 10000,
                condition: 100,
                loan: { remainingBalance: 18000 }
            });
            expect(trade.netEquity).toBe(0);
            expect(trade.shortfall).toBeGreaterThan(0);
        });

        test('socialMediaLogic blocks prison/dead users and createAccount initializes accounts map', () => {
            expect(accessIssue(makeUser({ inPrison: true }))).toBeTruthy();
            expect(accessIssue(makeUser({ health: 0 }))).toBeTruthy();

            const user = makeUser({ socialMedia: {} });
            const created = createAccount(user, 'youtube', 'testuser');
            expect(created.message).toBeTruthy();
            expect(user.socialMedia.accounts).toBeDefined();
        });
    });

    describe('Careers, Politics & Education', () => {
        test('athleteCareerLogic blocks dead/prison/already-pro and guards missing schoolActivities.active', () => {
            expect(attemptAthleteDraft(makeUser({ health: 0 }), 'football').success).toBe(false);
            expect(attemptAthleteDraft(makeUser({ inPrison: true }), 'football').success).toBe(false);
            expect(attemptAthleteTryout(makeUser({ careerTrack: 'pro_athlete' }), 'football').success).toBe(false);

            const noActive = makeUser({ schoolActivities: {} });
            const contract = generateAthleteContract('football', 0, 80, true, 'round2', 'Chicago');
            expect(() => signAthleteContract(noActive, 'football', contract, 0)).not.toThrow();
        });

        test('politicianCareerLogic enforces mid-term block, head-of-state term cap, retiredSalary, everInPrison, gradSchoolDegrees, and same-age actions', () => {
            const user = makeUser({
                age: 45,
                everInPrison: true,
                gradSchoolDegrees: ['Juris Doctor in Law'],
                money: 5000000,
                careerTrack: 'politician',
                jobTitle: 'President',
                jobSalary: 400000,
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    tier: 6,
                    highestTierReached: 6,
                    reelectionDue: false,
                    headOfStateTerms: 1,
                    consecutiveTerms: 1
                }
            });
            const sameOffice = getPoliticalEligibility(user, 'head_of_state');
            expect(sameOffice.eligible).toBe(false);
            expect(sameOffice.hasFelonyRecord).toBe(true);

            // Term limit blocks even after holding lower office
            user.politicalCareer.officeKey = 'mayor';
            user.politicalCareer.headOfStateTerms = 2;
            expect(getPoliticalEligibility(user, 'head_of_state').eligible).toBe(false);

            // Retired salary preserved on head-of-state retirement
            user.politicalCareer.officeKey = 'head_of_state';
            user.jobSalary = 400000;
            vacatePoliticalOffice(user, { clearJobFields: true, grantRetirementIfHead: true });
            expect(user.lifeEventFlags.retiredSalary).toBe(400000);

            // actionsThisYear preserved on same-age election win
            const winner = makeUser({ age: 40, money: 5000000, universityGraduated: true, major: 'Political Science' });
            const pol = ensurePoliticalCareer(winner);
            pol.actionsThisYear = 2;
            pol.lastElectionWinAge = 40;
            startPoliticalCampaign(winner, 'school_board', 'Independent', () => 0.1);
            pol.activeCampaign.pollSupport = 95;
            resolveElectionDay(winner, () => 0.9);
            expect(pol.actionsThisYear).toBe(2);
        });

        test('educationLogic handles 0-indexed universitySchoolYear and hasGED', () => {
            const status = getCurrentEducationStatus(makeUser({ universityEnrolled: true, universitySchoolYear: 0, major: 'Biology' }));
            expect(status.detail).toContain('Year 1');
            expect(checkLifeStatus(makeUser({ age: 20, hasGED: true, jobTitle: null }))).toBe('High School Graduate');
        });
    });

    describe('Relationships, Prison, Casino, Horse Racing & Club', () => {
        test('breakUpWithPartner sets Ex-Wife/Ex-Husband for category spouse regardless of type', () => {
            const user = makeUser();
            const partner = { category: 'spouse', type: 'Partner', gender: 'female' };
            breakUpWithPartner(user, partner);
            expect(partner.category).toBe('ex');
            expect(partner.type).toBe('Ex-Wife');
        });

        test('checkAgeUpInfidelityDiscovery clears hadUnfaithfulHookupThisYear even when undiscovered', () => {
            const user = makeUser({
                hadUnfaithfulHookupThisYear: true,
                relationships: [{ id: 'sp1', name: 'Pat', category: 'spouse', type: 'Husband', status: 80, isAlive: true }]
            });
            jest.spyOn(Math, 'random').mockReturnValue(0.99);
            expect(checkAgeUpInfidelityDiscovery(user)).toBeNull();
            expect(user.hadUnfaithfulHookupThisYear).toBe(false);
        });

        test('moveCountry blocks incarcerated users', () => {
            expect(moveCountry(makeUser({ inPrison: true }), 'Canada', 'Toronto').success).toBe(false);
        });

        test('processPrisonAgeUp ages relationships during solitary, preserves 0 HP, uses snitchPacified, and caps actions & roles', () => {
            const inmate = makeUser({
                age: 30,
                health: 0,
                happiness: 50,
                inPrison: true,
                prisonSentenceRemaining: 5,
                prisonTotalSentence: 5,
                prisonStats: {
                    respect: 20,
                    guardRelation: 50,
                    gang: 'None',
                    canteenCash: 100,
                    solitaryTurns: 2,
                    goodBehaviorPoints: 0,
                    contraband: []
                },
                cellmate: { id: 'cm1', name: 'Bob', crime: 'Theft', status: 40 },
                yardInmates: [
                    { id: 'y1', name: 'Boss', role: 'Yard Boss', status: 50 },
                    { id: 'y2', name: 'Snitch', role: 'Prison Snitch', status: 50 }
                ],
                relationships: [{ id: 'r1', name: 'Mom', type: 'Mother', category: 'family', age: 55, status: 80, health: 100 }]
            });
            processPrisonAgeUp(inmate);
            expect(inmate.health).toBe(0);
            expect(inmate.relationships[0].age).toBe(56);

            // snitchPacified prevents shakedown confiscation
            inmate.health = 80;
            inmate.prisonStats.solitaryTurns = 0;
            inmate.prisonStats.contraband = ['Contraband Cellphone'];
            inmate.prisonStats.snitchPacified = true;
            jest.spyOn(Math, 'random').mockReturnValue(0.05);
            processPrisonAgeUp(inmate);
            expect(inmate.prisonStats.snitchPacified).toBe(false);
            expect(inmate.prisonStats.contraband).toEqual(['Contraband Cellphone']);

            // Role validation and annual caps
            expect(interactYardInmate(inmate, 'y1', 'bribe_snitch').success).toBe(false);
            expect(workoutPrisonYard(inmate, 'cardio').success).toBe(true);
            expect(workoutPrisonYard(inmate, 'cardio').success).toBe(true);
            expect(workoutPrisonYard(inmate, 'cardio').success).toBe(true);
            expect(workoutPrisonYard(inmate, 'cardio').success).toBe(false);
            expect(interactCellmate(inmate, 'talk').success).toBe(true);
            expect(interactCellmate(inmate, 'talk').success).toBe(true);
            expect(interactCellmate(inmate, 'talk').success).toBe(true);
            expect(interactCellmate(inmate, 'talk').success).toBe(false);

            inmate.prisonStats.solitaryTurns = 1;
            expect(doSolitaryActivity(inmate, 'pushups').success).toBe(true);
            expect(doSolitaryActivity(inmate, 'pushups').success).toBe(true);
            expect(doSolitaryActivity(inmate, 'pushups').success).toBe(true);
            expect(doSolitaryActivity(inmate, 'pushups').success).toBe(false);
        });

        test('casinoLotteryLogic and horseRacingLogic reject invalid inputs, underage, prison, and NaN money', () => {
            expect(playLotteryTicket('bogus', makeUser()).success).toBe(false);
            expect(playLotteryTicket('scratch', makeUser({ age: 16 })).success).toBe(false);
            expect(playLotteryTicket('scratch', makeUser({ inPrison: true })).success).toBe(false);
            expect(playRoulette(makeUser(), 'color', 'green', 100).success).toBe(false);
            expect(playRoulette(makeUser({ money: NaN }), 'color', 'red', 100).success).toBe(false);
            expect(spinSlotMachine(makeUser({ inPrison: true }), 100).success).toBe(false);
            expect(runHorseRace(makeUser(), [{ lane: 1, name: 'Bad', odds: 0 }], 1, 100).success).toBe(false);
        });

        test('finishStaffYear skips empty renewal log when club staff member died', () => {
            const game = {
                user: makeUser({
                    age: 40,
                    clubMember: true,
                    clubStaff: ['trainer'],
                    staffHires: { trainer: 1 },
                    relationships: [{ id: 's1', name: 'Dead Trainer', staffRole: 'trainer', isAlive: false, isDead: true, lifeStatus: 'Deceased' }]
                }),
                lifeLog: []
            };
            finishStaffYear(game);
            expect(game.lifeLog.length).toBe(0);
        });
    });
});
