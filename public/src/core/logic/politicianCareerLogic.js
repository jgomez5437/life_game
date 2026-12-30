/**
 * Politician & Head of State Career Engine
 *
 * Handles campaign eligibility, fundraising, campaign activities, 3-step live
 * debates, election resolution, legislative policy modifiers, diplomatic
 * summits, bribery/impeachment, term limits, retirement pensions, and annual turn
 * progression across all 6 country-localized office tiers.
 */

import { POLL_GAINS, normalizePolls, shiftPolls } from './campaignPolls.js';
import { adjustStat, isAlive, calculateScaledSalary } from './playerStatsLogic.js';
import {
    POLITICAL_OFFICES,
    POLITICAL_PARTIES,
    POLITICAL_BILLS,
    DEBATE_QUESTIONS,
    DIPLOMATIC_SUMMITS,
    getPoliticalOfficeByKey,
    getLocalizedOfficeTitle,
    getOfficeJurisdictionMeta
} from './politicianCareerData.js';
import {
    createDefaultWeeklyAgenda,
    ensureWeeklyAgenda,
    applyWeeklyAgendaOnAgeUp
} from './politicianAgendaLogic.js';
import {
    generateElectionRival,
    giveRetiredSpeakingTour
} from './politicianRivalAndPostOfficeLogic.js';

const LOCAL_OFFICE_KEYS = ['school_board', 'city_council', 'mayor'];
const NATIONAL_OFFICE_KEYS = ['legislator', 'regional_exec', 'head_of_state'];
const RELEVANT_MAJORS = new Set(['Political Science', 'Criminal Justice', 'Business', 'Communications']);
const RELEVANT_GRADS = new Set(['Juris Doctor in Law', "Master's Degree in Business", 'Law School', 'Business School']);

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

function resetActivePolicies(pol) {
    pol.activePolicies = { taxModifier: 0, healthSubsidy: 0, businessBoom: 0 };
}

export function vacatePoliticalOffice(user, options = {}) {
    if (!user || !user.politicalCareer || typeof user.politicalCareer !== 'object') return false;
    const pol = user.politicalCareer;
    const {
        clearCampaign = true,
        resetConsecutive = true,
        clearJobFields = false,
        grantRetirementIfHead = false
    } = options;
    const wasHead = pol.officeKey === 'head_of_state';
    const priorSalary = user.jobSalary || 0;
    const hadOffice = Boolean(pol.officeKey);
    pol.officeKey = null; pol.officeTitle = null; pol.officeCountry = null;
    pol.tier = 0; pol.termYear = 0; pol.reelectionDue = false; pol.reelectionOfficeKey = null;
    pol.actionsThisYear = 0; pol.weeklyAgenda = null; pol.overworkYearsInTerm = 0;
    resetActivePolicies(pol);
    if (clearCampaign) pol.activeCampaign = null;
    if (resetConsecutive) pol.consecutiveTerms = 0;
    if (user.lifeEventFlags?.pendingPoliticalBribe) delete user.lifeEventFlags.pendingPoliticalBribe;
    if (clearJobFields && user.careerTrack === 'politician') {
        user.careerTrack = null; user.jobTitle = null; user.jobSalary = 0;
        user.careerLevel = 0; user.yearsInRole = 0; user.hasSeenJobSalary = false;
    }
    if (grantRetirementIfHead && wasHead) {
        (user.lifeEventFlags ??= {}).retiredSalary = priorSalary;
        grantHeadOfStateRetirement(user, pol);
    } else if (pol.headOfStatePensionGranted && !wasHead) {
        pol.retiredHeadOfState = true;
    }
    return hadOffice;
}

function vacateOfficeFields(user, pol) {
    return vacatePoliticalOffice(user, { clearCampaign: false, resetConsecutive: false, clearJobFields: true, grantRetirementIfHead: false });
}

