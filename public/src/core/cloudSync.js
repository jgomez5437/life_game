import { canonicalPackId, uniquePackIds } from '../../../shared/purchaseIds.js';
import { checkNavigationLock } from './navigationLocks.js';
import { prepareSaveRequest, SIZE_WARNING } from './saveTransport.js';
import { getAuthToken } from '../auth/auth.js';
import { acknowledgeRevision, beginSaveSession, blockConflictingSave, currentSession, loadRevision } from './saveSession.js';
import { state, setVerifiedPurchases, addLog } from './state.js';
import { GameLogic } from './gameLogic.js';
import { Utils } from '../ui/utils.js';
import { UI } from '../ui/ui.js';
import { migrateState, hydrateSlotsStoreFromCloud, buildCloudSavePayload, saveToSlot } from './saveSlotManager.js';
import { getUnlockedAchievements, hydrateAccountAchievements } from './achievementManager.js';
import { resolveAdState, onVipPurchased } from './adManager.js';
import {
    renderDeathScreen,
    renderLifeDashboard,
    renderCharCreation
} from './lazyActions.js';

state.gameState = null;
let debounceTimer = null;
let debouncedSave = null;
let saving = false;
let queuedSave = null;

export function restoreAccountPurchases(data, verifiedPacks = []) {
    const purchases = data?.user?.purchases ?? data?.purchases;
    const merged = new Set(Array.isArray(purchases) ? purchases : []);
    for (const id of verifiedPacks) if (id) merged.add(id);
    setVerifiedPurchases(merged);
    resolveAdState(state.verifiedPurchases);
}

//updates game info
export async function updateGameInfo(dbUser, options = {}) {
    const forceCloud = options.forceCloud || false;
    const verifiedPacks = Array.isArray(options.verifiedPacks) ? options.verifiedPacks.filter(Boolean) : [];
    console.log("Updating game state from DB...");
    let rawData = dbUser.game_data || {};
    if (typeof rawData === 'string') {
        try { rawData = JSON.parse(rawData); } catch (e) {}
    }

    state.userAuthId = dbUser.auth0_id ?? state.userAuthId;
    state.userEmail = dbUser.email ?? state.userEmail;

    const session = options.session || beginSaveSession();
    loadRevision(session, rawData);
    restoreAccountPurchases(rawData, verifiedPacks);

    // Hydrate all slots into localStorage store from cloud payload
    const store = hydrateSlotsStoreFromCloud(rawData, forceCloud);
    session.hydrating = false;

    // Extract active slot data
    const activeSlotId = store.activeSlotId || rawData.activeSlotId || rawData._slotId || 'slot_1';
    const activeSlotData = store.slots[activeSlotId]?.data;
    const fallbackData = (rawData.user || rawData.stats || rawData.username || rawData.name) ? rawData : null;
    const data = activeSlotData || fallbackData || store.slots[Object.keys(store.slots)[0]]?.data;

    if (forceCloud && state.gameState) {
        state.gameState = null;
    }
    hydrateAccountAchievements(rawData, store);

    if (data) {
        state.gameState = migrateState(data);
        if (state.gameState) {
            state.gameState._slotId = activeSlotId;
            getUnlockedAchievements();
        }
        if (state.gameState?.user) {
            GameLogic.backfillRelationshipGender(state.gameState.user.relationships);
        }
        // If local progress was newer than cloud data, sync to cloud immediately (unless forceCloud was specified)
        if (!forceCloud && store?._needsCloudSync && state.gameState.user) {
            console.log("Local progress is newer than cloud database. Synchronizing to cloud...");
            saveGame(true);
        }
    }

    // Render
    if (state.gameState?.user?.lifeStatus === "Deceased") {
        console.log("Dead character detected. Locking to death screen.");
        const cause = state.gameState.user.deathCause || "natural causes";
        if (typeof renderDeathScreen === "function") {
            await renderDeathScreen(state.gameState.user, cause);
        }
    } else if (state.gameState?.user && typeof renderLifeDashboard === "function") {
        await renderLifeDashboard(state.gameState); 
    } else if (typeof renderCharCreation === "function") {
        console.log("No valid character state found in save. Directing to Character Creation.");
        await renderCharCreation();
    } else {
        console.error("❌ renderLifeDashboard function not found!");
    }

    console.log("✅ Game Loaded & Ready");
}

