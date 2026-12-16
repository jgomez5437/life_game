import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { migrateState } from '../../../public/src/core/stateMigration.js';
import { buildCampaignModalHtml } from '../../../public/src/features/career/politicianCampaignModal.js';

function candidate(office, strategy, rng) {
    const elite = strategy === 'optimized';
    const user = {
        age: 45, health: 90, happiness: 80, isAlive: true, lifeStatus: 'Alive',
        country: 'United States', city: 'Chicago', money: 50000000,
        looks: elite ? 100 : 50, smarts: elite ? 100 : 60,
        skills: { leadership: { xp: elite ? 100 : 30 } },
        universityGraduated: elite, major: 'Political Science',
        gradSchoolDegree: elite ? 'Juris Doctor in Law' : null,
        politicalCareer: {
            highestTierReached: office.tier - 1,
            officesHeld: GameLogic.POLITICAL_OFFICES.slice(0, office.tier - 1).map(o => o.key),
            campaignWarChest: elite ? 3 * office.recommendedWarChest : 0
        }
    };
    const result = GameLogic.startPoliticalCampaign(user, office.key, 'Independent', rng);
    if (!result.ok) throw Error(result.message);
    return user;
}

const school = GameLogic.POLITICAL_OFFICES[0];
const midpoint = () => 0.5;

test('old campaign polls normalize on load, with symmetric vote limits', () => {
    for (const [player, rival] of [[96, 4], [4, 96]]) {
        const user = candidate(school, 'ordinary', midpoint);
        const camp = user.politicalCareer.activeCampaign;
        camp.pollSupport = player;
        camp.rival.pollSupport = rival;
        const saved = migrateState({ user }).user;
        const restored = saved.politicalCareer.activeCampaign;
        expect(restored.pollSupport).toBe(player > 50 ? 70 : 30);
        expect(restored.rival.pollSupport).toBe(100 - restored.pollSupport);
        const result = GameLogic.resolveElectionDay(saved, () => player > 50 ? 0.99 : 0);
        expect(result.voteShare).toBe(restored.pollSupport);
        expect(result.rivalVoteShare).toBe(restored.rival.pollSupport);
    }
});

test('undecided voters split evenly and debates only affect polling once', () => {
    const user = candidate(school, 'ordinary', midpoint);
    const camp = user.politicalCareer.activeCampaign;
    camp.pollSupport = 48;
    camp.rival.pollSupport = 42;
    camp.debateScore = 18;
    const result = GameLogic.resolveElectionDay(user, midpoint);
    expect(result.voteShare).toBe(53);
    expect(result.rivalVoteShare).toBe(47);
});

test('outreach and fundraising show actual diminishing gains and preserve fractions', () => {
    const user = candidate(school, 'optimized', midpoint);
    const camp = user.politicalCareer.activeCampaign;
    camp.pollSupport = 55;
    expect(GameLogic.runCampaignActivity(user, 'rally').pollGain).toBe(1);
    camp.pollSupport = 61;
    expect(buildCampaignModalHtml(user)).toContain('+0.75% Poll');
    expect(GameLogic.runCampaignActivity(user, 'tv_ads').pollGain).toBe(0.75);
    GameLogic.fundraiseForCampaign(user, 'grassroots', midpoint);
    expect(camp.pollSupport).toBe(62);
    GameLogic.fundraiseForCampaign(user, 'pac', midpoint);
    expect(camp.pollSupport).toBe(62);
    expect(user.politicalCareer.scandalHeat).toBeGreaterThan(0);
});

test('attack ads can backfire and targeted ads respect both polling floors', () => {
    const user = candidate(school, 'optimized', midpoint);
    const camp = user.politicalCareer.activeCampaign;
    expect(GameLogic.runAttackAd(user, () => 0)).toMatchObject({
        backfired: true, playerGain: -1, rivalDrop: -2, heatGain: 13
    });
    camp.rival.weaknessDiscovered = true;
    camp.pollSupport = 69.75;
    camp.rival.pollSupport = 30.25;
    expect(GameLogic.runAttackAd(user, midpoint)).toMatchObject({
        targeted: true, playerGain: 0.25, rivalDrop: 0.25, heatGain: 7
    });
    expect(camp.pollSupport).toBe(70);
    expect(camp.rival.pollSupport).toBe(30);
});

function simulate(office, strategy, rng) {
    const user = candidate(office, strategy, rng);
    if (strategy !== 'weak') {
        const elite = strategy === 'optimized';
        for (let i = 0; i < (elite ? 3 : 2); i++) GameLogic.fundraiseForCampaign(user, 'grassroots', rng);
        const actions = elite ? Array(4).fill('tv_ads') : ['rally', 'canvass'];
        for (const action of actions) {
            const result = GameLogic.runCampaignActivity(user, action);
            if (!result.ok) throw Error(result.message);
        }
        for (let i = 0; i < 3; i++) {
            const { choices } = GameLogic.getActiveDebateQuestion(user);
            const best = Math.max(...choices.map(c => c.supportDelta));
            const index = elite ? choices.findIndex(c => c.supportDelta === best) : Math.floor(rng() * choices.length);
            const answer = GameLogic.answerDebateQuestion(user, index);
            if (!answer.ok || Math.abs(answer.supportDelta) > 3) throw Error('Invalid debate swing');
        }
    }
    return GameLogic.resolveElectionDay(user, rng).voteShare;
}

test.each(GameLogic.POLITICAL_OFFICES)('$key keeps ordinary races competitive and rewards preparation', office => {
    let seed = 1234;
    const rng = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
    const run = strategy => Array.from({ length: 100 }, () => simulate(office, strategy, rng));
    const weak = run('weak');
    const ordinary = run('ordinary');
    const optimized = run('optimized');
    const mean = votes => votes.reduce((a, b) => a + b) / votes.length;
    const close = ordinary.filter(v => v >= 40 && v <= 60).length;
    expect(mean(weak)).toBeLessThan(mean(ordinary));
    expect(mean(ordinary)).toBeLessThan(mean(optimized));
    expect(close).toBeGreaterThan(75);
    expect(Math.max(...optimized)).toBeGreaterThanOrEqual(65);
    expect(Math.max(...optimized)).toBeLessThanOrEqual(70);
});
