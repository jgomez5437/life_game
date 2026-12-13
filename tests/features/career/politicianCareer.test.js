import { jest } from '@jest/globals';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { state, hasPurchasedPack } from '../../../public/src/core/state.js';
import { COUNTRIES_DATA } from '../../../public/src/ui/utils.js';
import { computeQuarterlyForecast } from '../../../public/src/features/business/businessTabsRenderer.js';
import { AchievementManager, resetAchievements, isAchievementUnlocked } from '../../../public/src/core/achievementManager.js';
import { generateProceduralEulogy, harvestLifeProfile, classifyArchetype } from '../../../public/src/core/eulogyGenerator.js';
import { getPackById } from '../../../api/lib/validation.js';
import { STORE_PACKS } from '../../../public/src/features/store/storeScreen.js';
import { openPoliticianHub, startPoliticalRun, renderPoliticianManager } from '../../../public/src/features/career/politicianScreen.js';
import { joinSpecialCareer, confirmJoinSpecialCareer } from '../../../public/src/features/career/careerJobsScreen.js';
import { quitCareer } from '../../../public/src/features/career/jobCareerManagerScreen.js';
import { UI } from '../../../public/src/ui/ui.js';

function createBaseUser(overrides = {}) {
    return {
        username: 'Alex Morgan',
        age: 36,
        gender: 'female',
        country: 'United States',
        city: 'Washington D.C.',
        money: 20000000,
        health: 90,
        happiness: 85,
        smarts: 85,
        looks: 80,
        careerTrack: null,
        careerLevel: 0,
        jobTitle: null,
        jobSalary: 0,
        yearsInCareer: 0,
        yearsInRole: 0,
        universityGraduated: true,
        major: 'Political Science',
        gradSchoolDegree: 'Juris Doctor in Law',
        skills: { leadership: { xp: 100, certified: true } },
        assets: [],
        investments: { savings: 0, stocks: {}, stockMarket: [] },
        criminalRecord: [],
        lifetimeCrimesCommitted: 0,
        prisonHistory: [],
        lifeStatus: 'Alive',
        isAlive: true,
        purchases: ['politician_pack'],
        lifeLog: [],
        ...overrides
    };
}

