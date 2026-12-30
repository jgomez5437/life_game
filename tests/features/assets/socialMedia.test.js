import { jest } from '@jest/globals';
import { state } from '../../../public/src/core/state.js';
import { loadSlot, saveToSlot, migrateState } from '../../../public/src/core/saveSlotManager.js';
import { captureAnnualSnapshot } from '../../../public/src/core/timeMachine.js';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { UI } from '../../../public/src/ui/ui.js';
import { routeHandlers, parseActionArgs } from '../../../public/src/core/actionRouter.js';
import { renderAssets } from '../../../public/src/features/assets/assetsScreen.js';
import { buildRecommendations, needsWorkAttention, needsAssetsAttention } from '../../../public/src/core/recommendations.js';
import { harvestLifeProfile } from '../../../public/src/core/logic/eulogyProfileLogic.js';
import { ageUp, continueAsChild, renderLifeDashboard } from '../../../public/src/features/player/mainScreen.js';
import { handleFinances } from '../../../public/src/features/player/ageUpHandlers.js';
import {
    platforms, createAccount, socialSummary, applyForStatus, sponsorOffer, declineOffer, publishPost,
    closeSocialYear, respondToEvent, restoreSocialMedia, actionIssue
} from '../../../public/src/core/logic/socialMediaLogic.js';

const normal = () => 0.5;
let user;
function account(id = 'youtube', extra = {}) {
    expect(createAccount(user, id, 'my_channel').error).toBeUndefined();
    return Object.assign(user.socialMedia.accounts[id], extra);
}

beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="game-container"></div><div id="modal-overlay" class="hidden"></div>';
    user = { username: 'Alex', age: 18, country: 'United States', money: 2000, health: 100, assets: [], relationships: [], purchases: [] };
    state.gameState = { _slotId: 'slot_1', user, lifeLog: [], snapshots: [] };
});
afterEach(() => jest.restoreAllMocks());

test('access uses current country and age, preserving existing underage accounts', () => {
    user.age = 12;
    expect(createAccount(user, 'x', 'test').error).toMatch(/13/);
    user.age = 13;
    const a = account('x', { followers: 20000 });
    expect(publishPost(user, 'x', 'News', normal).post).toBeDefined();
    user.country = 'Australia';
    expect(publishPost(user, 'x', 'News').error).toMatch(/16/);
    expect(createAccount(user, 'facebook', 'test').error).toMatch(/16/);
    user.age = 16;
    expect(publishPost(user, 'x', 'News', normal).post).toBeDefined();
    expect(a.totalPosts).toBe(2);
    user.inPrison = true;
    expect(publishPost(user, 'x', 'News').error).toBeTruthy();
});

test('no unsafe handles, duplicate accounts, invalid platforms or unsupported formats', () => {
    expect(createAccount(user, 'x', '<script>').error).toBeTruthy();
    expect(createAccount(user, '__proto__', 'test').error).toBeTruthy();
    const a = account();
    expect(createAccount(user, 'youtube', 'test').error).toBeTruthy();
    expect(publishPost(user, 'youtube', 'Meme').error).toBeTruthy();
    expect(a.posts).toBe(0);
});

test('age 17 blocks promos, ads and verification regardless of follower count', () => {
    const a = account('youtube', { totalPosts: 10, followers: 60000 });
    user.age = 17;
    for (const action of ['verify', 'apply']) expect(applyForStatus(user, 'youtube', action).error).toMatch(/18/);
    expect(sponsorOffer(user, 'youtube')).toBeNull();
    expect(publishPost(user, 'youtube', 'promo').error).toMatch(/18/);
    expect(a.earnings).toBe(0);
});

test.each(Object.entries(platforms))('%s has independent thresholds, reviews and earning rates', (id, p) => {
    const a = account(id, { followers: p.minimum - 1 });
    expect(actionIssue(user, id, 'apply')).toMatch(/Reach/);
    a.followers++;
    expect(actionIssue(user, id, 'apply')).toMatch(/3 posts/);
    a.totalPosts = 3;
    expect(applyForStatus(user, id, 'apply', () => 0.999).approved).toBe(false);
    expect(applyForStatus(user, id, 'apply').error).toMatch(/next year/);
    user.age++;
    expect(applyForStatus(user, id, 'apply', normal).approved).toBe(true);
    const { post } = publishPost(user, id, p.formats[0], normal);
    expect(post.revenue).toBe(Math.floor(post.views / 1000 * (p.rates[0] + p.rates[1]) / 2));
    expect(user.money).toBe(2000 + post.revenue);
    expect(a.lifetime).toBe(post.revenue);
});

