import { state } from './state.js';
import { sanitizeGameState, isQuotaExceededError, attemptStoreCompaction } from './stateMigrationHelpers.js';
import { currentSession, stampLocalStore } from './saveSession.js';

const STORAGE_KEY = 'life_game_slots';

// Unowned legacy saves must go through guest conflict resolution.
export function belongsToCurrentPlayer(store) {
    return store && (store.ownerId || null) === (state.userAuthId || null);
}

export function readGuestSave(guestKey) {
    try {
        const store = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (store && !store.ownerId) {
            const guest = store.slots?.[store.activeSlotId]?.data;
            if (guest?.user) return guest;
        }
    } catch {}
    for (const key of [guestKey, 'life_game_save']) {
        try {
            const guest = JSON.parse(localStorage.getItem(key));
            if (guest?.user) return guest;
        } catch {}
    }
    return null;
}

export function readSlotStorage() {
    const backup = state.slotBackup;
    const raw = backup && backup.owner === state.userAuthId
        ? backup.json
        : localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const store = JSON.parse(raw);
    if (!belongsToCurrentPlayer(store) || !store.slots ||
        typeof store.slots !== 'object' || Array.isArray(store.slots)) return null;
    return sanitizeGameState(store);
}

export function writeSlotStorage(store, onQuotaExceeded) {
    const clean = sanitizeGameState(store);
    if (state.userAuthId) clean.ownerId = state.userAuthId;
    else delete clean.ownerId;
    if (!stampLocalStore(clean)) return { success: false, conflict: true };
    const session = currentSession();
    let json;
    try {
        json = JSON.stringify(clean);
    } catch (error) {
        console.warn('Unable to serialize save slots:', error);
        return { success: false, error };
    }
    try {
        localStorage.setItem(STORAGE_KEY, json);
        if (session) session.cacheId = clean.cacheId;
        state.slotBackup = null;
        return { success: true };
    } catch (error) {
        // Never rebuild a multi-slot cloud save from just the active player
        // when local storage is blocked, full, or returning an older copy.
        state.slotBackup = { owner: state.userAuthId, json };
        if (!isQuotaExceededError(error)) {
            console.warn('Local save unavailable:', error);
            return { success: false, error };
        }
        if (attemptStoreCompaction(clean)) {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
                if (session) session.cacheId = clean.cacheId;
                // Keep the unabridged copy for the next cloud write.
                return { success: true, compacted: true };
            } catch (retryError) {
                console.warn('Local save failed after compaction:', retryError);
            }
        }
        onQuotaExceeded();
        return { success: false, quotaExceeded: true };
    }
}