export function ensurePoliticalCareer(user) {
    if (!user || typeof user !== 'object') return null;
    if (!user.politicalCareer || typeof user.politicalCareer !== 'object' || Array.isArray(user.politicalCareer)) {
        user.politicalCareer = {};
    }
    const pol = user.politicalCareer;
    pol.officeKey = pol.officeKey || null; pol.officeTitle = pol.officeTitle || null; pol.officeCountry = pol.officeCountry || null;
    pol.tier = Number(pol.tier) || 0; pol.officesHeld = Array.isArray(pol.officesHeld) ? pol.officesHeld : [];
    pol.party = pol.party || 'Independent'; pol.termYear = Number(pol.termYear) || 0; pol.termLength = Number(pol.termLength) || 2;
    pol.termsServed = Number(pol.termsServed) || 0; pol.consecutiveTerms = Number(pol.consecutiveTerms) || 0;
    pol.approvalRating = clamp(Number.isFinite(Number(pol.approvalRating)) ? Number(pol.approvalRating) : 55, 0, 100);
    pol.campaignWarChest = Math.max(0, Number(pol.campaignWarChest) || 0); pol.scandalHeat = clamp(Number(pol.scandalHeat) || 0, 0, 100);
    pol.billsPassed = Array.isArray(pol.billsPassed) ? pol.billsPassed : []; pol.actionsThisYear = Number(pol.actionsThisYear) || 0;
    const rawPolicies = (pol.activePolicies && typeof pol.activePolicies === 'object') ? pol.activePolicies : {};
    pol.activePolicies = {
        taxModifier: clamp(Number(rawPolicies.taxModifier) || 0, -0.08, 0.08),
        healthSubsidy: clamp(Number(rawPolicies.healthSubsidy) || 0, 0, 0.75),
        businessBoom: clamp(Number(rawPolicies.businessBoom) || 0, -0.10, 0.25)
    };
    pol.retiredHeadOfState = Boolean(pol.retiredHeadOfState); pol.headOfStatePensionGranted = Boolean(pol.headOfStatePensionGranted);
    pol.speakingToursThisYear = Number(pol.speakingToursThisYear) || 0; pol.impeached = Boolean(pol.impeached);
    pol.impeachedCount = Number(pol.impeachedCount) || 0; pol.highestTierReached = Number(pol.highestTierReached) || 0;
    pol.highestOfficeTitle = pol.highestOfficeTitle || null; pol.reelectionDue = Boolean(pol.reelectionDue);
    pol.reelectionOfficeKey = pol.reelectionOfficeKey || null; pol.landslideWins = Number(pol.landslideWins) || 0;
    pol.summitsAttended = Number(pol.summitsAttended) || 0; pol.headOfStateTerms = Number(pol.headOfStateTerms) || 0;
    pol.bribesAccepted = Number(pol.bribesAccepted) || 0; pol.bribesRefused = Number(pol.bribesRefused) || 0;
    pol.overworkYearsInTerm = Number(pol.overworkYearsInTerm) || 0; pol.overworkTermCompleted = Boolean(pol.overworkTermCompleted);
    pol.teflonWins = Number(pol.teflonWins) || 0; pol.postOfficeGigsThisYear = Number(pol.postOfficeGigsThisYear) || 0;
    pol.memoirPublishedTier = Number(pol.memoirPublishedTier) || 0;
    ensureWeeklyAgenda(pol);
    if (pol.activeCampaign && typeof pol.activeCampaign !== 'object') pol.activeCampaign = null;
    normalizePolls(pol.activeCampaign);
    return pol;
}

function getLeadershipXp(user) {
    const sk = user?.skills?.leadership;
    if (typeof sk === 'number') return sk;
    if (sk && typeof sk === 'object') return Number(sk.xp || sk.level || 0);
    return 0;
}

function hasRelevantEducation(user) {
    const hasUndergrad = Boolean(user?.universityGraduated && RELEVANT_MAJORS.has(user?.major));
    const degrees = Array.isArray(user?.educationDegrees) ? user.educationDegrees : [];
    const gradDegrees = Array.isArray(user?.gradSchoolDegrees) ? user.gradSchoolDegrees : [];
    const hasGrad = RELEVANT_GRADS.has(user?.gradSchoolDegree) || gradDegrees.some(d => RELEVANT_GRADS.has(d)) || degrees.some(d => RELEVANT_GRADS.has(d));
    return { hasUndergrad, hasGrad };
}

export function getPoliticalEligibility(user, officeKey) {
    const office = getPoliticalOfficeByKey(officeKey);
    if (!user || !office) {
        return { eligible: false, reasons: ['Invalid office selected.'], office: null, localizedTitle: 'Official', filingFee: 0, qualificationBonus: 0, felonyPenalty: 0, hasFelonyRecord: false };
    }
    const pol = ensurePoliticalCareer(user);
    const country = user.country || 'United States';
    const localizedTitle = getLocalizedOfficeTitle(office.key, country);
    const reasons = [];

    if (!isAlive(user)) reasons.push('Character is no longer living.');
    if (user.inPrison) reasons.push('Cannot launch a political campaign while incarcerated.');
    if ((user.age || 0) < office.minAge) reasons.push(`Must be at least age ${office.minAge} to run for ${localizedTitle}.`);
    if (office.key === 'head_of_state' && office.maxConsecutiveTerms && pol.headOfStateTerms >= office.maxConsecutiveTerms) {
        reasons.push(`Term limit reached (${office.maxConsecutiveTerms} consecutive Head of State terms maximum).`);
    }
    if (pol.officeKey === officeKey && !pol.reelectionDue) reasons.push(`You currently hold ${localizedTitle} and are not up for re-election yet.`);

    const edu = hasRelevantEducation(user);
    const leadershipXp = getLeadershipXp(user);

    if (office.requiredPriorTier > 0) {
        const fastTrackTier4 = office.key === 'legislator' && (edu.hasUndergrad || edu.hasGrad || leadershipXp >= 50);
        if (pol.highestTierReached < office.requiredPriorTier && !fastTrackTier4) {
            reasons.push(office.requiredPriorTier === 1
                ? 'Requires holding a local office first (or a Political Science/Law degree or Leadership 50+ XP).'
                : office.requiredPriorTier === 2
                    ? 'Requires previously winning City Council, Mayor, or higher office.'
                    : 'Requires previously serving at national legislative or regional executive rank.');
        }
    }

    let qualificationBonus = 0;
    if (edu.hasUndergrad) qualificationBonus += 6;
    if (edu.hasGrad) qualificationBonus += 8;
    if (leadershipXp >= 100) qualificationBonus += 12;
    else if (leadershipXp >= 60) qualificationBonus += 8;
    else if (leadershipXp >= 25) qualificationBonus += 4;
    qualificationBonus += Math.min(12, (pol.officesHeld?.length || 0) * 3);
    qualificationBonus += Math.round(clamp(((user.smarts ?? 50) - 50) * 0.14, -5, 7));
    qualificationBonus += Math.round(clamp(((user.looks ?? 50) - 50) * 0.10, -4, 5));

    const hasFelonyRecord = Boolean(
        user.everInPrison ||
        (Array.isArray(user.criminalRecord) && user.criminalRecord.length > 0) ||
        (user.lifetimeCrimesCommitted || 0) > 0 ||
        (Array.isArray(user.prisonHistory) && user.prisonHistory.length > 0)
    );
    const felonyPenalty = hasFelonyRecord ? 14 : 0;

    return {
        eligible: reasons.length === 0,
        reasons,
        office,
        localizedTitle,
        filingFee: office.filingFee,
        canAffordFiling: (user.money || 0) >= office.filingFee,
        qualificationBonus,
        felonyPenalty,
        hasFelonyRecord
    };
}

