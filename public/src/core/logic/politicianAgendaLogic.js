/**
 * Politician Weekly Policy Hours Agenda & Dynamic Bribe Offer Engine
 *
 * Manages tier-scaled policy hours allocation (with overwork health & happiness
 * consequences) and dynamic age-up backroom bribe generation/resolution across
 * 6 named offering party archetypes.
 */

import { adjustStat, isAlive } from './playerStatsLogic.js';
import { getLocalizedOfficeTitle } from './politicianCareerData.js';

export const MAX_CATEGORY_HOURS = 24;
export const MAX_TOTAL_AGENDA_HOURS = 80;

export const POLITICAL_AGENDA_CATEGORIES = {
    education: {
        key: 'education',
        label: 'Education & Schools',
        shortLabel: 'Education',
        icon: 'fa-graduation-cap',
        color: 'text-sky-400',
        description: 'Curriculum standards, teacher retention, and public literacy.'
    },
    student_wellness: {
        key: 'student_wellness',
        label: 'Student Health & Safety',
        shortLabel: 'Student Safety',
        icon: 'fa-child',
        color: 'text-emerald-400',
        description: 'School nurses, campus safety, and student nutrition.'
    },
    district_budget: {
        key: 'district_budget',
        label: 'School Budget & Facilities',
        shortLabel: 'District Budget',
        icon: 'fa-school',
        color: 'text-amber-400',
        description: 'Classroom repairs, bus fleets, and transparent district spending.'
    },
    economy: {
        key: 'economy',
        label: 'Economy & Jobs',
        shortLabel: 'Economy',
        icon: 'fa-chart-line',
        color: 'text-emerald-400',
        description: 'Small business growth, taxation balance, and job creation.'
    },
    infrastructure: {
        key: 'infrastructure',
        label: 'Transit & Infrastructure',
        shortLabel: 'Infrastructure',
        icon: 'fa-road',
        color: 'text-amber-400',
        description: 'Roads, bridges, public transit, and power grid upgrades.'
    },
    social_issues: {
        key: 'social_issues',
        label: 'Social Issues & Housing',
        shortLabel: 'Social Issues',
        icon: 'fa-hands-helping',
        color: 'text-pink-400',
        description: 'Housing affordability, community support, and civic equality.'
    },
    environment: {
        key: 'environment',
        label: 'Environment & Clean Energy',
        shortLabel: 'Environment',
        icon: 'fa-leaf',
        color: 'text-green-400',
        description: 'Parks, clean air/water standards, and renewable transition.'
    },
    public_safety: {
        key: 'public_safety',
        label: 'Public Safety & Policing',
        shortLabel: 'Public Safety',
        icon: 'fa-shield-alt',
        color: 'text-indigo-400',
        description: 'Emergency response, neighborhood safety, and justice reform.'
    },
    healthcare: {
        key: 'healthcare',
        label: 'Healthcare & Hospitals',
        shortLabel: 'Healthcare',
        icon: 'fa-heartbeat',
        color: 'text-rose-400',
        description: 'Clinic capacity, prescription costs, and public health readiness.'
    },
    foreign_policy: {
        key: 'foreign_policy',
        label: 'Foreign Policy & Diplomacy',
        shortLabel: 'Foreign Policy',
        icon: 'fa-globe',
        color: 'text-cyan-400',
        description: 'Trade treaties, diplomatic alliances, and international summits.'
    },
    defense: {
        key: 'defense',
        label: 'Defense & National Security',
        shortLabel: 'Defense',
        icon: 'fa-fighter-jet',
        color: 'text-slate-300',
        description: 'Border resilience, cybersecurity, and national defense readiness.'
    }
};

export const OFFICE_AGENDA_CATEGORIES = {
    school_board: ['education', 'student_wellness', 'district_budget'],
    city_council: ['economy', 'infrastructure', 'social_issues', 'environment'],
    mayor: ['economy', 'public_safety', 'infrastructure', 'social_issues', 'environment'],
    legislator: ['economy', 'healthcare', 'education', 'environment', 'social_issues', 'public_safety'],
    regional_exec: ['economy', 'healthcare', 'education', 'environment', 'infrastructure', 'social_issues', 'public_safety'],
    head_of_state: ['economy', 'healthcare', 'education', 'environment', 'social_issues', 'infrastructure', 'public_safety', 'foreign_policy', 'defense']
};

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

