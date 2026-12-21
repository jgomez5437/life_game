import { jest } from '@jest/globals';
import { captureAnnualSnapshot, rewindToAge } from '../../public/src/core/timeMachine.js';
import { renderMoreDashboard } from '../../public/src/features/more/moreScreen.js';
import { logout } from '../../public/src/auth/auth.js';
import { renderLifeDashboard } from '../../public/src/features/player/mainScreen.js';
import { state } from '../../public/src/core/state.js';
import { careerStreak, collectEligibleCareer, getCareerCollection, recordCareerYear } from '../../public/src/core/careerCollection.js';
import { ACHIEVEMENTS_CATALOG, getAchievementProgress, hydrateAccountAchievements } from '../../public/src/core/achievementManager.js';
import { migrateState } from '../../public/src/core/stateMigration.js';
import { buildCloudSavePayload } from '../../public/src/core/saveSlotManager.js';
import { initPrisonState, restoreRetainedMafiaCareer } from '../../public/src/core/logic/prisonSimulationLogic.js';
import { handleFinances } from '../../public/src/features/player/ageUpHandlers.js';
import { routeHandlers } from '../../public/src/core/actionRouter.js';
import { CAREER_TRACKS, SPECIAL_CAREER_TRACKS } from '../../public/src/core/constants.js';
import { UI } from '../../public/src/ui/ui.js';
import { hideToast } from '../../public/src/ui/toast.js';
import { sanitizeAccountAchievements } from '../../api/_lib/validation.js';

function life(track = 'medicine', years = 19) {
    state.gameState = migrateState({ user: {
        username: 'Sam', age: 42, careerTrack: track, yearsInCareer: years,
        jobTitle: 'Doctor', jobSalary: 100000, jobPerformance: 90,
        country: 'United States', city: 'Boston', money: 100000
    } });
    return state.gameState.user;
}

beforeEach(() => {
    state.gameState = null;
    localStorage.clear();
    state.userAuthId = null;
    state.accountAchievements = null;
});
afterEach(() => {
    hideToast();
    jest.restoreAllMocks();
});

test('promotion keeps the streak and only the first unlock celebrates', async () => {
    const user = life();
    expect(collectEligibleCareer(user)).toBe(false);
    user.jobTitle = 'Chief of Medicine';
    user.yearsInRole = 0;
    await handleFinances(user);
    expect(getCareerCollection().collected.get('medicine').characterName).toBe('Sam');
    expect(document.body.textContent).toContain('Career Collected!');
    expect(collectEligibleCareer(user)).toBe(false);
    expect(JSON.stringify(state.gameState.lifeLog).match(/Career Collected!/g)).toHaveLength(1);
    life('retail', 0);
    expect(getCareerCollection().collected.has('medicine')).toBe(true);
});

test('a new hire, a gap, or a new life cannot combine shorter streaks', () => {
    const user = life('law', 10);
    Object.assign(user, { careerTrack: null, jobTitle: null, yearsInCareer: 0 });
    expect(careerStreak(user)).toBe(0);
    Object.assign(user, { careerTrack: 'retail', jobTitle: 'Cashier', yearsInCareer: 1 });
    recordCareerYear(user);
    expect(careerStreak(user)).toBe(1);
    expect(collectEligibleCareer(life('law', 10))).toBe(false);
    expect(collectEligibleCareer(life(null, 25))).toBe(false);
    expect(getCareerCollection().collected.size).toBe(0);
});

test('prison breaks a Mafia streak even when seniority is restored and saved', async () => {
    const user = life('mafia_syndicate');
    initPrisonState(user, { sentenceYears: 1 });
    user.inPrison = false;
    restoreRetainedMafiaCareer(user);
    user.mafiaCrimesThisYear = 3;
    await handleFinances(user);
    expect(user.yearsInCareer).toBe(20);
    expect(careerStreak(migrateState(state.gameState).user)).toBe(1);
    expect(getCareerCollection().collected.size).toBe(0);
    const other = life('mafia_syndicate');
    other.mafiaCrimesThisYear = 3;
    await handleFinances(other);
    expect(getCareerCollection().collected.has('mafia_syndicate')).toBe(true);
});

test('athlete retirement on year 20 still awards the career', async () => {
    const user = life('pro_athlete');
    await handleFinances(user);
    expect(user.careerTrack).toBeNull();
    expect(getCareerCollection().collected.has('pro_athlete')).toBe(true);
});

test.each([true, false])('only a served political year counts when reelectionDue is %s', async reelectionDue => {
    const user = life('politician');
    user.politicalCareer = { officeKey: 'mayor', officeTitle: 'Mayor', tier: 3, termYear: 1, reelectionDue };
    await handleFinances(user);
    expect(getCareerCollection().collected.has('politician')).toBe(!reelectionDue);
});