//Loads and renders the game
export const loadAndRenderGame = (userData) => {
    console.log("Loading game for:", userData.username || userData.name);
    state.gameState = migrateState({ user: userData }, { newLife: true });
    if (state.gameState && state.userAuthId) {
        state.gameState.achievements = getUnlockedAchievements();
    }
    if (state.gameState?.user) {
        GameLogic.backfillRelationshipGender(state.gameState.user.relationships);
    }
    addLog(`Born in ${state.gameState.user.city}. Welcome to the world!`, 'good');
};

const isTestEnv = typeof process !== 'undefined' && (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID !== undefined);

function warnSaveSize(session, warning) {
    if (session && session !== currentSession()) return false;
    if (!session || session.sizeWarning !== warning) {
        UI.showToast({ text: warning, tone: 'bad', durationMs: 10000 });
    }
    if (session) session.sizeWarning = warning;
    return false;
}

async function sendBatch({ owner, session, payload }) {
    const token = await getAuthToken();
    if (state.userAuthId !== owner || session !== currentSession()) return false;
    if (session && session.status !== 'ready') return false;

    // The preceding request can advance the revision while this one waits.
    // A missing session can only attempt an insert, never an update.
    const { body, bytes, warning } = await prepareSaveRequest({ ...payload, baseRevision: session?.revision ?? null });
    // Compression can yield while the player signs out or another tab saves.
    if (state.userAuthId !== owner || session !== currentSession() || (session && session.status !== 'ready')) return false;
    if (warning) return warnSaveSize(session, warning);
    const response = await fetch('/api/saveGame', {
        method: 'POST',
        keepalive: bytes <= 60000,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body
    });
    if (!response.ok) {
        if (response.status === 413) return warnSaveSize(session, SIZE_WARNING);
        if (response.status === 409 || response.status === 428) {
            // Character creation may already have cleared the active life.
            blockConflictingSave(session, payload.game_data.slots?.[payload.slotId]?.data);
        }
        console.error('Cloud save failed:', response.status);
        return false;
    }

    if (session) {
        const receipt = await response.json?.();
        if (currentSession() !== session) return false;
        delete session.sizeWarning;
        if (receipt?.revision) acknowledgeRevision(session, receipt.revision);
        session.onSaved?.();
        delete session.onSaved;
    }
    return true;
}

// Serialize writes so an earlier request can never finish over newer progress.
// A queued batch owns its payload even if character creation clears gameState.
async function drainSaves() {
    if (saving) return;
    saving = true;
    while (queuedSave) {
        const batch = queuedSave;
        queuedSave = null;
        try {
            batch.resolve(await sendBatch(batch));
        } catch (error) {
            console.error('Cloud save failed:', error);
            batch.resolve(false);
        }
    }
    saving = false;
}

function createSaveBatch(owner, payload) {
    const batch = { owner, payload, session: currentSession() };
    batch.promise = new Promise(resolve => { batch.resolve = resolve; });
    return batch;
}

function enqueueCloudSave() {
    const owner = state.userAuthId;
    if (!owner || !state.gameState?.user) return Promise.resolve(false);

    let payload;
    try {
        const data = buildCloudSavePayload(state.gameState);
        payload = {
            auth0_id: owner,
            email: state.userEmail,
            slotId: data.activeSlotId,
            game_data: data
        };
    } catch (error) {
        console.error('Unable to prepare cloud save:', error);
        return Promise.resolve(false);
    }

    return queueWrite(owner, payload);
}

function queueWrite(owner, payload) {
    if (queuedSave?.owner === owner && queuedSave.session === currentSession()) {
        queuedSave.payload = payload;
        return queuedSave.promise;
    }
    if (queuedSave) queuedSave.resolve(false);
    const batch = createSaveBatch(owner, payload);
    queuedSave = batch;
    drainSaves();
    return batch.promise;
}