test('a new account can go mega viral and reach milestones, while repeating a format costs engagement', () => {
    const a = account();
    const result = publishPost(user, 'youtube', 'Cooking', () => 0.999);
    expect(result.post.outcome).toBe('Mega viral');
    expect(result.milestone[0]).toBeGreaterThanOrEqual(100000);
    expect(socialSummary(user).rank).toBe(result.milestone[1]);
    const before = a.engagement;
    publishPost(user, 'youtube', 'Cooking', normal);
    expect(a.engagement).toBeLessThan(before);
});

test('post budgets reset per platform, with decay for idle accounts and no double credit', () => {
    const a = account('youtube', { monetized: true });
    const b = account('facebook', { followers: 1000 });
    for (let i = 0; i < 5; i++) publishPost(user, 'youtube', 'Vlog', normal);
    expect(publishPost(user, 'youtube', 'Vlog').error).toMatch(/Age up/);
    expect(b.posts).toBe(0);
    const money = user.money;
    user.age++;
    expect(closeSocialYear(user)).toEqual({ earnings: money - 2000, lost: 50 });
    expect(user.money).toBe(money);
    expect(a.posts).toBe(0);
    expect(b.followers).toBe(950);
    expect(a.earnings).toBe(0);
    expect(a.lifetime).toBe(money - 2000);
});

test('verification increases offers, promos consume slots and declining does not', () => {
    const a = account('instagram', { followers: 50000 });
    const first = sponsorOffer(user, 'instagram');
    expect(applyForStatus(user, 'instagram', 'verify', normal).approved).toBe(true);
    const verified = sponsorOffer(user, 'instagram');
    expect(verified.fee).toBeCloseTo(first.fee * 1.15, -1);
    publishPost(user, 'instagram', 'promo', normal);
    expect(user.money).toBe(2000 + verified.fee);
    expect(a.posts).toBe(1);
    expect(declineOffer(user, 'instagram').error).toBeUndefined();
    expect(a.posts).toBe(1);
    expect(sponsorOffer(user, 'instagram')).toBeNull();
});

test('events have consequences, block further posting and cannot be replayed', () => {
    const a = account('youtube', { followers: 2000, event: 'warning' });
    expect(publishPost(user, 'youtube', 'Vlog').error).toBeTruthy();
    respondToEvent(user, 'youtube', 1);
    expect(a.warning).toBe(true);
    expect(respondToEvent(user, 'youtube', 0).error).toBeTruthy();
    expect(sponsorOffer(user, 'youtube')).toBeNull();
    user.age++;
    closeSocialYear(user);
    expect(sponsorOffer(user, 'youtube')).toBeTruthy();
});

test('taxable creator revenue is assessed once on age-up alongside other income', async () => {
    const a = account('facebook', { followers: 10000000 });
    publishPost(user, 'facebook', 'promo', normal);
    const paid = a.earnings;
    const tax = GameLogic.calculateAnnualTaxBreakdown(user);
    expect(tax.taxableIncome).toBe(paid);
    expect(tax.incomeTax).toBeGreaterThan(0);
    const { cashflow } = GameLogic.calculateFinancialBreakdown(user);
    expect(cashflow.incomeItems.find(i => i.id === 'social_media').annual).toBe(paid);
    user.age++;
    await handleFinances(user);
    expect(user.lastAnnualTaxPaid).toBe(tax.totalAnnualTax);
    expect(user.money).toBeLessThanOrEqual(2000 + paid - tax.totalAnnualTax);
    expect(GameLogic.calculateAnnualTaxBreakdown(user).taxableIncome).toBe(0);
});

