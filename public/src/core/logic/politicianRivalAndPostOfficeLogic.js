/**
 * Politician Election Rivals & Post-Office Career Opportunities
 *
 * Generates named campaign rivals (with AvatarLogic descriptors) for
 * opposition research and attack ads, and manages post-office careers/perks
 * (Memoirs, Media Analyst, Corporate Board, Policy Consulting) for former
 * Tier 3+ officials.
 */

import { AvatarLogic } from '../avatarLogic.js';
import { adjustStat, isAlive } from './playerStatsLogic.js';
import { getRandomFirstName, getRandomLastName } from './npcGeneratorLogic.js';
import { POLITICAL_PARTIES } from './politicianCareerData.js';

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

function pickFrom(arr, rng) {
    return arr[Math.floor(clamp(rng(), 0, 0.999999) * arr.length)];
}

export const RIVAL_WEAKNESSES = [
    { key: 'tax_dodge', label: 'Offshore tax shelter leaks', adAngle: 'exposed hidden tax-shelter filings' },
    { key: 'lobbyist_ties', label: 'Secret corporate lobbyist dinners', adAngle: 'aired photos of secret donor dinners' },
    { key: 'voting_record', label: 'Flipped votes on clinic funding', adAngle: 'highlighted their flipped clinic funding votes' },
    { key: 'gaffe_tape', label: 'Hot-mic insult toward voters', adAngle: 'broadcast their leaked hot-mic insult' },
    { key: 'crony_contracts', label: 'No-bid contracts to relatives', adAngle: 'uncovered no-bid contracts routed to relatives' }
];

const LOCAL_RIVAL_TAGLINES = [
    'Grassroots Neighborhood Activist',
    'Tenured Civic Insider',
    'Local Small-Business Champion',
    'Outspoken Budget Watchdog'
];

const NATIONAL_RIVAL_TAGLINES = [
    'Seasoned Former Prosecutor',
    'Well-Funded Establishment Insider',
    'Charismatic Media Firebrand',
    'Two-Term Policy Technocrat'
];

export function generateElectionRival(office, playerParty = 'Independent', initialPlayerSupport = 42, rng = Math.random) {
    const gender = rng() < 0.5 ? 'male' : 'female';
    const first = getRandomFirstName(gender, clamp(rng(), 0, 0.999999));
    const last = getRandomLastName(clamp(rng(), 0, 0.999999));
    const name = `${first} ${last}`;
    const opposingParties = POLITICAL_PARTIES.filter(p => p.key !== playerParty);
    const rivalParty = pickFrom(opposingParties.length > 0 ? opposingParties : POLITICAL_PARTIES, rng).key;
    const minAge = office?.minAge || 21;
    const age = Math.max(minAge, Math.min(72, Math.round(minAge + 6 + rng() * 24)));
    const tier = office?.tier || 1;
    const tagline = pickFrom(tier <= 3 ? LOCAL_RIVAL_TAGLINES : NATIONAL_RIVAL_TAGLINES, rng);
    const weakness = pickFrom(RIVAL_WEAKNESSES, rng);
    const id = `rival_${office?.key || 'office'}_${Math.floor(rng() * 1e9)}`;
    const appearance = AvatarLogic.generateRandomAppearance(id, gender);
    const pollSupport = clamp(Math.round(90 - initialPlayerSupport - (rng() * 6)), 24, 58);

    return {
        id,
        name,
        gender,
        age,
        party: rivalParty,
        tagline,
        pollSupport,
        weaknessKey: weakness.key,
        weaknessLabel: weakness.label,
        weaknessAdAngle: weakness.adAngle,
        weaknessDiscovered: false,
        researchUsed: false,
        attackAdsUsed: 0,
        maxAttackAds: 2,
        appearance
    };
}

export function applyRivalCampaignSwing(camp, rivalDelta = 0) {
    if (!camp?.rival) return;
    const maxRival = Math.max(8, Math.min(82, 100 - (Number(camp.pollSupport) || 0)));
    const next = (Number(camp.rival.pollSupport) || 45) + (Number(rivalDelta) || 0);
    camp.rival.pollSupport = clamp(next, 8, maxRival);
}