export function getAgendaCategoriesForOffice(officeKey) {
    const keys = OFFICE_AGENDA_CATEGORIES[officeKey];
    if (!Array.isArray(keys)) return [];
    return keys.map(k => POLITICAL_AGENDA_CATEGORIES[k]).filter(Boolean);
}

function distributeHoursAcrossKeys(keys, targetTotal) {
    const agenda = {};
    if (!Array.isArray(keys) || keys.length === 0) return agenda;
    const cappedTarget = clamp(Math.round(Number(targetTotal) || 0), 0, Math.min(MAX_TOTAL_AGENDA_HOURS, keys.length * MAX_CATEGORY_HOURS));
    const base = Math.floor(cappedTarget / keys.length);
    let rem = cappedTarget - (base * keys.length);
    for (const k of keys) {
        const extra = rem > 0 ? 1 : 0;
        if (rem > 0) rem -= 1;
        agenda[k] = clamp(base + extra, 0, MAX_CATEGORY_HOURS);
    }
    return agenda;
}

export function createDefaultWeeklyAgenda(officeKey) {
    const keys = OFFICE_AGENDA_CATEGORIES[officeKey];
    if (!Array.isArray(keys)) return null;
    return distributeHoursAcrossKeys(keys, 40);
}

export function getTotalAgendaHours(agenda) {
    if (!agenda || typeof agenda !== 'object') return 0;
    return Object.values(agenda).reduce((sum, v) => sum + Math.max(0, Math.round(Number(v) || 0)), 0);
}

export function ensureWeeklyAgenda(pol) {
    if (!pol || !pol.officeKey || !OFFICE_AGENDA_CATEGORIES[pol.officeKey]) {
        if (pol) pol.weeklyAgenda = null;
        return null;
    }
    const keys = OFFICE_AGENDA_CATEGORIES[pol.officeKey];
    const raw = pol.weeklyAgenda;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        pol.weeklyAgenda = createDefaultWeeklyAgenda(pol.officeKey);
        return pol.weeklyAgenda;
    }
    const isValidAgendaNum = (v) => v !== null && v !== '' && typeof v !== 'boolean' && Number.isFinite(Number(v));
    const hasAnyMatchingKey = keys.some(k => isValidAgendaNum(raw[k]));
    if (!hasAnyMatchingKey) {
        pol.weeklyAgenda = createDefaultWeeklyAgenda(pol.officeKey);
        return pol.weeklyAgenda;
    }

    const sanitized = {};
    let runningTotal = 0;
    for (const k of keys) {
        let hrs = clamp(Math.round(Number(raw[k]) || 0), 0, MAX_CATEGORY_HOURS);
        if (runningTotal + hrs > MAX_TOTAL_AGENDA_HOURS) {
            hrs = Math.max(0, MAX_TOTAL_AGENDA_HOURS - runningTotal);
        }
        sanitized[k] = hrs;
        runningTotal += hrs;
    }
    pol.weeklyAgenda = sanitized;
    return pol.weeklyAgenda;
}

export function setPoliticalCategoryHours(user, categoryKey, hours) {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot update policy hours right now.' };
    const pol = user?.politicalCareer;
    if (!pol || !pol.officeKey) return { ok: false, message: 'You must hold elected office to set policy hours.' };
    const keys = OFFICE_AGENDA_CATEGORIES[pol.officeKey];
    if (!Array.isArray(keys) || !keys.includes(categoryKey)) {
        return { ok: false, message: 'That policy category is outside your current office.' };
    }
    const agenda = ensureWeeklyAgenda(pol);
    const otherSum = keys.reduce((sum, k) => sum + (k === categoryKey ? 0 : (agenda[k] || 0)), 0);
    const headroom = Math.max(0, MAX_TOTAL_AGENDA_HOURS - otherSum);
    const clamped = clamp(Math.round(Number(hours) || 0), 0, Math.min(MAX_CATEGORY_HOURS, headroom));
    agenda[categoryKey] = clamped;
    return {
        ok: true,
        categoryKey,
        hours: clamped,
        totalHours: getTotalAgendaHours(agenda),
        agenda: { ...agenda }
    };
}