test('save slots and snapshots preserve earnings, post limits and events', () => {
    const a = account('youtube', { monetized: true, followers: 10000 });
    publishPost(user, 'youtube', 'Gaming', normal);
    a.event = 'past';
    captureAnnualSnapshot(state.gameState);
    const original = JSON.parse(JSON.stringify(user.socialMedia));
    saveToSlot();
    a.earnings++;
    loadSlot('slot_1');
    expect(state.gameState.user.socialMedia).toEqual(original);
    expect(migrateState(state.gameState.snapshots[0].data).user.socialMedia).toEqual(original);
    expect(restoreSocialMedia(null)).toEqual({ accounts: {} });
    expect(restoreSocialMedia({ accounts: { x: { handle: '<script>' } } }).accounts).toEqual({});
});

test('free Assets flow through lazy routed actions, username input, posting and results', async () => {
    const modal = jest.spyOn(UI, 'showModal').mockImplementation(() => {});
    async function press(selector) {
        const el = document.querySelector(selector);
        expect(el).toBeTruthy();
        await routeHandlers[el.dataset.action](...parseActionArgs(el.dataset.args));
    }
    renderAssets();
    await press('[data-action="renderSocialMedia"]');
    expect(document.querySelectorAll('.sm-platform')).toHaveLength(5);
    expect(document.querySelectorAll('.sm-platform .sm-logo svg')).toHaveLength(5);
    await press('[data-args="tiktok"]');
    document.getElementById('social-handle').value = 'test_creator';
    await press('[data-args="tiktok,create"]');
    expect(document.body.textContent).toContain('@test_creator');
    await press('[data-args="tiktok,post,Dance"]');
    expect(state.gameState.user.socialMedia.accounts.tiktok.posts).toBe(1);
    expect(modal.mock.calls.at(-1)[1]).toContain('Views');
});

test('an accepted promo saves immediately and survives reload without paying twice', async () => {
    jest.spyOn(UI, 'showModal').mockImplementation(() => {});
    account('instagram', { followers: 200000, peak: 200000 });
    const { fee } = sponsorOffer(user, 'instagram');
    await routeHandlers.renderSocialMedia('instagram');
    const accept = document.querySelector('[data-args="instagram,promo"]');
    expect(accept.disabled).toBe(false);
    await routeHandlers.socialAction(...parseActionArgs(accept.dataset.args));
    loadSlot('slot_1');
    const saved = state.gameState.user;
    expect(saved.money).toBe(2000 + fee);
    expect(saved.socialMedia.accounts.instagram).toMatchObject({ earnings: fee, lifetime: fee, posts: 1, promos: 1 });
    expect(saved.socialMedia.accounts.instagram.history[0].revenue).toBe(fee);
});

test('skill bonuses increase matching reach and a second sponsorship closes offers for the year', () => {
    account('youtube', { followers: 10000 });
    const trained = JSON.parse(JSON.stringify(user));
    trained.skills = { culinary: { xp: 100 } };
    const views = publishPost(user, 'youtube', 'Cooking', normal).post.views;
    expect(publishPost(trained, 'youtube', 'Cooking', normal).post.views).toBeGreaterThan(views);
    publishPost(user, 'youtube', 'promo', normal);
    publishPost(user, 'youtube', 'promo', normal);
    expect(publishPost(user, 'youtube', 'promo', normal).error).toMatch(/next year/);
    expect(sponsorOffer(user, 'youtube')).toBeNull();
});

test('locked Assets shows the current threshold and cannot open the signup screen', async () => {
    const modal = jest.spyOn(UI, 'showModal').mockImplementation(() => {});
    user.country = 'Australia';
    user.age = 15;
    renderAssets();
    expect(document.querySelector('[data-action="renderSocialMedia"]').textContent).toContain('Unlocks Age 16');
    await routeHandlers.renderSocialMedia('instagram');
    expect(document.getElementById('social-handle')).toBeNull();
    expect(modal).toHaveBeenCalledWith(expect.any(String), expect.stringContaining('16'));
});

