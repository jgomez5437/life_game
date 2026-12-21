// Simulated creator rules. Follower thresholds and payouts are game balance values.
export const platforms = {
    instagram: { name: 'Instagram', formats: ['Selfie', 'Lifestyle', 'Fitness', 'Fashion', 'Reel'], minimum: 10000, rates: [0.5, 3], focus: 'Higher brand fees' },
    tiktok: { name: 'TikTok', formats: ['Dance', 'Comedy', 'Challenge', 'Trend', 'Music'], minimum: 10000, rates: [0.3, 1.5], focus: 'Best viral odds' },
    youtube: { name: 'YouTube', formats: ['Vlog', 'Gaming', 'Tutorial', 'Documentary', 'Music', 'Cooking'], minimum: 1000, rates: [3, 10], focus: 'Highest ad rates' },
    facebook: { name: 'Facebook', formats: ['Update', 'Photo', 'Video', 'Meme', 'Cooking'], minimum: 5000, rates: [1, 5], focus: 'Steady growth' },
    x: { name: 'X', formats: ['Opinion', 'Joke', 'News', 'Hot take'], minimum: 5000, rates: [0.2, 1], focus: 'Fast engagement' }
};

export const ranks = [
    [0, 'New Creator'], [1000, 'Micro Influencer'], [10000, 'Rising Creator'],
    [100000, 'Internet Personality'], [1000000, 'Social Media Star'],
    [10000000, 'Global Influencer'], [100000000, 'Internet Legend']
];
const rates = [[50, 500], [500, 5000], [5000, 50000], [50000, 250000], [250000, 1000000]];
const brands = ['FreshFit sneakers', 'Moonbeam headphones', 'Sunrise smoothies', 'Arcade Club', 'PixelPro cameras'];
export const events = {
    share: ['A celebrity shared your post!', 'Introduce yourself to their fans', 'Keep it low-key'],
    past: ['An embarrassing clip resurfaced.', 'Laugh along', 'Take it down'],
    challenge: ['Another creator challenged you publicly.', 'Compete for a bigger audience', 'Ignore the challenge'],
    exclusive: ['A brand wants an exclusive deal.', 'Reserve your remaining promos for one double-fee offer', 'Keep regular offers'],
    warning: ['Your latest post got a content warning.', 'Remove it and lose some followers', 'Keep it and lose good standing this year'],
    copy: ['A collaborator copied your idea.', 'Ask for credit publicly', 'Walk away'],
    revival: ['An old post is trending again!', 'Share it with new viewers', 'Stay focused on fresh content']
};
export const postLimit = 5;
export const promoLimit = 2;
export const socialAge = user => user.country === 'Australia' ? 16 : 13;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
const count = (n, max = Number.MAX_SAFE_INTEGER) => Number.isFinite(n) ? clamp(Math.floor(n), 0, max) : 0;
const handlePattern = /^[a-zA-Z0-9_]{3,20}$/;
const audienceCap = 1000000000;
const annualDefaults = { posts: 0, promos: 0, declined: 0, earnings: 0, warning: false, exclusive: false, event: null };
const outcomes = ['Flop', 'Average', 'Successful', 'Viral', 'Mega viral'];
export const rankFor = followers => {
    const safe = Number.isFinite(Number(followers)) ? Number(followers) : 0;
    return ranks.findLast(([minimum]) => safe >= minimum) ?? ranks[0];
};

// A paid creator can also hold a job. Only use this as a fallback role.
export function isWorkingCreator(user) {
    if (accessIssue(user) || user.age < 18) return false;
    return Object.values(user.socialMedia?.accounts || {}).some(a => a.earnings > 0 ||
        a.history?.some(p => p.age <= user.age && p.age >= user.age - 1 && (p.revenue > 0 || a.monetized)));
}

export function pendingCreatorEvent(user) {
    if (accessIssue(user)) return null;
    return Object.keys(platforms).find(id => user.socialMedia?.accounts?.[id]?.event) || null;
}