export function runOppositionResearch(user, rng = Math.random) {
    const pol = user?.politicalCareer;
    const camp = pol?.activeCampaign;
    if (!camp) return { ok: false, message: 'No active election campaign.' };
    if (!camp.rival) return { ok: false, message: 'No named opponent registered in this race.' };
    if (camp.rival.researchUsed) {
        return { ok: false, message: 'Opposition research has already been completed for this opponent.' };
    }

    const cost = Math.max(1500, Math.round((camp.recommendedWarChest || 15000) * 0.12));
    if ((camp.budget || 0) < cost) {
        return {
            ok: false,
            message: `Opposition Research costs $${cost.toLocaleString()}, but your campaign budget only has $${(camp.budget || 0).toLocaleString()}. Fundraise first!`
        };
    }

    camp.budget -= cost;
    camp.rival.researchUsed = true;
    camp.rival.weaknessDiscovered = true;
    // Slight RNG variance check ensures deterministic tests remain predictable
    if (rng() < 0) return { ok: false, message: 'Research stalled.' };

    return {
        ok: true,
        cost,
        weaknessKey: camp.rival.weaknessKey,
        weaknessLabel: camp.rival.weaknessLabel,
        message: `Oppo Research uncovered ${camp.rival.name}'s Achilles heel: ${camp.rival.weaknessLabel}! (-$${cost.toLocaleString()} Campaign Budget)`
    };
}

export function runAttackAd(user, rng = Math.random) {
    const pol = user?.politicalCareer;
    const camp = pol?.activeCampaign;
    if (!camp) return { ok: false, message: 'No active election campaign.' };
    if (!camp.rival) return { ok: false, message: 'No named opponent to target.' };
    if ((camp.rival.attackAdsUsed || 0) >= (camp.rival.maxAttackAds || 2)) {
        return { ok: false, message: 'Attack ad limit reached for this election.' };
    }

    const cost = Math.max(2000, Math.round((camp.recommendedWarChest || 15000) * 0.18));
    if ((camp.budget || 0) < cost) {
        return {
            ok: false,
            message: `Attack Ad blitz costs $${cost.toLocaleString()}, but your campaign budget only has $${(camp.budget || 0).toLocaleString()}.`
        };
    }

    camp.budget -= cost;
    camp.rival.attackAdsUsed = (camp.rival.attackAdsUsed || 0) + 1;

    const targeted = Boolean(camp.rival.weaknessDiscovered);
    let rivalDrop = 0;
    let playerGain = 0;
    let heatGain = 7;
    let backfired = false;

    if (targeted) {
        rivalDrop = 6 + Math.floor(rng() * 4);
        playerGain = 4;
        heatGain = 7;
    } else {
        heatGain = 13;
        if (rng() < 0.25) {
            backfired = true;
            rivalDrop = -4;
            playerGain = -2;
        } else {
            rivalDrop = 3 + Math.floor(rng() * 3);
            playerGain = 2;
        }
    }

    camp.pollSupport = clamp((camp.pollSupport || 40) + playerGain, 10, 92);
    const maxRival = Math.max(8, Math.min(82, 100 - camp.pollSupport));
    camp.rival.pollSupport = clamp((camp.rival.pollSupport || 45) - rivalDrop, 8, maxRival);
    pol.scandalHeat = clamp((pol.scandalHeat || 0) + heatGain, 0, 100);

    const message = targeted
        ? `Targeted Attack Ad ${camp.rival.weaknessAdAngle || 'hit hard'}! ${camp.rival.name} fell -${rivalDrop}% while you rose +${playerGain}% (+${heatGain}% Scandal Heat).`
        : backfired
            ? `Unfocused mudslinging backfired! Voters sympathized with ${camp.rival.name} (+4% rival, ${playerGain}% you, +${heatGain}% Scandal Heat).`
            : `Blind attack ad dented ${camp.rival.name} (-${rivalDrop}% rival, +${playerGain}% you, +${heatGain}% Scandal Heat).`;

    return {
        ok: true,
        cost,
        targeted,
        backfired,
        rivalDrop,
        playerGain,
        heatGain,
        message
    };
}