describe('Politician & Head of State Expansion Pack', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="avatar-container"></div>
            <div id="header-user-info"><span id="header-name"></span><span id="header-age"></span></div>
            <div id="header-bank"></div>
            <div id="ui-health">90%</div>
            <div id="modal-overlay" class="hidden">
                <div id="modal-title"></div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
            </div>
        `;
        state.userAuthId = null;
        state.verifiedPurchases = new Set(['politician_pack']);
        state.gameState = {
            user: createBaseUser(),
            lifeLog: [],
            achievements: {}
        };
        resetAchievements();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    describe('1. Country-Localized Political Offices Across All 21 Nations', () => {
        test('defines all 6 tiers with localized titles for every country in COUNTRIES_DATA', () => {
            expect(GameLogic.POLITICAL_OFFICES.map(o => o.key)).toEqual([
                'school_board',
                'city_council',
                'mayor',
                'legislator',
                'regional_exec',
                'head_of_state'
            ]);

            const countries = COUNTRIES_DATA.map(c => c.country);
            expect(countries.length).toBe(21);

            countries.forEach(country => {
                const titles = GameLogic.getCountryPoliticalTitles(country);
                expect(titles).toBeDefined();
                GameLogic.POLITICAL_OFFICES.forEach(office => {
                    const localized = GameLogic.getLocalizedOfficeTitle(office.key, country);
                    expect(typeof localized).toBe('string');
                    expect(localized.trim().length).toBeGreaterThan(2);
                });
            });

            expect(GameLogic.getLocalizedOfficeTitle('head_of_state', 'United States')).toBe('President');
            expect(GameLogic.getLocalizedOfficeTitle('regional_exec', 'United States')).toBe('Governor');
            expect(GameLogic.getLocalizedOfficeTitle('legislator', 'United States')).toBe('Senator');

            expect(GameLogic.getLocalizedOfficeTitle('head_of_state', 'United Kingdom')).toBe('Prime Minister');
            expect(GameLogic.getLocalizedOfficeTitle('regional_exec', 'United Kingdom')).toBe('First Minister');
            expect(GameLogic.getLocalizedOfficeTitle('legislator', 'United Kingdom')).toBe('Member of Parliament (MP)');

            expect(GameLogic.getLocalizedOfficeTitle('head_of_state', 'Germany')).toBe('Chancellor');
            expect(GameLogic.getLocalizedOfficeTitle('regional_exec', 'Germany')).toBe('Minister-President');
            expect(GameLogic.getLocalizedOfficeTitle('legislator', 'Germany')).toBe('Bundestag MP');

            expect(GameLogic.getLocalizedOfficeTitle('head_of_state', 'Canada')).toBe('Prime Minister');
            expect(GameLogic.getLocalizedOfficeTitle('regional_exec', 'Canada')).toBe('Premier');

            expect(GameLogic.getLocalizedOfficeTitle('head_of_state', 'India')).toBe('Prime Minister');
            expect(GameLogic.getLocalizedOfficeTitle('regional_exec', 'India')).toBe('Chief Minister');

            expect(GameLogic.getLocalizedOfficeTitle('head_of_state', 'Japan')).toBe('Prime Minister');
            expect(GameLogic.getLocalizedOfficeTitle('legislator', 'Japan')).toBe('Diet Member');
        });
    });

    describe('2. Eligibility, Qualifications, Felony Headwinds & Term Limits', () => {
        test('enforces minAge, prior tier requirements, degree/leadership bonuses, and felony polling penalties', () => {
            const young = createBaseUser({ age: 19 });
            expect(GameLogic.getPoliticalEligibility(young, 'school_board').eligible).toBe(false);

            const uneducated = createBaseUser({
                age: 35,
                universityGraduated: false,
                major: null,
                gradSchoolDegree: null,
                skills: {}
            });
            expect(GameLogic.getPoliticalEligibility(uneducated, 'school_board').eligible).toBe(true);
            expect(GameLogic.getPoliticalEligibility(uneducated, 'legislator').eligible).toBe(false);
            expect(GameLogic.getPoliticalEligibility(uneducated, 'head_of_state').eligible).toBe(false);

            const qualified = createBaseUser({ age: 35 });
            const felon = createBaseUser({ age: 35, criminalRecord: ['Embezzlement'], lifetimeCrimesCommitted: 1 });
            const qElig = GameLogic.getPoliticalEligibility(qualified, 'mayor');
            const fElig = GameLogic.getPoliticalEligibility(felon, 'mayor');
            expect(qElig.qualificationBonus).toBeGreaterThan(0);
            expect(fElig.hasFelonyRecord).toBe(true);
            expect(fElig.felonyPenalty).toBe(14);
        });

        test('blocks running for a 3rd consecutive Head of State term and enforces mandatory term-limit retirement', () => {
            const user = createBaseUser({
                age: 50,
                careerTrack: 'politician',
                jobTitle: 'President',
                jobSalary: 450000,
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    officeCountry: 'United States',
                    tier: 6,
                    termYear: 4,
                    termLength: 4,
                    termsServed: 2,
                    consecutiveTerms: 2,
                    headOfStateTerms: 2,
                    highestTierReached: 6,
                    highestOfficeTitle: 'President',
                    officesHeld: ['school_board', 'head_of_state']
                }
            });

            const elig = GameLogic.getPoliticalEligibility(user, 'head_of_state');
            expect(elig.eligible).toBe(false);
            expect(elig.reasons[0]).toMatch(/Term limit reached/i);

            const ageRes = GameLogic.processPoliticalAgeUp(user);
            expect(ageRes.termLimited).toBe(true);
            expect(user.careerTrack).toBeNull();
            expect(user.politicalCareer.retiredHeadOfState).toBe(true);
            expect(user.retirementPension).toBeGreaterThanOrEqual(200000);
        });
    });

    describe('3. Full Campaign Lifecycle, Fundraising, Live Debate & Election Resolution', () => {
        test('deducts filing fee, contrasts grassroots vs PAC scandal heat, runs 3-question debate, and resolves win/landslide/loss', () => {
            const user = state.gameState.user;
            const startMoney = user.money;

            const startRes = GameLogic.startPoliticalCampaign(user, 'school_board', 'Progressive Alliance', () => 0.1);
            expect(startRes.ok).toBe(true);
            expect(user.money).toBe(startMoney - 5000);
            expect(user.politicalCareer.activeCampaign.debateQuestions.length).toBe(3);

            const grassRes = GameLogic.fundraiseForCampaign(user, 'grassroots', () => 0.5);
            expect(grassRes.ok).toBe(true);
            expect(grassRes.scandalDelta).toBe(0);
            expect(user.politicalCareer.scandalHeat).toBe(0);

            const pacRes = GameLogic.fundraiseForCampaign(user, 'pac', () => 0.5);
            expect(pacRes.ok).toBe(true);
            expect(pacRes.scandalDelta).toBeGreaterThan(0);
            expect(pacRes.raised).toBeGreaterThan(grassRes.raised);
            expect(user.politicalCareer.scandalHeat).toBeGreaterThan(0);

            const actRes = GameLogic.runCampaignActivity(user, 'tv_ads');
            expect(actRes.ok).toBe(true);

            // Answer all 3 debate questions cleanly (option 0)
            for (let i = 0; i < 3; i++) {
                const q = GameLogic.getActiveDebateQuestion(user);
                expect(q).not.toBeNull();
                const ans = GameLogic.answerDebateQuestion(user, 0);
                expect(ans.ok).toBe(true);
            }
            expect(user.politicalCareer.activeCampaign.debateDone).toBe(true);

            // Boost support cleanly to verify landslide achievement
            user.politicalCareer.scandalHeat = 0;
            user.politicalCareer.activeCampaign.pollSupport = 80;
            const winRes = GameLogic.resolveElectionDay(user, () => 0.7);
            expect(winRes.won).toBe(true);
            expect(winRes.landslide).toBe(true);
            expect(winRes.voteShare).toBeGreaterThanOrEqual(65);
            expect(user.careerTrack).toBe('politician');
            expect(user.jobTitle).toBe('School Board Director');

            // Verify losing a race handles concession cleanly without entering office
            const loser = createBaseUser({
                smarts: 25,
                looks: 25,
                criminalRecord: ['Fraud'],
                lifetimeCrimesCommitted: 1
            });
            GameLogic.startPoliticalCampaign(loser, 'mayor', 'Independent', () => 0.2);
            loser.politicalCareer.activeCampaign.pollSupport = 18;
            loser.politicalCareer.scandalHeat = 60;
            const lossRes = GameLogic.resolveElectionDay(loser, () => 0.2);
            expect(lossRes.won).toBe(false);
            expect(lossRes.voteShare).toBeLessThan(50.1);
            expect(loser.careerTrack).toBeNull();
        });
    });

    describe('4. Real Gameplay Policy Integration (Taxes, Clinic Costs & Business Demand)', () => {
        test('enacted legislation directly modifies taxes, clinic cost (while preserving zero-arg baseline), and business demand', () => {
            expect(GameLogic.calculateMedicalVisit()).toEqual({ boost: 10, cost: 1000 });

            const user = createBaseUser({
                country: 'United States',
                jobTitle: 'President',
                jobSalary: 450000,
                careerTrack: 'politician',
                hasBusiness: true,
                industry: 'tech_saas',
                employees: 5,
                sellingPrice: 100,
                businessReputation: 50,
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    officeCountry: 'United States',
                    tier: 6,
                    termYear: 1,
                    termLength: 4,
                    approvalRating: 85,
                    actionsThisYear: 0,
                    billsPassed: [],
                    activePolicies: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 }
                }
            });

            const baseTaxes = GameLogic.calculateAnnualTaxBreakdown(user).totalAnnualTax;
            const baseClinic = GameLogic.calculateMedicalVisit(user).cost;
            const baseDemand = computeQuarterlyForecast(user).estDemand;
            expect(baseClinic).toBe(1000);

            // Enact National Tax Simplification (-3% taxModifier, +5% businessBoom)
            const taxBillRes = GameLogic.proposeLegislation(user, 'national_tax_reform', () => 0.1);
            expect(taxBillRes.passed).toBe(true);
            const newTaxes = GameLogic.calculateAnnualTaxBreakdown(user).totalAnnualTax;
            expect(newTaxes).toBeLessThan(baseTaxes);

            // Enact National Prosperity & Healthcare Charter (+25% healthSubsidy, +10% businessBoom)
            const bizHealthRes = GameLogic.proposeLegislation(user, 'national_prosperity_act', () => 0.1);
            expect(bizHealthRes.passed).toBe(true);
            const discountedClinic = GameLogic.calculateMedicalVisit(user).cost;
            expect(discountedClinic).toBe(750);
            expect(GameLogic.calculateMedicalVisit()).toEqual({ boost: 10, cost: 1000 });

            const boostedDemand = computeQuarterlyForecast(user).estDemand;
            expect(boostedDemand).toBeGreaterThan(baseDemand);
        });
    });

    describe('5. Diplomatic Summits, Backroom Bribe, Impeachment & Speaking Tours', () => {
        test('gates summits to Tier 5-6, triggers impeachment on high scandal heat, and unlocks former Head of State speaking tours', () => {
            const mayor = createBaseUser({
                careerTrack: 'politician',
                politicalCareer: { officeKey: 'mayor', officeTitle: 'Mayor', tier: 3, actionsThisYear: 0, activePolicies: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 } }
            });
            expect(GameLogic.attendDiplomaticSummit(mayor, 'g20_economic_forum').ok).toBe(false);

            const pres = createBaseUser({
                country: 'France',
                careerTrack: 'politician',
                jobTitle: 'President',
                jobSalary: 450000,
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    officeCountry: 'France',
                    tier: 6,
                    termYear: 1,
                    termLength: 4,
                    approvalRating: 70,
                    scandalHeat: 72,
                    actionsThisYear: 0,
                    officesHeld: ['mayor', 'head_of_state'],
                    highestTierReached: 6,
                    highestOfficeTitle: 'President',
                    billsPassed: [],
                    activePolicies: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 }
                }
            });

            const summitRes = GameLogic.attendDiplomaticSummit(pres, 'g20_economic_forum');
            expect(summitRes.ok).toBe(true);
            expect(pres.politicalCareer.summitsAttended).toBe(1);

            const bribeRes = GameLogic.acceptBackroomBribe(pres, () => 0.1);
            expect(bribeRes.ok).toBe(true);
            expect(bribeRes.impeached).toBe(true);
            expect(pres.politicalCareer.impeached).toBe(true);
            expect(pres.careerTrack).toBeNull();

            // Voluntary honorable Head of State retirement grants pension + annual speaking tour
            const retiree = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'Prime Minister',
                country: 'United Kingdom',
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'Prime Minister',
                    officeCountry: 'United Kingdom',
                    tier: 6,
                    highestTierReached: 6,
                    highestOfficeTitle: 'Prime Minister',
                    officesHeld: ['legislator', 'head_of_state'],
                    termsServed: 1,
                    consecutiveTerms: 1,
                    activePolicies: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 }
                }
            });
            const resignRes = GameLogic.resignOrRetireFromOffice(retiree);
            expect(resignRes.retiredHeadOfState).toBe(true);
            expect(retiree.retirementPension).toBe(200000);

            const tourRes = GameLogic.giveRetiredSpeakingTour(retiree, () => 0.5);
            expect(tourRes.ok).toBe(true);
            expect(tourRes.fee).toBeGreaterThanOrEqual(150000);
            expect(tourRes.fee).toBeLessThanOrEqual(400000);
            expect(GameLogic.giveRetiredSpeakingTour(retiree).ok).toBe(false);
        });
    });

    describe('6. Eulogy, 4 Achievements & Store Entitlement Security', () => {
        test('unifies eulogy statesman & impeached prose and unlocks all 4 political achievements', () => {
            const polUser = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'Chancellor',
                country: 'Germany',
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'Chancellor',
                    officeCountry: 'Germany',
                    tier: 6,
                    termsServed: 2,
                    landslideWins: 1,
                    officesHeld: ['school_board', 'head_of_state'],
                    highestTierReached: 6,
                    highestOfficeTitle: 'Chancellor',
                    billsPassed: ['national_prosperity_act'],
                    retiredHeadOfState: true,
                    impeached: true
                }
            });

            AchievementManager.checkPeriodicAchievements(polUser);
            expect(isAchievementUnlocked('head_of_state')).toBe(true);
            expect(isAchievementUnlocked('landslide_victory')).toBe(true);
            expect(isAchievementUnlocked('local_to_national')).toBe(true);
            expect(isAchievementUnlocked('impeached')).toBe(true);

            const profile = harvestLifeProfile(polUser, [], 'Old Age');
            expect(profile.isPolitician).toBe(true);
            expect(classifyArchetype(profile)).toBe('STATESMAN');

            const eulogyImpeached = generateProceduralEulogy(polUser, [], 'Old Age');
            expect(eulogyImpeached).toContain('Chancellor');
            expect(eulogyImpeached.toLowerCase()).toContain('impeach');

            polUser.politicalCareer.impeached = false;
            const eulogyStatesman = generateProceduralEulogy(polUser, [], 'Old Age');
            expect(eulogyStatesman).toContain('Chancellor');
        });

        test('enforces Store politician_pack activation & server entitlement gating', () => {
            const pack = getPackById('politician_pack');
            expect(pack).toBeDefined();
            expect(pack.available).toBe(true);
            expect(pack.amount).toBe(399);

            const uiPack = STORE_PACKS.find(p => p.id === 'politician_pack');
            expect(uiPack).toBeDefined();
            expect(uiPack.status).toBe('available');

            // Unowned entitlement blocks UI hub / special career entry
            state.verifiedPurchases = new Set();
            state.gameState.user.purchases = [];
            expect(hasPurchasedPack('politician_pack')).toBe(false);

            const modalSpy = jest.spyOn(UI, 'showModal').mockImplementation(() => {});
            const customModalSpy = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});

            joinSpecialCareer('politician');
            expect(modalSpy).toHaveBeenCalledWith('Politician Pack Required', expect.stringContaining('Politician & Head of State'));

            openPoliticianHub();
            expect(customModalSpy).toHaveBeenCalled();

            const campaignRes = GameLogic.startPoliticalCampaign(state.gameState.user, 'school_board', 'Independent');
            expect(campaignRes.ok).toBe(true);
            state.verifiedPurchases = new Set(['politician_pack']);
            state.gameState.user.purchases = ['politician_pack'];
            state.gameState.user.politicalCareer.activeCampaign = null;

            startPoliticalRun('school_board');
            expect(state.gameState.user.politicalCareer.activeCampaign).not.toBeNull();

            GameLogic.resolveElectionDay({ ...state.gameState.user, smarts: 95 }, () => 0.9);
            renderPoliticianManager();
        });
    });

    describe('8. Cross-System Politician Seams & Hardening', () => {
        test('auto-vacates expired reelectionDue on processPoliticalAgeUp and sets retiredFromJobTitle for Head of State', () => {
            const localHolder = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'School Board Director',
                jobSalary: 12000,
                politicalCareer: {
                    officeKey: 'school_board',
                    officeTitle: 'School Board Director',
                    officeCountry: 'United States',
                    tier: 1,
                    termYear: 5,
                    termLength: 4,
                    consecutiveTerms: 1,
                    reelectionDue: true,
                    reelectionOfficeKey: 'school_board',
                    officesHeld: ['school_board'],
                    highestTierReached: 1,
                    highestOfficeTitle: 'School Board Director',
                    activePolicies: { taxModifier: -0.05, happinessBonus: 2 },
                    activeCampaign: null
                }
            });

            const localAgeRes = GameLogic.processPoliticalAgeUp(localHolder, () => 0.5);
            expect(localAgeRes.termExpired).toBe(true);
            expect(localHolder.careerTrack).toBeNull();
            expect(localHolder.jobTitle).toBeNull();
            expect(localHolder.politicalCareer.officeKey).toBeNull();
            expect(localHolder.politicalCareer.reelectionDue).toBe(false);
            expect(localHolder.politicalCareer.activePolicies.taxModifier).toBe(0);
            expect(localHolder.politicalCareer.officesHeld).toContain('school_board');
            expect(localHolder.politicalCareer.highestTierReached).toBe(1);

            const headHolder = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'President',
                jobSalary: 400000,
                isRetired: false,
                retirementPension: 0,
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    officeCountry: 'United States',
                    tier: 6,
                    termYear: 5,
                    termLength: 4,
                    consecutiveTerms: 1,
                    reelectionDue: true,
                    reelectionOfficeKey: 'head_of_state',
                    officesHeld: ['mayor', 'head_of_state'],
                    highestTierReached: 6,
                    highestOfficeTitle: 'President',
                    activePolicies: { taxModifier: 0.1, happinessBonus: 0 }
                }
            });

            const headAgeRes = GameLogic.processPoliticalAgeUp(headHolder, () => 0.5);
            expect(headAgeRes.termExpired).toBe(true);
            expect(headHolder.politicalCareer.officeKey).toBeNull();
            expect(headHolder.politicalCareer.retiredHeadOfState).toBe(true);
            expect(headHolder.politicalCareer.headOfStatePensionGranted).toBe(true);
            expect(headHolder.isRetired).toBe(true);
            expect(headHolder.retiredFromJobTitle).toBe('President');
            expect(headHolder.peakJobTitle).toBe('President');
        });

        test('moveCountry, initPrisonState, applySentencing felony, and attemptAthleteDraft vacate active office/campaign while keeping history', () => {
            const makePoliticianState = (overrides = {}) => createBaseUser({
                age: 38,
                money: 500000,
                country: 'United States',
                city: 'Washington D.C.',
                careerTrack: 'politician',
                careerLevel: 3,
                jobTitle: 'Mayor',
                jobSalary: 140000,
                politicalCareer: {
                    officeKey: 'mayor',
                    officeTitle: 'Mayor',
                    officeCountry: 'United States',
                    tier: 3,
                    termYear: 2,
                    termLength: 4,
                    consecutiveTerms: 1,
                    officesHeld: ['school_board', 'mayor'],
                    highestTierReached: 3,
                    highestOfficeTitle: 'Mayor',
                    activePolicies: { taxModifier: 0.08, happinessBonus: 2 },
                    activeCampaign: { officeKey: 'regional_exec', party: 'Independent', budget: 500000, pollSupport: 52 }
                },
                ...overrides
            });

            const mover = makePoliticianState();
            const moveRes = GameLogic.moveCountry(mover, 'Canada', 'Toronto');
            expect(moveRes.success).toBe(true);
            expect(mover.politicalCareer.officeKey).toBeNull();
            expect(mover.politicalCareer.activeCampaign).toBeNull();
            expect(mover.politicalCareer.activePolicies.taxModifier).toBe(0);
            expect(mover.politicalCareer.officesHeld).toEqual(['school_board', 'mayor']);
            expect(mover.politicalCareer.highestTierReached).toBe(3);

            const inmate = makePoliticianState();
            GameLogic.initPrisonState(inmate, {
                crime: { id: 'embezzlement', name: 'Embezzlement', category: 'white_collar' },
                sentenceYears: 2,
                fine: 10000
            });
            expect(inmate.inPrison).toBe(true);
            expect(inmate.politicalCareer.officeKey).toBeNull();
            expect(inmate.politicalCareer.activeCampaign).toBeNull();
            expect(inmate.politicalCareer.activePolicies.taxModifier).toBe(0);
            expect(inmate.politicalCareer.officesHeld).toEqual(['school_board', 'mayor']);

            const probationFelon = makePoliticianState();
            GameLogic.applySentencing(probationFelon, {
                crime: { id: 'bribery', name: 'Bribery', category: 'white_collar' },
                sentenceYears: 0,
                fine: 2500
            });
            expect(probationFelon.careerTrack).toBeNull();
            expect(probationFelon.politicalCareer.officeKey).toBeNull();
            expect(probationFelon.politicalCareer.activeCampaign).toBeNull();
            expect(probationFelon.politicalCareer.officesHeld).toEqual(['school_board', 'mayor']);

            const draftedPol = makePoliticianState({
                age: 21,
                health: 95,
                smarts: 90,
                looks: 85,
                skills: { athleticism: { xp: 100, certified: true }, leadership: { xp: 100, certified: true } }
            });
            jest.spyOn(Math, 'random').mockReturnValue(0.01);
            const draftRes = GameLogic.attemptAthleteDraft(draftedPol, 'basketball');
            expect(draftRes.drafted).toBe(true);
            expect(draftedPol.careerTrack).toBe('pro_athlete');
            expect(draftedPol.jobTitle).toBeTruthy();
            expect(draftedPol.politicalCareer.officeKey).toBeNull();
            expect(draftedPol.politicalCareer.activeCampaign).toBeNull();
            expect(draftedPol.politicalCareer.officesHeld).toEqual(['school_board', 'mayor']);
            expect(draftedPol.politicalCareer.highestTierReached).toBe(3);
        });

        test('re-employed former Head of State keeps $200k stipend in tax & cashflow engines and shows Tax Law sublabel', () => {
            const formerHead = createBaseUser({
                age: 54,
                country: 'United States',
                city: 'Washington D.C.',
                careerTrack: 'corporate',
                jobTitle: 'Senior Advisor',
                jobSalary: 100000,
                isRetired: false,
                retirementPension: 200000,
                politicalCareer: {
                    officeKey: null,
                    retiredHeadOfState: true,
                    headOfStatePensionGranted: true,
                    officesHeld: ['head_of_state'],
                    highestTierReached: 6,
                    highestOfficeTitle: 'President',
                    activePolicies: { taxModifier: -0.1, happinessBonus: 0 }
                }
            });

            const taxBreakdown = GameLogic.calculateAnnualTaxBreakdown(formerHead);
            expect(taxBreakdown.taxableIncome).toBe(300000);

            const fin = GameLogic.calculateFinancialBreakdown(formerHead);
            const stipendItem = fin.cashflow.incomeItems.find(i => i.id === 'former_head_stipend');
            expect(stipendItem).toBeDefined();
            expect(stipendItem.annual).toBe(200000);

            const taxExpenseItem = fin.cashflow.expenseItems.find(e => e.id === 'taxes');
            expect(taxExpenseItem).toBeDefined();
            expect(taxExpenseItem.sublabel).toContain('Tax Law -10%');
        });

        test('relocation fallback logs prior country name and out-of-office activeCampaign survives non-political job transitions', () => {
            const relocatedHolder = createBaseUser({
                country: 'United Kingdom',
                careerTrack: 'politician',
                jobTitle: 'Mayor',
                jobSalary: 140000,
                politicalCareer: {
                    officeKey: 'mayor',
                    officeTitle: 'Mayor',
                    officeCountry: 'United States',
                    tier: 3,
                    termYear: 1,
                    termLength: 4,
                    officesHeld: ['mayor']
                }
            });
            const relocAgeRes = GameLogic.processPoliticalAgeUp(relocatedHolder, () => 0.5);
            expect(relocAgeRes.logs.some(l => l.msg.includes('from United States to United Kingdom'))).toBe(true);
            expect(relocAgeRes.logs.some(l => l.msg.includes('from null'))).toBe(false);

            state.verifiedPurchases = new Set(['politician_pack', 'mafia_syndicate']);
            const activeCamp = { officeKey: 'mayor', officeTitle: 'Mayor', party: 'Independent', budget: 250000, pollSupport: 54 };
            const citizenCandidate = createBaseUser({
                age: 21,
                health: 95,
                smarts: 90,
                looks: 85,
                careerTrack: 'corporate',
                jobTitle: 'Analyst',
                jobSalary: 65000,
                skills: { athleticism: { xp: 100, certified: true } },
                politicalCareer: {
                    officeKey: null,
                    activeCampaign: { ...activeCamp }
                }
            });

            jest.spyOn(Math, 'random').mockReturnValue(0.01);
            const draftRes = GameLogic.attemptAthleteDraft(citizenCandidate, 'basketball');
            expect(draftRes.drafted).toBe(true);
            expect(citizenCandidate.politicalCareer.activeCampaign?.officeKey).toBe('mayor');

            state.gameState.user = citizenCandidate;
            jest.spyOn(UI, 'hideModal').mockImplementation(() => {});
            jest.spyOn(UI, 'showModal').mockImplementation(() => {});

            quitCareer();
            expect(citizenCandidate.politicalCareer.activeCampaign?.officeKey).toBe('mayor');

            confirmJoinSpecialCareer('mafia_syndicate');
            expect(citizenCandidate.politicalCareer.activeCampaign?.officeKey).toBe('mayor');

            const sittingHolder = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'City Councilor',
                jobSalary: 45000,
                politicalCareer: {
                    officeKey: 'city_council',
                    officeTitle: 'City Councilor',
                    officeCountry: 'United States',
                    tier: 2,
                    activeCampaign: { ...activeCamp }
                }
            });
            state.gameState.user = sittingHolder;
            quitCareer();
            expect(sittingHolder.politicalCareer.officeKey).toBeNull();
            expect(sittingHolder.politicalCareer.activeCampaign).toBeNull();
        });
    });
});
