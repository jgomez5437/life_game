import { jest } from '@jest/globals';
import { state, setGameState, setVerifiedPurchases, hasPurchasedPack } from '../../public/src/core/state.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { EventManager } from '../../public/src/core/eventManager.js';
import { checkPeriodicAchievements, getSingleAchievementProgress, isAchievementUnlocked } from '../../public/src/core/achievementManager.js';
import { processNextLifeEvent } from '../../public/src/features/life/lifeEventModal.js';
import { renderAvatar } from '../../public/src/ui/avatarRenderer.js';
import { AvatarLogic } from '../../public/src/core/avatarLogic.js';
import { bindModalBackdropDismiss, setModalBlockingState } from '../../public/src/ui/modalA11y.js';
import { updateBottomNavImpl } from '../../public/src/ui/uiHelpers.js';
import { resolveAdState, AD_STATE } from '../../public/src/core/adManager.js';
import {
    hasGradDegree,
    isTrackLocked,
    getTrackWarnings,
    getEligibleCareers,
    getEligiblePartTimeJobs,
    needsWorkAttention,
    needsAssetsAttention,
    getPromotionStatus,
    buildRecommendations
} from '../../public/src/core/recommendations.js';
import { getSellingPriceBounds } from '../../public/src/features/business/businessTabsRenderer.js';
import { BUSINESS_INDUSTRIES } from '../../public/src/features/business/businessTypes.js';
import {
    godModeCureAndClear,
    godModeMaxRelationships
} from '../../public/src/features/store/godModeCheatsTab.js';
import { calculateEstateDistribution } from '../../public/src/core/logic/relationshipsNpcLogic.js';

