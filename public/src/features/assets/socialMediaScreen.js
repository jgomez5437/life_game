import { state, addLog } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import {
    platforms, events, ranks, socialSummary, accessIssue, actionIssue, createAccount,
    postLimit, formatBonus, applyForStatus, sponsorOffer, declineOffer, publishPost, respondToEvent
} from '../../core/logic/socialMediaLogic.js';

const number = n => n.toLocaleString('en-US');
const money = Utils.formatMoney;
const rate = value => money(Math.floor(value)) + (value % 1 ? value.toFixed(2).slice(-3) : '');
const signed = n => (n > 0 ? '+' : '') + number(n);
const audience = id => id === 'youtube' ? 'subscribers' : 'followers';
const badge = '<i class="fas fa-circle-check text-sky-400" aria-label="Verified" title="Verified"></i>';

// Keep platform marks visible when the shared icon font is unavailable.
const note = 'M13 2h3.6c.2 3.2 2.2 5.1 5.4 5.4V11a10 10 0 0 1-5.4-1.7v6.3a6.7 6.7 0 1 1-7.9-6.5v3.7a3.1 3.1 0 1 0 4.3 2.8Z';
const marks = {
    instagram: '<g stroke="currentColor" fill="none" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="6"/><circle cx="12" cy="12" r="4.7"/></g><circle cx="18" cy="6" r="1.3"/>',
    youtube: '<path fill-rule="evenodd" d="M12 3.6C1 3.6 0 4 0 12s1 8.4 12 8.4S24 20 24 12s-1-8.4-12-8.4ZM9.6 8.2v7.6l6.6-3.8Z"/>',
    facebook: '<path d="M14.3 23V13h3.4l.6-4h-4V6.5c0-1.1.4-1.8 2-1.8h2.2V1.2A23 23 0 0 0 15.3 1C12 1 10 3 10 6.3V9H6.5v4H10v10Z"/>',
    tiktok: `<path fill="#25f4ee" transform="translate(-1 -1)" d="${note}"/><path fill="#fe2c55" transform="translate(1 1)" d="${note}"/><path d="${note}"/>`,
    x: '<path d="M18.9 2H22l-7.5 8.6L23.3 22h-6.9L11 15 4.9 22H1.8l7.8-8.9L1.2 2h7.1l4.9 6.5L18.9 2Zm-1.2 18h1.9L7.2 3.9H5.1L17.7 20Z"/>'
};

function logo(id) {
    return `<span class="sm-logo sm-${id}" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="25" height="25" fill="currentColor">${marks[id]}</svg>
    </span>`;
}

function button(id, action, label, style = '', disabled = false) {
    return `<button type="button" class="sm-button ${style}" data-action="socialAction"
        data-args="${id},${action}" ${disabled ? 'disabled' : ''}>${label}</button>`;
}

function stats(items) {
    return `<div class="sm-stats">${items.map(([value, label]) =>
        `<div><b>${value}</b><small>${label}</small></div>`).join('')}</div>`;
}

function dashboard(user) {
    const summary = socialSummary(user);
    const accounts = user.socialMedia?.accounts || {};
    return `<section class="sm-panel sm-banner">
        <div class="sm-row">
            <div class="sm-avatar">${renderAvatar(user)}</div>
            <div><small>Creator rank</small><h3>${summary.rank}</h3></div>
        </div>
        ${stats([[number(summary.followers), 'Total following'], [Utils.formatCompactMoney(summary.earnings), 'This year'], [Utils.formatCompactMoney(summary.lifetime), 'Lifetime']])}
    </section>
    <div class="sm-row"><h3>Platforms</h3><small>${Object.keys(accounts).length} of 5 active</small></div>
    ${Object.entries(platforms).map(([id, p]) => {
        const a = accounts[id];
        return `<button class="sm-panel sm-row sm-platform" data-action="renderSocialMedia" data-args="${id}">
            ${logo(id)}
            <span class="sm-fill"><strong>${p.name} ${a?.verified ? badge : ''}</strong>
                <small>${a ? `@${Utils.escapeHtml(a.handle)} · ${number(a.followers)} ${audience(id)}` : p.focus}</small></span>
            <span class="sm-tag">${a ? a.event ? 'New event' : `${postLimit - a.posts} left` : '+ Create'}</span>
        </button>`;
    }).join('')}
    <small>All accounts are simulated. Your biggest audience determines your rank. Inactive accounts lose 5% of their following each year.</small>`;
}