function pickDebateQuestionIds(count = 3, rng = Math.random, officeTier = 3) {
    const scoped = DEBATE_QUESTIONS.filter(
        q => (!q.minTier || officeTier >= q.minTier) && (!q.maxTier || officeTier <= q.maxTier)
    );
    const pool = (scoped.length >= count ? scoped : DEBATE_QUESTIONS).map(q => q.id);
    const picked = [];
    while (picked.length < count && pool.length > 0) {
        const idx = Math.floor(rng() * pool.length);
        picked.push(pool.splice(idx, 1)[0]);
    }
    return picked;
}

export function startPoliticalCampaign(user, officeKey, party = 'Independent', rng = Math.random) {
    const elig = getPoliticalEligibility(user, officeKey);
    if (!elig.eligible) return { ok: false, message: elig.reasons[0] || 'Ineligible for this office.' };
    if ((user.money || 0) < elig.filingFee) {
        return { ok: false, message: `You need $${elig.filingFee.toLocaleString()} for the campaign filing fee.` };
    }
    const pol = ensurePoliticalCareer(user);
    if (pol.activeCampaign) return { ok: false, message: 'You already have an active election campaign underway.' };

    const validParty = POLITICAL_PARTIES.find(p => p.key === party)?.key || 'Independent';
    user.money -= elig.filingFee;
    pol.party = validParty;
    const existingWarChest = pol.campaignWarChest || 0;
    pol.campaignWarChest = 0;

    const initialSupport = clamp(Math.round(38 + elig.qualificationBonus * 0.3 - elig.felonyPenalty), 30, 52);
    const debateQuestions = pickDebateQuestionIds(3, rng, elig.office.tier);
    const rival = generateElectionRival(elig.office, validParty, initialSupport, rng);

    pol.activeCampaign = {
        officeKey: elig.office.key,
        officeTitle: elig.localizedTitle,
        tier: elig.office.tier,
        party: validParty,
        filingFee: elig.filingFee,
        recommendedWarChest: elig.office.recommendedWarChest,
        budget: elig.filingFee + existingWarChest,
        pollSupport: initialSupport,
        debateQuestions,
        debateIndex: 0,
        debateScore: 0,
        debateDone: false,
        activitiesUsed: 0,
        maxActivities: 4,
        fundraisesUsed: 0,
        maxFundraises: 3,
        pacDonations: 0,
        grassrootsDonations: 0,
        rival
    };

    return {
        ok: true,
        campaign: pol.activeCampaign,
        message: `Launched ${validParty} campaign for ${elig.localizedTitle} against ${rival.name}! Filing fee: $${elig.filingFee.toLocaleString()}.`
    };
}

export function fundraiseForCampaign(user, mode = 'grassroots', rng = Math.random) {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot fundraise right now.' };
    const pol = ensurePoliticalCareer(user);
    const camp = pol?.activeCampaign;
    if (!camp) return { ok: false, message: 'No active campaign found.' };
    if (camp.fundraisesUsed >= (camp.maxFundraises || 3)) {
        return { ok: false, message: 'Campaign fundraising limit reached for this election.' };
    }

    const tierScale = Math.pow(3.2, Math.max(0, (camp.tier || 1) - 1));
    const approvalMult = 0.8 + ((pol.approvalRating || 50) / 100) * 0.4;
    camp.fundraisesUsed += 1;

    if (mode === 'pac') {
        const raised = Math.round((7500 + tierScale * 18000) * approvalMult * (0.85 + rng() * 0.3));
        const heatGain = Math.round(12 + rng() * 6);
        camp.budget += raised;
        camp.pacDonations += raised;
        pol.scandalHeat = clamp(pol.scandalHeat + heatGain, 0, 100);
        return {
            ok: true,
            mode: 'pac',
            raised,
            scandalDelta: heatGain,
            message: `Super PAC gala injected $${raised.toLocaleString()} into your war chest! (+${heatGain} Scandal Heat)`
        };
    }

    const raised = Math.round((2500 + tierScale * 6000) * approvalMult * (0.85 + rng() * 0.3));
    camp.budget += raised;
    camp.grassrootsDonations += raised;
    const { playerGain } = shiftPolls(camp, POLL_GAINS.grassroots);
    return {
        ok: true,
        mode: 'grassroots',
        raised,
        scandalDelta: 0,
        message: `Grassroots small-donor drive raised $${raised.toLocaleString()} cleanly! (+${playerGain} poll points)`
    };
}