const AGENDA_PRESET_TARGETS = {
    light: 30,
    balanced: 40,
    overtime: 56,
    max_grind: 72
};

export function applyPoliticalAgendaPreset(user, preset = 'balanced') {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot update policy schedule right now.' };
    const pol = user?.politicalCareer;
    if (!pol || !pol.officeKey) return { ok: false, message: 'You must hold elected office to apply a schedule preset.' };
    const keys = OFFICE_AGENDA_CATEGORIES[pol.officeKey];
    if (!Array.isArray(keys)) return { ok: false, message: 'Office schedule unavailable.' };
    const target = AGENDA_PRESET_TARGETS[preset];
    if (typeof target !== 'number') return { ok: false, message: 'Unknown schedule preset.' };
    pol.weeklyAgenda = distributeHoursAcrossKeys(keys, target);
    return {
        ok: true,
        preset,
        totalHours: getTotalAgendaHours(pol.weeklyAgenda),
        agenda: { ...pol.weeklyAgenda }
    };
}

const PARTY_SYNERGY_PLATFORMS = {
    'Green Future': ['environment'],
    'Progressive Alliance': ['healthcare', 'education', 'social_issues', 'student_wellness'],
    'Liberty Conservative': ['economy', 'defense', 'public_safety', 'district_budget']
};

