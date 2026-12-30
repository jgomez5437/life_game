import { INFIDELITY_EVENT } from './logic/infidelityLogic.js';
/**
 * Helpers for stateMigration.js: slot store compaction/validation utilities
 * and event-engine payload sanitizers.
 */

import { normalizePolls } from './logic/campaignPolls.js';

export function sanitizeLifeEventFlags(rawFlags) {
    if (!rawFlags || typeof rawFlags !== 'object' || Array.isArray(rawFlags)) {
        return undefined;
    }
    const sanitized = {};
    for (const key of Object.keys(rawFlags)) {
        if (['__proto__', 'constructor', 'prototype'].includes(key)) continue;
        const val = rawFlags[key];
        if (typeof val === 'boolean' || typeof val === 'string' || val === null) {
            sanitized[key] = val;
        } else if (typeof val === 'number' && Number.isFinite(val)) {
            sanitized[key] = val;
        }
    }
    return Object.keys(sanitized).length > 0 ? sanitized : {};
}

function normalizeEventNpcId(id) {
    if (Number.isFinite(id)) return String(id);
    return typeof id === 'string' ? id.trim() || null : null;
}

export function sanitizeCompletedEventsHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    return rawHistory
        .filter(h => h && typeof h === 'object' && typeof h.eventId === 'string' && h.eventId.trim() !== '')
        .map(h => ({
            eventId: h.eventId.trim(),
            age: typeof h.age === 'number' && Number.isFinite(h.age) ? Math.max(0, Math.min(150, Math.floor(h.age))) : 0,
            npcId: normalizeEventNpcId(h.npcId)
        }));
}

export function sanitizePendingEvents(rawPending) {
    if (!Array.isArray(rawPending)) return [];
    return rawPending
        .filter(p => p && typeof p === 'object' && p.resolved !== true && typeof p.eventId === 'string' && p.eventId.trim() !== '')
        .map(p => ({
            eventId: p.eventId.trim(),
            npcId: normalizeEventNpcId(p.npcId),
            ...(p.eventId.trim() === INFIDELITY_EVENT ? {
                affairName: typeof p.affairName === 'string' && p.affairName.trim() ? p.affairName.trim() : 'someone else'
            } : {})
        }));
}

/**
 * Validates save slot identifier against allowed patterns.
 * Allowed: integer 0-9, string '0'-'9', 'slot_1' through 'slot_10', or timestamped 'slot_<10-15 digits>'.
 */
export function isValidSlotId(slotId) {
    if (slotId === null || slotId === undefined) return false;
    if (typeof slotId === 'number') {
        return Number.isInteger(slotId) && slotId >= 0 && slotId <= 9;
    }
    if (typeof slotId === 'string') {
        const s = slotId.trim();
        if (/^[0-9]$/.test(s)) return true;
        if (/^slot_([1-9]|10|[0-9]{10,15})$/.test(s)) return true;
    }
    return false;
}

/**
 * Checks if an exception represents a browser storage quota exceeded error.
 */
export function isQuotaExceededError(err) {
    if (!err) return false;
    return (
        err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014 ||
        err.number === -2147024882 ||
        (typeof DOMException !== 'undefined' && err instanceof DOMException && (
            err.code === 22 ||
            err.code === 1014 ||
            err.name === 'QuotaExceededError' ||
            err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
        ))
    );
}

/**
 * Attempts automated compaction of stored save slots when quota is exceeded.
 */
export function attemptStoreCompaction(store) {
    // On a signed-in device these keys can belong to an unsynced guest.
    if (!store?.ownerId) {
        try {
            localStorage.removeItem('life_game_save');
            localStorage.removeItem('startALife_saveData');
        } catch {}
    }
    if (!store || !store.slots) return false;
    let compacted = false;
    // 2. Prune snapshots in inactive slots down to 1
    Object.keys(store.slots).forEach(slotId => {
        if (slotId !== store.activeSlotId && Array.isArray(store.slots[slotId]?.data?.snapshots)) {
            if (store.slots[slotId].data.snapshots.length > 1) {
                store.slots[slotId].data.snapshots = store.slots[slotId].data.snapshots.slice(-1);
                compacted = true;
            }
        }
    });
    // 3. Prune snapshots in active slot down to 1
    if (store.slots[store.activeSlotId]?.data?.snapshots?.length > 1) {
        store.slots[store.activeSlotId].data.snapshots = store.slots[store.activeSlotId].data.snapshots.slice(-1);
        compacted = true;
    }
    // 4. Compact older lifeLog in inactive slots if still large (> 30 entries)
    Object.keys(store.slots).forEach(slotId => {
        if (slotId !== store.activeSlotId && Array.isArray(store.slots[slotId]?.data?.lifeLog)) {
            if (store.slots[slotId].data.lifeLog.length > 30) {
                store.slots[slotId].data.lifeLog = store.slots[slotId].data.lifeLog.slice(-30);
                compacted = true;
            }
        }
    });
    return compacted;
}