export function socialSummary(user) {
    if (!user) return { followers: 0, earnings: 0, lifetime: 0, verified: 0, rank: ranks[0][1] };
    const accounts = Object.values(user.socialMedia?.accounts || {}).filter(Boolean);
    const total = key => accounts.reduce((sum, a) => sum + (Number(a[key]) || 0), 0);
    return {
        followers: total('followers'), earnings: total('earnings'), lifetime: total('lifetime'),
        verified: total('verified'), rank: rankFor(Math.max(0, ...accounts.map(a => Number(a.followers) || 0)))[1]
    };
}

export function restoreSocialMedia(raw) {
    const accounts = {};
    for (const [id, platform] of Object.entries(platforms)) {
        const a = raw?.accounts?.[id];
        if (typeof a?.handle !== 'string' || !handlePattern.test(a.handle)) continue;
        const history = Array.isArray(a.history) ? a.history.slice(0, 8)
            .filter(p => p && (platform.formats.includes(p.format) || brands.includes(p.format)) && outcomes.includes(p.outcome))
            .map(p => ({
                format: p.format, outcome: p.outcome, removed: p.removed === true, age: count(p.age), views: count(p.views),
                likes: count(p.likes), comments: count(p.comments), revenue: count(p.revenue),
                change: Number.isFinite(p.change) ? clamp(Math.trunc(p.change), -audienceCap, audienceCap) : 0
            })) : [];
        accounts[id] = {
            handle: a.handle, followers: count(a.followers, audienceCap), engagement: count(a.engagement, 20) || 1,
            posts: count(a.posts, postLimit), promos: count(a.promos, promoLimit), declined: count(a.declined, promoLimit),
            totalPosts: count(a.totalPosts), earnings: count(a.earnings), lifetime: count(a.lifetime),
            monetized: a.monetized === true, verified: a.verified === true, warning: a.warning === true,
            exclusive: a.exclusive === true, event: typeof a.event === 'string' && Object.hasOwn(events, a.event) ? a.event : null,
            verificationAge: count(a.verificationAge), applicationAge: count(a.applicationAge),
            peak: Math.max(count(a.peak, audienceCap), count(a.followers, audienceCap)), history
        };
    }
    return { accounts };
}

export function accessIssue(user) {
    const health = user?.health ?? user?.stats?.health ?? 100;
    if (!user || user.isAlive === false || user.isDead || user.inPrison || user.prison?.inPrison || user.lifeStatus === 'Deceased' || (typeof health === 'number' && health <= 0)) {
        return 'Social media is unavailable.';
    }
    if (!(user.age >= socialAge(user))) return `Unlocks at age ${socialAge(user)}${user.country === 'Australia' ? ' in Australia' : ''}.`;
    return '';
}

export function createAccount(user, id, username) {
    const error = accessIssue(user);
    if (error) return { error };
    if (!Object.hasOwn(platforms, id) || user.socialMedia?.accounts?.[id]) return { error: 'Choose an available platform.' };
    const handle = (typeof username === 'string' ? username : '').trim().replace(/^@/, '');
    if (!handlePattern.test(handle)) return { error: 'Use 3–20 letters, numbers or underscores.' };
    user.socialMedia ??= { accounts: {} };
    user.socialMedia.accounts ??= {};
    user.socialMedia.accounts[id] = {
        ...annualDefaults, handle, followers: 0, engagement: 5, totalPosts: 0, peak: 0,
        lifetime: 0, verified: false, monetized: false, applicationAge: 0, verificationAge: 0, history: []
    };
    return { message: `Created @${handle} on ${platforms[id].name}.` };
}

export function actionIssue(user, id, action) {
    const error = accessIssue(user);
    if (error) return error;
    const a = user.socialMedia?.accounts?.[id];
    if (!Object.hasOwn(platforms, id) || !a) return 'Create an account first.';
    if (action === 'event') return a.event ? '' : 'Event already resolved.';
    if (a.event) return 'Choose a response above first.';
    if (action === 'post') return a.posts >= postLimit ? 'All five posts used. Age up to post again.' : '';
    if (user.age < 18) return 'Unlocks at age 18.';
    if (a.warning) return 'Content warning expires next year.';
    const verify = action === 'verify';
    if (verify && a.verified) return 'Verified';
    if (action === 'apply' && a.monetized) return 'Monetized';
    const minimum = verify ? 50000 : action === 'apply' ? platforms[id].minimum : 1000;
    if (a.followers < minimum) return `Reach ${minimum.toLocaleString('en-US')} ${id === 'youtube' ? 'subscribers' : 'followers'}.`;
    if (action === 'promo') {
        if (a.promos + a.declined >= promoLimit) return 'New offers next year.';
        return actionIssue(user, id, 'post');
    }
    if (!verify && a.totalPosts < 3) return 'Publish at least 3 posts.';
    if ((verify ? a.verificationAge : a.applicationAge) === user.age) return 'Reapply next year.';
    return '';
}