export function evaluateWeeklyAgendaImpact(user, pol) {
    const officeKey = pol?.officeKey || 'school_board';
    const keys = OFFICE_AGENDA_CATEGORIES[officeKey] || OFFICE_AGENDA_CATEGORIES.school_board;
    const rawAgenda = (pol?.weeklyAgenda && typeof pol.weeklyAgenda === 'object') ? pol.weeklyAgenda : null;
    const fallbackAgenda = createDefaultWeeklyAgenda(officeKey);
    const agenda = {};
    for (const k of keys) {
        const val = rawAgenda ? rawAgenda[k] : undefined;
        agenda[k] = val !== null && val !== '' && typeof val !== 'boolean' && Number.isFinite(Number(val))
            ? clamp(Math.round(Number(val)), 0, MAX_CATEGORY_HOURS)
            : (fallbackAgenda[k] || 0);
    }

    const totalHours = getTotalAgendaHours(agenda);
    const neglectedCategories = keys.filter(k => (agenda[k] || 0) === 0);

    let topCategory = null;
    let topHours = 0;
    for (const k of keys) {
        if ((agenda[k] || 0) > topHours) {
            topHours = agenda[k];
            topCategory = k;
        }
    }
    if (topHours < 8) topCategory = null;

    let band = 'balanced';
    let bandLabel = 'Healthy Pace';
    let approvalBase = 4;
    let healthDelta = 0;
    let happinessDelta = 0;

    if (totalHours < 25) {
        band = 'neglect';
        bandLabel = 'Underworking';
        approvalBase = Math.round(-10 + (totalHours / 25) * 6);
        happinessDelta = 2;
    } else if (totalHours <= 34) {
        band = 'light';
        bandLabel = 'Light Pace';
        approvalBase = Math.round(-1 + ((totalHours - 25) / 9) * 3);
        happinessDelta = 1;
    } else if (totalHours <= 48) {
        band = 'balanced';
        bandLabel = 'Healthy Pace';
        approvalBase = Math.round(3 + ((totalHours - 35) / 13) * 3);
    } else if (totalHours <= 60) {
        band = 'overtime';
        bandLabel = 'Overtime — Health Strain';
        approvalBase = Math.round(6 + ((totalHours - 48) / 12) * 3);
        healthDelta = -Math.max(1, Math.round((totalHours - 48) * 0.65));
        happinessDelta = -Math.max(2, Math.round((totalHours - 48) * 0.33));
    } else {
        band = 'burnout';
        bandLabel = 'Burnout — Severe Drain!';
        approvalBase = Math.round(9 + ((totalHours - 60) / 20) * 2);
        healthDelta = -(8 + Math.max(2, Math.round((totalHours - 60) * 0.7)));
        happinessDelta = -(5 + Math.max(1, Math.round((totalHours - 60) * 0.35)));
    }

    let approvalDelta = approvalBase - Math.min(3, neglectedCategories.length);
    let smartsDelta = 0;
    let scandalDelta = 0;
    let warChestBonus = 0;

    if (topCategory === 'education') {
        smartsDelta += 1;
    } else if (topCategory === 'healthcare' || topCategory === 'student_wellness') {
        if (healthDelta < 0) healthDelta += 1;
    } else if (topCategory === 'environment') {
        happinessDelta += 1;
    } else if (topCategory === 'social_issues') {
        approvalDelta += 2;
    } else if (topCategory === 'public_safety' || topCategory === 'defense') {
        scandalDelta -= 2;
    } else if (topCategory === 'infrastructure') {
        smartsDelta += 1;
        approvalDelta += 1;
    } else if (topCategory === 'foreign_policy') {
        smartsDelta += 2;
        approvalDelta += 1;
    } else if (topCategory === 'economy' || topCategory === 'district_budget') {
        warChestBonus = 5000 * Math.max(1, Number(pol?.tier) || 1);
    }

    const party = pol?.party || 'Independent';
    let partySynergy = false;
    if (party === 'Centrist Coalition') {
        partySynergy = neglectedCategories.length === 0 && totalHours >= 35;
    } else if (PARTY_SYNERGY_PLATFORMS[party] && topCategory) {
        partySynergy = PARTY_SYNERGY_PLATFORMS[party].includes(topCategory);
    }
    if (partySynergy) {
        approvalDelta += 1;
    }

    const neglectedNames = neglectedCategories.map(k => POLITICAL_AGENDA_CATEGORIES[k]?.shortLabel || k);
    let summaryNote = `Logged ${totalHours} hrs/wk (${bandLabel})`;
    if (healthDelta < 0) {
        summaryNote += `; overwork cost ${healthDelta} Health`;
    }
    if (neglectedNames.length > 0) {
        summaryNote += `; voters noticed 0 hrs on ${neglectedNames.slice(0, 2).join(' & ')}`;
    }

    return {
        totalHours,
        band,
        bandLabel,
        approvalDelta,
        healthDelta,
        happinessDelta,
        smartsDelta,
        scandalDelta,
        warChestBonus,
        neglectedCategories,
        neglectedNames,
        topCategory,
        partySynergy,
        summaryNote
    };
}

