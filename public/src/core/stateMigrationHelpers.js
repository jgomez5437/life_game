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

export function sanitizeCompletedEventsHistory(rawHistory) {
    if (!Array.isArray(rawHistory)) return [];
    return rawHistory
        .filter(h => h && typeof h === 'object' && typeof h.eventId === 'string' && h.eventId.trim() !== '')
        .map(h => ({
            eventId: h.eventId.trim(),
            age: typeof h.age === 'number' && Number.isFinite(h.age) ? Math.max(0, Math.min(150, Math.floor(h.age))) : 0,
            npcId: typeof h.npcId === 'string' && h.npcId.trim() !== '' ? h.npcId.trim() : null
        }));
}

export function sanitizePendingEvents(rawPending) {
    if (!Array.isArray(rawPending)) return [];
    return rawPending
        .filter(p => p && typeof p === 'object' && p.resolved !== true && typeof p.eventId === 'string' && p.eventId.trim() !== '')
        .map(p => ({
            eventId: p.eventId.trim(),
            npcId: typeof p.npcId === 'string' && p.npcId.trim() !== '' ? p.npcId.trim() : null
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
    try {
        // 1. Remove duplicate legacy keys
        localStorage.removeItem('life_game_save');
        localStorage.removeItem('startALife_saveData');
    } catch (e) {}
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
        activeCampaign
    };
}