test('legacy tenure unlocks survive slot changes, stale saves and cloud round trips without changing trophies', () => {
    collectEligibleCareer(life('law', 20));
    state.userAuthId = 'account-a';
    const user = life('retail', 23);
    const before = getAchievementProgress();
    expect(collectEligibleCareer(user)).toBe(true);
    expect(getAchievementProgress()).toEqual(before);
    const payload = buildCloudSavePayload();
    const accountAchievements = sanitizeAccountAchievements(payload.accountAchievements);
    expect(Object.keys(accountAchievements)).toEqual(['career_collection_retail']);
    state.gameState = { user: { age: 15 }, _slotId: 'slot_2', achievements: {} };
    state.accountAchievements = null;
    expect(getCareerCollection().collected.has('retail')).toBe(true);
    state.accountAchievements = null;
    state.userAuthId = 'account-b';
    life();
    expect(getCareerCollection().collected.size).toBe(0);
    state.userAuthId = null;
    expect([...getCareerCollection().collected.keys()]).toEqual(['law']);
    localStorage.clear();
    state.userAuthId = 'account-a';
    hydrateAccountAchievements({ accountAchievements });
    expect([...getCareerCollection().collected.keys()]).toEqual(['retail']);
});

test('modal lists all tracks with live progress, safe attribution, and separate groups', async () => {
    const user = life('pharmacy', 20);
    user.username = '<img src=x>';
    collectEligibleCareer(user);
    life('retail', 7);
    const modal = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    await routeHandlers.openCareerCollection();
    const container = document.createElement('div');
    container.innerHTML = modal.mock.calls[0][0].content;
    expect(container.querySelectorAll('li')).toHaveLength(24);
    expect(container.querySelectorAll('section')).toHaveLength(2);
    expect(container.querySelector('img')).toBeNull();
    expect(container.textContent).toContain('1/24 collected');
    expect(container.textContent).toContain('7/20 years');
    expect(container.textContent).toContain('<img src=x>');
});

test.each([null, 'account-a'])('rewinding restores the streak and preserves the collection for %s', authId => {
    state.userAuthId = authId;
    const user = life();
    user.purchases = ['time_machine'];
    captureAnnualSnapshot(state.gameState);
    user.age++;
    user.yearsInCareer++;
    recordCareerYear(user);
    jest.spyOn(UI, 'showModal').mockImplementation(() => {});
    jest.spyOn(UI, 'updateHeader').mockImplementation(() => {});
    const render = window.renderLifeDashboard;
    window.renderLifeDashboard = jest.fn();
    try {
        rewindToAge(42);
        expect(careerStreak(state.gameState.user)).toBe(19);
        expect(getCareerCollection().collected.has('medicine')).toBe(true);
    } finally {
        window.renderLifeDashboard = render;
    }
});

test('More displays the collection beside trophies', () => {
    document.body.innerHTML = '<div id="game-container"></div>';
    collectEligibleCareer(life('law', 20));
    renderMoreDashboard();
    const tile = document.querySelector('[data-action="openCareerCollection"]');
    expect(tile.textContent).toContain('1/24 collected');
    expect(tile.previousElementSibling.dataset.action).toBe('openAchievementsModal');
});

test('logout clears the account in memory without losing the owner’s collection', async () => {
    state.userAuthId = 'first';
    collectEligibleCareer(life('retail', 20));
    state.auth0Client = { logout: jest.fn() };
    try {
        await logout();
    } finally {
        state.auth0Client = null;
    }
    state.userAuthId = 'second';
    life('law', 1);
    expect(getCareerCollection().collected.size).toBe(0);
    state.userAuthId = 'first';
    expect(getCareerCollection().collected.has('retail')).toBe(true);
});

test('opening an eligible legacy save syncs its unlock exactly once without another turn', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: true });
    try {
        document.body.innerHTML = '<div id="game-container"></div>';
        state.userAuthId = 'legacy';
        life('medicine', 23);
        renderLifeDashboard(state.gameState);
        renderLifeDashboard(state.gameState);
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(globalThis.fetch).toHaveBeenCalledTimes(1);
        const [url, options] = globalThis.fetch.mock.calls[0];
        expect(url).toBe('/api/saveGame');
        const data = JSON.parse(options.body).game_data;
        expect(data.accountAchievements.career_collection_medicine.unlocked).toBe(true);
        expect(data.user.careerStreakYears).toBe(23);
    } finally {
        globalThis.fetch = originalFetch;
    }
});

test('all collectible careers fit alongside the full trophy catalog in cloud storage', () => {
    state.userAuthId = 'completionist';
    const tracks = [...CAREER_TRACKS, ...SPECIAL_CAREER_TRACKS];
    const progress = getAchievementProgress();
    for (const { key } of tracks) {
        expect(collectEligibleCareer(life(key, 20))).toBe(true);
    }
    expect(getAchievementProgress()).toEqual(progress);
    const trophies = Object.fromEntries(ACHIEVEMENTS_CATALOG.map(({ id }) => [id, { unlocked: true }]));
    const saved = sanitizeAccountAchievements({ ...trophies, ...buildCloudSavePayload().accountAchievements });
    expect(Object.keys(saved)).toHaveLength(progress.total + tracks.length);
    expect(getCareerCollection().collected.size).toBe(tracks.length);
});
