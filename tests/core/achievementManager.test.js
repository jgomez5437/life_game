import { jest } from '@jest/globals';
import { state } from '../../public/src/core/state.js';
import {
    ACHIEVEMENTS_CATALOG,
    getUnlockedAchievements,
    getAchievementProgress,
    getSingleAchievementProgress,
    isAchievementUnlocked,
    unlockAchievement,
    checkPeriodicAchievements,
    resetAchievements,
    hydrateAccountAchievements,
    mergeAchievementMaps,
    AchievementManager
} from '../../public/src/core/achievementManager.js';
import { migrateState } from '../../public/src/core/stateMigration.js';
import { attemptPrisonEscape } from '../../public/src/core/logic/crimePrisonLogic.js';
import { generateLuxuryMatch } from '../../public/src/core/logic/npcGeneratorLogic.js';
import { continueAsChild } from '../../public/src/features/player/mainScreen.js';
import { saveToSlot, loadSlot, buildCloudSavePayload } from '../../public/src/core/saveSlotManager.js';
import { resetGame, loadAndRenderGame } from '../../public/src/core/cloudSync.js';
import { logout } from '../../public/src/auth/auth.js';

describe('AchievementManager Core Engine', () => {

    beforeEach(() => {
        localStorage.clear();
        state.userAuthId = null;
        state.accountAchievements = null;
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="modal-overlay" class="hidden">
                <div id="modal-title"></div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
            </div>
        `;

        state.gameState = {
            user: {
                username: 'Jane Explorer',
                age: 25,
                generation: 1,
                money: 50000,
                health: 100,
                happiness: 100,
                smarts: 100,
                assets: [],
                investments: { savings: 0, stocks: {}, stockMarket: [] }
            },
            lifeLog: [],
            achievements: {}
        };
    });

    afterEach(() => {
        resetAchievements();
        jest.restoreAllMocks();
        jest.clearAllMocks();
    });

    test('ACHIEVEMENTS_CATALOG contains 28 achievements with valid properties', () => {
        expect(ACHIEVEMENTS_CATALOG).toBeDefined();
        expect(ACHIEVEMENTS_CATALOG.length).toBe(28);

        const uniqueIds = new Set();
        ACHIEVEMENTS_CATALOG.forEach(ach => {
            expect(typeof ach.id).toBe('string');
            expect(ach.id.length).toBeGreaterThan(0);
            expect(uniqueIds.has(ach.id)).toBe(false);
            uniqueIds.add(ach.id);

            expect(typeof ach.title).toBe('string');
            expect(typeof ach.description).toBe('string');
            expect(typeof ach.icon).toBe('string');
            expect(typeof ach.category).toBe('string');
            expect(typeof ach.categoryName).toBe('string');
            expect(typeof ach.iconBg).toBe('string');
            expect(typeof ach.iconColor).toBe('string');
            expect(typeof ach.badgeColor).toBe('string');
            expect(typeof ach.isWild).toBe('boolean');
        });
    });

    test('catalog contains all 28 standard and wild achievements', () => {
        const expectedIds = [
            'centenarian',
            'unicorn_tycoon',
            'the_godfather',
            'supermax_houdini',
            'mega_jackpot',
            'living_on_the_edge',
            'real_estate_baron',
            'polymath_scholar',
            'gold_digger',
            'diamond_hands',
            'junk_food_immortal',
            'clean_getaway',
            'dynasty_founder',
            'globe_trotter',
            'near_death_experience',
            'hall_of_fame_goat',
            'top_of_the_ladder',
            'renaissance_master',
            'full_house',
            'yard_kingpin',
            'dark_horse_whisperer',
            'head_of_state',
            'landslide_victory',
            'local_to_national',
            'impeached',
            'clean_hands',
            'workaholic_statesperson',
            'teflon_politician'
        ];

        const catalogIds = ACHIEVEMENTS_CATALOG.map(a => a.id);
        expectedIds.forEach(id => {
            expect(catalogIds).toContain(id);
        });

        // Verify wild achievements are flagged (8 total including Teflon Politician)
        const wildAchievements = ACHIEVEMENTS_CATALOG.filter(a => a.isWild);
        expect(wildAchievements.length).toBe(8);
        expect(wildAchievements.some(a => a.id === 'supermax_houdini')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'junk_food_immortal')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'gold_digger')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'near_death_experience')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'living_on_the_edge')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'yard_kingpin')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'impeached')).toBe(true);
        expect(wildAchievements.some(a => a.id === 'teflon_politician')).toBe(true);
    });

    test('getUnlockedAchievements and isAchievementUnlocked start empty and track unlocks', () => {
        expect(getUnlockedAchievements()).toEqual({});
        expect(isAchievementUnlocked('centenarian')).toBe(false);

        const res = unlockAchievement('centenarian', state.gameState.user);
        expect(res).toBe(true);

        expect(isAchievementUnlocked('centenarian')).toBe(true);
        const unlocked = getUnlockedAchievements();
        expect(unlocked.centenarian).toBeDefined();
        expect(unlocked.centenarian.unlocked).toBe(true);
        expect(unlocked.centenarian.characterName).toBe('Jane Explorer');
        expect(unlocked.centenarian.generation).toBe(1);
        expect(unlocked.centenarian.unlockedAt).toBeDefined();
    });

    test('getUnlockedAchievements reads strictly from state.gameState and ignores stale global localStorage', () => {
        localStorage.setItem('life_game_achievements', JSON.stringify({
            centenarian: {
                id: 'centenarian',
                unlocked: true,
                unlockedAt: '2026-01-01T00:00:00.000Z',
                characterName: 'Charles Johnson',
                generation: 1
            }
        }));

        state.gameState._slotId = 'slot_1';
        saveToSlot('slot_1', 'Richard');

        expect(getUnlockedAchievements()).toEqual({});
        expect(isAchievementUnlocked('centenarian')).toBe(false);
        expect(state.gameState.achievements).toEqual({});

        expect(unlockAchievement('centenarian', state.gameState.user)).toBe(true);
        const slotStore = JSON.parse(localStorage.getItem('life_game_slots'));
        expect(slotStore.slots.slot_1.data.achievements.centenarian?.characterName).toBe('Jane Explorer');
        // Does not write new unlocks back to global life_game_achievements
        const globalRaw = JSON.parse(localStorage.getItem('life_game_achievements'));
        expect(globalRaw.centenarian.characterName).toBe('Charles Johnson');
    });

    test('unlockAchievement is idempotent and avoids duplicate unlocks or logs', () => {
        const user = state.gameState.user;
        const initialLogCount = state.gameState.lifeLog.length;

        const firstUnlock = unlockAchievement('unicorn_tycoon', user);
        expect(firstUnlock).toBe(true);
        expect(state.gameState.lifeLog.length).toBe(initialLogCount + 1);

        const firstTimestamp = getUnlockedAchievements().unicorn_tycoon.unlockedAt;

        // Second unlock attempt should return false and not re-log
        const secondUnlock = unlockAchievement('unicorn_tycoon', user);
        expect(secondUnlock).toBe(false);
        expect(state.gameState.lifeLog.length).toBe(initialLogCount + 1);
        expect(getUnlockedAchievements().unicorn_tycoon.unlockedAt).toBe(firstTimestamp);
    });

    test('getAchievementProgress calculates correct unlockedCount and percentage', () => {
        expect(getAchievementProgress()).toEqual({
            total: 28,
            unlockedCount: 0,
            percentage: 0
        });

        unlockAchievement('centenarian', state.gameState.user);
        unlockAchievement('clean_getaway', state.gameState.user);
        unlockAchievement('mega_jackpot', state.gameState.user);

        const progress = getAchievementProgress();
        expect(progress.total).toBe(28);
        expect(progress.unlockedCount).toBe(3);
        expect(progress.percentage).toBe(11); // 3 / 28 = 11%
    });

    test('checkPeriodicAchievements unlocks centenarian when age >= 100', () => {
        const user = state.gameState.user;
        user.age = 99;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('centenarian')).toBe(false);

        user.age = 100;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('centenarian')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks living_on_the_edge and near_death_experience when health <= 5', () => {
        const user = state.gameState.user;
        user.health = 4;
        user.happiness = 3;
        user.lifeStatus = 'Alive';

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('living_on_the_edge')).toBe(true);
        expect(isAchievementUnlocked('near_death_experience')).toBe(true);
    });

    test('checkPeriodicAchievements does not unlock living_on_the_edge if user died', () => {
        const user = state.gameState.user;
        user.health = 0;
        user.happiness = 0;
        user.lifeStatus = 'Deceased';

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('living_on_the_edge')).toBe(false);
        expect(isAchievementUnlocked('near_death_experience')).toBe(false);
    });

    test('checkPeriodicAchievements unlocks real_estate_baron with >= 5 rented properties', () => {
        const user = state.gameState.user;
        user.assets = [
            { id: 1, category: 'property', isRented: true, tenant: { name: 'Tenant 1' } },
            { id: 2, category: 'property', isRented: true, tenant: { name: 'Tenant 2' } },
            { id: 3, category: 'property', isRented: true, tenant: { name: 'Tenant 3' } },
            { id: 4, category: 'property', isRented: true, tenant: { name: 'Tenant 4' } },
            { id: 5, category: 'property', isRented: false }
        ];

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('real_estate_baron')).toBe(false);

        user.assets[4].isRented = true;
        user.assets[4].tenant = { name: 'Tenant 5' };

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('real_estate_baron')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks diamond_hands across user.savingsBalance and investments', () => {
        const user = state.gameState.user;
        user.savingsBalance = 3000000;
        user.investments = {
            savings: 1000000,
            stocks: {
                AAPL: { shares: 40000 }
            },
            stockMarket: [
                { symbol: 'AAPL', price: 150 } // 6M stocks + 4M savings = 10M
            ]
        };

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('diamond_hands')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks unicorn_tycoon via real company valuation >= $1B or isPublic', () => {
        const user = state.gameState.user;
        user.hasBusiness = true;
        user.compCash = 600000000;
        user.businessHistory = [
            { revenue: 50000000, profit: 15000000 },
            { revenue: 50000000, profit: 15000000 },
            { revenue: 50000000, profit: 15000000 },
            { revenue: 50000000, profit: 15000000 }
        ]; // 200M annual revenue * 3.0 + 60M profit * 2.0 + 600M cash = $1.32B

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('unicorn_tycoon')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks junk_food_immortal only if diet stayed on junk for 42+ years', () => {
        const user = state.gameState.user;
        user.age = 60;
        user.diet = 'mediterranean';
        user.everChangedFromJunkDiet = true;
        user.junkFoodStreak = 0;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('junk_food_immortal')).toBe(false);

        // E.g. continuing as an older child on junk diet without 42 adult years on junk food
        user.diet = 'junk';
        user.hasBetterDiet = false;
        user.everChangedFromJunkDiet = false;
        user.junkFoodStreak = 15;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('junk_food_immortal')).toBe(false);
        expect(getSingleAchievementProgress('junk_food_immortal', user).current).toBe(15);

        resetAchievements();
        user.diet = 'junk';
        user.hasBetterDiet = false;
        user.everChangedFromJunkDiet = false;
        user.junkFoodStreak = 42;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('junk_food_immortal')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks polymath_scholar with real universityGraduated & gradSchoolDegree schema', () => {
        const user = state.gameState.user;
        user.universityGraduated = true;
        user.gradSchoolDegree = 'Medical School (M.D.)';
        user.smarts = 94;

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('polymath_scholar')).toBe(false);

        user.smarts = 95;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('polymath_scholar')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks dynasty_founder when generation >= 3', () => {
        const user = state.gameState.user;
        user.generation = 2;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('dynasty_founder')).toBe(false);

        user.generation = 3;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('dynasty_founder')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks globe_trotter via relocationsCount or visitedCountries', () => {
        const user = state.gameState.user;
        user.relocationsCount = 2;
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('globe_trotter')).toBe(false);

        user.visitedCountries = ['United States', 'Japan', 'France', 'Spain']; // 3 relocations
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('globe_trotter')).toBe(true);
    });

    test('migrateState preserves relocationsCount, visitedCountries, junkFoodStreak, and everChangedFromJunkDiet', () => {
        const migrated = migrateState({
            user: {
                username: 'Traveler',
                age: 40,
                country: 'Japan',
                relocationsCount: 2,
                visitedCountries: ['United States', 'Canada', 'Japan'],
                junkFoodStreak: 22,
                everChangedFromJunkDiet: false
            }
        });

        expect(migrated.user.relocationsCount).toBe(2);
        expect(migrated.user.visitedCountries).toEqual(['United States', 'Canada', 'Japan']);
        expect(migrated.user.junkFoodStreak).toBe(22);
        expect(migrated.user.everChangedFromJunkDiet).toBe(false);
    });

    test('attemptPrisonEscape only unlocks supermax_houdini from Maximum/Supermax security', () => {
        jest.spyOn(Math, 'random').mockReturnValue(0.01); // force escape success

        const minSecUser = {
            ...state.gameState.user,
            inPrison: true,
            prisonSecurity: 'Minimum',
            prisonStats: { guardRelation: 80, respect: 50 }
        };
        const minRes = attemptPrisonEscape(minSecUser, 'tunnel');
        expect(minRes.escaped).toBe(true);
        expect(isAchievementUnlocked('supermax_houdini')).toBe(false);

        const maxSecUser = {
            ...state.gameState.user,
            inPrison: true,
            prisonSecurity: 'Maximum',
            prisonStats: { guardRelation: 80, respect: 50 }
        };
        const maxRes = attemptPrisonEscape(maxSecUser, 'tunnel');
        expect(maxRes.escaped).toBe(true);
        expect(isAchievementUnlocked('supermax_houdini')).toBe(true);
    });

    test('generateLuxuryMatch populates wealthTier and netWorth so wealthy spouses unlock gold_digger', () => {
        const match = generateLuxuryMatch(state.gameState.user, { agePreset: '26-35', wealthTier: 'ultra_wealthy' });
        expect(match.wealthTier).toBe('ultra_wealthy');
        expect(match.netWorth).toBeGreaterThanOrEqual(5500000);

        state.gameState.user.relationships = [{
            ...match,
            category: 'spouse',
            type: 'Husband'
        }];
        checkPeriodicAchievements(state.gameState.user);
        expect(isAchievementUnlocked('gold_digger')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks the_godfather and top_of_the_ladder appropriately', () => {
        const user = state.gameState.user;
        user.careerTrack = 'mafia_syndicate';
        user.careerLevel = 4;
        user.jobTitle = 'The Don';

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('the_godfather')).toBe(true);
        expect(isAchievementUnlocked('top_of_the_ladder')).toBe(false);

        user.careerTrack = 'corporate_executive';
        user.careerLevel = 4;
        user.jobTitle = 'Chief Executive Officer';
        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('top_of_the_ladder')).toBe(true);
    });

    test('checkPeriodicAchievements unlocks hall_of_fame_goat, renaissance_master, full_house, and yard_kingpin', () => {
        const user = state.gameState.user;
        user.athleteRings = 3;
        user.skills = {
            coding: { xp: 100, certified: true },
            cooking: { xp: 100, certified: false },
            piano: { xp: 40, tiersCompleted: [1, 2, 3] }
        };
        user.relationships = [
            { category: 'child', type: 'Son' },
            { category: 'child', type: 'Daughter' },
            { category: 'child', type: 'Son' },
            { category: 'child', type: 'Daughter' },
            { category: 'child', type: 'Son' }
        ];
        user.inPrison = true;
        user.prisonStats = { respect: 92 };

        checkPeriodicAchievements(user);
        expect(isAchievementUnlocked('hall_of_fame_goat')).toBe(true);
        expect(isAchievementUnlocked('renaissance_master')).toBe(true);
        expect(isAchievementUnlocked('full_house')).toBe(true);
        expect(isAchievementUnlocked('yard_kingpin')).toBe(true);
    });

    test('getSingleAchievementProgress returns accurate numeric progress for cumulative achievements', () => {
        const user = state.gameState.user;
        user.age = 50;
        user.relationships = [{ category: 'child', type: 'Son' }, { category: 'child', type: 'Daughter' }];

        const centProgress = getSingleAchievementProgress('centenarian', user);
        expect(centProgress).toEqual({
            current: 50,
            target: 100,
            percent: 50,
            label: 'Age 50 / 100'
        });

        const familyProgress = getSingleAchievementProgress('full_house', user);
        expect(familyProgress).toEqual({
            current: 2,
            target: 5,
            percent: 40,
            label: '2 / 5 Children'
        });

        expect(getSingleAchievementProgress('clean_getaway', user)).toBeNull();
    });

    test('resetAchievements clears legacy localStorage, active slot, and active gameState achievements', () => {
        localStorage.setItem('life_game_achievements', JSON.stringify({ centenarian: { unlocked: true } }));
        state.gameState._slotId = 'slot_1';
        saveToSlot('slot_1', 'Jane Explorer');
        unlockAchievement('centenarian', state.gameState.user);
        expect(isAchievementUnlocked('centenarian')).toBe(true);

        resetAchievements();
        expect(localStorage.getItem('life_game_achievements')).toBeNull();
        expect(isAchievementUnlocked('centenarian')).toBe(false);
        expect(getUnlockedAchievements()).toEqual({});
        expect(state.gameState.achievements).toEqual({});
        const store = JSON.parse(localStorage.getItem('life_game_slots'));
        expect(store.slots.slot_1.data.achievements).toEqual({});
    });

    test('continueAsChild resets Trophy Room to 0/20 for child and credits dynasty_founder at Gen 3+ to child', () => {
        state.gameState._slotId = 'slot_1';
        state.gameState.user.username = 'Charles Johnson';
        state.gameState.user.generation = 2;
        state.gameState.user.age = 75;
        state.gameState.user.relationships = [
            { id: 'child_1', name: 'Richard Johnson', age: 31, type: 'Son', gender: 'male', category: 'child', status: 90 }
        ];

        unlockAchievement('centenarian', state.gameState.user);
        unlockAchievement('unicorn_tycoon', state.gameState.user);
        expect(getAchievementProgress().unlockedCount).toBe(2);

        state.gameState.user.lifeStatus = 'Deceased';
        continueAsChild(0);

        expect(state.gameState.user.username).toBe('Richard Johnson');
        expect(state.gameState.user.generation).toBe(3);
        expect(isAchievementUnlocked('centenarian')).toBe(false);
        expect(isAchievementUnlocked('unicorn_tycoon')).toBe(false);
        // Gen 3 child immediately earns dynasty_founder credited to Richard, not Charles
        const unlocked = getUnlockedAchievements();
        expect(Object.keys(unlocked)).toEqual(['dynasty_founder']);
        expect(unlocked.dynasty_founder.characterName).toBe('Richard Johnson');
    });

    test('save slots and new lives isolate achievements per character without cross-life leakage', () => {
        state.gameState._slotId = 'slot_1';
        state.gameState.user.username = 'Charles Johnson';
        unlockAchievement('centenarian', state.gameState.user);
        unlockAchievement('mega_jackpot', state.gameState.user);
        saveToSlot('slot_1', 'Charles Johnson');
        expect(getAchievementProgress().unlockedCount).toBe(2);

        // Start a brand-new life ("Richard") in a new slot
        state.gameState = null;
        loadAndRenderGame({ username: 'Richard', city: 'New York', country: 'United States', gender: 'male' });
        state.gameState._slotId = 'slot_2';
        saveToSlot('slot_2', 'Richard');

        expect(getAchievementProgress().unlockedCount).toBe(0);
        expect(getUnlockedAchievements()).toEqual({});

        // Richard can genuinely earn the same achievements himself, credited to Richard
        expect(unlockAchievement('centenarian', state.gameState.user)).toBe(true);
        expect(getUnlockedAchievements().centenarian.characterName).toBe('Richard');
        saveToSlot('slot_2', 'Richard');

        // Switching back to Charles Johnson's slot preserves Charles's 2/20 cleanly
        loadSlot('slot_1');
        expect(state.gameState.user.username).toBe('Charles Johnson');
        expect(getAchievementProgress().unlockedCount).toBe(2);
        expect(getUnlockedAchievements().centenarian.characterName).toBe('Charles Johnson');
        expect(getUnlockedAchievements().mega_jackpot.characterName).toBe('Charles Johnson');
    });

    test('resetGame and logout clear any legacy life_game_achievements key', async () => {
        localStorage.setItem('life_game_achievements', JSON.stringify({ centenarian: { unlocked: true } }));
        state.userAuthId = null;
        await resetGame();
        expect(localStorage.getItem('life_game_achievements')).toBeNull();

        localStorage.setItem('life_game_achievements', JSON.stringify({ centenarian: { unlocked: true } }));
        state.auth0Client = { logout: jest.fn().mockResolvedValue(undefined) };
        await logout();
        expect(localStorage.getItem('life_game_achievements')).toBeNull();
        state.auth0Client = null;
    });

    test('AchievementManager exports all expected functions', () => {
        expect(AchievementManager.ACHIEVEMENTS_CATALOG).toBe(ACHIEVEMENTS_CATALOG);
        expect(typeof AchievementManager.getUnlockedAchievements).toBe('function');
        expect(typeof AchievementManager.getAchievementProgress).toBe('function');
        expect(typeof AchievementManager.getSingleAchievementProgress).toBe('function');
        expect(typeof AchievementManager.isAchievementUnlocked).toBe('function');
        expect(typeof AchievementManager.unlockAchievement).toBe('function');
        expect(typeof AchievementManager.checkPeriodicAchievements).toBe('function');
        expect(typeof AchievementManager.resetAchievements).toBe('function');
        expect(typeof AchievementManager.hydrateAccountAchievements).toBe('function');
        expect(typeof AchievementManager.mergeAchievementMaps).toBe('function');
        expect(typeof AchievementManager.getAccountAchievementsStorageKey).toBe('function');
    });

    test('signed-in user keeps achievements unlocked across continueAsChild, new lives, save slots, and resetGame', async () => {
        state.userAuthId = 'auth0|test_user';
        state.userEmail = 'player@example.com';
        state.gameState._slotId = 'slot_1';
        state.gameState.user.username = 'Founder Parent';
        state.gameState.user.generation = 1;
        state.gameState.user.age = 70;
        state.gameState.user.relationships = [
            { id: 'c1', name: 'Heir Child', age: 25, type: 'Daughter', gender: 'female', category: 'child', status: 95 }
        ];

        unlockAchievement('centenarian', state.gameState.user);
        unlockAchievement('unicorn_tycoon', state.gameState.user);
        saveToSlot('slot_1', 'Founder Parent');
        expect(getAchievementProgress().unlockedCount).toBe(2);

        // 1. Continue as child: parent achievements remain unlocked for signed-in account
        state.gameState.user.lifeStatus = 'Deceased';
        continueAsChild(0);
        expect(state.gameState.user.username).toBe('Heir Child');
        expect(isAchievementUnlocked('centenarian')).toBe(true);
        expect(isAchievementUnlocked('unicorn_tycoon')).toBe(true);
        expect(getAchievementProgress().unlockedCount).toBe(2);

        // 2. Start a completely new life in a different slot: account trophies remain unlocked
        state.gameState = null;
        loadAndRenderGame({ username: 'Brand New', city: 'Tokyo', country: 'Japan', gender: 'female' });
        state.gameState._slotId = 'slot_2';
        saveToSlot('slot_2', 'Brand New');
        expect(isAchievementUnlocked('centenarian')).toBe(true);
        expect(isAchievementUnlocked('unicorn_tycoon')).toBe(true);

        const cloudPayload = buildCloudSavePayload(state.gameState);
        expect(cloudPayload.accountAchievements.centenarian.unlocked).toBe(true);
        expect(cloudPayload.accountAchievements.unicorn_tycoon.unlocked).toBe(true);

        // 3. Signed-in resetGame preserves accountAchievements in localStorage, state, and POST payload
        const fetchMock = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ message: 'ok' }) });
        global.fetch = fetchMock;
        await resetGame();

        const postCall = fetchMock.mock.calls.find(call => String(call[0]).includes('/api/saveGame'));
        expect(postCall).toBeDefined();
        const sentBody = JSON.parse(postCall[1].body);
        expect(sentBody.game_data.accountAchievements.centenarian.unlocked).toBe(true);
        expect(isAchievementUnlocked('centenarian')).toBe(true);

        state.userAuthId = null;
        state.accountAchievements = null;
        delete global.fetch;
    });

    test('hydrateAccountAchievements merges cloud, slot, and pre-login guest trophies keeping earliest timestamp', () => {
        state.userAuthId = 'auth0|merge_user';
        state.gameState.achievements = {
            centenarian: {
                id: 'centenarian',
                unlocked: true,
                unlockedAt: '2026-08-01T00:00:00.000Z',
                characterName: 'Guest Run',
                generation: 1
            },
            clean_getaway: {
                id: 'clean_getaway',
                unlocked: true,
                unlockedAt: '2026-08-02T00:00:00.000Z',
                characterName: 'Guest Run',
                generation: 1
            }
        };

        const rawCloud = {
            accountAchievements: {
                centenarian: {
                    id: 'centenarian',
                    unlocked: true,
                    unlockedAt: '2025-01-01T00:00:00.000Z',
                    characterName: 'Original Ancestor',
                    generation: 1
                }
            },
            slots: {
                slot_1: {
                    data: {
                        achievements: {
                            mega_jackpot: {
                                id: 'mega_jackpot',
                                unlocked: true,
                                unlockedAt: '2025-02-01T00:00:00.000Z',
                                characterName: 'Lucky Slot',
                                generation: 2
                            }
                        }
                    }
                }
            }
        };

        const hydrated = hydrateAccountAchievements(rawCloud);
        expect(Object.keys(hydrated).sort()).toEqual(['centenarian', 'clean_getaway', 'mega_jackpot']);
        expect(hydrated.centenarian.characterName).toBe('Original Ancestor');
        expect(hydrated.clean_getaway.unlocked).toBe(true);
        expect(hydrated.mega_jackpot.unlocked).toBe(true);

        const directMerge = mergeAchievementMaps(rawCloud.accountAchievements, state.gameState.achievements);
        expect(directMerge.centenarian.characterName).toBe('Original Ancestor');

        state.userAuthId = null;
        state.accountAchievements = null;
    });
});