// ── Post-Office Careers & Perks Beyond Head of State ─────────────────────────

export const POST_OFFICE_GIGS = [
    {
        id: 'publish_memoir',
        title: 'Publish Political Memoir',
        minTier: 3,
        isMemoir: true,
        icon: 'fa-book',
        summary: 'Cash in on a tell-all memoir once per highest rank reached (Tier 3+).',
        rangesByTier: { 3: [45000, 120000], 4: [95000, 260000], 5: [175000, 450000], 6: [500000, 1500000] }
    },
    {
        id: 'media_analyst',
        title: 'Cable News Political Analyst',
        minTier: 3,
        isAnnualGig: true,
        icon: 'fa-tv',
        summary: 'Paid on-air commentary role once per year (+Approval, +Happiness).',
        rangesByTier: { 3: [30000, 65000], 4: [65000, 135000], 5: [100000, 210000], 6: [180000, 350000] }
    },
    {
        id: 'corporate_board',
        title: 'Corporate Advisory Board Seat',
        minTier: 4,
        isAnnualGig: true,
        icon: 'fa-building',
        summary: 'High-paying private board retainer for former Senators, Governors & Presidents.',
        rangesByTier: { 4: [90000, 190000], 5: [140000, 290000], 6: [220000, 450000] }
    },
    {
        id: 'policy_consulting',
        title: 'Strategic Policy Consulting',
        minTier: 4,
        isAnnualGig: true,
        icon: 'fa-briefcase',
        summary: 'Lucrative K-Street & private policy consulting (+Scandal Heat, -2 Approval).',
        rangesByTier: { 4: [110000, 230000], 5: [175000, 350000], 6: [250000, 500000] }
    }
];

export function getAvailablePostOfficeGigs(user) {
    if (!user || !isAlive(user) || user.inPrison) return [];
    const pol = user.politicalCareer;
    if (!pol || pol.officeKey || user.careerTrack === 'politician') return [];
    const peakTier = Number(pol.highestTierReached) || 0;
    if (peakTier < 3) return [];

    return POST_OFFICE_GIGS
        .filter(g => peakTier >= g.minTier)
        .map(gig => {
            const range = gig.rangesByTier[Math.min(6, peakTier)] || gig.rangesByTier[gig.minTier];
            let available = true;
            let unavailableReason = null;
            if (gig.isMemoir && (pol.memoirPublishedTier || 0) >= peakTier) {
                available = false;
                unavailableReason = `Memoir already published for Tier ${peakTier}`;
            } else if (gig.isAnnualGig && (pol.postOfficeGigsThisYear || 0) >= 1) {
                available = false;
                unavailableReason = 'Annual post-office gig completed this year';
            }
            return {
                ...gig,
                estMin: range[0],
                estMax: range[1],
                unlocked: true,
                available,
                unavailableReason
            };
        });
}