function signup(user, id) {
    const p = platforms[id];
    const suggested = (user.username || user.name || '').replace(/[^a-z0-9_]/gi, '').slice(0, 20);
    return `<section class="sm-panel">
        <div class="sm-row">${logo(id)}<div><h3>Join ${p.name}</h3><small>${p.focus}</small></div></div>
        <p>Choose a username for your simulated account. No real login or password is needed.</p>
        <label for="social-handle">Username</label>
        <input id="social-handle" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false"
            placeholder="your_handle" value="${suggested.length >= 3 ? suggested : ''}">
        <small>3–20 letters, numbers or underscores</small>
        ${button(id, 'create', 'Create account', 'sm-primary')}
    </section>`;
}

function opportunities(user, id, a) {
    const p = platforms[id];
    const offer = sponsorOffer(user, id);
    const promoIssue = actionIssue(user, id, 'promo');
    const adsIssue = actionIssue(user, id, 'apply');
    const verifyIssue = actionIssue(user, id, 'verify');
    return `<section class="sm-panel">
        <h3>Brand deals</h3>
        ${offer ? `<div class="sm-row"><strong>${offer.format}</strong><strong class="sm-green">${money(offer.fee)}</strong></div>
            <small>${a.exclusive ? 'Exclusive' : offer.tier >= 3 ? 'Celebrity' : offer.tier === 2 ? 'Premium' : 'Sponsored'} · Uses one post · ${offer.risky ? 'Poor audience fit. Higher risk of backlash.' : 'Good audience fit.'}</small>
            <div class="sm-row">${button(id, 'decline', 'Decline')}${button(id, 'promo', 'Post promo', 'sm-primary')}</div>`
            : `<small>Age 18+ · 1,000 ${audience(id)} · Up to 2 per year</small>${button(id, 'promo', promoIssue, '', true)}`}
    </section>
    <section class="sm-panel">
        <h3>Monetization</h3>
        <small>Age 18+ · ${number(p.minimum)} ${audience(id)} · 3 posts · Good standing</small>
        <p>Earn ${rate(p.rates[0])}–${rate(p.rates[1])} per 1,000 views on future organic posts.</p>
        ${button(id, 'apply', a.monetized ? a.warning ? 'Ad earnings paused this year' : '✓ Monetized' : adsIssue || 'Apply for monetization', '', !!adsIssue)}
        <h3>Verification</h3>
        <small>Age 18+ · 50,000 ${audience(id)} · Good standing</small>
        <p>A verified badge boosts reach by 10% and brand fees by 15%.</p>
        ${button(id, 'verify', a.verified ? '✓ Verified' : verifyIssue || 'Request verification', '', !!verifyIssue)}
    </section>`;
}

function profile(user, id, a) {
    const p = platforms[id];
    const next = ranks.find(([min]) => min > a.followers);
    const issue = actionIssue(user, id, 'post');
    const event = events[a.event];
    return `<section class="sm-panel sm-banner">
        <div class="sm-row">
            ${logo(id)}
            <div class="sm-fill"><h3>@${Utils.escapeHtml(a.handle)} ${a.verified ? badge : ''}</h3><small>${p.name} · ${p.focus}</small></div>
            <div class="sm-avatar">${renderAvatar(user)}</div>
        </div>
        ${stats([[number(a.followers), audience(id)], [a.engagement + '%', 'Engagement'], [number(a.totalPosts), 'Posts']])}
        ${next ? `<progress max="${next[0]}" value="${a.followers}" aria-label="Progress to ${next[1]}"></progress>
            <small>${number(next[0] - a.followers)} more to reach ${next[1]}</small>` : '<strong>Internet Legend</strong>'}
        <small>${money(a.earnings)} this year · ${money(a.lifetime)} lifetime</small>
    </section>
    ${event ? `<section class="sm-panel sm-event"><small>Creator event</small><h3>${event[0]}</h3>
        ${button(id, 'event,0', event[1], 'sm-primary')}${button(id, 'event,1', event[2])}</section>` : ''}
    <section class="sm-panel">
        <div class="sm-row"><h3>New post</h3><span class="sm-tag">${postLimit - a.posts} of ${postLimit} left</span></div>
        ${issue ? `<small>${issue}</small>` : `<div class="sm-grid">${p.formats.map(format =>
            button(id, `post,${format}`, format + (formatBonus(user, format) ? ' ★' : ''))).join('')}</div>
            <small>Tap a format to publish. Vary your posts to keep fans engaged. ${p.formats.some(f => formatBonus(user, f)) ? '★ Skill bonus.' : ''}${id === 'x' ? ' Hot takes can trigger backlash.' : ''}</small>`}
    </section>
    ${opportunities(user, id, a)}
    ${a.history.length ? `<section class="sm-panel"><h3>Recent posts</h3>${a.history.map(post =>
        `<div class="sm-row"><div class="sm-fill"><strong>${post.format} · ${post.removed ? 'Removed' : post.outcome}</strong>
            <small>Age ${post.age} · ${number(post.views)} views · ${money(post.revenue)}</small></div>
            <b>${signed(post.change)}</b></div>`).join('')}</section>` : ''}`;
}