const MAX_STATE_DEPTH = 32;

/**
 * Recursively deep clones an object safely.
 */
export function deepClone(obj, visited = new WeakMap(), depth = 0) {
    if (obj === null || typeof obj !== 'object') {
        return obj;
    }
    if (depth > MAX_STATE_DEPTH) {
        return undefined;
    }
    if (depth === 0 && typeof structuredClone === 'function') {
        try {
            return structuredClone(obj);
        } catch (e) {}
    }
    if (visited.has(obj)) {
        return visited.get(obj);
    }
    if (obj instanceof Date) {
        return new Date(obj.getTime());
    }
    if (Array.isArray(obj)) {
        const arrCopy = [];
        visited.set(obj, arrCopy);
        for (let i = 0; i < obj.length; i++) {
            arrCopy[i] = deepClone(obj[i], visited, depth + 1);
        }
        return arrCopy;
    }
    const objCopy = Object.create(Object.getPrototypeOf(obj));
    visited.set(obj, objCopy);
    for (const key of Object.keys(obj)) {
        if (['__proto__', 'constructor', 'prototype'].includes(key)) continue;
        objCopy[key] = deepClone(obj[key], visited, depth + 1);
    }
    return objCopy;
}

/**
 * Sanitizes game state recursively, capping depth & numbers and stripping dangerous keys.
 */
export function sanitizeGameState(obj, visited = new WeakSet(), depth = 0) {
    if (obj === null || obj === undefined) return obj;
    if (typeof obj === 'number') {
        if (Number.isNaN(obj)) return 0;
        if (obj === Infinity || obj > Number.MAX_SAFE_INTEGER) return Number.MAX_SAFE_INTEGER;
        if (obj === -Infinity || obj < -Number.MAX_SAFE_INTEGER) return -Number.MAX_SAFE_INTEGER;
        return obj;
    }
    if (typeof obj !== 'object') return obj;
    if (depth > MAX_STATE_DEPTH) return null;
    if (visited.has(obj)) return obj;
    visited.add(obj);
    if (Array.isArray(obj)) {
        return obj.map(item => sanitizeGameState(item, visited, depth + 1));
    }
    const sanitized = {};
    for (const key of Object.keys(obj)) {
        if (['__proto__', 'constructor', 'prototype', 'purchasedPacks', 'godMode', 'isVIP', 'vipLevel'].includes(key)) continue;
        const val = obj[key];
        if (val !== undefined) {
            sanitized[key] = sanitizeGameState(val, visited, depth + 1);
        }
    }
    return sanitized;
}