export function runCampaignActivity(user, activityType = 'rally') {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot run campaign activities right now.' };
    const pol = ensurePoliticalCareer(user);
    const camp = pol?.activeCampaign;
    if (!camp) return { ok: false, message: 'No active campaign found.' };
    if (camp.activitiesUsed >= (camp.maxActivities || 4)) {
        return { ok: false, message: 'You have used all campaign outreach slots before Election Day.' };
    }

    const rec = camp.recommendedWarChest || 15000;
    const specs = {
        rally: { cost: Math.max(1000, Math.round(rec * 0.14)), approvalGain: 2, heatDrop: 0, label: 'Town Hall Rally' },
        tv_ads: { cost: Math.max(2500, Math.round(rec * 0.25)), approvalGain: 1, heatDrop: 0, label: 'Media & TV Blitz' },
        canvass: { cost: Math.max(500, Math.round(rec * 0.06)), approvalGain: 2, heatDrop: 2, label: 'Door-to-Door Canvass' }
    };
    const spec = specs[activityType];
    if (!spec) return { ok: false, message: 'Unknown campaign activity.' };
    if (camp.budget < spec.cost) {
        return { ok: false, message: `${spec.label} costs $${spec.cost.toLocaleString()}, but your campaign budget only has $${camp.budget.toLocaleString()}. Fundraise first!` };
    }

    camp.budget -= spec.cost;
    camp.activitiesUsed += 1;
    const { playerGain } = shiftPolls(camp, POLL_GAINS[activityType]);
    pol.approvalRating = clamp(pol.approvalRating + spec.approvalGain, 0, 100);
    if (spec.heatDrop > 0) pol.scandalHeat = clamp(pol.scandalHeat - spec.heatDrop, 0, 100);
    adjustStat(user, 'happiness', 2);

    return {
        ok: true,
        cost: spec.cost,
        pollGain: playerGain,
        message: `${spec.label} energized voters! Poll support is now ${camp.pollSupport}%. (-$${spec.cost.toLocaleString()} Campaign Budget)`
    };
}

export function getActiveDebateQuestion(user) {
    const pol = ensurePoliticalCareer(user);
    const camp = pol?.activeCampaign;
    if (!camp || camp.debateDone) return null;
    const qId = camp.debateQuestions[camp.debateIndex];
    return DEBATE_QUESTIONS.find(q => q.id === qId) || null;
}

export function answerDebateQuestion(user, choiceIndex) {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot participate in a debate right now.' };
    const pol = ensurePoliticalCareer(user);
    const camp = pol?.activeCampaign;
    if (!camp) return { ok: false, message: 'No active campaign.' };
    if (camp.debateDone) return { ok: false, message: 'Live debate is already complete.' };

    const q = getActiveDebateQuestion(user);
    if (!q || !q.choices[choiceIndex]) return { ok: false, message: 'Invalid debate answer.' };

    const choice = q.choices[choiceIndex];
    const leadershipBonus = getLeadershipXp(user) >= 50 && choice.supportDelta > 0 ? 1 : 0;
    const smartsBonus = (user.smarts ?? 50) >= choice.smartsReq && choice.supportDelta > 0 ? 2 : 0;
    const points = clamp(Math.round((choice.supportDelta + leadershipBonus + smartsBonus) / 3), -3, 3);
    const { playerGain: totalSupportDelta } = shiftPolls(camp, points, -Math.sign(points));
    camp.debateScore += totalSupportDelta;
    pol.approvalRating = clamp(pol.approvalRating + (choice.approvalDelta || 0), 0, 100);
    camp.debateIndex += 1;
    camp.debateDone = camp.debateIndex >= camp.debateQuestions.length;

    return {
        ok: true,
        supportDelta: totalSupportDelta,
        feedback: choice.feedback,
        debateDone: camp.debateDone,
        pollSupport: camp.pollSupport,
        message: `${choice.feedback} (${totalSupportDelta >= 0 ? '+' : ''}${totalSupportDelta}% Poll Support)`
    };
}

function grantHeadOfStateRetirement(user, pol) {
    pol.retiredHeadOfState = true;
    const headTitle = pol.highestOfficeTitle || getLocalizedOfficeTitle('head_of_state', user.country);
    if (!pol.headOfStatePensionGranted) {
        const pensionAmount = getPoliticalOfficeByKey('head_of_state')?.pension || 200000;
        user.retirementPension = (user.retirementPension || 0) + pensionAmount;
        pol.headOfStatePensionGranted = true;
    }
    user.isRetired = true;
    user.retiredJobTitle = headTitle;
    user.retiredFromJobTitle = headTitle;
    user.peakJobTitle = user.peakJobTitle || headTitle;
    user.retiredCareerTrack = 'politician';
}

