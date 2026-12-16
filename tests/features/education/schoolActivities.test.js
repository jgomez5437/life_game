import { jest } from '@jest/globals';
import { state, setVerifiedPurchases } from '../../../public/src/core/state.js';
import { GameLogic as game } from '../../../public/src/core/gameLogic.js';
import { migrateState } from '../../../public/src/core/stateMigration.js';
import { SCHOOL_TEAMS } from '../../../public/src/core/schoolActivitiesData.js';
import { handleEducation, handleFinances } from '../../../public/src/features/player/ageUpHandlers.js';
import { renderEducation, schoolActivity, proRecruitment } from '../../../public/src/features/education/manageEducationScreen.js';
import { attemptEnrollment, renderActivities } from '../../../public/src/features/career/occupationScreen.js';
import { buildRecommendations, needsWorkAttention } from '../../../public/src/core/recommendations.js';
import { showPurchaseSuccessModal } from '../../../public/src/core/main.js';
import { UI } from '../../../public/src/ui/ui.js';

let user, random;
const join = id => game.changeActivity(user, 'join', id);
const work = id => game.changeActivity(user, 'effort', id);
function advance() {
    user.age++;
    handleEducation(user);
}
function reload() {
    state.gameState = migrateState(JSON.parse(JSON.stringify(state.gameState)));
    user = state.gameState.user;
}
beforeEach(() => {
    document.body.innerHTML = '<div id="game-container"></div><select id="major-select"><option>Biology</option></select>';
    user = {
        username: 'Jo', age: 12, isStudent: true, health: 95, happiness: 80, smarts: 80, schoolPerformance: 90,
        relationships: [], money: 5000, studentLoans: 0, city: 'Chicago', universitySchoolYear: 0
    };
    state.gameState = { user, lifeLog: [] };
    setVerifiedPurchases([]);
    random = jest.spyOn(Math, 'random').mockReturnValue(0.4);
});
afterEach(() => {
    jest.restoreAllMocks();
    state.verifiedPurchases = null;
});

test('failed tryouts persist, athletes train for a better chance and try out again at high school', () => {
    user.age = 11;
    expect(join('soccer')).toBeUndefined();
    user.age++;
    const chance = game.tryoutChance(user, 'soccer');
    random.mockReturnValueOnce(0.99);
    expect(join('soccer')).toContain('missed');
    reload();
    expect(join('soccer')).toBeUndefined();
    advance();
    user.skills = { conditioning: { xp: 70 }, soccer: { xp: 60 } };
    expect(game.tryoutChance(user, 'soccer')).toBeGreaterThan(chance);
    expect(join('soccer')).toContain('joined');
    expect(join('football')).toBeUndefined();
    join('chess');
    expect(join('art')).toBeUndefined();
    work('chess');
    reload();
    expect(work('soccer')).toBeUndefined();
    advance();
    expect(user.schoolActivities.active).toEqual({});
    expect(game.getSchoolSportsDraftBonus(user, 'soccer')).toBeGreaterThan(0);
    expect(join('soccer')).toContain('joined');
    game.changeActivity(user, 'quit', 'soccer');
    expect(join('soccer')).toBeUndefined();
});

test('school UI keeps actions and progress without instructions or scholarship labels', () => {
    schoolActivity();
    expect(document.body.textContent).toContain('Try out · 58%');
    schoolActivity('join', 'football');
    schoolActivity('effort', 'football');
    expect(document.querySelector('[role="status"]').textContent).toContain('Team Member');
    schoolActivity();
    const back = document.querySelector('button[data-action="renderEducation"]');
    expect(back.textContent.trim()).toBe('Back to Education');
    expect(back.querySelector('.fa-arrow-left')).not.toBeNull();
    expect(document.body.textContent).not.toMatch(/full ride|scholarship|Join one team|Try once per sport|Extra effort ·|Team Member/i);
    const player = state.gameState.user;
    const record = player.schoolActivities.records[game.activityStage(player) + '/football'];
    expect(document.querySelector('article strong').textContent).toBe(record.performance + '%');
    expect(document.body.textContent).toContain('Effort used');
    expect(document.body.textContent).toContain('Community Service');
});

test.each([12, 16, 20])('education and activities keep the compact layout at age %i', age => {
    Object.assign(user, { age, universityEnrolled: age === 20, highSchoolGraduated: age === 20 });
    renderEducation();
    const entry = document.querySelector('[data-action="schoolActivity"]');
    expect(entry.textContent.trim()).toBe('Extracurricular Activities');
    schoolActivity();
    expect(document.querySelectorAll('article').length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/full ride|scholarship|Pro scouts|Join one team|Try once per sport/i);
});

function graduate() {
    user.age = 16;
    join('basketball');
    join('debate');
    work('basketball');
    advance();
    work('debate');
    for (const record of Object.values(user.schoolActivities.records)) record.performance = 95;
    advance();
}

