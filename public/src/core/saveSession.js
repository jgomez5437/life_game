import { state } from './state.js';
import { UI } from '../ui/ui.js';
import { setModalBlockingState } from '../ui/modalA11y.js';

const STORAGE_KEY = 'life_game_slots';

function cachedStore() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
        return null;
    }
}

// A tab owns the revision it loaded. Never borrow a newer revision from
// localStorage to authorize a write of this tab's older in-memory character.
export function beginSaveSession() {
    const cache = cachedStore();
    state.saveSession = {
        owner: state.userAuthId,
        status: 'loading',
        revision: undefined,
        cacheId: cache?.cacheId,
        hydrating: true
    };
    return state.saveSession;
}

export function currentSession() {
    return state.userAuthId && state.saveSession?.owner === state.userAuthId ? state.saveSession : null;
}

export function saveWarning() {
    const session = currentSession();
    if (session?.status === 'conflict') return 'Another tab or device changed your save. Export this life before reloading.';
    if (session?.status === 'offline') return 'Cloud sync is paused. Reload when connected to resume saving to your account.';
    return session?.sizeWarning || '';
}

export function loadRevision(session, gameData, missingRow = false) {
    session.revision = missingRow ? null : (gameData?._saveRevision ?? 'legacy');
    session.status = 'ready';
}

export function blockConflictingSave(session, pendingLife = null) {
    if (!session || session !== currentSession() || session.status === 'conflict') return;
    session.status = 'conflict';
    UI.showConfirm(
        'Save Conflict',
        'Your save changed in another tab or device. Saving is paused here. Reload to use the latest save, or export this character before reloading.',
        'Reload', () => window.location.reload(),
        'Export Backup', async () => {
            const { runExportActiveSlotJson } = await import('./saveJsonIo.js');
            if (currentSession() === session) runExportActiveSlotJson(state.gameState || pendingLife);
        }
    );
    setModalBlockingState(true);
}

// Guard the local copy too. Otherwise a stale tab could replace the cache
// before its cloud request was rejected, then win by timestamp on reload.
export function stampLocalStore(store) {
    const session = currentSession();
    if (!session) return true;
    if (!['ready', 'offline'].includes(session.status)) return false;
    const cache = cachedStore();
    const advanced = !session.hydrating && cache?.ownerId === session.owner &&
        cache.cacheId && cache.cloudRevision !== session.revision && !state.slotBackup;
    if (cache?.cacheId !== session.cacheId || advanced) {
        blockConflictingSave(session);
        return false;
    }
    store.cloudRevision = session.revision;
    // Simply opening a second tab should not invalidate the first one.
    store.cacheId = session.hydrating && cache?.cloudRevision === session.revision
        ? session.cacheId : (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
    return true;
}

export function acknowledgeRevision(session, revision) {
    if (currentSession() !== session || !revision) return;
    session.revision = revision;
    const cache = cachedStore();
    if (cache?.ownerId !== session.owner || cache.cacheId !== session.cacheId) return;
    // A newer local edit from this same tab may already be waiting to send.
    cache.cloudRevision = revision;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
    } catch {
        // An older revision is safe. Reload will prefer the server copy.
    }
}