export function resolveElectionDay(user, rng = Math.random) {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot resolve Election Day right now.' };
    const pol = ensurePoliticalCareer(user);
    const camp = pol?.activeCampaign;
    if (!camp) return { ok: false, message: 'No active campaign to resolve.' };

    const office = getPoliticalOfficeByKey(camp.officeKey);
    if (!office) return { ok: false, message: 'Target office not found.' };

    const localizedTitle = getLocalizedOfficeTitle(office.key, user.country || 'United States');
    const warRatio = Math.min(1.5, camp.budget / Math.max(1, office.recommendedWarChest));
    const warBonus = Math.round((warRatio - 0.35) * 2.5);
    const scandalDrag = Math.round((pol.scandalHeat || 0) * 0.22);
    const variance = (rng() - 0.5) * 8;

    // Older campaigns without a named rival used two-way polling.
    const rivalSupport = camp.rival?.pollSupport ?? (100 - camp.pollSupport);
    const undecided = 100 - camp.pollSupport - rivalSupport;
    const rawVote = camp.pollSupport + undecided / 2 + warBonus - scandalDrag + variance;
    const voteShare = Math.round(clamp(rawVote, 30, 70) * 10) / 10;
    const rivalVoteShare = Math.round((100 - voteShare) * 10) / 10;
    const won = voteShare >= 50.1;
    const landslide = won && voteShare >= 65.0;

    const leftoverWarChest = Math.max(0, Math.round(camp.budget * 0.25));
    const wasReelection = Boolean(pol.reelectionDue && pol.officeKey === office.key);
    const rival = camp.rival || null;
    const meta = getOfficeJurisdictionMeta(office.key, user);

    pol.activeCampaign = null;
    pol.campaignWarChest = Math.min(10000000, (pol.campaignWarChest || 0) + leftoverWarChest);

    if (won) {
        const baseScaled = calculateScaledSalary(office.salary, user.city);
        const officeSalary = Math.max(office.salary, baseScaled);

        pol.consecutiveTerms = wasReelection ? (pol.consecutiveTerms + 1) : 1;
        pol.termsServed += 1;
        if (office.key === 'head_of_state') pol.headOfStateTerms += 1;
        if (landslide) pol.landslideWins += 1;
        if (wasReelection && (pol.scandalHeat || 0) >= 50) pol.teflonWins += 1;

        if (!pol.officesHeld.includes(office.key)) pol.officesHeld.push(office.key);
        if (office.tier >= pol.highestTierReached) {
            pol.highestTierReached = office.tier;
            pol.highestOfficeTitle = localizedTitle;
        }

        pol.officeKey = office.key;
        pol.officeTitle = localizedTitle;
        pol.officeCountry = user.country || 'United States';
        pol.tier = office.tier;
        pol.termYear = 1;
        pol.termLength = office.termLength;
        pol.reelectionDue = false;
        pol.reelectionOfficeKey = null;
        if (pol.lastElectionWinAge !== user.age) {
            pol.actionsThisYear = 0;
        }
        pol.lastElectionWinAge = user.age;
        pol.overworkYearsInTerm = 0;
        pol.approvalRating = clamp(Math.round(voteShare), 48, 86);
        pol.retiredHeadOfState = false;
        if (!wasReelection || !pol.weeklyAgenda) {
            pol.weeklyAgenda = createDefaultWeeklyAgenda(office.key);
        } else {
            ensureWeeklyAgenda(pol);
        }

        if (user.careerTrack !== 'politician') {
            if (user.jobTitle) user.totalYearsWorked = (user.totalYearsWorked || 0) + (user.yearsInCareer || 0);
            user.yearsInCareer = 0;
        }
        user.careerTrack = 'politician';
        user.careerLevel = office.tier - 1;
        user.jobTitle = localizedTitle;
        user.jobSalary = officeSalary;
        user.lastJobTitle = localizedTitle;
        user.lastCareerTrack = 'politician';
        user.isRetired = false;
        user.yearsInRole = 0;
        user.hasSeenJobSalary = true;
        user.athleteContract = null;
        user.athleteGamesThisYear = 0;
        user.athleteSeasonActionsThisYear = 0;
        user.athleteMatchesThisYear = 0;
        user.athleteEndorsementThisYear = false;
        user.athletePoorSeasons = 0;
        user.mafiaCrimesThisYear = 0;
        if (!user.peakJobTitle || officeSalary >= (user.peakJobSalary || 0)) {
            user.peakJobTitle = localizedTitle;
            user.peakJobSalary = officeSalary;
        }
        adjustStat(user, 'happiness', landslide ? 20 : 12);

        const rivalNote = rival ? ` against ${rival.name} (${rivalVoteShare}%)` : '';
        return {
            ok: true,
            won: true,
            landslide,
            voteShare,
            rivalVoteShare,
            rivalName: rival?.name || null,
            rivalParty: rival?.party || null,
            rival,
            officeKey: office.key,
            officeTitle: localizedTitle,
            salary: officeSalary,
            unlockedLocalToNational: LOCAL_OFFICE_KEYS.some(k => pol.officesHeld.includes(k)) && NATIONAL_OFFICE_KEYS.some(k => pol.officesHeld.includes(k)),
            message: `${landslide ? 'LANDSLIDE VICTORY!' : 'Election Victory!'} Won ${localizedTitle} ${meta.electionPlace} with ${voteShare}% of the vote${rivalNote}! Salary: $${officeSalary.toLocaleString()}/yr.`
        };
    }

    adjustStat(user, 'happiness', -10);
    if (wasReelection) {
        const lostHeadOfState = pol.officeKey === 'head_of_state';
        vacateOfficeFields(user, pol);
        if (lostHeadOfState) grantHeadOfStateRetirement(user, pol);
        pol.consecutiveTerms = 0;
        return {
            ok: true, won: false, landslide: false, voteShare, rivalVoteShare,
            rivalName: rival?.name || null, rivalParty: rival?.party || null, rival,
            officeKey: office.key, officeTitle: localizedTitle, salary: 0,
            message: `Defeated in your ${localizedTitle} re-election bid (${voteShare}% vs ${rivalVoteShare}%). You have stepped down from office.`
        };
    }

    return {
        ok: true, won: false, landslide: false, voteShare, rivalVoteShare,
        rivalName: rival?.name || null, rivalParty: rival?.party || null, rival,
        officeKey: office.key, officeTitle: localizedTitle, salary: 0,
        message: `Lost the race for ${localizedTitle} ${meta.electionPlace} with ${voteShare}% of the vote${rival ? ` to ${rival.name} (${rivalVoteShare}%)` : ''}. Build higher approval or raise more funds and try again!`
    };
}