test('a paid creator has a role and a dashboard shortcut without displacing school, a job or a business', () => {
    account('instagram', { followers: 100000 });
    expect(needsWorkAttention(user)).toBe(true);
    publishPost(user, 'instagram', 'promo', normal);
    expect(GameLogic.checkLifeStatus(user)).toBe('Social Media Creator');
    expect(needsWorkAttention(user)).toBe(false);
    expect(buildRecommendations(user).map(r => r.id)).toContain('creator');
    expect(buildRecommendations(user).map(r => r.id)).not.toContain('alert-unemployed');
    expect(GameLogic.generateLifeSuggestions(user).map(s => s.title)).not.toContain('Seek Employment');
    renderLifeDashboard();
    expect(document.querySelector('[title="View Social Media"]').dataset.action).toBe('renderSocialMedia');
    expect(GameLogic.checkLifeStatus({ ...user, universityEnrolled: true })).toBe('University Student');
    expect(GameLogic.checkLifeStatus({ ...user, jobTitle: 'Banker' })).toBe('Banker');
    expect(GameLogic.checkLifeStatus({ ...user, hasBusiness: true })).toBe('CEO & Founder');
    user.age++;
    closeSocialYear(user);
    expect(GameLogic.checkLifeStatus(migrateState({ user }).user)).toBe('Social Media Creator');
    user.age++;
    closeSocialYear(user);
    expect(needsWorkAttention(user)).toBe(true);
});

test('a creator event has a direct link and does not claim a property needs attention', async () => {
    const a = account('tiktok');
    publishPost(user, 'tiktok', 'Comedy', normal);
    a.event = 'warning';
    expect(needsAssetsAttention(user)).toBe(true);
    const recs = buildRecommendations(user);
    expect(recs.some(r => r.id === 'alert-assets')).toBe(false);
    const event = recs.find(r => r.id === 'creator-event');
    await routeHandlers[event.action](...event.args);
    expect(document.body.textContent).toContain('content warning');
    respondToEvent(user, 'tiktok', 0);
    expect(needsAssetsAttention(user)).toBe(false);
    expect(migrateState({ user }).user.socialMedia.accounts.tiktok.history[0].removed).toBe(true);
});

test('prison age-up taxes only income already received from posts and resets annual earnings', async () => {
    account('youtube', { followers: 10000000 });
    publishPost(user, 'youtube', 'promo', normal);
    const tax = GameLogic.calculateAnnualTaxBreakdown(user).incomeTax;
    expect(tax).toBeGreaterThan(0);
    Object.assign(user, { inPrison: true, prisonSentenceRemaining: 4, cellmate: { name: 'Joe' }, jobTitle: 'Old job', jobSalary: 85000 });
    jest.spyOn(GameLogic, 'checkMortality').mockReturnValue({ isDead: false });
    await ageUp();
    expect(state.gameState.user.lastAnnualTaxPaid).toBe(tax);
    expect(socialSummary(state.gameState.user).earnings).toBe(0);
    expect(GameLogic.calculateAnnualTaxBreakdown(state.gameState.user).totalAnnualTax).toBe(0);
});

test('a creator legacy is recorded but accounts and pending offers stay with the parent', () => {
    user.age = 55;
    account('youtube', { followers: 200000 });
    publishPost(user, 'youtube', 'promo', normal);
    user.lifeStatus = 'Deceased';
    user.relationships = [{ id: 234, type: 'Daughter', category: 'child', age: 19, name: 'Taylor' }];
    expect(harvestLifeProfile(user).jobTitle).toBe('Social Media Creator');
    const estate = user.money;
    continueAsChild(0);
    expect(state.gameState.pastLives[0].occupation).toBe('Social Media Creator');
    expect(state.gameState.user.socialMedia.accounts).toEqual({});
    expect(state.gameState.user.money).toBe(estate);
});

test('creator income combines with wages and business salary in both cashflow and the taxable total', () => {
    Object.assign(user, { hasBusiness: true, ceoSalary: 1500, jobTitle: 'Teacher', jobSalary: 46000 });
    account('youtube', { followers: 1000000 });
    account('facebook', { followers: 500000 });
    publishPost(user, 'youtube', 'promo', normal);
    publishPost(user, 'facebook', 'promo', normal);
    const total = 46000 + 12 * 1500 + socialSummary(user).earnings;
    expect(GameLogic.calculateAnnualTaxBreakdown(user).taxableIncome).toBe(total);
    expect(GameLogic.calculateFinancialBreakdown(user).cashflow.annualIncome).toBe(total);
});