export function applyForStatus(user, id, action, random = Math.random) {
    if (!['verify', 'apply'].includes(action)) return { error: 'Unknown application.' };
    const error = actionIssue(user, id, action);
    if (error) return { error };
    const a = user.socialMedia.accounts[id];
    const verify = action === 'verify';
    a[verify ? 'verificationAge' : 'applicationAge'] = user.age;
    const approved = random() < Math.min(0.98, (verify ? 0.5 : 0.75) + a.engagement * 0.025);
    if (approved) a[verify ? 'verified' : 'monetized'] = true;
    const status = verify ? 'Verification' : 'Monetization';
    return { approved, message: `${platforms[id].name} ${status.toLowerCase()} ${approved ? 'approved!' : 'denied. Improve engagement and try again next year.'}` };
}

export function sponsorOffer(user, id) {
    if (actionIssue(user, id, 'promo')) return null;
    const a = user.socialMedia.accounts[id];
    const tier = Math.min(4, Math.floor(Math.log10(a.followers)) - 3);
    const [low, high] = rates[tier];
    const index = user.age + Object.keys(platforms).indexOf(id) + a.promos + a.declined;
    const risky = index % 3 === 0;
    const quality = Math.min(1, a.engagement / 20 + (id === 'instagram' ? 0.2 : 0) + (risky ? 0.25 : 0));
    const fee = Math.round((low + (high - low) * quality) * (a.verified ? 1.15 : 1) * (a.exclusive ? 2 : 1));
    return { format: brands[index % brands.length], fee, risky, tier };
}

export function declineOffer(user, id) {
    const error = actionIssue(user, id, 'promo');
    if (error) return { error };
    const a = user.socialMedia.accounts[id];
    a.declined = a.exclusive ? promoLimit - a.promos : a.declined + 1;
    return { message: 'Offer declined. No post used.' };
}

const skillsByFormat = {
    Cooking: ['culinary'], Fitness: ['conditioning'], Dance: ['conditioning'],
    Music: ['vocals', 'guitar', 'piano', 'drums', 'violin', 'saxophone', 'bass'],
    Gaming: ['coding'], Tutorial: ['leadership'], News: ['leadership']
};
export function formatBonus(user, format) {
    const skills = skillsByFormat[format] || ['design'];
    return Math.max(0, ...skills.map(key => count(user.skills?.[key]?.xp, 100))) / 100;
}

function grow(a, change) {
    const before = Number(a.followers) || 0;
    const peak = Number(a.peak) || 0;
    a.followers = clamp(before + Math.round(change), 0, audienceCap);
    const milestone = rankFor(a.followers)[0] > rankFor(peak)[0] ? rankFor(a.followers) : null;
    a.peak = Math.max(peak, a.followers);
    return { change: a.followers - before, milestone };
}