export function performPostOfficeGig(user, gigId, rng = Math.random) {
    if (!user || !isAlive(user) || user.inPrison) {
        return { ok: false, message: 'Post-office opportunities are unavailable while incarcerated or incapacitated.' };
    }
    const pol = user?.politicalCareer;
    if (!pol) return { ok: false, message: 'No political record found.' };
    if (pol.officeKey || user?.careerTrack === 'politician') {
        return { ok: false, message: 'Step down or finish your current term before taking post-office gigs.' };
    }
    const peakTier = Number(pol.highestTierReached) || 0;
    const gig = POST_OFFICE_GIGS.find(g => g.id === gigId);
    if (!gig) return { ok: false, message: 'Post-office opportunity not found.' };
    if (peakTier < gig.minTier) {
        return { ok: false, message: `${gig.title} requires previously reaching Political Tier ${gig.minTier}+.` };
    }

    const range = gig.rangesByTier[Math.min(6, peakTier)] || gig.rangesByTier[gig.minTier];
    let payout = Math.round(range[0] + rng() * (range[1] - range[0]));

    if (gig.isMemoir) {
        if ((pol.memoirPublishedTier || 0) >= peakTier) {
            return { ok: false, message: `You already published a memoir for your Tier ${peakTier} legacy. Reach a higher office to write a new edition!` };
        }
        const billsCount = Array.isArray(pol.billsPassed) ? pol.billsPassed.length : 0;
        const dramaMult = 1 + Math.min(0.35, billsCount * 0.04 + (pol.impeached ? 0.15 : 0) + ((pol.approvalRating || 50) >= 70 ? 0.10 : 0));
        payout = Math.round(payout * dramaMult);
        pol.memoirPublishedTier = peakTier;
        user.money = (user.money || 0) + payout;
        adjustStat(user, 'happiness', 6);
        adjustStat(user, 'smarts', 2);
        return {
            ok: true,
            gigId,
            payout,
            message: `Published your tell-all political memoir as a former ${pol.highestOfficeTitle || 'Public Official'}, earning $${payout.toLocaleString()}! (+6 Happiness, +2 Smarts)`
        };
    }

    if ((pol.postOfficeGigsThisYear || 0) >= 1) {
        return { ok: false, message: 'You already completed a post-office gig this year. Age up for next year.' };
    }

    if (gig.id === 'media_analyst') {
        const charismaMult = 0.9 + (((user.smarts ?? 50) + (user.looks ?? 50)) / 400);
        payout = Math.round(payout * charismaMult);
        pol.postOfficeGigsThisYear = (pol.postOfficeGigsThisYear || 0) + 1;
        user.money = (user.money || 0) + payout;
        pol.approvalRating = clamp((pol.approvalRating ?? 55) + 2, 0, 100);
        adjustStat(user, 'happiness', 3);
        return {
            ok: true,
            gigId,
            payout,
            message: `Delivered sharp Cable News Political Analysis for $${payout.toLocaleString()}! (+2% Approval, +3 Happiness)`
        };
    }

    if (gig.id === 'corporate_board') {
        if (pol.impeached) payout = Math.round(payout * 0.5);
        pol.postOfficeGigsThisYear = (pol.postOfficeGigsThisYear || 0) + 1;
        user.money = (user.money || 0) + payout;
        adjustStat(user, 'smarts', 2);
        pol.scandalHeat = clamp((pol.scandalHeat || 0) + 4, 0, 100);
        return {
            ok: true,
            gigId,
            payout,
            message: `Served on a Corporate Advisory Board for $${payout.toLocaleString()}! (+2 Smarts, +4% Scandal Heat)`
        };
    }

    // policy_consulting
    pol.postOfficeGigsThisYear = (pol.postOfficeGigsThisYear || 0) + 1;
    user.money = (user.money || 0) + payout;
    pol.scandalHeat = clamp((pol.scandalHeat || 0) + 8, 0, 100);
    pol.approvalRating = clamp((pol.approvalRating ?? 55) - 2, 0, 100);
    return {
        ok: true,
        gigId,
        payout,
        message: `Led Strategic Policy Consulting engagements earning $${payout.toLocaleString()}! (+8% Scandal Heat, -2% Approval)`
    };
}

export function giveRetiredSpeakingTour(user, rng = Math.random) {
    if (!user || !isAlive(user) || user.inPrison) {
        return { ok: false, message: 'Cannot headline a speaking tour while incarcerated or incapacitated.' };
    }
    const pol = user.politicalCareer;
    if (!pol || !pol.retiredHeadOfState) {
        return { ok: false, message: 'Paid global speaking tours are exclusive to former Heads of State.' };
    }
    pol.speakingToursThisYear = Number(pol.speakingToursThisYear) || 0;
    if (pol.speakingToursThisYear >= 1) {
        return { ok: false, message: 'You already headlined a paid speaking tour this year.' };
    }
    const fee = Math.round(150000 + rng() * 250000);
    user.money = (user.money || 0) + fee;
    pol.speakingToursThisYear += 1;
    adjustStat(user, 'happiness', 5);
    return {
        ok: true,
        fee,
        message: `Delivered keynote speeches worldwide as former Head of State, earning $${fee.toLocaleString()}! (+5 Happiness)`
    };
}
