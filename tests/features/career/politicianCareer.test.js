import { jest } from '@jest/globals';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { state, hasPurchasedPack } from '../../../public/src/core/state.js';
import { COUNTRIES_DATA } from '../../../public/src/ui/utils.js';
import { computeQuarterlyForecast } from '../../../public/src/features/business/businessTabsRenderer.js';
import { AchievementManager, resetAchievements, isAchievementUnlocked, getSingleAchievementProgress } from '../../../public/src/core/achievementManager.js';
import { generateProceduralEulogy, harvestLifeProfile, classifyArchetype } from '../../../public/src/core/eulogyGenerator.js';
import { getPackById } from '../../../api/_lib/validation.js';
import { STORE_PACKS } from '../../../public/src/features/store/storeScreen.js';
import { openPoliticianHub, politicalFundraise, startPoliticalRun, renderPoliticianManager, politicalSetCategoryHours, politicalApplyAgendaPreset, politicalOppoResearch, politicalAttackAd, politicalPostOfficeGig } from '../../../public/src/features/career/politicianScreen.js';
import { buildPoliticianEntryModalHtml, buildCampaignModalHtml } from '../../../public/src/features/career/politicianCampaignModal.js';
import { buildPoliticalAgendaHtml } from '../../../public/src/features/career/politicianAgenda.js';
import { LIFE_EVENTS, EventManager } from '../../../public/src/core/eventManager.js';
import { getSlotsStore } from '../../../public/src/core/saveSlotManager.js';
import { migrateState } from '../../../public/src/core/stateMigration.js';
import { renderAvatar } from '../../../public/src/ui/avatarRenderer.js';
import { joinSpecialCareer, confirmJoinSpecialCareer } from '../../../public/src/features/career/careerJobsScreen.js';
import { quitCareer } from '../../../public/src/features/career/jobCareerManagerScreen.js';
import { handleFinances } from '../../../public/src/features/player/ageUpHandlers.js';
import { buildRecommendations } from '../../../public/src/core/recommendations.js';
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
                skills: { basketball: { xp: 100, certified: true }, leadership: { xp: 100, certified: true } }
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
                skills: { basketball: { xp: 100, certified: true } },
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

    describe('9. Dynamic Age-Up Bribe Random Event (Button Removed)', () => {
        test('removes Backroom Bribe button from Politician Manager UI and exposes Weekly Policy Agenda', () => {
            const councilUser = createBaseUser({
                careerTrack: 'politician',
                city: 'Chicago',
                country: 'United States',
                jobTitle: 'City Council Member',
                jobSalary: 55000,
                politicalCareer: {
                    officeKey: 'city_council',
                    officeTitle: 'City Council Member',
                    officeCountry: 'United States',
                    tier: 2,
                    termYear: 1,
                    termLength: 2,
                    actionsThisYear: 0,
                    billsPassed: [],
                    activePolicies: { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 }
                }
            });
            state.gameState.user = councilUser;
            renderPoliticianManager();
            const html = document.getElementById('game-container').innerHTML;
            expect(html).not.toContain('Backroom Bribe');
            expect(html).not.toContain('politicalAcceptBribe');
            expect(html).toContain('Adjust Working Hours');
            expect(html).not.toContain('politicalPublicEvent');
            expect(html).not.toContain('Diplomatic Summits');
            const view = document.getElementById('game-container');
            renderPoliticianManager('hours');
            expect(view.querySelector('[data-action="renderCareerManager"]')).toBeTruthy();
            expect(view.querySelector('input[type="range"]')).toBeTruthy();
            politicalApplyAgendaPreset('light');
            expect(view.textContent).toContain('30 /');
            const store = getSlotsStore();
            state.gameState = store.slots[store.activeSlotId].data;
            renderPoliticianManager();
            expect(view.textContent).toContain('30 hrs/week');
        });

        test('campaign actions refresh the incumbent overview under Campaign HQ', () => {
            state.gameState.user = createBaseUser({
                careerTrack: 'politician', jobTitle: 'Mayor', money: 500000,
                politicalCareer: { officeKey: 'mayor', tier: 3, scandalHeat: 60 }
            });
            const view = document.getElementById('game-container');
            renderPoliticianManager();
            expect(view.textContent).toContain('Campaign for Office');
            startPoliticalRun('school_board');
            const initialPoll = state.gameState.user.politicalCareer.activeCampaign.pollSupport;
            expect(view.textContent).toContain('Campaign HQ');
            politicalFundraise('pac');
            expect(view.textContent).toContain(`${initialPoll}% polls`);
            expect(view.textContent).toContain('Impeachment risk');
            UI.closeAllModals();
        });

        test('political detail screens filter choices by office and remaining actions', () => {
            state.gameState.user = createBaseUser({
                careerTrack: 'politician', jobTitle: 'President',
                politicalCareer: { officeKey: 'head_of_state', tier: 6 }
            });
            const view = document.getElementById('game-container');
            renderPoliticianManager('summits');
            expect(view.querySelector('[data-action="politicalDiplomaticSummit"]')).toBeTruthy();
            renderPoliticianManager('events');
            expect(view.querySelectorAll('[data-action="politicalPublicEvent"]')).toHaveLength(3);
            const bill = GameLogic.POLITICAL_BILLS.find(b => b.minTier <= 6 && (!b.maxTier || b.maxTier >= 6));
            state.gameState.user.politicalCareer.billsPassed.push(bill.id);
            renderPoliticianManager('bills');
            expect(view.querySelector('[data-action="politicalPassBill"]:disabled').textContent).toContain('Enacted');
            state.gameState.user.politicalCareer.actionsThisYear = 3;
            renderPoliticianManager('events');
            expect(view.querySelectorAll('button:disabled')).toHaveLength(3);
            renderPoliticianManager('stats');
            expect(view.textContent).toContain('Scandal Heat');
        });

        test('political_backroom_bribe conditions, tier-scaled payouts, named party archetypes, and all 4 resolutions work cleanly', () => {
            const bribeEvt = LIFE_EVENTS.political_backroom_bribe;
            expect(bribeEvt).toBeDefined();

            expect(bribeEvt.condition({ careerTrack: 'corporate', age: 30 })).toBe(false);
            expect(bribeEvt.condition({ careerTrack: 'politician', inPrison: true, politicalCareer: { officeKey: 'mayor' } })).toBe(false);
            expect(bribeEvt.condition({ careerTrack: 'politician', inPrison: false, politicalCareer: { officeKey: 'mayor' } })).toBe(true);

            // Scales strictly upward from Tier 1 to Tier 6 with uniform RNG
            const payoutsByTier = [1, 2, 3, 4, 5, 6].map(tier => {
                const u = createBaseUser({
                    careerTrack: 'politician',
                    politicalCareer: { officeKey: GameLogic.POLITICAL_OFFICES[tier - 1].key, tier }
                });
                return GameLogic.generatePoliticalBribeOffer(u, () => 0.5).payout;
            });
            for (let i = 1; i < payoutsByTier.length; i++) {
                expect(payoutsByTier[i]).toBeGreaterThan(payoutsByTier[i - 1]);
            }

            // Verify all 6 offering party archetypes exist with specific names (including Mob Boss, Named Corporations, Lobbyists)
            expect(GameLogic.POLITICAL_BRIBE_PARTIES.map(p => p.type)).toEqual([
                'mob_boss',
                'corporation',
                'lobbyist',
                'developer',
                'tech_tycoon',
                'foreign_broker'
            ]);
            const mobParty = GameLogic.POLITICAL_BRIBE_PARTIES.find(p => p.type === 'mob_boss');
            const corpParty = GameLogic.POLITICAL_BRIBE_PARTIES.find(p => p.type === 'corporation');
            const lobbyParty = GameLogic.POLITICAL_BRIBE_PARTIES.find(p => p.type === 'lobbyist');
            expect(mobParty.actors.some(a => a.org.includes('Moretti'))).toBe(true);
            expect(corpParty.nationalActors.some(a => a.org.includes('OmniCore'))).toBe(true);
            expect(lobbyParty.actors.some(a => a.org.includes('Sterling & Vance'))).toBe(true);

            // Test EventManager queueing + render + resolve across choices
            const polUser = createBaseUser({
                age: 40,
                money: 100000,
                health: 90,
                careerTrack: 'politician',
                jobTitle: 'Senator',
                politicalCareer: {
                    officeKey: 'legislator',
                    officeTitle: 'Senator',
                    officeCountry: 'United States',
                    tier: 4,
                    approvalRating: 60,
                    scandalHeat: 20,
                    campaignWarChest: 10000
                }
            });
            state.gameState = { user: polUser, pendingEvents: [], completedEventsHistory: [], lifeLog: [] };

            const rendered = bribeEvt.render(polUser);
            expect(rendered.title).toContain('Backroom Offer:');
            expect(rendered.options.some(o => o.id === 'accept_bribe')).toBe(true);
            expect(rendered.options.some(o => o.id === 'report_authorities')).toBe(true);
            expect(rendered.options.some(o => o.id === 'decline_clean')).toBe(true);

            // 1. Refuse cleanly
            const refuseRes = bribeEvt.resolve(polUser, null, 'decline_clean');
            expect(refuseRes.logType).toBe('good');
            expect(polUser.politicalCareer.bribesRefused).toBe(1);

            // 2. Redirect non-mob offer to War Chest
            const corpOffer = {
                age: 40, tier: 4, officeKey: 'legislator', officeTitle: 'Senator',
                partyType: 'corporation', actorName: 'EVP', orgName: 'OmniCore Energy Corp',
                payout: 300000, heatSpike: 28, approvalHit: 7, canRedirectWarChest: true, retaliationRisk: 0
            };
            const redirectRes = GameLogic.resolvePoliticalBribeOffer(polUser, corpOffer, 'redirect_war_chest', () => 0.5);
            expect(redirectRes.ok).toBe(true);
            expect(polUser.politicalCareer.campaignWarChest).toBe(10000 + Math.round(300000 * 0.35));

            // 3. Report Mob Boss with retaliation roll (< 0.25)
            const mobOffer = {
                age: 40, tier: 4, officeKey: 'legislator', officeTitle: 'Senator',
                partyType: 'mob_boss', actorName: 'Don Carmine Moretti', orgName: 'Moretti Crime Family',
                payout: 450000, heatSpike: 38, approvalHit: 10, canRedirectWarChest: false, retaliationRisk: 0.25
            };
            const mobReportRes = GameLogic.resolvePoliticalBribeOffer(polUser, mobOffer, 'report_authorities', () => 0.1);
            expect(mobReportRes.retaliated).toBe(true);
            expect(polUser.health).toBe(80);
            expect(polUser.politicalCareer.bribesRefused).toBe(2);

            // 4. Accept bribe & trigger impeachment when heat crosses >= 75
            polUser.politicalCareer.scandalHeat = 65;
            const acceptRes = GameLogic.resolvePoliticalBribeOffer(polUser, mobOffer, 'accept_bribe', () => 0.1);
            expect(acceptRes.impeached).toBe(true);
            expect(polUser.careerTrack).toBeNull();
            expect(polUser.politicalCareer.bribesAccepted).toBe(1);

            // Verify EventManager can queue political_backroom_bribe during age-up
            const ageUpPol = createBaseUser({
                age: 35,
                careerTrack: 'politician',
                politicalCareer: { officeKey: 'mayor', tier: 3 }
            });
            const evalState = { user: ageUpPol, pendingEvents: [], completedEventsHistory: [] };
            jest.spyOn(Math, 'random').mockReturnValue(0.05);
            EventManager.evaluateAgeUpEvents(ageUpPol, evalState);
            expect(evalState.pendingEvents.some(e => e.eventId === 'political_backroom_bribe')).toBe(true);
        });
    });

    describe('10. Jurisdiction & Scope Accuracy Across All 6 Political Tiers', () => {
        test('local bills, elections, town halls, impeachment, debates, campaign badges, summits, and eulogies match office scope', () => {
            const tierCases = [
                { key: 'school_board', tier: 1, bill: 'school_stem_modernization', scopeTag: 'School District', enactMatch: "Chicago's schools", blockMatch: 'school board', impeachMatch: 'The school district board', winMatch: 'in Chicago' },
                { key: 'city_council', tier: 2, bill: 'small_biz_permitting_reform', scopeTag: 'Municipal', enactMatch: 'across Chicago', blockMatch: 'city council', impeachMatch: 'The city council', winMatch: 'in Chicago' },
                { key: 'mayor', tier: 3, bill: 'municipal_tax_relief', scopeTag: 'Citywide', enactMatch: 'across Chicago', blockMatch: 'city council', impeachMatch: 'The city council', winMatch: 'of Chicago' },
                { key: 'legislator', tier: 4, bill: 'universal_clinic_subsidy', scopeTag: 'National', enactMatch: 'across United States', blockMatch: 'national chamber voting', impeachMatch: 'The legislature', winMatch: 'in United States' },
                { key: 'regional_exec', tier: 5, bill: 'national_tax_reform', scopeTag: 'Regional', enactMatch: 'across your region of United States', blockMatch: 'regional assembly', impeachMatch: 'The regional legislature', winMatch: 'for your region in United States' },
                { key: 'head_of_state', tier: 6, bill: 'national_clean_energy_pact', scopeTag: 'National', enactMatch: 'across United States', blockMatch: 'national chamber voting', impeachMatch: 'The national legislature', winMatch: 'of United States' }
            ];

            for (const tc of tierCases) {
                const meta = GameLogic.getOfficeJurisdictionMeta(tc.key, { city: 'Chicago', country: 'United States' });
                expect(meta.scopeTag).toBe(tc.scopeTag);

                // Campaign win location check
                const campUser = createBaseUser({
                    city: 'Chicago',
                    country: 'United States',
                    politicalCareer: { highestTierReached: 6, officesHeld: ['school_board', 'city_council', 'mayor', 'legislator', 'regional_exec'] }
                });
                const startRes = GameLogic.startPoliticalCampaign(campUser, tc.key, 'Independent', () => 0.1);
                expect(startRes.ok).toBe(true);
                if (tc.tier === 1) {
                    const qIds = campUser.politicalCareer.activeCampaign.debateQuestions;
                    expect(qIds).not.toContain('trade_policy');
                    expect(qIds).not.toContain('digital_privacy');
                    expect(qIds).not.toContain('crisis_leadership');
                    expect(buildCampaignModalHtml(campUser)).toContain('Community Forum');
                }
                campUser.politicalCareer.activeCampaign.pollSupport = 80;
                const winRes = GameLogic.resolveElectionDay(campUser, () => 0.6);
                expect(winRes.won).toBe(true);
                expect(winRes.message).toContain(tc.winMatch);

                // Bill block & enact wording check
                const blockRes = GameLogic.proposeLegislation(campUser, tc.bill, () => 0.99);
                expect(blockRes.passed).toBe(false);
                expect(blockRes.message).toContain(tc.blockMatch);

                const enactRes = GameLogic.proposeLegislation(campUser, tc.bill, () => 0.01);
                expect(enactRes.passed).toBe(true);
                expect(enactRes.message).toContain(tc.enactMatch);
                if (tc.tier <= 3) {
                    expect(enactRes.message.toLowerCase()).not.toContain('nation');
                }

                // Town hall & impeachment wording check
                const townRes = GameLogic.holdTownHallOrPress(campUser, 'town_hall');
                expect(townRes.message).toContain(meta.townHallLabel);

                campUser.politicalCareer.scandalHeat = 95;
                const impRes = GameLogic.triggerImpeachmentCheck(campUser, () => 0.01);
                expect(impRes.impeached).toBe(true);
                expect(impRes.message).toContain(tc.impeachMatch);
            }

            // Local-only bills cannot be enacted by national officials (maxTier: 3)
            const pres = createBaseUser({
                careerTrack: 'politician',
                city: 'Austin',
                country: 'United States',
                politicalCareer: { officeKey: 'head_of_state', tier: 6, actionsThisYear: 0 }
            });
            expect(GameLogic.proposeLegislation(pres, 'small_biz_permitting_reform', () => 0.1).ok).toBe(false);

            // Regional summit vs Head of State summit wording + entry modal badges
            const gov = createBaseUser({
                careerTrack: 'politician',
                city: 'Austin',
                country: 'United States',
                politicalCareer: { officeKey: 'regional_exec', tier: 5, actionsThisYear: 0, highestTierReached: 5 }
            });
            const govSummit = GameLogic.attendDiplomaticSummit(gov, 'g20_economic_forum');
            expect(govSummit.message).toContain('your region of United States');

            const entryHtml = buildPoliticianEntryModalHtml(pres);
            expect(entryHtml).toContain('Tier 5 • Regional');
            expect(entryHtml).not.toContain('Tier 5 • National');
            expect(entryHtml).toContain('Tier 2 • Municipal');

            // Local official eulogy uses city rather than country
            const formerCouncil = createBaseUser({
                city: 'Chicago',
                country: 'United States',
                politicalCareer: { officeKey: null, highestTierReached: 2, highestOfficeTitle: 'City Council Member', officesHeld: ['city_council'], termsServed: 1 }
            });
            const localEulogy = generateProceduralEulogy(formerCouncil, [], 'Old Age');
            expect(localEulogy).toContain('Chicago');
        });
    });

    describe('11. Weekly Policy Hours Agenda & Overwork Health System', () => {
        test('gives Head of State the most categories (9), enforces clamping/presets, preserves via migration, and drains health on overwork', () => {
            const expectedCounts = {
                school_board: 3,
                city_council: 4,
                mayor: 5,
                legislator: 6,
                regional_exec: 7,
                head_of_state: 9
            };
            const headCount = GameLogic.getAgendaCategoriesForOffice('head_of_state').length;
            Object.entries(expectedCounts).forEach(([officeKey, count]) => {
                const cats = GameLogic.getAgendaCategoriesForOffice(officeKey);
                expect(cats.length).toBe(count);
                if (officeKey !== 'head_of_state') {
                    expect(headCount).toBeGreaterThan(cats.length);
                }
            });
            const headKeys = GameLogic.getAgendaCategoriesForOffice('head_of_state').map(c => c.key);
            expect(headKeys).toContain('foreign_policy');
            expect(headKeys).toContain('defense');

            // Balanced 40h default and clamping (0..20 per category, <= 80 total)
            const polUser = createBaseUser({
                health: 90,
                happiness: 80,
                careerTrack: 'politician',
                jobTitle: 'President',
                jobSalary: 450000,
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    officeCountry: 'United States',
                    tier: 6,
                    party: 'Green Future',
                    termYear: 1,
                    termLength: 4,
                    approvalRating: 55
                }
            });
            const pol = GameLogic.ensurePoliticalCareer(polUser);
            expect(GameLogic.getTotalAgendaHours(pol.weeklyAgenda)).toBe(40);

            expect(GameLogic.setPoliticalCategoryHours(polUser, 'environment', 99).hours).toBe(24);
            expect(GameLogic.applyPoliticalAgendaPreset(polUser, 'max_grind').totalHours).toBe(72);
            const overCap = GameLogic.setPoliticalCategoryHours(polUser, 'defense', 20);
            expect(overCap.totalHours).toBeLessThanOrEqual(80);

            // Migration preserves weeklyAgenda
            const migrated = migrateState({
                user: {
                    ...polUser,
                    politicalCareer: { ...polUser.politicalCareer }
                }
            });
            expect(migrated.user.politicalCareer.weeklyAgenda).toEqual(polUser.politicalCareer.weeklyAgenda);

            // Modal UI renders all 9 categories for Head of State
            state.gameState.user = polUser;
            const agendaHtml = buildPoliticalAgendaHtml(polUser);
            expect(agendaHtml).toContain('9 Categories');
            expect(agendaHtml).toContain('Foreign Policy');

            // Age up at severe burnout (>= 65h) drains Health & Happiness while boosting Approval
            GameLogic.applyPoliticalAgendaPreset(polUser, 'max_grind');
            const healthBefore = polUser.health;
            const happinessBefore = polUser.happiness;
            const approvalBefore = polUser.politicalCareer.approvalRating;
            const ageBurnout = GameLogic.processPoliticalAgeUp(polUser, () => 0.5);
            expect(polUser.health).toBeLessThan(healthBefore);
            expect(polUser.happiness).toBeLessThan(happinessBefore);
            expect(polUser.politicalCareer.approvalRating).toBeGreaterThan(approvalBefore);
            expect(ageBurnout.logs.some(l => l.msg.includes('Severe overwork'))).toBe(true);

            // Age up underworking (< 25h) lowers Approval with zero health drain
            Object.keys(polUser.politicalCareer.weeklyAgenda).forEach(k => {
                GameLogic.setPoliticalCategoryHours(polUser, k, 1);
            });
            const healthLightBefore = polUser.health;
            const appLightBefore = polUser.politicalCareer.approvalRating;
            GameLogic.processPoliticalAgeUp(polUser, () => 0.5);
            expect(polUser.health).toBe(healthLightBefore);
            expect(polUser.politicalCareer.approvalRating).toBeLessThan(appLightBefore);

            // UI wrapper functions update hours (reading state.gameState.user after saveGame clone)
            politicalSetCategoryHours('environment', 14);
            expect(state.gameState.user.politicalCareer.weeklyAgenda.environment).toBe(14);
            politicalApplyAgendaPreset('balanced');
            expect(GameLogic.getTotalAgendaHours(state.gameState.user.politicalCareer.weeklyAgenda)).toBe(40);
        });
    });

    describe('12. Named Election Rivals, Post-Office Careers & 3 New Political Achievements', () => {
        test('generates rival with avatar, supports Oppo Research & Attack Ads, and returns head-to-head results', () => {
            const user = createBaseUser({ money: 5000000, politicalCareer: { campaignWarChest: 200000 } });
            state.gameState.user = user;
            const campRes = GameLogic.startPoliticalCampaign(user, 'mayor', 'Progressive Alliance', () => 0.25);
            expect(campRes.ok).toBe(true);
            const rival = campRes.campaign.rival;
            expect(rival).toBeDefined();
            expect(rival.name).toBeTruthy();
            expect(rival.party).not.toBe('Progressive Alliance');
            expect(rival.appearance).toBeDefined();
            expect(renderAvatar(rival)).toContain('<svg');

            const campHtml = buildCampaignModalHtml(user);
            expect(campHtml).toContain(rival.name);
            expect(campHtml).toContain('Oppo Research');
            expect(campHtml).toContain('Attack Ad');

            // Blind attack ad backfire branch (rng < 0.25)
            const blindBackfire = GameLogic.runAttackAd(user, () => 0.1);
            expect(blindBackfire.ok).toBe(true);
            expect(blindBackfire.backfired).toBe(true);

            // Opposition research unlocks targeted attack ad
            const oppoRes = GameLogic.runOppositionResearch(user, () => 0.5);
            expect(oppoRes.ok).toBe(true);
            expect(rival.weaknessDiscovered).toBe(true);

            const targetedAd = GameLogic.runAttackAd(user, () => 0.5);
            expect(targetedAd.ok).toBe(true);
            expect(targetedAd.targeted).toBe(true);
            expect(targetedAd.backfired).toBe(false);

            // Head-to-head Election Day result
            user.politicalCareer.activeCampaign.pollSupport = 75;
            const elecRes = GameLogic.resolveElectionDay(user, () => 0.5);
            expect(elecRes.won).toBe(true);
            expect(elecRes.rivalName).toBe(rival.name);
            expect(elecRes.rivalVoteShare).toBeCloseTo(100 - elecRes.voteShare, 1);

            // UI action helpers execute cleanly
            const nextRun = createBaseUser({ money: 5000000, politicalCareer: { campaignWarChest: 200000 } });
            state.gameState.user = nextRun;
            GameLogic.startPoliticalCampaign(nextRun, 'mayor', 'Independent', () => 0.3);
            politicalOppoResearch();
            expect(state.gameState.user.politicalCareer.activeCampaign.rival.weaknessDiscovered).toBe(true);
            politicalAttackAd();
            expect(state.gameState.user.politicalCareer.activeCampaign.rival.attackAdsUsed).toBe(1);
        });

        test('unlocks post-office memoirs, analyst, board, and consulting gigs for former Tier 3+ officials', () => {
            const formerMayor = createBaseUser({
                money: 10000,
                careerTrack: null,
                politicalCareer: {
                    officeKey: null,
                    highestTierReached: 3,
                    highestOfficeTitle: 'Mayor',
                    officesHeld: ['mayor'],
                    billsPassed: ['municipal_tax_relief']
                }
            });
            state.gameState.user = formerMayor;
            const mayorGigs = GameLogic.getAvailablePostOfficeGigs(formerMayor);
            expect(mayorGigs.map(g => g.id)).toEqual(['publish_memoir', 'media_analyst']);
            expect(buildPoliticianEntryModalHtml(formerMayor)).toContain('Former Public Official Opportunities');

            const memoirRes = GameLogic.performPostOfficeGig(formerMayor, 'publish_memoir', () => 0.5);
            expect(memoirRes.ok).toBe(true);
            expect(formerMayor.money).toBeGreaterThan(10000);
            expect(GameLogic.performPostOfficeGig(formerMayor, 'publish_memoir', () => 0.5).ok).toBe(false);

            const analystRes = GameLogic.performPostOfficeGig(formerMayor, 'media_analyst', () => 0.5);
            expect(analystRes.ok).toBe(true);
            expect(GameLogic.performPostOfficeGig(formerMayor, 'media_analyst', () => 0.5).ok).toBe(false);

            const formerSenator = createBaseUser({
                money: 50000,
                careerTrack: null,
                politicalCareer: {
                    officeKey: null,
                    highestTierReached: 4,
                    highestOfficeTitle: 'Senator',
                    officesHeld: ['legislator']
                }
            });
            state.gameState.user = formerSenator;
            const senGigs = GameLogic.getAvailablePostOfficeGigs(formerSenator);
            expect(senGigs.map(g => g.id)).toContain('corporate_board');
            expect(senGigs.map(g => g.id)).toContain('policy_consulting');
            politicalPostOfficeGig('corporate_board');
            expect(state.gameState.user.money).toBeGreaterThan(50000);
            expect(state.gameState.user.politicalCareer.postOfficeGigsThisYear).toBe(1);
        });

        test('unlocks Clean Hands, Workaholic Statesperson, and Teflon Politician achievements', () => {
            // 1. Clean Hands (5 bribes refused, 0 accepted)
            const cleanUser = createBaseUser({
                politicalCareer: { officeKey: 'mayor', tier: 3, bribesRefused: 4, bribesAccepted: 0 }
            });
            AchievementManager.checkPeriodicAchievements(cleanUser);
            expect(isAchievementUnlocked('clean_hands')).toBe(false);
            expect(getSingleAchievementProgress('clean_hands', cleanUser).current).toBe(4);

            cleanUser.politicalCareer.bribesRefused = 5;
            AchievementManager.checkPeriodicAchievements(cleanUser);
            expect(isAchievementUnlocked('clean_hands')).toBe(true);

            // Disqualified progress if bribe accepted
            const bribedUser = createBaseUser({
                politicalCareer: { officeKey: 'mayor', tier: 3, bribesRefused: 5, bribesAccepted: 1 }
            });
            expect(getSingleAchievementProgress('clean_hands', bribedUser).label).toContain('Disqualified');

            // 2. Workaholic Statesperson (full term at 65+ hrs/wk)
            const workaholic = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'City Council Member',
                jobSalary: 55000,
                politicalCareer: {
                    officeKey: 'city_council',
                    officeTitle: 'City Council Member',
                    officeCountry: 'United States',
                    tier: 2,
                    termYear: 1,
                    termLength: 2,
                    weeklyAgenda: { economy: 18, infrastructure: 18, social_issues: 16, environment: 16 }
                }
            });
            GameLogic.processPoliticalAgeUp(workaholic, () => 0.5);
            expect(workaholic.politicalCareer.overworkYearsInTerm).toBe(1);
            expect(workaholic.politicalCareer.overworkTermCompleted).toBe(false);
            GameLogic.processPoliticalAgeUp(workaholic, () => 0.5);
            expect(workaholic.politicalCareer.overworkTermCompleted).toBe(true);
            AchievementManager.checkPeriodicAchievements(workaholic);
            expect(isAchievementUnlocked('workaholic_statesperson')).toBe(true);

            // 3. Teflon Politician (win re-election with >= 50% Scandal Heat)
            const teflon = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'Mayor',
                jobSalary: 140000,
                politicalCareer: {
                    officeKey: 'mayor',
                    officeTitle: 'Mayor',
                    officeCountry: 'United States',
                    tier: 3,
                    scandalHeat: 60,
                    reelectionDue: true,
                    reelectionOfficeKey: 'mayor',
                    officesHeld: ['mayor'],
                    highestTierReached: 3
                }
            });
            GameLogic.startPoliticalCampaign(teflon, 'mayor', 'Independent', () => 0.3);
            teflon.politicalCareer.activeCampaign.pollSupport = 85;
            const winTeflon = GameLogic.resolveElectionDay(teflon, () => 0.6);
            expect(winTeflon.won).toBe(true);
            expect(teflon.politicalCareer.teflonWins).toBe(1);
            AchievementManager.checkPeriodicAchievements(teflon);
            expect(isAchievementUnlocked('teflon_politician')).toBe(true);
        });
    });

    describe('13. Cross-System Integration & Edge-Case Regressions', () => {
        test('enforces pollSupport + rival.pollSupport <= 100 across fundraising, rallies, debates, and attack ads', () => {
            const user = createBaseUser({
                money: 5000000,
                politicalCareer: { campaignWarChest: 200000, highestTierReached: 6, officesHeld: ['mayor'] }
            });
            const startRes = GameLogic.startPoliticalCampaign(user, 'mayor', 'Progressive Alliance', () => 0.1);
            expect(startRes.ok).toBe(true);
            const camp = user.politicalCareer.activeCampaign;
            camp.pollSupport = 68;
            camp.rival.pollSupport = 52; // simulated stale pre-fix high rival

            GameLogic.fundraiseForCampaign(user, 'grassroots', () => 0.5);
            expect(camp.pollSupport + camp.rival.pollSupport).toBeLessThanOrEqual(100);

            camp.rival.pollSupport = 60;
            GameLogic.runCampaignActivity(user, 'rally');
            expect(camp.pollSupport + camp.rival.pollSupport).toBeLessThanOrEqual(100);

            camp.rival.pollSupport = 55;
            GameLogic.answerDebateQuestion(user, 2);
            expect(camp.pollSupport + camp.rival.pollSupport).toBeLessThanOrEqual(100);

            camp.rival.pollSupport = 60;
            GameLogic.runAttackAd(user, () => 0.1); // blind backfire (+4 rival)
            expect(camp.pollSupport + camp.rival.pollSupport).toBeLessThanOrEqual(100);
        });

        test('School Board can hit 72h Max Grind preset, display / 72 hrs/wk + live slider hooks, and trigger Workaholic burnout', () => {
            const sbUser = createBaseUser({
                careerTrack: 'politician',
                jobTitle: 'School Board Director',
                jobSalary: 12000,
                health: 95,
                happiness: 85,
                politicalCareer: {
                    officeKey: 'school_board',
                    officeTitle: 'School Board Director',
                    officeCountry: 'United States',
                    tier: 1,
                    termYear: 1,
                    termLength: 4
                }
            });
            const presetRes = GameLogic.applyPoliticalAgendaPreset(sbUser, 'max_grind');
            expect(presetRes.totalHours).toBe(72);

            const modalHtml = buildPoliticalAgendaHtml(sbUser);
            expect(modalHtml).toContain('72 / 72 hrs/wk');
            expect(modalHtml).toContain('data-live-target="agenda-hrs-education"');
            expect(modalHtml).toContain('id="agenda-hrs-education"');

            const ageRes = GameLogic.processPoliticalAgeUp(sbUser, () => 0.5);
            expect(sbUser.health).toBeLessThan(95);
            expect(sbUser.politicalCareer.overworkYearsInTerm).toBe(1);
            expect(ageRes.logs.some(l => l.msg.includes('Severe overwork (72 hrs/wk)'))).toBe(true);
        });

        test('winning office closes the athlete contract and counts each year of service once', async () => {
            const user = createBaseUser({
                careerTrack: 'pro_athlete', jobTitle: 'Starting Five', yearsInCareer: 4, totalYearsWorked: 2,
                athleteContract: { yearsRemaining: 1 }, athleteMatchesThisYear: 2, athleteSeasonActionsThisYear: 3
            });
            state.gameState.user = user;
            const { campaign } = GameLogic.startPoliticalCampaign(user, 'school_board', 'Independent', () => 0.5);
            campaign.pollSupport = 60;
            expect(GameLogic.resolveElectionDay(user, () => 0.5).won).toBe(true);
            expect(user).toMatchObject({
                careerTrack: 'politician', athleteContract: null, athleteMatchesThisYear: 0,
                athleteSeasonActionsThisYear: 0, yearsInCareer: 0, totalYearsWorked: 6
            });
            await handleFinances(user);
            expect(user.yearsInCareer).toBe(1);
        });

        test('handleFinances invokes processPoliticalAgeUp once and does not double-pay pension + salary on Head of State term limit', async () => {
            const pres = createBaseUser({
                age: 50,
                money: 100000,
                country: 'United States',
                city: 'Austin',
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
                    termYear: 4,
                    termLength: 4,
                    consecutiveTerms: 2,
                    officesHeld: ['head_of_state'],
                    highestTierReached: 6
                }
            });
            state.gameState = { user: pres, pendingEvents: [], completedEventsHistory: [], lifeLog: [{ age: 50, events: [] }] };
            const polSpy = jest.spyOn(GameLogic, 'processPoliticalAgeUp');

            await handleFinances(pres);

            expect(polSpy).toHaveBeenCalledTimes(1);
            expect(pres.politicalCareer.retiredHeadOfState).toBe(true);
            expect(pres.isRetired).toBe(true);
            const allMsgs = state.gameState.lifeLog.flatMap(l => l.events.map(e => e.msg));
            expect(allMsgs.some(m => m.includes('Received your pension of'))).toBe(false);
            expect(allMsgs.some(m => m.includes('Head of State stipend'))).toBe(false);
            expect(allMsgs.some(m => m.includes('earned $400,000'))).toBe(true);
            polSpy.mockRestore();
        });

        test('prison blocks post-office gigs & speaking tour, vacate clears pending bribe, non-pol render does not cache, and Tier 1-2 lobbyists are local', () => {
            const jailedMayor = createBaseUser({
                inPrison: true,
                careerTrack: null,
                politicalCareer: {
                    officeKey: null,
                    highestTierReached: 6,
                    retiredHeadOfState: true,
                    officesHeld: ['mayor', 'head_of_state']
                }
            });
            expect(GameLogic.getAvailablePostOfficeGigs(jailedMayor)).toEqual([]);
            expect(GameLogic.performPostOfficeGig(jailedMayor, 'publish_memoir').ok).toBe(false);
            expect(GameLogic.giveRetiredSpeakingTour(jailedMayor).ok).toBe(false);

            // vacatePoliticalOffice clears cached pendingPoliticalBribe
            const holder = createBaseUser({
                careerTrack: 'politician',
                lifeEventFlags: { pendingPoliticalBribe: { actorName: 'Don', payout: 50000 } },
                politicalCareer: { officeKey: 'mayor', tier: 3, highestTierReached: 3 }
            });
            // While holding office, post-office CTA is suppressed in recommendations
            expect(buildRecommendations(holder).some(r => r.id === 'politician-post-office')).toBe(false);

            GameLogic.vacatePoliticalOffice(holder, { clearJobFields: true });
            expect(holder.lifeEventFlags.pendingPoliticalBribe).toBeUndefined();
            expect(buildRecommendations(holder).some(r => r.id === 'politician-post-office')).toBe(true);

            // Non-politician preview (e.g. God Mode Events list) does not persist pendingPoliticalBribe
            const civilian = createBaseUser({ careerTrack: null, lifeEventFlags: {} });
            LIFE_EVENTS.political_backroom_bribe.render(civilian);
            expect(civilian.lifeEventFlags.pendingPoliticalBribe).toBeUndefined();

            // Tier 1-2 lobbyist offers draw from local organizations rather than national Capitol coalitions
            const tier1Council = createBaseUser({
                careerTrack: 'politician',
                politicalCareer: { officeKey: 'city_council', officeTitle: 'City Council Member', tier: 2 }
            });
            const eligibleTier2 = GameLogic.POLITICAL_BRIBE_PARTIES.filter(p => 2 >= p.minTier && 2 <= p.maxTier);
            const lobbyIdx = eligibleTier2.findIndex(p => p.type === 'lobbyist');
            const offer = GameLogic.generatePoliticalBribeOffer(tier1Council, () => (lobbyIdx + 0.1) / eligibleTier2.length);
            expect(offer.partyType).toBe('lobbyist');
            expect(['Metro Contractors Association', 'Citywide Hospitality & Retail Guild', 'Civic Transit Vendors Coalition']).toContain(offer.orgName);
        });
    });
});