export function proposeLegislation(user, billId, rng = Math.random) {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot sponsor legislation right now.' };
    const pol = ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey || user.careerTrack !== 'politician') {
        return { ok: false, message: 'You must hold elected office to sponsor legislation.' };
    }
    if (pol.actionsThisYear >= 3) {
        return { ok: false, message: 'Governance limit reached (3 official actions per year).' };
    }
    const bill = POLITICAL_BILLS.find(b => b.id === billId);
    if (!bill) return { ok: false, message: 'Bill not found.' };
    if (pol.tier < bill.minTier) return { ok: false, message: `Requires Office Tier ${bill.minTier} or higher.` };
    if (bill.maxTier && pol.tier > bill.maxTier) {
        return { ok: false, message: "This local measure is outside your current office's jurisdiction." };
    }
    if (pol.billsPassed.includes(bill.id)) return { ok: false, message: 'This bill has already been enacted.' };

    const meta = getOfficeJurisdictionMeta(pol.officeKey, user);
    pol.actionsThisYear += 1;
    const leadershipBonus = getLeadershipXp(user) >= 40 ? 0.08 : 0;
    const passChance = clamp(0.48 + ((pol.approvalRating - 50) * 0.006) + (((user.smarts ?? 50) - 50) * 0.004) + leadershipBonus, 0.25, 0.96);

    if (rng() > passChance) {
        pol.approvalRating = clamp(pol.approvalRating - 2, 0, 100);
        return {
            ok: true,
            passed: false,
            bill,
            message: `Opposition blocked the ${bill.title} in ${meta.blockedBody}. (-2 Approval)`
        };
    }

    pol.billsPassed.push(bill.id);
    pol.activePolicies.taxModifier = Math.round(clamp(pol.activePolicies.taxModifier + (bill.effects.taxModifier || 0), -0.08, 0.08) * 1000) / 1000;
    pol.activePolicies.healthSubsidy = Math.round(clamp(pol.activePolicies.healthSubsidy + (bill.effects.healthSubsidy || 0), 0, 0.75) * 1000) / 1000;
    pol.activePolicies.businessBoom = Math.round(clamp(pol.activePolicies.businessBoom + (bill.effects.businessBoom || 0), -0.10, 0.25) * 1000) / 1000;
    pol.approvalRating = clamp(pol.approvalRating + (bill.approvalDelta || 0), 0, 100);
    pol.scandalHeat = clamp(pol.scandalHeat + (bill.scandalDelta || 0), 0, 100);
    adjustStat(user, 'happiness', bill.approvalDelta >= 0 ? 4 : -2);

    return {
        ok: true,
        passed: true,
        bill,
        activePolicies: { ...pol.activePolicies },
        message: `Enacted ${bill.title}! ${meta.enactedPhrase}`
    };
}

export function holdTownHallOrPress(user, mode = 'town_hall') {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot host official events right now.' };
    const pol = ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey || user.careerTrack !== 'politician') {
        return { ok: false, message: 'You must hold office to host official public events.' };
    }
    if (pol.actionsThisYear >= 3) {
        return { ok: false, message: 'Governance limit reached (3 official actions per year).' };
    }

    const meta = getOfficeJurisdictionMeta(pol.officeKey, user);
    pol.actionsThisYear += 1;
    if (mode === 'press_conference') {
        pol.approvalRating = clamp(pol.approvalRating + 4, 0, 100);
        pol.scandalHeat = clamp(pol.scandalHeat - 8, 0, 100);
        return { ok: true, message: `Addressed reporters directly at a ${meta.pressLabel}. (+4 Approval, -8 Scandal Heat)` };
    }
    if (mode === 'charity_gala') {
        const chestGain = 15000 * pol.tier;
        pol.campaignWarChest += chestGain;
        pol.approvalRating = clamp(pol.approvalRating + 3, 0, 100);
        adjustStat(user, 'happiness', 4);
        return { ok: true, message: `Hosted a ${meta.galaLabel} raising $${chestGain.toLocaleString()} for future campaigns! (+3 Approval, +4 Happiness)` };
    }

    pol.approvalRating = clamp(pol.approvalRating + 7, 0, 100);
    pol.scandalHeat = clamp(pol.scandalHeat - 3, 0, 100);
    adjustStat(user, 'happiness', 3);
    return { ok: true, message: `Held a packed ${meta.townHallLabel} listening directly to voters! (+7 Approval, -3 Scandal Heat)` };
}