export function publishPost(user, id, format, random = Math.random) {
    const sponsored = format === 'promo';
    const error = actionIssue(user, id, sponsored ? 'promo' : 'post');
    if (error) return { error };
    const p = platforms[id];
    const a = user.socialMedia.accounts[id];
    const offer = sponsored ? sponsorOffer(user, id) : null;
    if (offer) format = offer.format;
    else if (!p.formats.includes(format)) return { error: 'Choose an available post type.' };

    const repeat = a.history[0]?.format === format;
    const controversial = format === 'Hot take';
    const skill = formatBonus(user, format);
    const boost = skill * 0.05 + (a.engagement - 5) * 0.003 + (id === 'tiktok' ? 0.04 : 0)
        + (controversial ? 0.04 : 0) - (repeat ? 0.06 : 0) - (sponsored ? 0.04 : 0);
    // Base distribution: 15% flop, 50% average, 25% successful, 9% viral, 1% mega viral.
    const roll = random();
    const flop = clamp(0.15 - boost + (controversial ? 0.22 : 0) + (offer?.risky ? 0.25 : 0)
        - (id === 'facebook' ? 0.08 : 0), 0.02, 0.55);
    const level = roll < flop ? 0 : roll < 0.65 - boost ? 1 : roll < 0.90 - boost ? 2
        : roll < 0.99 - boost * 0.06 ? 3 : 4;
    const reach = [60, 900, 7000, 180000, 8000000][level] + a.followers * [0.05, 0.45, 1, 3, 8][level];
    const views = Math.round(Math.min(audienceCap, reach * (0.5 + random()) * (a.verified ? 1.1 : 1) * (1 + skill * 0.3)));
    const likes = Math.round(views * a.engagement / 100 * (level ? 1 : 0.2));
    const comments = Math.round(likes * (id === 'x' ? 0.22 : 0.08));
    const delta = level ? views * (0.02 + random() * 0.035) : -a.followers * (controversial || offer?.risky ? 0.08 : 0.015);
    const { change, milestone } = grow(a, delta);
    a.engagement = clamp(a.engagement + [-2, 0, 1, 2, 3][level] - Number(repeat)
        - (sponsored ? 1 + a.promos : 0) + Number(id === 'x' && level >= 2), 1, 20);

    const [low, high] = p.rates;
    const ads = a.monetized && !a.warning && user.age >= 18 && !offer ? Math.floor(views / 1000 * (low + random() * (high - low))) : 0;
    const revenue = offer?.fee ?? ads;
    if (offer) {
        a.promos++;
        if (a.exclusive) a.declined = promoLimit - a.promos;
    }
    a.posts++;
    a.totalPosts++;
    a.earnings += revenue;
    a.lifetime += revenue;
    if (revenue) user.money += revenue;
    const post = { age: user.age, removed: false, format, views, likes, comments, change, revenue, outcome: outcomes[level] };
    a.history = [post, ...a.history.slice(0, 7)];
    if (a.posts < postLimit && random() < 0.12) {
        const eligible = Object.keys(events).filter(key => {
            if (key === 'exclusive') return !a.exclusive && !actionIssue(user, id, 'promo');
            if (key === 'revival') return a.totalPosts > 1;
            return true;
        });
        a.event = eligible[Math.floor(random() * eligible.length)];
    }
    return { post, milestone, viral: level >= 3 };
}

export function respondToEvent(user, id, choice, random = Math.random) {
    const error = actionIssue(user, id, 'event');
    if (error || ![0, 1].includes(choice)) return { error: error || 'Choose a response.' };
    const a = user.socialMedia.accounts[id];
    const event = a.event;
    a.event = null;
    let gain = 0;
    let engagement = 0;
    switch (event) {
        case 'share': gain = choice ? 0.02 : 0.12; break;
        case 'past': if (choice) gain = -0.01; else engagement = random() < 0.5 ? 2 : -2; break;
        case 'challenge': if (!choice) gain = random() < 0.6 ? 0.25 : -0.1; break;
        case 'exclusive': a.exclusive = !choice && !actionIssue(user, id, 'promo'); break;
        case 'warning':
            a.warning = !!choice;
            if (!choice) {
                if (a.history[0]) a.history[0].removed = true;
                gain = -0.03;
            }
            break;
        case 'copy': if (!choice) engagement = random() < 0.6 ? 3 : -2; break;
        case 'revival': gain = choice ? 0.03 : 0.2; break;
    }
    a.engagement = clamp(a.engagement + engagement, 1, 20);
    const result = grow(a, gain * a.followers + (gain > 0 ? 100 : 0));
    return { ...result, message: events[event][choice + 1] + '.', engagement: a.engagement };
}

// Run after annual tax assessment. Revenue is already in the bank.
export function closeSocialYear(user) {
    const { earnings } = socialSummary(user);
    let lost = 0;
    for (const a of Object.values(user.socialMedia?.accounts || {})) {
        if (!a.posts && user.age - 1 >= socialAge(user)) {
            const loss = Math.ceil(a.followers * 0.05);
            a.followers -= loss;
            lost += loss;
        }
        Object.assign(a, annualDefaults);
    }
    return { earnings, lost };
}