export function sanitizePoliticalCareer(rawPol, toNum, toStr, toBool) {
    if (!rawPol || typeof rawPol !== 'object' || Array.isArray(rawPol)) return null;
    const rawPols = (rawPol.activePolicies && typeof rawPol.activePolicies === 'object') ? rawPol.activePolicies : {};
    const rawCamp = (rawPol.activeCampaign && typeof rawPol.activeCampaign === 'object' && !Array.isArray(rawPol.activeCampaign))
        ? rawPol.activeCampaign
        : null;
    const rawRival = (rawCamp?.rival && typeof rawCamp.rival === 'object' && !Array.isArray(rawCamp.rival))
        ? rawCamp.rival
        : null;
    const rival = rawRival ? {
        id: toStr(rawRival.id, 'rival_saved'),
        name: toStr(rawRival.name, 'Challenger'),
        gender: toStr(rawRival.gender, 'female'),
        age: toNum(rawRival.age, 42, 21, 95),
        party: toStr(rawRival.party, 'Independent'),
        tagline: toStr(rawRival.tagline, 'Civic Challenger'),
        pollSupport: toNum(rawRival.pollSupport, 45, 0, 100),
        weaknessKey: toStr(rawRival.weaknessKey, 'tax_dodge'),
        weaknessLabel: toStr(rawRival.weaknessLabel, 'Offshore tax shelter leaks'),
        weaknessAdAngle: toStr(rawRival.weaknessAdAngle, 'exposed hidden tax-shelter filings'),
        weaknessDiscovered: toBool(rawRival.weaknessDiscovered, false),
        researchUsed: toBool(rawRival.researchUsed, false),
        attackAdsUsed: toNum(rawRival.attackAdsUsed, 0, 0, 5),
        maxAttackAds: toNum(rawRival.maxAttackAds, 2, 1, 5),
        appearance: (rawRival.appearance && typeof rawRival.appearance === 'object' && !Array.isArray(rawRival.appearance))
            ? rawRival.appearance
            : null
    } : null;

    const activeCampaign = rawCamp ? {
        officeKey: toStr(rawCamp.officeKey, 'school_board'),
        officeTitle: toStr(rawCamp.officeTitle, 'Public Official'),
        tier: toNum(rawCamp.tier, 1, 1, 6),
        party: toStr(rawCamp.party, 'Independent'),
        filingFee: toNum(rawCamp.filingFee, 0, 0),
        recommendedWarChest: toNum(rawCamp.recommendedWarChest, 15000, 0),
        budget: toNum(rawCamp.budget, 0, 0),
        pollSupport: toNum(rawCamp.pollSupport, 40, 0, 100),
        debateQuestions: Array.isArray(rawCamp.debateQuestions) ? rawCamp.debateQuestions.map(q => toStr(q)).filter(Boolean).slice(0, 5) : [],
        debateIndex: toNum(rawCamp.debateIndex, 0, 0, 5),
        debateScore: toNum(rawCamp.debateScore, 0, -50, 50),
        debateDone: toBool(rawCamp.debateDone, false),
        activitiesUsed: toNum(rawCamp.activitiesUsed, 0, 0, 10),
        maxActivities: toNum(rawCamp.maxActivities, 4, 1, 10),
        fundraisesUsed: toNum(rawCamp.fundraisesUsed, 0, 0, 10),
        maxFundraises: toNum(rawCamp.maxFundraises, 3, 1, 10),
        pacDonations: toNum(rawCamp.pacDonations, 0, 0),
        grassrootsDonations: toNum(rawCamp.grassrootsDonations, 0, 0),
        rival
    } : null;

    normalizePolls(activeCampaign);
    const officeKey = rawPol.officeKey ? toStr(rawPol.officeKey, null) : null;
    let weeklyAgenda = null;
    if (officeKey && rawPol.weeklyAgenda && typeof rawPol.weeklyAgenda === 'object' && !Array.isArray(rawPol.weeklyAgenda)) {
        weeklyAgenda = {};
        for (const [k, v] of Object.entries(rawPol.weeklyAgenda)) {
            if (typeof k === 'string' && /^[a-z0-9_]{1,40}$/.test(k)) {
                weeklyAgenda[k] = toNum(v, 0, 0, 24);
            }
        }
    }

    return {
        officeKey,
        officeTitle: rawPol.officeTitle ? toStr(rawPol.officeTitle, null) : null,
        officeCountry: rawPol.officeCountry ? toStr(rawPol.officeCountry, null) : null,
        tier: toNum(rawPol.tier, 0, 0, 10),
        officesHeld: Array.isArray(rawPol.officesHeld) ? rawPol.officesHeld.map(o => toStr(o)).filter(Boolean).slice(0, 20) : [],
        party: toStr(rawPol.party, 'Independent'),
        termYear: toNum(rawPol.termYear, 0, 0, 10),
        termLength: toNum(rawPol.termLength, 2, 1, 10),
        termsServed: toNum(rawPol.termsServed, 0, 0, 50),
        consecutiveTerms: toNum(rawPol.consecutiveTerms, 0, 0, 50),
        approvalRating: toNum(rawPol.approvalRating, 55, 0, 100),
        campaignWarChest: toNum(rawPol.campaignWarChest, 0, 0),
        scandalHeat: toNum(rawPol.scandalHeat, 0, 0, 100),
        billsPassed: Array.isArray(rawPol.billsPassed) ? rawPol.billsPassed.map(b => toStr(b)).filter(Boolean).slice(0, 100) : [],
        actionsThisYear: toNum(rawPol.actionsThisYear, 0, 0, 20),
        activePolicies: {
            taxModifier: Math.max(-0.08, Math.min(0.08, Number(rawPols.taxModifier) || 0)),
            healthSubsidy: Math.max(0, Math.min(0.75, Number(rawPols.healthSubsidy) || 0)),
            businessBoom: Math.max(-0.10, Math.min(0.25, Number(rawPols.businessBoom) || 0))
        },
        weeklyAgenda,
        bribesAccepted: toNum(rawPol.bribesAccepted, 0, 0, 1000),
        bribesRefused: toNum(rawPol.bribesRefused, 0, 0, 1000),
        overworkYearsInTerm: toNum(rawPol.overworkYearsInTerm, 0, 0, 20),
        overworkTermCompleted: toBool(rawPol.overworkTermCompleted, false),
        teflonWins: toNum(rawPol.teflonWins, 0, 0, 50),
        postOfficeGigsThisYear: toNum(rawPol.postOfficeGigsThisYear, 0, 0, 10),
        memoirPublishedTier: toNum(rawPol.memoirPublishedTier, 0, 0, 6),
        retiredHeadOfState: toBool(rawPol.retiredHeadOfState, false),
        headOfStatePensionGranted: toBool(rawPol.headOfStatePensionGranted, false),
        speakingToursThisYear: toNum(rawPol.speakingToursThisYear, 0, 0, 10),
        impeached: toBool(rawPol.impeached, false),
        impeachedCount: toNum(rawPol.impeachedCount, 0, 0, 20),
        highestTierReached: toNum(rawPol.highestTierReached, 0, 0, 10),
        highestOfficeTitle: rawPol.highestOfficeTitle ? toStr(rawPol.highestOfficeTitle, null) : null,
        reelectionDue: toBool(rawPol.reelectionDue, false),
        reelectionOfficeKey: rawPol.reelectionOfficeKey ? toStr(rawPol.reelectionOfficeKey, null) : null,
        landslideWins: toNum(rawPol.landslideWins, 0, 0, 50),
        summitsAttended: toNum(rawPol.summitsAttended, 0, 0, 100),
        headOfStateTerms: toNum(rawPol.headOfStateTerms, 0, 0, 20),
        lastElectionWinAge: (rawPol.lastElectionWinAge !== null && rawPol.lastElectionWinAge !== undefined && Number.isFinite(Number(rawPol.lastElectionWinAge))) ? Math.floor(Number(rawPol.lastElectionWinAge)) : null,
        activeCampaign
    };
}