export function applyWeeklyAgendaOnAgeUp(user, pol, termLen = 2) {
    ensureWeeklyAgenda(pol);
    const impact = evaluateWeeklyAgendaImpact(user, pol);
    const logs = [];

    const baseApproval = Number.isFinite(Number(pol.approvalRating)) ? Number(pol.approvalRating) : 55;
    pol.approvalRating = clamp(baseApproval + impact.approvalDelta, 0, 100);
    if (impact.healthDelta !== 0) adjustStat(user, 'health', impact.healthDelta);
    if (impact.happinessDelta !== 0) adjustStat(user, 'happiness', impact.happinessDelta);
    if (impact.smartsDelta !== 0) adjustStat(user, 'smarts', impact.smartsDelta);
    if (impact.scandalDelta !== 0) pol.scandalHeat = clamp((Number(pol.scandalHeat) || 0) + impact.scandalDelta, 0, 100);
    if (impact.warChestBonus > 0) {
        pol.campaignWarChest = Math.min(10000000, (Number(pol.campaignWarChest) || 0) + impact.warChestBonus);
    }

    if (impact.totalHours >= 65) {
        pol.overworkYearsInTerm = (Number(pol.overworkYearsInTerm) || 0) + 1;
        if (pol.overworkYearsInTerm >= Math.max(1, Number(termLen) || 2)) {
            pol.overworkTermCompleted = true;
        }
    } else {
        pol.overworkYearsInTerm = 0;
    }

    if (impact.band === 'burnout') {
        logs.push({
            msg: `Severe overwork (${impact.totalHours} hrs/wk) took a heavy toll on your health (${impact.healthDelta} Health, ${impact.happinessDelta} Happiness).`,
            type: 'bad'
        });
    } else if (impact.band === 'overtime') {
        logs.push({
            msg: `Long office hours (${impact.totalHours} hrs/wk) lifted approval (${impact.approvalDelta >= 0 ? '+' : ''}${impact.approvalDelta}%), but strained your health (${impact.healthDelta} Health).`,
            type: 'neutral'
        });
    } else if (impact.band === 'neglect') {
        logs.push({
            msg: `Constituents criticized your light ${impact.totalHours} hrs/wk schedule (${impact.approvalDelta}% Approval).`,
            type: 'bad'
        });
    } else if (impact.neglectedNames.length > 0) {
        logs.push({
            msg: `Policy agenda (${impact.totalHours} hrs/wk): voters noticed 0 hrs dedicated to ${impact.neglectedNames.slice(0, 2).join(' & ')}.`,
            type: 'neutral'
        });
    } else if (impact.approvalDelta > 0) {
        logs.push({
            msg: `Steady ${impact.totalHours} hrs/wk policy focus boosted public approval (+${impact.approvalDelta}%).`,
            type: 'good'
        });
    }

    return { impact, logs };
}

// ── Dynamic Backroom Bribe Offer Engine ──────────────────────────────────────

const TIER_BASE_BRIBES = [0, 24000, 58000, 145000, 340000, 650000, 1450000];

const TIER_BRIBE_ASKS = {
    1: ['awarding an exclusive school cafeteria & textbook supply contract', 'approving an overpriced campus bus fleet renewal', 'shelving a district safety audit'],
    2: ['fast-tracking a contentious commercial zoning variance', 'steering a municipal waste & transit bid', 'waiving city building inspection fines'],
    3: ['backing a taxpayer-funded stadium land deal', 'granting no-bid port and municipal service contracts', 'halting a citywide labor compliance review'],
    4: ['inserting a quiet tax loophole into committee legislation', 'blocking an industry oversight amendment', 'fast-tracking favorable deregulation in chamber voting'],
    5: ['approving a multi-billion regional highway & energy concession', 'weakening regional environmental permit standards', 'steering regional hospital supply contracts'],
    6: ['signing off on a sweetheart national procurement deal', 'exempting a conglomerate from tariffs and antitrust review', 'approving a massive defense & infrastructure waiver']
};