function sendPendingSave() {
    clearTimeout(debounceTimer);
    const pending = debouncedSave;
    debouncedSave = null;
    const result = enqueueCloudSave();
    if (pending) pending.resolve(pending.owner === state.userAuthId && pending.session === currentSession() ? result : false);
    return result;
}

/**
 * Saves active game state locally to active slot immediately, and synchronizes with cloud.
 * Supports debounced non-blocking calls (default during gameplay/ageUp) and immediate execution.
 * @param {boolean} [immediate=false] - If true, bypasses debounce and synchronizes to cloud immediately.
 * @param {string|null} [slotName=null] - Override the slot label when replacing a character.
 * @returns {Promise<boolean>}
 */
export async function saveGame(immediate = false, slotName = null) {
    // 1. Immediate local persistence to slots store (0ms latency guarantee)
    if (!state.gameState?.user) return false;
    const local = saveToSlot(null, slotName);
    if (!state.userAuthId) return local?.success === true;
    const session = currentSession();
    if (local?.conflict || (session && session.status !== 'ready')) return false;

    // In test environment, skip cloud network unless fetch is explicitly mocked
    if (isTestEnv && !(typeof globalThis.fetch === 'function' && (globalThis.fetch._isMockFunction || globalThis.fetch.mock !== undefined))) {
        return true;
    }

    if (immediate) return sendPendingSave();

    clearTimeout(debounceTimer);
    if (debouncedSave?.owner !== state.userAuthId || debouncedSave.session !== session) {
        debouncedSave?.resolve(false);
        debouncedSave = createSaveBatch(state.userAuthId);
    }
    debounceTimer = setTimeout(() => {
        if (debouncedSave.owner === state.userAuthId && debouncedSave.session === currentSession()) {
            sendPendingSave();
        } else {
            debouncedSave.resolve(false);
            debouncedSave = null;
        }
    }, 400);
    return debouncedSave.promise;
}

/** Flush the latest local changes on visibility change or unload. */
export async function flushPendingSave() {
    if (state.gameState?.user) return saveGame(true);
    clearTimeout(debounceTimer);
    debouncedSave?.resolve(false);
    debouncedSave = null;
    return true;
}

// Attach to window so it is globally accessible
if (typeof window !== 'undefined') {
    window.saveGame = saveGame;
    window.flushPendingSave = flushPendingSave;
    window.renderLifeDashboard = renderLifeDashboard;
    window.renderCharCreation = renderCharCreation;
    window.addEventListener('beforeunload', () => flushPendingSave());
    window.addEventListener('pagehide', () => flushPendingSave());
}

/**
 * Syncs purchases from the user_purchases database table into the client state.
 * Handles the Stripe webhook race condition by retrying if an expected pack is missing.
 * @param {string|null} expectedPackId - If returning from Stripe checkout, the pack_id to wait for.
 * @param {boolean} showNotification - Whether to show a success modal to the user.
 */