function _toSafeNum(val, fallback = 0, min = -Infinity, max = Infinity) {
    const n = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
}

function _stripDangerousShallow(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    const cloned = deepClone(obj);
    return cloned ? sanitizeGameState(cloned) : null;
}

export function sanitizeYearSummary(rawSummary) {
    if (!rawSummary || typeof rawSummary !== 'object' || Array.isArray(rawSummary)) return null;
    const rawDeltas = (rawSummary.statDeltas && typeof rawSummary.statDeltas === 'object' && !Array.isArray(rawSummary.statDeltas))
        ? rawSummary.statDeltas
        : null;
    const health = _toSafeNum(rawDeltas?.health ?? rawSummary.healthDelta, 0, -100, 100);
    const happiness = _toSafeNum(rawDeltas?.happiness ?? rawSummary.happinessDelta, 0, -100, 100);
    const smarts = _toSafeNum(rawDeltas?.smarts ?? rawSummary.smartsDelta, 0, -100, 100);
    const looks = _toSafeNum(rawDeltas?.looks ?? rawSummary.looksDelta, 0, -100, 100);
    return {
        cashDelta: _toSafeNum(rawSummary.cashDelta, 0),
        netWorthDelta: _toSafeNum(rawSummary.netWorthDelta, 0),
        taxPaid: _toSafeNum(rawSummary.taxPaid, 0, 0),
        bizDelta: _toSafeNum(rawSummary.bizDelta, 0),
        statDeltas: { health, happiness, smarts, looks }
    };
}