export function renderSocialMedia(id) {
    const user = state.gameState?.user;
    const issue = accessIssue(user);
    if (issue) return UI.showModal('Social Media locked', issue);
    const platform = Object.hasOwn(platforms, id) && platforms[id];
    const account = user.socialMedia?.accounts?.[id];
    UI.updateBottomNav('assets');
    document.getElementById('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto sm-screen">
            <div class="sm-row">
                <button class="sm-back" data-action="${platform ? 'renderSocialMedia' : 'renderAssets'}">
                    <i class="fas fa-arrow-left"></i> ${platform ? 'Social Media' : 'Assets'}
                </button>
                <h2>${platform ? platform.name : 'Social Media'}</h2>
            </div>
            <div class="sm-scroll">${!platform ? dashboard(user) : account ? profile(user, id, account) : signup(user, id)}</div>
        </div>`;
}

export function socialAction(id, action, value) {
    const user = state.gameState?.user;
    if (!Object.hasOwn(platforms, id)) return;
    let result;
    switch (action) {
        case 'create': result = createAccount(user, id, document.getElementById('social-handle')?.value); break;
        case 'post': result = publishPost(user, id, value); break;
        case 'promo': result = publishPost(user, id, 'promo'); break;
        case 'decline': result = declineOffer(user, id); break;
        case 'apply':
        case 'verify': result = applyForStatus(user, id, action); break;
        case 'event': result = respondToEvent(user, id, value); break;
        default: return;
    }
    if (result.error) return UI.showModal('Social Media', result.error);
    const { post, milestone, viral } = result;
    const platform = platforms[id].name;
    const a = user.socialMedia.accounts[id];
    if (milestone) addLog(`Reached ${number(milestone[0])} ${audience(id)} on ${platform}! ${milestone[1]}`, 'major');
    if (viral) addLog(`Your ${platform} post went viral with ${number(post.views)} views!`, 'major');
    if (result.approved || action === 'create') addLog(result.message, 'good');
    UI.updateHeader(user);
    saveGame();
    renderSocialMedia(id);
    if (post) {
        const title = viral ? `${post.outcome}!` : `${post.format} · ${post.outcome}`;
        const body = `<div class="sm-panel">
            ${stats([[number(post.views), 'Views'], [number(post.likes), 'Likes'], [number(post.comments), 'Comments']])}
            <strong>${signed(post.change)} ${audience(id)} · ${money(post.revenue)} earned</strong>
            ${a.event ? '<p>New creator event! Choose your response on your profile.</p>' : ''}
        </div>`;
        UI.showModal(title, body, milestone ? () => showMilestone(milestone, platform) : null);
    } else if (action === 'event') {
        UI.showModal('Creator event', `${result.message} ${signed(result.change)} ${audience(id)} · ${result.engagement}% engagement`,
            milestone ? () => showMilestone(milestone, platform) : null);
    } else if (action !== 'create') {
        UI.showModal(platform, result.message);
    }
}

function showMilestone([minimum, title], platform) {
    UI.showModal(`🏆 ${title}`, `You reached ${number(minimum)} on ${platform}!`);
}