export async function syncPurchasesFromCloud(expectedPackId = null, showNotification = false) {
    if (!state.userAuthId || !state.auth0Client) return;

    const owner = state.userAuthId;
    const session = state.saveSession;
    const previous = state.verifiedPurchases;
    // A manual restore or confirmed purchase supersedes an older background read.
    const isCurrent = () => state.userAuthId === owner && state.saveSession === session &&
        state.verifiedPurchases === previous;
    const expected = canonicalPackId(expectedPackId);
    const before = new Set(previous || []);
    const maxRetries = expected ? 4 : 1;

    let ids = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        if (!isCurrent()) return;
        try {
            const authToken = await getAuthToken();
            if (!isCurrent() || !authToken) return;
            const response = await fetch('/api/getPurchases', {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            const data = response.ok ? await response.json() : null;
            if (!isCurrent()) return;
            if (Array.isArray(data?.purchases)) {
                ids = uniquePackIds(data.purchases);
                if (!expected || ids.includes(expected)) break;
            }
        } catch (err) {
            console.warn(`Purchase sync attempt ${attempt} failed:`, err);
        }
        if (attempt < maxRetries && isCurrent()) {
            await new Promise(resolve => setTimeout(resolve, 2500));
        }
    }

    if (!isCurrent()) return;
    const pending = expected && !ids?.includes(expected);
    if (ids) {
        // A polling target alone is never proof of ownership.
        if (pending && before.has(expected)) ids.push(expected);
        setVerifiedPurchases(ids);
        resolveAdState(ids);
        if (typeof document !== 'undefined' && document.getElementById('store-tab-nav')) {
            const { renderStoreScreen } = await import('../features/store/storeScreen.js');
            if (state.saveSession !== session || state.userAuthId !== owner) return;
            if (document.getElementById('store-tab-nav')) renderStoreScreen();
        }
    }

    if (!showNotification) return;
    const newCount = ids?.filter(id => !before.has(id)).length;
    if (pending) {
        UI.showModal("Purchase Processing", "We couldn't confirm this pack yet. Try Restore Purchases in the Store in a moment.");
    } else if (newCount) {
        UI.showModal("Purchase Activated!", `${newCount} new pack(s) have been unlocked and synced to your account.`);
    }
}

function purchaseActionButton(packId) {
    if (!state.gameState?.user) return '';
    const actions = {
        instant_diplomas: ['renderInstantDiplomaHub', 'Open Instant Diploma Hub', 'fa-graduation-cap', 'bg-blue-600 hover:bg-blue-500 text-white'],
        vip_supporter: ['renderVipLoungeModal', 'Open VIP Lounge', 'fa-crown', 'bg-amber-400 hover:bg-amber-300 text-slate-950'],
        god_mode: ['openGodModeHubModal', 'Open God Mode Editor', 'fa-bolt', 'bg-amber-500 hover:bg-amber-400 text-slate-950'],
        time_machine: ['openSaveSlotManager', 'Open Time Machine Slots', 'fa-hourglass-half', 'bg-cyan-600 hover:bg-cyan-500 text-white'],
        mafia_syndicate: ['renderActivities', 'Open Work Hub', 'fa-briefcase', 'bg-red-600 hover:bg-red-500 text-white'],
        politician_pack: ['openPoliticianHub', 'Open Politics Hub', 'fa-landmark', 'bg-amber-500 hover:bg-amber-400 text-slate-950'],
        athlete_pack: ['renderActivities', 'Open Work Hub', 'fa-football-ball', 'bg-emerald-600 hover:bg-emerald-500 text-white']
    };
    const config = actions[canonicalPackId(packId)];
    if (!Array.isArray(config)) return '';
    const [action, label, icon, colors] = config;
    const offer = packId === 'athlete_pack' && GameLogic.currentProInvite(state.gameState.user);
    const target = offer ? 'proRecruitment' : action;
    if (!checkNavigationLock(state.gameState, target).allowed) return '';
    // Pro recruitment already dismisses the confirmation when resuming an offer.
    const attrs = offer ? 'data-args="returnFromStore"' : 'data-dismiss-modal';
    return `
        <button data-action="${target}" ${attrs} class="w-full ${colors} font-bold py-3 rounded-xl text-sm transition flex items-center justify-center gap-2 shadow-lg">
            <i class="fas ${icon}"></i> ${offer ? 'Review Pro Contract' : label}
        </button>
    `;
}

/**
 * Renders a celebratory confirmation modal when a player returns from a successful Stripe checkout.
 * @param {string} packId
 */
export async function showPurchaseSuccessModal(packId) {
    const { userAuthId, saveSession } = state;
    let pack = null;
    try {
        const storeMod = await import('../features/store/storeScreen.js');
        if (storeMod && Array.isArray(storeMod.STORE_PACKS)) {
            pack = storeMod.STORE_PACKS.find(p => p.id === packId);
        }
    } catch (e) {}

    if (state.userAuthId !== userAuthId || state.saveSession !== saveSession || saveSession?.status === 'conflict') return;
    if (packId === 'vip_supporter') {
        onVipPurchased();
    }

    const title = pack?.title || (packId ? packId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) : 'Expansion Pack');
    const icon = pack?.icon || 'fa-gem text-amber-400';
    const desc = packId === 'vip_supporter' 
        ? '⭐ VIP Supporter — Ad-Free Active. Your 100% ad-free experience is now active.'
        : (pack?.desc || 'Your purchase was successful and your new features are now active on your account.');

    const actionBtnHtml = purchaseActionButton(packId);

    const safeTitle = Utils.escapeHtml(title);
    const safeDesc = Utils.escapeHtml(desc);
    const safeIcon = /^[a-z0-9\- ]+$/i.test(icon) ? icon : 'fa-gem text-amber-400';

    const modalContent = `
        <div class="space-y-4 text-center py-2">
            <!-- Celebratory Top Badge -->
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-3xl text-white mx-auto shadow-xl shadow-emerald-900/30">
                <i class="fas fa-check-circle"></i>
            </div>

            <div>
                <div class="text-xs font-black text-emerald-400 uppercase tracking-widest mb-1 flex items-center justify-center gap-1.5">
                    <i class="fas fa-shield-alt"></i> Payment Confirmed
                </div>
                <h3 class="text-2xl font-black text-white tracking-wide">
                    ${safeTitle} Unlocked!
                </h3>
                <p class="text-xs text-slate-300 mt-2 max-w-sm mx-auto leading-relaxed">
                    ${safeDesc}
                </p>
            </div>

            <div class="bg-slate-900/90 border border-emerald-500/30 p-3.5 rounded-xl text-left flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                    <i class="fas ${safeIcon}"></i>
                </div>
                <div class="min-w-0 flex-1">
                    <div class="text-xs font-bold text-white truncate">${safeTitle}</div>
                    <div class="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                        <i class="fas fa-lock-open text-[9px]"></i> Permanently Active
                    </div>
                </div>
            </div>

            <div class="space-y-2 pt-1">
                ${actionBtnHtml}
                <button data-action="hideModal" class="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2.5 rounded-xl text-xs transition">
                    Continue Playing
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "",
        content: modalContent,
        confirmText: null,
        cancelText: null
    });
}

/**
 * Loads cloud save state for an authenticated user with explicit status distinction.
 * Distinguishes between:
 * - 'success': Cloud load succeeded and returned valid character save
 * - 'no_save': Account exists or 404, but has no active save file
 * - 'auth_error': 401/403 session expired or invalid
 * - 'rate_limited': 429 rate limit reached
 * - 'network_error': 5xx or fetch network drop
 * 
 * @param {Object} user - Auth0 user object
 * @returns {Promise<{ status: string, dbUser?: Object, error?: string, statusCode?: number }>}
 */
export async function fetchCloudSave(user) {
    if (!user || !user.sub) {
        return { status: 'auth_error', statusCode: 401, error: 'User profile missing' };
    }

    const sub = encodeURIComponent(user.sub);
    let authToken = await getAuthToken(false);
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
        attempts++;
        try {
            if (!authToken) {
                authToken = await getAuthToken(true);
            }
            if (!authToken) {
                return { status: 'auth_error', statusCode: 401, error: 'Authentication token unavailable' };
            }

            const load = () => fetch(`/api/load?auth0_id=${sub}`, {
                headers: { 'Authorization': `Bearer ${authToken}` }
            });
            let response = await load();
            if (response.status === 401 || response.status === 403) {
                authToken = await getAuthToken(true);
                if (authToken) response = await load();
                if (!authToken || response.status === 401 || response.status === 403) {
                    return { status: 'auth_error', statusCode: response.status, error: 'Session expired. Please sign in again.' };
                }
            }

            // Only a missing row or a valid empty save should start a new life.
            if (response.status === 404) return { status: 'no_save' };
            if (response.ok) {
                const data = await response.json();
                if (data?.auth0_id && data.auth0_id !== user.sub) {
                    return { status: 'auth_error', error: 'Account changed while loading.' };
                }
                let game = data?.game_data;
                if (typeof game === 'string') {
                    try { game = JSON.parse(game); } catch {
                        return { status: 'network_error', error: 'Unreadable cloud save.' };
                    }
                }
                if (game === undefined || (game !== null && (typeof game !== 'object' || Array.isArray(game)))) {
                    return { status: 'network_error', error: 'Unexpected cloud save format.' };
                }
                const hasLife = value => value?.user || value?.stats || value?.name || value?.username;
                const hasCharacter = hasLife(game) || Object.values(game?.slots || {}).some(slot => hasLife(slot?.data));
                return {
                    status: hasCharacter ? 'success' : 'no_save',
                    dbUser: { ...data, game_data: game }
                };
            }

            // Handle 429 Rate Limit
            if (response.status === 429) {
                console.warn(`[CloudSave] 429 Rate limited on attempt ${attempts}.`);
                if (attempts < maxAttempts) {
                    await new Promise(r => setTimeout(r, 1000));
                    continue;
                }
                return { status: 'rate_limited', statusCode: 429, error: 'Rate limit exceeded. Please wait a moment and retry.' };
            }

            // Handle 5xx Server Errors
            if (response.status >= 500) {
                console.warn(`[CloudSave] 5xx Server error (${response.status}) on attempt ${attempts}.`);
                if (attempts < maxAttempts) {
                    await new Promise(r => setTimeout(r, 600 * attempts));
                    continue;
                }
                return { status: 'network_error', statusCode: response.status, error: 'Server error encountered while retrieving save data.' };
            }

        } catch (fetchErr) {
            console.error(`[CloudSave] Network error checking cloud save (attempt ${attempts}):`, fetchErr);
            if (attempts < maxAttempts) {
                await new Promise(r => setTimeout(r, 600 * attempts));
                continue;
            }
            return { status: 'network_error', error: fetchErr.message || 'Network connection failed' };
        }
    }

    return { status: 'network_error', error: 'Failed to connect to cloud service after multiple attempts.' };
}

/**
 * Renders a recoverable error modal when cloud save loading fails for an authenticated player.
 * Prevents accidental Character Creation routing that could cause permanent cloud save loss.
 */
export function showCloudLoadRecoveryModal({ title, message, errorType = 'network', onRetry, onLogin }) {
    if (typeof UI !== 'undefined' && typeof UI.showCustomModal === 'function') {
        const iconClass = errorType === 'auth' ? 'fa-user-lock text-amber-400' : 'fa-wifi text-red-400';
        const bgIconClass = errorType === 'auth' ? 'bg-amber-950/60 border-amber-500/40' : 'bg-red-950/60 border-red-500/40';

        UI.showCustomModal({
            title: title || (errorType === 'auth' ? "Session Expired" : "Unable to Load Cloud Save"),
            content: `
                <div class="space-y-3 text-left">
                    <div class="bg-slate-900 p-3.5 rounded-xl border border-slate-700 flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl ${bgIconClass} border flex items-center justify-center text-lg shrink-0">
                            <i class="fas ${iconClass}"></i>
                        </div>
                        <div>
                            <div class="text-sm font-bold text-white">${Utils.escapeHtml(title || "Cloud Save Sync")}</div>
                            <div class="text-xs text-slate-400 font-medium">Your account data is safe</div>
                        </div>
                    </div>
                    <p class="text-xs text-slate-300 leading-relaxed">
                        ${Utils.escapeHtml(message || "We encountered an issue retrieving your cloud save data. To protect your characters from being overwritten, please retry or sign in again.")}
                    </p>
                </div>
            `,
            confirmText: "Retry Connection",
            cancelText: "Sign In Again",
            onConfirm: () => {
                if (typeof onRetry === 'function') onRetry();
            },
            onCancel: () => {
                if (typeof onLogin === 'function') onLogin();
            }
        });
    }
}

// Keep the active slot intact until submitCharacter replaces it. Backing
// out of creation or closing the page must not delete any saved life.
export async function resetGame() {
    const session = currentSession();
    if (session && !['ready', 'offline'].includes(session.status)) return;
    UI.closeAllModals?.();
    clearTimeout(debounceTimer);
    debouncedSave?.resolve(false);
    debouncedSave = null;
    queuedSave?.resolve(false);
    queuedSave = null;

    if (state.userAuthId) getUnlockedAchievements();
    const pending = state.gameState?.user ? saveGame(true) : null;
    if (session?.status === 'conflict') return;
    if (!state.userAuthId && pending && !(await pending)) return;
    UI.resetHeader();
    state.pendingNewSlotId = null;
    state.gameState = null;
    try {
        localStorage.removeItem('life_game_achievements');
    } catch {}
    await renderCharCreation();
    await pending;
}
