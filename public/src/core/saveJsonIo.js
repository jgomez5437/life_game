import { migrateState } from './stateMigration.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function stripDangerousKeys(value, depth = 0) {
    if (depth > 40 || value === null || typeof value !== 'object') {
        return value;
    }
    if (Array.isArray(value)) {
        return value.map(item => stripDangerousKeys(item, depth + 1));
    }
    const clean = {};
    for (const key of Object.keys(value)) {
        if (FORBIDDEN_KEYS.has(key)) continue;
        clean[key] = stripDangerousKeys(value[key], depth + 1);
    }
    return clean;
}

export function stripEntitlementSpoofs(gameStateObj) {
    if (!gameStateObj || typeof gameStateObj !== 'object') return gameStateObj;
    for (const obj of [gameStateObj, gameStateObj.user]) {
        if (!obj || typeof obj !== 'object') continue;
        for (const key of ['purchases', 'purchasedPacks', 'godMode', 'vipSupporter', 'isVIP', 'vipLevel']) {
            delete obj[key];
        }
    }
    if (gameStateObj.user && typeof gameStateObj.user === 'object') gameStateObj.user.purchases = [];
    if (Array.isArray(gameStateObj.snapshots)) {
        for (const snap of gameStateObj.snapshots) {
            if (!snap?.data || typeof snap.data !== 'object') continue;
            // Annual snapshots contain a single life, never a nested timeline.
            delete snap.data.snapshots;
            stripEntitlementSpoofs(snap.data);
        }
    }
    return gameStateObj;
}

export function buildExportSavePayload(gameState) {
    if (!gameState || typeof gameState !== 'object' || !gameState.user) {
        return null;
    }
    const cloned = stripDangerousKeys(JSON.parse(JSON.stringify(gameState)));
    const migrated = migrateState(cloned);
    stripEntitlementSpoofs(migrated);
    return {
        format: 'start_a_life_save',
        version: 1,
        exportedAt: new Date().toISOString(),
        gameState: migrated
    };
}

export function parseAndSanitizeImportedSave(rawJsonString, { verifiedPurchases = [] } = {}) {
    if (typeof rawJsonString !== 'string' || !rawJsonString.trim()) {
        return { success: false, message: 'Save file is empty.' };
    }
    let parsed;
    try {
        parsed = JSON.parse(rawJsonString);
    } catch {
        return { success: false, message: 'Invalid JSON format. Please choose a valid Start a Life backup (.json).' };
    }

    const strippedRoot = stripDangerousKeys(parsed);
    const candidate = (strippedRoot && typeof strippedRoot.gameState === 'object' && strippedRoot.gameState !== null)
        ? strippedRoot.gameState
        : strippedRoot;

    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
        return { success: false, message: 'Backup file does not contain a valid game save.' };
    }
    const u = candidate.user;
    if (!u || typeof u !== 'object' || Array.isArray(u) || typeof (u.name || u.username) !== 'string' || !(u.name || u.username).trim()) {
        return { success: false, message: 'Backup save is missing valid character identity data.' };
    }
    const ageNum = Number(u.age ?? 0);
    if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 150) {
        return { success: false, message: 'Backup save contains invalid character age.' };
    }

    stripEntitlementSpoofs(candidate);
    const migrated = migrateState(candidate);
    migrated.user.purchases = Array.isArray(verifiedPurchases) ? [...verifiedPurchases] : [];

    return {
        success: true,
        gameState: migrated
    };
}

export function runExportActiveSlotJson(gameState) {
    const payload = buildExportSavePayload(gameState);
    if (!payload) return null;
    const jsonString = JSON.stringify(payload, null, 2);

    if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        try {
            const safeName = String(payload.gameState?.user?.username || payload.gameState?.user?.name || 'character')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '') || 'character';
            const blob = new Blob([jsonString], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `start-a-life-${safeName}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            if (typeof URL.revokeObjectURL === 'function') {
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
        } catch (err) {
            console.warn('[SaveJsonIo] File download skipped:', err);
        }
    }

    return jsonString;
}

export function runImportSlotJson(rawJsonString, stateObj, { saveToSlot, hydrateAccountAchievements, UI } = {}) {
    const rawVP = stateObj?.verifiedPurchases;
    const verifiedPurchases = rawVP instanceof Set
        ? Array.from(rawVP)
        : (Array.isArray(rawVP) ? [...rawVP] : []);
    const parsed = parseAndSanitizeImportedSave(rawJsonString, { verifiedPurchases });
    if (!parsed.success) {
        return parsed;
    }

    const activeSlotId = stateObj.gameState?._slotId || 'slot_1';
    parsed.gameState._slotId = activeSlotId;
    if (stateObj.userAuthId) {
        parsed.gameState.achievements = { ...(stateObj.accountAchievements || {}) };
    }
    stateObj.gameState = parsed.gameState;

    if (stateObj.userAuthId && typeof hydrateAccountAchievements === 'function') {
        hydrateAccountAchievements(null, null);
    }

    if (typeof saveToSlot === 'function') {
        saveToSlot(activeSlotId, parsed.gameState.user.username || parsed.gameState.user.name);
    }
    if (stateObj.userAuthId && typeof window !== 'undefined' && typeof window.saveGame === 'function') {
        window.saveGame(true);
    }

    if (UI && typeof UI.updateHeader === 'function') {
        UI.updateHeader(stateObj.gameState.user);
    }
    if (typeof document !== 'undefined' && typeof UI?.refreshDesktopPanels === 'function') {
        UI.refreshDesktopPanels();
    }

    return {
        success: true,
        message: `Imported save for ${parsed.gameState.user.username || parsed.gameState.user.name}.`,
        gameState: stateObj.gameState
    };
}