test('choose one of two full rides after saving and enroll with guaranteed membership', () => {
    graduate();
    reload();
    expect(game.activityScholarships(user)).toEqual(['basketball', 'debate']);
    const next = buildRecommendations(user).filter(rec => rec.action === 'openUniversityModal');
    expect(next.map(rec => rec.id)).toEqual(['full-ride']);
    attemptEnrollment('activity', 'basketball');
    user = state.gameState.user;
    expect(user).toMatchObject({ universityEnrolled: true, major: 'Biology', studentLoans: 0, money: 5000 });
    expect(user.schoolActivities.active).toEqual({ sport: 'basketball' });
    expect(game.activityScholarships(user)).toEqual([]);
    expect(game.recruitStudent(user, 'debate')).toBe(false);
    expect(user.schoolActivities.records['university/basketball'].performance).toBe(59);
});

test('offers expire, and paid enrollment forfeits remaining offers', () => {
    graduate();
    const snapshot = structuredCloneSafe(state.gameState);
    advance();
    expect(game.activityScholarships(user)).toEqual([]);
    state.gameState = snapshot;
    user = snapshot.user;
    attemptEnrollment('loan');
    user = state.gameState.user;
    expect(user.studentLoans).toBe(40000);
    expect(user.schoolActivities.scholarships).toEqual([]);
});

function structuredCloneSafe(data) {
    return JSON.parse(JSON.stringify(data));
}

test('retained students can still qualify, with no award for inactive, low grade or ineligible clubs', () => {
    user.age = 16;
    join('art');
    work('art');
    advance();
    const record = user.schoolActivities.records['high/art'];
    record.performance = 100;
    user.schoolPerformance = 20;
    advance();
    expect(user.highSchoolRetained).toBe(true);
    expect(game.fullRideChance(user, 'art', record)).toBe(0);
    user.schoolPerformance = 90;
    expect(game.fullRideChance(user, 'newspaper', record)).toBe(0);
    expect(game.fullRideChance(user, 'art', { ...record, effort: 0 })).toBe(0);
    expect(game.fullRideChance(user, 'art', { ...record, years: 1 })).toBe(0);
    advance();
    expect(game.activityScholarships(user)).toEqual(['art']);
});

function recruit(id, lastYear = false) {
    Object.assign(user, { age: 21, highSchoolGraduated: true, universityEnrolled: true, universitySchoolYear: lastYear ? 3 : 1 });
    random.mockReturnValueOnce(0);
    join(id);
    user.schoolActivities.records['university/' + id].performance = 90;
    advance();
}

test.each(Object.keys(SCHOOL_TEAMS))('walk-on earns a stable %s contract, paid only once', id => {
    recruit(id);
    const offer = game.universityContract(user, true);
    expect(SCHOOL_TEAMS[id]).toContain(offer.team);
    expect(game.signUniversityContract(user)).toBe(false);
    reload();
    user.city = 'New York';
    expect(game.universityContract(user, true)).toEqual(offer);
    setVerifiedPurchases(['athlete_pack']);
    expect(game.signUniversityContract(user)).toBe(true);
    expect(user).toMatchObject({ careerTrack: 'pro_athlete', athleteSport: id, universityEnrolled: false,
        universityGraduated: false, jobSalary: offer.annualSalary, athleteContract: offer });
    expect(game.signUniversityContract(user)).toBe(false);
    expect(user.money).toBe(5000 + offer.signingBonus);
});

test('players without the pack can visit the store and return to the same offer', async () => {
    recruit('football', true);
    const modal = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    proRecruitment();
    const offer = game.universityContract(state.gameState.user);
    const popup = modal.mock.calls[0][0];
    expect(popup.title).toBe(offer.team);
    expect(popup.content).toContain('data-args="store"');
    expect(popup.content).not.toContain('Sign Contract');
    await proRecruitment('store');
    expect(document.body.textContent).toContain('Athlete & Pro Sports');
    expect(modal.mock.calls.at(-1)[0].content).toContain('Athlete & Pro Sports');
    expect(game.universityContract(state.gameState.user)).toEqual(offer);
    setVerifiedPurchases(['athlete_pack']);
    reload();
    await showPurchaseSuccessModal('athlete_pack');
    expect(modal.mock.calls.at(-1)[0].content).toContain('returnFromStore');
    proRecruitment('returnFromStore');
    expect(modal.mock.calls.at(-1)[0].content).toContain('Sign Contract');
    expect(modal.mock.calls.at(-1)[0].title).toBe(offer.team);
});

test('graduating athlete can review, defer and sign without losing their degree', () => {
    recruit('football', true);
    renderActivities();
    expect(document.body.textContent).toContain('Go Pro');
    const modal = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    proRecruitment();
    expect(modal.mock.calls[0][0].content).toContain('Decide Later');
    expect(modal.mock.calls[0][0].content).toContain('Unlock the Athlete');
    setVerifiedPurchases(['athlete_pack']);
    expect(game.signUniversityContract(user)).toBe(true);
    expect(user.universityGraduated).toBe(true);
});

test('decline or age past an offer without signing', () => {
    recruit('soccer', true);
    proRecruitment();
    const snapshot = structuredCloneSafe(state.gameState);
    proRecruitment('decline');
    user = state.gameState.user;
    expect(game.universityContract(user, true)).toBeNull();
    state.gameState = snapshot;
    user = snapshot.user;
    advance();
    expect(game.universityContract(user, true)).toBeNull();
});