export function attendDiplomaticSummit(user, summitId = 'g20_economic_forum') {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot attend summits right now.' };
    const pol = ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey || user.careerTrack !== 'politician' || pol.tier < 5) {
        return { ok: false, message: 'Diplomatic Summits are restricted to Tier 5–6 national & regional leaders.' };
    }
    if (pol.actionsThisYear >= 3) {
        return { ok: false, message: 'Governance limit reached (3 official actions per year).' };
    }
    const summit = DIPLOMATIC_SUMMITS.find(s => s.id === summitId);
    if (!summit) return { ok: false, message: 'Diplomatic summit not found.' };
    if (pol.tier < summit.minTier) {
        return { ok: false, message: `${summit.title} requires Office Tier ${summit.minTier}.` };
    }

    pol.actionsThisYear += 1;
    pol.summitsAttended += 1;
    pol.approvalRating = clamp(pol.approvalRating + summit.approvalDelta, 0, 100);
    if (summit.businessBoost) {
        pol.activePolicies.businessBoom = Math.round(clamp(pol.activePolicies.businessBoom + summit.businessBoost, -0.10, 0.25) * 1000) / 1000;
    }
    if (summit.healthBoost) {
        pol.activePolicies.healthSubsidy = Math.round(clamp(pol.activePolicies.healthSubsidy + summit.healthBoost, 0, 0.75) * 1000) / 1000;
    }
    adjustStat(user, 'smarts', summit.smartsDelta);
    adjustStat(user, 'happiness', summit.happinessDelta);

    const placeLabel = pol.tier === 5 ? `your region of ${user.country || 'your nation'}` : (user.country || 'your nation');
    return {
        ok: true,
        summit,
        message: `Represented ${placeLabel} at the ${summit.title}! (+${summit.approvalDelta} Approval, +${summit.smartsDelta} Smarts)`
    };
}

export function triggerImpeachmentCheck(user, rng = Math.random) {
    const pol = ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey || pol.scandalHeat < 75) return { impeached: false };

    const chance = clamp(0.45 + ((pol.scandalHeat - 75) * 0.02), 0.45, 0.95);
    if (rng() >= chance) return { impeached: false, warned: true };

    const removedTitle = pol.officeTitle || getLocalizedOfficeTitle(pol.officeKey, user.country);
    const meta = getOfficeJurisdictionMeta(pol.officeKey, user);
    const bodyTitle = meta.impeachBody.charAt(0).toUpperCase() + meta.impeachBody.slice(1);
    pol.impeached = true;
    pol.impeachedCount += 1;
    pol.consecutiveTerms = 0;
    pol.approvalRating = clamp(pol.approvalRating - 25, 5, 100);
    vacateOfficeFields(user, pol);
    adjustStat(user, 'happiness', -30);

    return {
        impeached: true,
        removedTitle,
        message: `IMPEACHED! ${bodyTitle} voted to remove you as ${removedTitle} following explosive corruption scandals! (-30 Happiness)`
    };
}

export function acceptBackroomBribe(user, rng = Math.random) {
    if (!user || !isAlive(user) || user.inPrison) return { ok: false, message: 'Cannot accept bribes right now.' };
    const pol = ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey || user.careerTrack !== 'politician') {
        return { ok: false, message: 'No lobbyist will bribe an out-of-office private citizen.' };
    }
    if (pol.actionsThisYear >= 3) {
        return { ok: false, message: 'Governance limit reached (3 official actions per year).' };
    }

    pol.actionsThisYear += 1;
    pol.bribesAccepted += 1;
    const payoutByTier = [0, 50000, 95000, 180000, 420000, 750000, 1500000];
    const payout = Math.round((payoutByTier[pol.tier] || 50000) * (0.85 + rng() * 0.35));
    const heatSpike = Math.round(28 + rng() * 14);
    const approvalHit = Math.round(6 + rng() * 6);

    user.money = (user.money || 0) + payout;
    pol.scandalHeat = clamp(pol.scandalHeat + heatSpike, 0, 100);
    pol.approvalRating = clamp(pol.approvalRating - approvalHit, 0, 100);

    const impeachRes = triggerImpeachmentCheck(user, rng);
    return {
        ok: true,
        payout,
        heatSpike,
        impeached: Boolean(impeachRes.impeached),
        message: impeachRes.impeached
            ? `Accepted $${payout.toLocaleString()} backroom kickback — whistleblower leaked everything! ${impeachRes.message}`
            : `Pocketed $${payout.toLocaleString()} from backroom lobbyists! (+${heatSpike} Scandal Heat, -${approvalHit} Approval)`
    };
}

export function resignOrRetireFromOffice(user) {
    if (!user || !isAlive(user)) return { ok: false, message: 'Cannot resign from office right now.' };
    const pol = ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey) return { ok: false, message: 'You do not currently hold public office.' };
    const formerTitle = pol.officeTitle || getLocalizedOfficeTitle(pol.officeKey, user.country);
    const wasHead = pol.officeKey === 'head_of_state';
    vacatePoliticalOffice(user, { clearCampaign: true, resetConsecutive: true, clearJobFields: true, grantRetirementIfHead: wasHead });
    if (wasHead) {
        return {
            ok: true,
            retiredHeadOfState: true,
            message: `Retired honorably as ${formerTitle}! Granted a $200,000/yr lifetime Head of State pension & speaking tour privileges.`
        };
    }
    if (pol.headOfStatePensionGranted) pol.retiredHeadOfState = true;
    return { ok: true, retiredHeadOfState: false, message: `Resigned cleanly from your post as ${formerTitle}.` };
}

