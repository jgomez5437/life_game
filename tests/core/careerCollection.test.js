import { jest } from '@jest/globals';
import { captureAnnualSnapshot, rewindToAge } from '../../public/src/core/timeMachine.js';
import { renderMoreDashboard } from '../../public/src/features/more/moreScreen.js';
import { state } from '../../public/src/core/state.js';
import { careerStreak, collectEligibleCareer, getCareerCollection, recordCareerYear } from '../../public/src/core/careerCollection.js';
import { getAchievementProgress, hydrateAccountAchievements } from '../../public/src/core/achievementManager.js';
import { migrateState } from '../../public/src/core/stateMigration.js';
import { buildCloudSavePayload } from '../../public/src/core/saveSlotManager.js';
import { initPrisonState, restoreRetainedMafiaCareer } from '../../public/src/core/logic/prisonSimulationLogic.js';
import { handleFinances } from '../../public/src/features/player/ageUpHandlers.js';
import { openCareerCollection } from '../../public/src/features/more/careerCollectionScreen.js';
import { UI } from '../../public/src/ui/ui.js';
import { hideToast } from '../../public/src/ui/toast.js';
import { sanitizeAccountAchievements } from '../../api/lib/validation.js';

function life(track = 'medicine', years = 19) {
    state.gameState = migrateState({ user: {
        username: 'Sam', age: 42, careerTrack: track, yearsInCareer: years,
        jobTitle: 'Doctor', jobSalary: 100000, jobPerformance: 90,
        country: 'United States', city: 'Boston', money: 100000
    } });
    return state.gameState.user;
}

beforeEach(() => {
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

test('modal lists all tracks with live progress, safe attribution, and separate groups', () => {
    const user = life('pharmacy', 20);
    user.username = '<img src=x>';
    collectEligibleCareer(user);
    life('retail', 7);
    const modal = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    openCareerCollection();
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