export const POLITICAL_BRIBE_PARTIES = [
    {
        type: 'mob_boss',
        label: 'Crime Syndicate Boss',
        badge: 'Underworld Syndicate',
        badgeColor: 'bg-red-800',
        minTier: 1,
        maxTier: 6,
        payoutMult: 1.35,
        heatMin: 32,
        heatMax: 44,
        approvalHitMin: 8,
        approvalHitMax: 13,
        canRedirectWarChest: false,
        retaliationRisk: 0.25,
        actors: [
            { actor: 'Don Carmine Moretti', org: 'Moretti Crime Family' },
            { actor: 'Boss Viktor Volkov', org: 'Red Harbor Bratva' },
            { actor: 'Sal "The Ledger" Castellano', org: 'Castellano Waterfront Syndicate' },
            { actor: 'Kenji Takahashi', org: 'Kurokawa Syndicate' }
        ]
    },
    {
        type: 'corporation',
        label: 'Corporate Executive',
        badge: 'Corporate Backroom Offer',
        badgeColor: 'bg-amber-700',
        minTier: 1,
        maxTier: 6,
        payoutMult: 1.15,
        heatMin: 24,
        heatMax: 36,
        approvalHitMin: 6,
        approvalHitMax: 10,
        canRedirectWarChest: true,
        retaliationRisk: 0,
        localActors: [
            { actor: 'VP of Government Affairs', org: 'BrightPath Textbook Publishing' },
            { actor: 'Managing Director', org: 'Apex Civic Builders' },
            { actor: 'Regional VP', org: 'MetroCore Waste & Logistics' },
            { actor: 'Senior Partner', org: 'Crestline Urban Developers' }
        ],
        nationalActors: [
            { actor: 'Chief Lobbying Officer', org: 'OmniCore Energy Corp' },
            { actor: 'EVP of Public Policy', org: 'Helios BioPharma' },
            { actor: 'Government Relations Chief', org: 'Vanguard Defense Systems' },
            { actor: 'Policy Director', org: 'AetherGrid Cloud Technologies' },
            { actor: 'Senior Managing Director', org: 'Meridian MegaBank' }
        ]
    },
    {
        type: 'lobbyist',
        label: 'Industry Lobbyist',
        badge: 'Lobbyist Kickback',
        badgeColor: 'bg-orange-700',
        minTier: 1,
        maxTier: 6,
        payoutMult: 1.00,
        heatMin: 20,
        heatMax: 30,
        approvalHitMin: 5,
        approvalHitMax: 8,
        canRedirectWarChest: true,
        retaliationRisk: 0,
        localActors: [
            { actor: 'Municipal Rep', org: 'Metro Contractors Association' },
            { actor: 'Director of Affairs', org: 'Citywide Hospitality & Retail Guild' },
            { actor: 'Procurement Liaison', org: 'Civic Transit Vendors Coalition' }
        ],
        actors: [
            { actor: 'Senior Partner', org: 'Sterling & Vance Capitol Group' },
            { actor: 'Policy Liaison', org: 'National Pharmaceutical Access Coalition' },
            { actor: 'Executive Director', org: 'Commercial Realtors Alliance' },
            { actor: 'Lead Advocate', org: 'Continental Energy & Mining Council' }
        ]
    },
    {
        type: 'developer',
        label: 'Real Estate Tycoon',
        badge: 'Developer Payoff',
        badgeColor: 'bg-yellow-700',
        minTier: 1,
        maxTier: 5,
        payoutMult: 1.10,
        heatMin: 22,
        heatMax: 32,
        approvalHitMin: 5,
        approvalHitMax: 9,
        canRedirectWarChest: true,
        retaliationRisk: 0,
        actors: [
            { actor: 'Vance Sterling', org: 'Sterling Luxury Towers' },
            { actor: 'Helena Kowalski', org: 'Ironbridge Infrastructure' },
            { actor: 'Marcus Thorne', org: 'Thorne Commercial Properties' }
        ]
    },
    {
        type: 'tech_tycoon',
        label: 'Tech & Crypto Fixer',
        badge: 'Tech Fixer Offer',
        badgeColor: 'bg-purple-700',
        minTier: 3,
        maxTier: 6,
        payoutMult: 1.25,
        heatMin: 26,
        heatMax: 38,
        approvalHitMin: 6,
        approvalHitMax: 10,
        canRedirectWarChest: true,
        retaliationRisk: 0,
        actors: [
            { actor: 'Managing Partner', org: 'NovaChain Digital Ventures' },
            { actor: 'VP of Regulatory Strategy', org: 'Hyperion AI Systems' },
            { actor: 'Chief Policy Fixer', org: 'Sable Autonomous Networks' }
        ]
    },
    {
        type: 'foreign_broker',
        label: 'Foreign Envoy Broker',
        badge: 'Foreign Backchannel',
        badgeColor: 'bg-rose-800',
        minTier: 4,
        maxTier: 6,
        payoutMult: 1.50,
        heatMin: 36,
        heatMax: 48,
        approvalHitMin: 9,
        approvalHitMax: 14,
        canRedirectWarChest: true,
        retaliationRisk: 0,
        actors: [
            { actor: 'Special Envoy', org: 'Meridian Sovereign Holdings' },
            { actor: 'Trade Attaché', org: 'Caspian Trade Consortium' },
            { actor: 'Offshore Intermediary', org: 'Crownbridge Offshore Intermediaries' }
        ]
    }
];