export function processPoliticalAgeUp(user, rng = Math.random, onServiceYear) {
    if (!user || !isAlive(user)) return { logs: [], impeached: false, termLimited: false, reelectionDue: false };
    const pol = ensurePoliticalCareer(user);
    const logs = [];
    let stipendPaid = 0;
    pol.actionsThisYear = 0;
    pol.speakingToursThisYear = 0;
    pol.postOfficeGigsThisYear = 0;

    if (pol.retiredHeadOfState && !user.isRetired && pol.headOfStatePensionGranted && user.careerTrack !== 'politician') {
        const pensionAmount = getPoliticalOfficeByKey('head_of_state')?.pension || 200000;
        user.money += pensionAmount;
        stipendPaid = pensionAmount;
        logs.push({ msg: `Received your $${pensionAmount.toLocaleString()} former Head of State stipend.`, type: 'good' });
    }
    if (user.careerTrack !== 'politician' || !pol.officeKey) {
        return { logs, stipendPaid, impeached: false, termLimited: false, reelectionDue: false };
    }
    if (pol.officeCountry && user.country && pol.officeCountry !== user.country) {
        const oldTitle = pol.officeTitle || 'Public Official';
        const oldCountry = pol.officeCountry;
        vacatePoliticalOffice(user, { clearCampaign: true, resetConsecutive: true, clearJobFields: true, grantRetirementIfHead: false });
        logs.push({ msg: `Stepped down as ${oldTitle} after relocating from ${oldCountry} to ${user.country}.`, type: 'neutral' });
        return { logs, impeached: false, termLimited: false, reelectionDue: false };
    }
    if (pol.reelectionDue) {
        const oldTitle = pol.officeTitle || user.jobTitle || 'Public Official';
        const wasHead = pol.officeKey === 'head_of_state';
        vacatePoliticalOffice(user, { clearCampaign: true, resetConsecutive: true, clearJobFields: true, grantRetirementIfHead: wasHead });
        if (!wasHead && pol.headOfStatePensionGranted) pol.retiredHeadOfState = true;
        logs.push({
            msg: `Your term as ${oldTitle} expired without re-election, so you stepped down from office.${wasHead ? ' Granted a $200,000/yr lifetime Head of State pension.' : ''}`,
            type: 'neutral'
        });
        return { logs, impeached: false, termLimited: false, reelectionDue: false, termExpired: true };
    }

    const salary = Math.max(0, Number(user.jobSalary) || 0);
    user.money += salary;
    user.yearsInCareer = (user.yearsInCareer || 0) + 1;
    onServiceYear?.(user);
    user.yearsInRole = (user.yearsInRole || 0) + 1;
    logs.push({ msg: `Served as ${pol.officeTitle || user.jobTitle} and earned $${salary.toLocaleString()}.`, type: 'good' });

    const office = getPoliticalOfficeByKey(pol.officeKey);
    const termLen = office?.termLength || pol.termLength || 4;
    const agendaRes = applyWeeklyAgendaOnAgeUp(user, pol, termLen);
    if (agendaRes?.logs?.length) logs.push(...agendaRes.logs);

    pol.scandalHeat = clamp(pol.scandalHeat - 4, 0, 100);
    if (pol.scandalHeat >= 75) {
        const imp = triggerImpeachmentCheck(user, rng);
        if (imp.impeached) {
            logs.push({ msg: imp.message, type: 'bad' });
            return { logs, salaryPaid: salary, impeached: true, termLimited: false, reelectionDue: false };
        }
        logs.push({ msg: `Whispers of corruption swirl around your office (Scandal Heat: ${pol.scandalHeat}%). Impeachment hearings loom!`, type: 'bad' });
    }

    pol.termYear += 1;
    if (pol.termYear > termLen) {
        if (pol.officeKey === 'head_of_state' && (pol.headOfStateTerms >= (office?.maxConsecutiveTerms || 2) || pol.consecutiveTerms >= (office?.maxConsecutiveTerms || 2))) {
            const formerTitle = pol.officeTitle || getLocalizedOfficeTitle('head_of_state', user.country);
            vacatePoliticalOffice(user, { clearCampaign: true, resetConsecutive: true, clearJobFields: true, grantRetirementIfHead: true });
            logs.push({ msg: `Completed your 2nd and final term as ${formerTitle}! Entered honorable retirement with a $200,000/yr lifetime pension.`, type: 'major' });
            return { logs, salaryPaid: salary, impeached: false, termLimited: true, reelectionDue: false };
        }
        pol.reelectionDue = true;
        pol.reelectionOfficeKey = pol.officeKey;
        logs.push({ msg: `Your ${pol.officeTitle} term is up! Launch a re-election campaign, run for higher office, or step down in Career.`, type: 'major' });
        return { logs, salaryPaid: salary, impeached: false, termLimited: false, reelectionDue: true };
    }
    return { logs, salaryPaid: salary, impeached: false, termLimited: false, reelectionDue: false };
}

export { POLITICAL_OFFICES, POLITICAL_PARTIES, POLITICAL_BILLS, DEBATE_QUESTIONS, DIPLOMATIC_SUMMITS, giveRetiredSpeakingTour };