test('legacy team history survives migration', () => {
    user.schoolSportsHistory = [{ sportKey: 'soccer', performance: 'mvp' }];
    reload();
    expect(game.getSchoolSportsDraftBonus(user, 'soccer')).toBe(15);
    join('baseball');
    advance();
    reload();
    expect(game.getSchoolSportsDraftBonus(user, 'baseball')).toBeGreaterThan(0);
    expect(game.getSchoolSportsDraftBonus(user, 'soccer')).toBe(15);
});

test('middle school to full ride to professional renewals and retirement', async () => {
    join('football');
    while (user.age < 18) {
        if (user.age === 14) join('football');
        work('football');
        advance();
    }
    expect(game.activityScholarships(user)).toEqual(['football']);
    attemptEnrollment('activity', 'football');
    user = state.gameState.user;
    while (user.universityEnrolled) {
        work('football');
        advance();
    }
    const offer = game.universityContract(user, true);
    setVerifiedPurchases(['athlete_pack']);
    expect(game.signUniversityContract(user)).toBe(true);
    while (user.age < 42) {
        user.age++;
        user.athleteGamesThisYear = 3;
        await handleFinances(user);
        if (user.age < 42) expect(user.athleteContract.team).toBe(offer.team);
    }
    expect(user.retiredCareerTrack).toBe('pro_athlete');
});

test('signing early requires confirmation and preserves the quoted terms through a save', () => {
    recruit('baseball');
    setVerifiedPurchases(['athlete_pack']);
    jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
    const confirm = jest.spyOn(UI, 'showConfirm').mockImplementation(() => {});
    proRecruitment();
    const offer = game.universityContract(state.gameState.user);
    proRecruitment('sign');
    expect(confirm.mock.calls[0][1]).toContain('without a degree');
    expect(state.gameState.user.universityEnrolled).toBe(true);
    const accept = confirm.mock.calls[0][3];
    accept();
    accept();
    expect(state.gameState.user.athleteContract).toEqual(offer);
    expect(state.gameState.user.money).toBe(5000 + offer.signingBonus);
    expect(state.gameState.user.universityEnrolled).toBe(false);
});

test.each([[80, 95], [95, 42]])('university performance %i and health %i do not qualify', (performance, health) => {
    Object.assign(user, { age: 19, universityEnrolled: true });
    random.mockReturnValueOnce(0);
    join('baseball');
    user.schoolActivities.records['university/baseball'].performance = performance;
    user.health = health;
    advance();
    expect(user.schoolActivities.invite).toBeUndefined();
});

test('major award boosts a qualified prospect and the season resolves only once', () => {
    Object.assign(user, { age: 19, universityEnrolled: true, skills: {
        football: { xp: 100, certified: true }, conditioning: { xp: 100 }
    } });
    join('football');
    const record = user.schoolActivities.records['university/football'];
    record.performance = 83;
    random.mockReturnValueOnce(0).mockReturnValueOnce(0.2);
    advance();
    game.completeActivitySeason(user, jest.fn());
    expect(record).toMatchObject({ years: 1, awards: 1, performance: 85 });
    game.universityContract(user, true);
    expect(user.schoolActivities.invite.deal.round).toBe('round2');
});

test('a current offer gets priority even with a job and clears when enrollment is interrupted', () => {
    recruit('soccer');
    user.jobTitle = 'Barista';
    expect(needsWorkAttention(user)).toBe(true);
    expect(buildRecommendations(user)[0].action).toBe('proRecruitment');
    const record = user.schoolActivities.records['university/soccer'];
    game.initPrisonState(user, { sentenceYears: 1 });
    expect(user.schoolActivities.active).toEqual({});
    expect(game.currentProInvite(user)).toBeNull();
    expect(user.schoolActivities.records['university/soccer']).toBe(record);
    expect(join('chess')).toBeUndefined();
});

test('an early diploma does not trigger high school graduation during university', () => {
    Object.assign(user, { age: 17, highSchoolGraduated: true, universityEnrolled: true });
    join('chess');
    advance();
    expect(user.isStudent).toBe(true);
    expect(user.universitySchoolYear).toBe(1);
    expect(user.schoolActivities.active.club).toBe('chess');
});

test('zero grades survive a save and cannot become scholarship-eligible on reload', () => {
    user.schoolPerformance = 0;
    reload();
    expect(user.schoolPerformance).toBe(0);
    expect(game.fullRideChance(user, 'soccer', { performance: 100, effort: 3, years: 3 })).toBe(0);
});

test('offer uses league pay scaled exactly once and is unavailable at mandatory retirement', () => {
    recruit('basketball');
    const offer = game.universityContract(user, true);
    const expected = game.generateAthleteContract('basketball', 0, 0, true, 'round2', user.city);
    expect(offer).toMatchObject(expected);
    user.age = 41;
    advance();
    expect(user.schoolActivities.invite).toBeUndefined();
});