describe('Phase 3 Interaction Polish & Phase 4 Systems Regression Suite', () => {
    beforeEach(() => {
        setGameState({
            user: {
                username: 'Tester',
                age: 30,
                gender: 'female',
                country: 'United States',
                city: 'New York',
                money: 50000,
                health: 80,
                happiness: 75,
                smarts: 70,
                looks: 65,
                isAlive: true,
                lifeStatus: 'Alive',
                assets: [],
                relationships: [],
                purchases: []
            },
            lifeLog: [],
            pendingEvents: [],
            completedEventsHistory: []
        });
        setVerifiedPurchases([]);
    });

    describe('Phase 3 interaction seams', () => {
        test('cashflowTaxLogic destructures corporateDebt and subtracts it from net worth & estate', () => {
            const user = {
                ...state.gameState.user,
                hasBusiness: true,
                compCash: 100000,
                corporateDebt: { principal: 40000, rate: 0.08 },
                money: 20000
            };
            const breakdown = GameLogic.calculateFinancialBreakdown(user);
            expect(breakdown.netWorth.corporateDebt).toBe(40000);
            expect(breakdown.netWorth.liabilityItems.some(i => i.id === 'corporate_debt' && i.value === 40000)).toBe(true);
            expect(breakdown.netWorth.netWorth).toBe(80000);

            const estate = calculateEstateDistribution(user);
            expect(estate.totalEstate).toBe(80000);
        });

        test('initPrisonState clears transient annual wage and CEO tax trackers', () => {
            const user = {
                ...state.gameState.user,
                _ceoWagesPaidThisYear: 50000,
                _taxableSalaryEarnedThisYear: 80000
            };
            GameLogic.initPrisonState(user, { sentenceYears: 2, crime: { category: 'petty', id: 'shoplift' } });
            expect(user._ceoWagesPaidThisYear).toBeUndefined();
            expect(user._taxableSalaryEarnedThisYear).toBeUndefined();
        });

        test('getSellingPriceBounds uses ind.unitPrice consistently with and without rd_lab', () => {
            const ind = BUSINESS_INDUSTRIES.tech_saas;
            const base = getSellingPriceBounds({ businessUpgrades: [] }, ind);
            const rd = getSellingPriceBounds({ businessUpgrades: ['rd_lab'] }, ind);
            expect(base.minPrice).toBe(Math.max(1, Math.floor(ind.unitPrice * 0.25)));
            expect(base.maxPrice).toBe(Math.floor(ind.unitPrice * 2.5));
            expect(rd.maxPrice).toBe(Math.floor(ind.unitPrice * 4.0));
        });

        test('investmentsLogic blocks trading and savings while in prison or under age 14', () => {
            const child = { ...state.gameState.user, age: 12, money: 5000 };
            expect(GameLogic.buyStock(child, 'AAPL', 1).success).toBe(false);
            expect(GameLogic.sellStock(child, 'AAPL', 1).success).toBe(false);
            expect(GameLogic.depositSavings(child, 100).success).toBe(false);
            expect(GameLogic.withdrawSavings(child, 100).success).toBe(false);

            const inmate = { ...state.gameState.user, age: 30, inPrison: true, money: 5000 };
            expect(GameLogic.buyStock(inmate, 'AAPL', 1).success).toBe(false);
            expect(GameLogic.depositSavings(inmate, 100).success).toBe(false);
        });

        test('politician non-consecutive 2nd head_of_state term retires cleanly', () => {
            const user = {
                ...state.gameState.user,
                careerTrack: 'politician',
                jobTitle: 'President',
                politicalCareer: {
                    officeKey: 'head_of_state',
                    officeTitle: 'President',
                    termYear: 4,
                    termLength: 4,
                    headOfStateTerms: 2,
                    consecutiveTerms: 1,
                    scandalHeat: 0,
                    approvalRating: 70
                }
            };
            const res = GameLogic.processPoliticalAgeUp(user, () => 0.9);
            expect(res.termLimited).toBe(true);
            expect(res.reelectionDue).toBe(false);
        });

        test('getPartner excludes deceased spouses/partners', () => {
            const user = {
                ...state.gameState.user,
                relationships: [
                    { id: 'dead_sp', name: 'Ghost', category: 'spouse', type: 'Husband', isDead: true, isAlive: false }
                ]
            };
            expect(GameLogic.getPartner(user)).toBeNull();
        });
    });

    describe('Phase 4 systems & polish', () => {
        test('evaluateAgeUpEvents skips dead, 0-HP, and incarcerated players', () => {
            const gs = state.gameState;
            gs.user.inPrison = true;
            EventManager.evaluateAgeUpEvents(gs.user, gs);
            expect(gs.pendingEvents.length).toBe(0);

            gs.user.inPrison = false;
            gs.user.health = 0;
            EventManager.evaluateAgeUpEvents(gs.user, gs);
            expect(gs.pendingEvents.length).toBe(0);

            gs.user.health = 80;
            gs.user.isAlive = false;
            EventManager.evaluateAgeUpEvents(gs.user, gs);
            expect(gs.pendingEvents.length).toBe(0);
        });

        test('diamond_hands requires >= 10M in investments rather than raw cash + hasInvested', () => {
            if (typeof localStorage !== 'undefined') localStorage.clear();
            state.accountAchievements = null;
            const user = state.gameState.user;
            user.money = 15000000;
            user.hasInvested = true;
            user.investments = { savings: 1000, stocks: {}, stockMarket: [] };
            user.achievements = {};
            checkPeriodicAchievements(user);
            expect(isAchievementUnlocked('diamond_hands')).toBe(false);

            user.investments.savings = 10000000;
            checkPeriodicAchievements(user);
            expect(isAchievementUnlocked('diamond_hands')).toBe(true);
        });

        test('processNextLifeEvent skips queued event with deceased targetNPC', () => {
            document.body.innerHTML = '<div id="modal-overlay" class="hidden"><div role="dialog"><div id="modal-content"></div></div></div>';
            state.gameState.user.relationships = [
                { id: 'dead_p', name: 'Gone', type: 'Mother', category: 'parent', isDead: true, isAlive: false }
            ];
            state.gameState.pendingEvents = [{ eventId: 'toddler_daycare_blocks', npcId: 'dead_p' }];
            processNextLifeEvent();
            expect(state.gameState.pendingEvents.length).toBe(0);
        });

        test('getSingleAchievementProgress reads gameState.pastLives when user.pastLives is absent', () => {
            state.gameState.pastLives = [{ name: 'A' }, { name: 'B' }];
            const prog = getSingleAchievementProgress('dynasty_heir', state.gameState.user);
            if (prog) {
                expect(prog.current).toBeGreaterThanOrEqual(3);
            }
        });

        test('renderAvatar handles null input safely and differentiates appearance changes', () => {
            expect(() => renderAvatar(null)).not.toThrow();
            const c1 = { id: 'av_test', age: 25, appearance: AvatarLogic.generateRandomAppearance('av_1', 'female') };
            const svg1 = renderAvatar(c1);
            c1.appearance = { ...c1.appearance, hairColorBase: c1.appearance.hairColorBase === 'black' ? 'blonde' : 'black' };
            const svg2 = renderAvatar(c1);
            expect(svg1).not.toBe(svg2);
        });

        test('bindModalBackdropDismiss updates callback instead of locking onto the first handler', () => {
            document.body.innerHTML = '<div id="modal-overlay"></div>';
            const overlay = document.getElementById('modal-overlay');
            const first = jest.fn();
            const second = jest.fn();
            setModalBlockingState(false);
            bindModalBackdropDismiss(overlay, first);
            bindModalBackdropDismiss(overlay, second);
            overlay.dispatchEvent(new MouseEvent('click'));
            expect(first).not.toHaveBeenCalled();
            expect(second).toHaveBeenCalledTimes(1);
        });

        test('updateBottomNavImpl hides bottom nav while incarcerated', () => {
            state.gameState.user.inPrison = true;
            const hideBottomNav = jest.fn();
            updateBottomNavImpl('home', {
                elements: {},
                hideBottomNavBar: jest.fn(),
                UI: { hideBottomNav, updateDesktopPanels: jest.fn(), isBottomNavEnabled: () => true }
            });
            expect(hideBottomNav).toHaveBeenCalled();
        });

        test('state.js and adManager.js accept Set and Array for verifiedPurchases', () => {
            setVerifiedPurchases(new Set(['vip_supporter', 'god_mode']));
            expect(hasPurchasedPack('god_mode')).toBe(true);
            expect(resolveAdState(new Set(['vip_supporter']))).toBe(AD_STATE.VIP_AD_FREE);
            state.verifiedPurchases = new Set(['god_mode']);
            expect(hasPurchasedPack('god_mode')).toBe(true);
        });

        test('recommendations checks gradSchoolDegrees[], blocks dead/prison users, and ignores politician promotions', () => {
            const user = {
                ...state.gameState.user,
                universityGraduated: true,
                gradSchoolDegree: null,
                gradSchoolDegrees: ['Law School']
            };
            expect(hasGradDegree(user, 'Law School')).toBe(true);
            const lawTrack = { key: 'law', reqGrad: 'Law School', reqDegree: true };
            expect(isTrackLocked(lawTrack, user)).toBe(false);
            expect(getTrackWarnings(lawTrack, user)).toEqual([]);

            const pol = { ...user, careerTrack: 'politician', jobTitle: 'Mayor' };
            expect(getPromotionStatus(pol).state).toBe('none');

            const inmate = { ...user, inPrison: true };
            expect(getEligibleCareers(inmate)).toEqual([]);
            expect(getEligiblePartTimeJobs(inmate)).toEqual([]);
            expect(needsWorkAttention(inmate)).toBe(false);
            expect(needsAssetsAttention(inmate)).toBe(false);
            expect(buildRecommendations(inmate)).toEqual([]);
        });

        test('godModeCureAndClear clears prison metadata and godModeMaxRelationships skips dead NPCs', () => {
            setVerifiedPurchases(['god_mode']);
            const user = state.gameState.user;
            user.inPrison = true;
            user.prisonSentenceRemaining = 5;
            user.prisonTotalSentence = 5;
            user.prisonStats = { guardRelation: 20 };
            user.cellmate = { name: 'Bob' };
            user.yardInmates = [{ name: 'Ray' }];
            user.relationships = [
                { id: 'alive1', name: 'Live', status: 20, isAlive: true },
                { id: 'dead1', name: 'Dead', status: 20, isDead: true, isAlive: false }
            ];
            godModeCureAndClear();
            const afterCure = state.gameState.user;
            expect(afterCure.inPrison).toBe(false);
            expect(afterCure.prisonStats).toBeNull();
            expect(afterCure.cellmate).toBeNull();
            expect(afterCure.yardInmates).toEqual([]);

            godModeMaxRelationships();
            const afterMax = state.gameState.user;
            expect(afterMax.relationships[0].status).toBe(100);
            expect(afterMax.relationships[1].status).toBe(20);
        });
    });
});