export function extractExtendedUserFields(u) {
    if (!u || typeof u !== 'object') return {};
    const out = {};

    if (Array.isArray(u.criminalRecord)) {
        out.criminalRecord = u.criminalRecord
            .filter(r => r && typeof r === 'object' && !Array.isArray(r))
            .map(r => _stripDangerousShallow(r))
            .filter(Boolean);
    }
    if (u.pendingTrial && typeof u.pendingTrial === 'object' && !Array.isArray(u.pendingTrial)) {
        const trial = _stripDangerousShallow(u.pendingTrial);
        if (trial?.crime && typeof trial.crime === 'object' && !Array.isArray(trial.crime)) {
            trial.evidenceRating = _toSafeNum(trial.evidenceRating, 50, 0, 100);
            trial.extraCharges = Array.isArray(trial.extraCharges)
                ? trial.extraCharges.filter(charge => typeof charge === 'string') : [];
            out.pendingTrial = trial;
        } else {
            out.pendingTrial = null;
        }
    } else if (u.pendingTrial === null) {
        out.pendingTrial = null;
    }
    if (u.everInPrison !== undefined || u.inPrison) {
        out.everInPrison = Boolean(u.everInPrison || u.inPrison);
    }
    if (Array.isArray(u.deceasedFamily)) {
        out.deceasedFamily = u.deceasedFamily
            .filter(r => r && typeof r === 'object' && !Array.isArray(r))
            .map(r => _stripDangerousShallow(r))
            .filter(Boolean);
    }
    if (u.lateSpouse && typeof u.lateSpouse === 'object' && !Array.isArray(u.lateSpouse)) {
        out.lateSpouse = _stripDangerousShallow(u.lateSpouse);
    }
    if (typeof u.attractionPreference === 'string') {
        const pref = u.attractionPreference.trim();
        if (pref.length > 0 && pref.length <= 32) {
            out.attractionPreference = pref;
        }
    }
    if (typeof u.marriedAtAge === 'number' && Number.isFinite(u.marriedAtAge)) {
        out.marriedAtAge = Math.max(0, Math.min(150, Math.floor(u.marriedAtAge)));
    }
    for (const numKey of ['totalYearsWorked', 'retiredCareerLevel', 'retiredYearsInCareer']) {
        if (u[numKey] !== undefined && u[numKey] !== null && Number.isFinite(Number(u[numKey]))) {
            out[numKey] = Math.max(0, Math.floor(Number(u[numKey])));
        }
    }
    for (const strKey of ['lastCareerTrack', 'retiredCareerTrack', 'retiredJobTitle']) {
        if (typeof u[strKey] === 'string' && u[strKey].trim() !== '') {
            out[strKey] = u[strKey].trim();
        }
    }
    for (const finKey of ['lotteryTicketsBoughtThisYear', 'megaJackpotAmount', 'socialOutingsCountThisYear', '_ceoWagesPaidThisYear']) {
        if (u[finKey] !== undefined && u[finKey] !== null && Number.isFinite(Number(u[finKey])) && Number(u[finKey]) >= 0) {
            out[finKey] = Math.max(0, Number(u[finKey]));
        }
    }
    for (const boolKey of ['hasMetSomeoneThisYear', 'hasSpentTimeWithAll']) {
        if (typeof u[boolKey] === 'boolean') {
            out[boolKey] = u[boolKey];
        }
    }
    return out;
}

export function sanitizeTopLevelQueues(rawState) {
    if (!rawState || typeof rawState !== 'object') return {};
    const out = {};
    for (const arrKey of ['pendingFunerals', 'pendingTeacherReplacements', 'pendingTenantEvents']) {
        if (Array.isArray(rawState[arrKey])) {
            out[arrKey] = rawState[arrKey]
                .filter(item => item && typeof item === 'object' && !Array.isArray(item))
                .map(item => _stripDangerousShallow(item))
                .filter(Boolean);
        }
    }
    if (rawState.vehicleMarket && typeof rawState.vehicleMarket === 'object') {
        const cleanedMarket = _stripDangerousShallow(rawState.vehicleMarket);
        if (cleanedMarket) out.vehicleMarket = cleanedMarket;
    }
    if (typeof rawState.currentEulogy === 'string' && rawState.currentEulogy.trim() !== '') {
        out.currentEulogy = rawState.currentEulogy;
    }
    return out;
}