function pickFrom(arr, rng) {
    return arr[Math.floor(clamp(rng(), 0, 0.999999) * arr.length)];
}

export function generatePoliticalBribeOffer(user, rng = Math.random) {
    const pol = user?.politicalCareer || {};
    const tier = clamp(Number(pol.tier) || 1, 1, 6);
    const officeKey = pol.officeKey || 'school_board';
    const officeTitle = pol.officeTitle || getLocalizedOfficeTitle(officeKey, user?.country);

    const eligibleParties = POLITICAL_BRIBE_PARTIES.filter(p => tier >= p.minTier && tier <= p.maxTier);
    const party = pickFrom(eligibleParties.length > 0 ? eligibleParties : POLITICAL_BRIBE_PARTIES, rng);

    let actorPool = party.actors;
    if (party.type === 'corporation') {
        actorPool = tier <= 2
            ? party.localActors
            : (tier === 3 ? [...party.localActors, ...party.nationalActors] : party.nationalActors);
    } else if (party.type === 'lobbyist' && tier <= 2 && Array.isArray(party.localActors)) {
        actorPool = party.localActors;
    }
    const chosen = pickFrom(actorPool, rng);
    const asks = TIER_BRIBE_ASKS[tier] || TIER_BRIBE_ASKS[1];
    const ask = pickFrom(asks, rng);

    const base = TIER_BASE_BRIBES[tier] || TIER_BASE_BRIBES[1];
    const rawPayout = base * party.payoutMult * (0.85 + rng() * 0.35);
    const payout = Math.max(5000, Math.round(rawPayout / 1000) * 1000);
    const heatSpike = Math.round(party.heatMin + rng() * (party.heatMax - party.heatMin));
    const approvalHit = Math.round(party.approvalHitMin + rng() * (party.approvalHitMax - party.approvalHitMin));

    return {
        age: user?.age || 25,
        tier,
        officeKey,
        officeTitle,
        partyType: party.type,
        partyLabel: party.label,
        badge: party.badge,
        badgeColor: party.badgeColor,
        actorName: chosen.actor,
        orgName: chosen.org,
        ask,
        payout,
        heatSpike,
        approvalHit,
        canRedirectWarChest: party.canRedirectWarChest,
        retaliationRisk: party.retaliationRisk,
        narrative: party.type === 'mob_boss'
            ? `${chosen.actor} of the ${chosen.org} slides a heavy briefcase across a dimly lit booth—offering $${payout.toLocaleString()} in unmarked cash for your quiet help ${ask} as ${officeTitle}.`
            : `${chosen.actor} from ${chosen.org} corners you in a private suite, offering a $${payout.toLocaleString()} off-the-books "consulting fee" in exchange for ${ask} as ${officeTitle}.`
    };
}

export function resolvePoliticalBribeOffer(user, offer, choiceId, rng = Math.random, impeachmentChecker = null) {
    if (!user || !offer) return { ok: false, log: 'Bribe offer expired.', logType: 'neutral', badges: [] };
    if (!user.politicalCareer || typeof user.politicalCareer !== 'object') {
        user.politicalCareer = {};
    }
    const pol = user.politicalCareer;
    pol.scandalHeat = clamp(Number(pol.scandalHeat) || 0, 0, 100);
    pol.approvalRating = clamp(Number.isFinite(Number(pol.approvalRating)) ? Number(pol.approvalRating) : 55, 0, 100);
    pol.campaignWarChest = Math.max(0, Number(pol.campaignWarChest) || 0);
    pol.bribesAccepted = Number(pol.bribesAccepted) || 0;
    pol.bribesRefused = Number(pol.bribesRefused) || 0;

    if (choiceId === 'accept_bribe') {
        user.money = (user.money || 0) + offer.payout;
        pol.scandalHeat = clamp(pol.scandalHeat + offer.heatSpike, 0, 100);
        pol.approvalRating = clamp(pol.approvalRating - offer.approvalHit, 0, 100);
        pol.bribesAccepted += 1;

        const impeachRes = typeof impeachmentChecker === 'function'
            ? impeachmentChecker(user, rng)
            : { impeached: false };

        const badges = [
            { label: `+${offer.heatSpike}% Scandal Heat`, tone: 'bad' },
            { label: `-${offer.approvalHit}% Approval`, tone: 'bad' }
        ];
        if (impeachRes?.impeached) {
            badges.push({ label: 'IMPEACHED!', tone: 'bad' });
        }
        return {
            ok: true,
            choiceId,
            payout: offer.payout,
            impeached: Boolean(impeachRes?.impeached),
            log: impeachRes?.impeached
                ? `You pocketed $${offer.payout.toLocaleString()} from ${offer.orgName} — a whistleblower leaked the payoff! ${impeachRes.message}`
                : `You quietly pocketed $${offer.payout.toLocaleString()} from ${offer.actorName} (${offer.orgName}). (+${offer.heatSpike}% Scandal Heat, -${offer.approvalHit}% Approval)`,
            logType: impeachRes?.impeached ? 'bad' : 'neutral',
            badges
        };
    }

    if (choiceId === 'redirect_war_chest' && offer.canRedirectWarChest) {
        const chestAmount = Math.max(1000, Math.round(offer.payout * 0.35));
        pol.campaignWarChest = Math.min(10000000, pol.campaignWarChest + chestAmount);
        pol.scandalHeat = clamp(pol.scandalHeat + 8, 0, 100);
        pol.approvalRating = clamp(pol.approvalRating - 2, 0, 100);
        return {
            ok: true,
            choiceId,
            chestAmount,
            log: `You turned down the personal kickback from ${offer.orgName} and routed $${chestAmount.toLocaleString()} legally into your campaign war chest.`,
            logType: 'neutral',
            badges: [
                { label: `+$${chestAmount.toLocaleString()} War Chest`, tone: 'good' },
                { label: '+8% Scandal Heat', tone: 'bad' }
            ]
        };
    }

    if (choiceId === 'report_authorities') {
        pol.approvalRating = clamp(pol.approvalRating + 9, 0, 100);
        pol.scandalHeat = clamp(pol.scandalHeat - 10, 0, 100);
        pol.bribesRefused += 1;
        adjustStat(user, 'happiness', 5);

        const badges = [
            { label: '+9% Approval', tone: 'good' },
            { label: '-10% Scandal Heat', tone: 'good' }
        ];

        if (offer.partyType === 'mob_boss' && rng() < (offer.retaliationRisk || 0.25)) {
            adjustStat(user, 'health', -10);
            adjustStat(user, 'happiness', -8);
            return {
                ok: true,
                choiceId,
                retaliated: true,
                log: `You handed ${offer.actorName}'s bribe recording to investigators! Voters cheered your integrity, though ${offer.orgName} enforcers roughed you up in retaliation (-10 Health).`,
                logType: 'bad',
                badges
            };
        }

        return {
            ok: true,
            choiceId,
            retaliated: false,
            log: `You wore a wire and reported ${offer.orgName}'s $${offer.payout.toLocaleString()} bribe attempt to ethics investigators! (+9% Approval, -10% Scandal Heat)`,
            logType: 'good',
            badges
        };
    }

    // Default: decline_clean
    pol.approvalRating = clamp(pol.approvalRating + 4, 0, 100);
    pol.scandalHeat = clamp(pol.scandalHeat - 4, 0, 100);
    pol.bribesRefused += 1;
    adjustStat(user, 'happiness', 3);
    return {
        ok: true,
        choiceId: 'decline_clean',
        log: `You flatly refused ${offer.actorName}'s $${offer.payout.toLocaleString()} backroom offer from ${offer.orgName} and walked away clean. (+4% Approval, -4% Scandal Heat)`,
        logType: 'good',
        badges: [
            { label: '+4% Approval', tone: 'good' },
            { label: '-4% Scandal Heat', tone: 'good' }
        ]
    };
}
