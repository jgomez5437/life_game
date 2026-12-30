import { canonicalPackId } from '../../../shared/purchaseIds.js';
import { login, configureAuth, getAuthToken } from '../auth/auth.js';
import { renderLoginScreen } from '../auth/loginScreen.js';
import { state, clearGameState, setVerifiedPurchases } from './state.js';
import { hydrateAccountAchievements } from './achievementManager.js';
import { GameLogic } from './gameLogic.js';
import { Utils } from '../ui/utils.js';
import { UI } from '../ui/ui.js';
import { setModalBlockingState } from '../ui/modalA11y.js';
import { migrateState, getSlotsStore, hydrateSlotsStoreFromCloud } from './saveSlotManager.js';
import { beginSaveSession, loadRevision } from './saveSession.js';
import { readGuestSave } from './slotStorage.js';
import { resolveAdState } from './adManager.js';
import { preloadForContext, attachIntentPreloaders } from './moduleLoader.js';
import {
    applyTheme,
    renderLifeDashboard,
    renderDeathScreen,
    renderCharCreation
} from './lazyActions.js';
import {
    updateGameInfo,
    restoreAccountPurchases,
    saveGame,
    syncPurchasesFromCloud,
    showPurchaseSuccessModal,
    fetchCloudSave,
    showCloudLoadRecoveryModal
} from './cloudSync.js';
import './actionRouter.js';

export {
    MAJORS,
    CAREER_TRACKS,
    SPECIAL_CAREER_TRACKS,
    PART_TIME_JOBS,
    INDUSTRIES,
    SUPPLIERS
} from './constants.js';

export * from './lazyActions.js';
export {
    updateGameInfo,
    loadAndRenderGame,
    saveGame,
    flushPendingSave,
    syncPurchasesFromCloud,
    showPurchaseSuccessModal,
    fetchCloudSave,
    showCloudLoadRecoveryModal,
    resetGame
} from './cloudSync.js';
export {
    routeHandlers,
    DEATH_ACTION_WHITELIST,
    FUNERAL_ACTION_WHITELIST,
    parseActionArgs
} from './actionRouter.js';

const isTestEnv = typeof process !== 'undefined' && (process.env.NODE_ENV === 'test' || process.env.JEST_WORKER_ID !== undefined);

// --- Unified Entry Point ---
export const onload = async () => {
    try {
        // Wrap this in a robust try/catch to silence SDK errors
        await configureAuth().catch(err => {
            console.warn("Auth0 check skipped or blocked (Guest Mode active).", err);
        }); 
        console.log("Auth0 Configured.");
    } catch (e) {
        console.warn("Auth Initialization warning:", e);
    }

    attachIntentPreloaders();

    // Ensure active theme is synchronized into the DOM and UI
    try {
        if (typeof applyTheme === 'function') {
            applyTheme().catch(err => console.warn("Theme initialization warning:", err));
        }
    } catch (themeErr) {
        console.warn("Theme initialization warning:", themeErr);
    }

    // Continue to game initialization regardless of Auth0 errors
    await initGame();

    if (state.gameState) {
        preloadForContext(state.gameState);
    }
};

function clearGuestSave() {
    Utils.guestStorage?.clearSave?.();
    try {
        localStorage.removeItem('life_game_save');
    } catch {}
}

// The account slot store may replace the only copy of a legacy guest.
// Stage it independently until a cloud write (including a retry) succeeds.
function stageGuestMigration(session, guest) {
    try {
        localStorage.setItem(Utils.guestStorage.SAVE_KEY, JSON.stringify(guest));
    } catch {}
    // A different tab might start another guest before this request returns.
    const keys = [Utils.guestStorage.SAVE_KEY, 'life_game_save'];
    try {
        const staged = keys.map(key => localStorage.getItem(key));
        session.onSaved = () => {
            try {
                keys.forEach((key, i) => {
                    if (localStorage.getItem(key) === staged[i]) localStorage.removeItem(key);
                });
            } catch {}
        };
    } catch {}
}

export async function initGame() {
    console.log("Initializing Game Logic...");

    // Check for Stripe purchase return parameters early and sanitize URL bar immediately
    const urlParams = typeof window !== 'undefined' && window.location ? new URLSearchParams(window.location.search) : new URLSearchParams();
    const purchaseSuccess = urlParams.get('purchase_success');
    const purchaseCancelled = urlParams.get('purchase_cancelled');
    const checkoutSessionId = urlParams.get('session_id');
    const hasCheckoutReturn = Boolean(checkoutSessionId || purchaseSuccess === 'true' || purchaseCancelled === 'true');
    let verifiedPackId = null;

    const checkoutKeys = ['purchase_success', 'purchase_cancelled', 'session_id', 'pack_id'];
    if (typeof window !== 'undefined' && window.history && checkoutKeys.some(key => urlParams.has(key))) {
        checkoutKeys.forEach(key => urlParams.delete(key));
        const query = urlParams.toString();
        const { pathname, hash } = window.location;
        window.history.replaceState(window.history.state, document.title, pathname + (query ? '?' + query : '') + hash);
    }

    // 1. Check Auth0 Status
    const isAuthenticated = state.auth0Client ? await state.auth0Client.isAuthenticated() : false;

    if (isAuthenticated) {
        // Render Loading Screen while user details and cloud save are being fetched
        if (typeof UI !== 'undefined' && UI.renderLoadingScreen) {
            UI.renderLoadingScreen("Syncing Account...", "Fetching your cloud save data...");
        }

        // User is logged in! 
        const user = await state.auth0Client.getUser();
        console.log(`Welcome back, ${user.nickname} (${user.sub})`);
        
        // A guest must never become the in-memory account character just
        // because authentication completed. Include deceased guests too.
        const guestSave = readGuestSave(Utils.guestStorage.SAVE_KEY);
        const hasGuestSave = Boolean(guestSave?.user);
        if (state.userAuthId !== user.sub) clearGameState();
        state.userAuthId = user.sub;
        state.userEmail = user.email;
        const session = beginSaveSession();
        const isCurrent = () => session === state.saveSession && state.userAuthId === user.sub;

        // Verify Stripe purchase server-side strictly if session_id is present
        if (checkoutSessionId) {
            try {
                const authToken = await getAuthToken();
                if (!isCurrent()) return;
                if (!authToken) throw new Error('Sign in again to verify checkout');
                const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` };

                const verifyRes = await fetch('/api/verify-checkout-session', {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({ sessionId: checkoutSessionId })
                });

                if (verifyRes.ok) {
                    const verifyData = await verifyRes.json();
                    if (!isCurrent()) return;
                    if (verifyData.verified === true && verifyData.accountLinked !== false && typeof verifyData.packId === 'string' && verifyData.packId) {
                        verifiedPackId = canonicalPackId(verifyData.packId);
                        setVerifiedPurchases(new Set([...(state.verifiedPurchases || []), verifiedPackId]));
                        resolveAdState(state.verifiedPurchases);
                    }
                }
            } catch (vErr) {
                console.error("Stripe session verification failed:", vErr);
            }
        }

        if (!isCurrent()) return;

        const finalizePostCheckoutFlow = async () => {
            // Leave save conflicts and recovery prompts in control of the UI.
            if (!isCurrent() || session.status !== 'ready') return;
            if (verifiedPackId) {
                // The verification endpoint persisted this purchase. A second
                // character save here could overwrite progress or trigger a conflict.
                setVerifiedPurchases([...(state.verifiedPurchases || []), verifiedPackId]);
                resolveAdState(state.verifiedPurchases);
                await showPurchaseSuccessModal(verifiedPackId);
                if (isCurrent()) await syncPurchasesFromCloud(verifiedPackId, false);
            } else if (purchaseSuccess === 'true' || checkoutSessionId) {
                UI.showModal("Purchase Unverified", "We could not verify your payment session with Stripe. If you completed a purchase, please use 'Restore Purchases' in the Store or contact support.");
                await syncPurchasesFromCloud(null, false);
            } else {
                if (purchaseCancelled === 'true') {
                    UI.showModal("Checkout Cancelled", "Your payment session was cancelled. No charges were made.");
                }
                // Purchases belong to the account even before the first life is created.
                syncPurchasesFromCloud(null, false);
            }
        };

        // Fetch cloud save state with explicit error categorization
        const cloudResult = await fetchCloudSave(user);
        if (!isCurrent()) return;
        const dbUser = (cloudResult.status === 'success') ? cloudResult.dbUser : null;

        if (dbUser || cloudResult.status === 'no_save') {
            loadRevision(session, cloudResult.dbUser?.game_data, !cloudResult.dbUser);
        }

        // A reset account can have purchases and achievements but no active life.
        // Restore them before character creation or guest migration reads them.
        if (cloudResult.status === 'no_save') {
            session.hydrating = false;
            const data = cloudResult.dbUser?.game_data;
            restoreAccountPurchases(data, [verifiedPackId]);
            hydrateAccountAchievements(data);
        }

        // SCENARIO 1: Both Guest Save AND Cloud Save exist -> CONFLICT RESOLUTION MODAL
        if (hasGuestSave && dbUser) {
            console.log("Conflict detected: Active guest character AND existing cloud save found.");
            
            session.status = 'choosing';
            const cloud = dbUser.game_data;
            const cloudSlot = cloud.slots?.[cloud.activeSlotId || cloud._slotId];
            const cloudUser = cloudSlot?.data?.user || cloud.user || cloud;
            const cloudName = Utils.escapeHtml(cloudUser.username || cloudUser.name || "Account Character");
            const cloudAge = Number(cloudUser.age ?? cloud.stats?.age) || 0;
            
            const guestName = Utils.escapeHtml(guestSave.user.username || guestSave.user.name || "Guest Character");
            const guestAge = Number(guestSave.user.age) || 0;

            const modalMsg = `
                <div class="space-y-3 text-left text-sm">
                    <p class="text-slate-300">An existing character was found on your account, as well as a guest character on this device.</p>
                    
                    <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-700 space-y-1">
                        <div class="font-bold text-blue-400 text-xs uppercase tracking-wider">Cloud Save</div>
                        <div class="text-white font-semibold">${cloudName} (Age ${cloudAge})</div>
                    </div>
                    
                    <div class="bg-slate-900/80 p-3 rounded-lg border border-slate-700 space-y-1">
                        <div class="font-bold text-amber-400 text-xs uppercase tracking-wider">Current Guest Character</div>
                        <div class="text-white font-semibold">${guestName} (Age ${guestAge})</div>
                    </div>
                    
                    <p class="text-xs text-slate-400">Using the guest replaces the active cloud character. Keeping the cloud character discards this guest.</p>
                </div>
            `;

            UI.showConfirm(
                "Save Conflict Detected",
                modalMsg,
                "Use Guest Character",
                async () => {
                    if (!isCurrent()) return;
                    if (session.status !== 'choosing') return;
                    session.status = 'ready';
                    stageGuestMigration(session, guestSave);
                    // Replace only the life shown in the conflict prompt. Keep
                    // the account's other slots, purchases and achievements.
                    restoreAccountPurchases(cloud, [verifiedPackId]);
                    const store = hydrateSlotsStoreFromCloud(cloud, true);
                    session.hydrating = false;
                    hydrateAccountAchievements(cloud, store);
                    state.gameState = migrateState(guestSave);
                    state.gameState._slotId = store.activeSlotId;
                    if (state.gameState?.user) {
                        GameLogic.backfillRelationshipGender(state.gameState.user.relationships);
                    }
                    const saved = await saveGame(true, state.gameState.user.username || state.gameState.user.name);
                    if (!isCurrent()) return;
                    renderLifeDashboard(state.gameState);
                    if (session.status === 'conflict') return;
                    if (!saved) {
                        UI.showModal("Cloud Save Failed", session.sizeWarning || "Your guest character could not be synced. Try saving again in Settings.");
                    } else if (hasCheckoutReturn) {
                        await finalizePostCheckoutFlow();
                    } else {
                        UI.showModal("Character Saved!", `Your guest character (${guestName}) has been saved to your account.`);
                        syncPurchasesFromCloud(null, false);
                    }
                },
                "Keep Cloud Character",
                async () => {
                    if (!isCurrent()) return;
                    if (session.status !== 'choosing') return;
                    session.status = 'ready';
                    // 1. Completely purge ALL local guest storage data
                    clearGuestSave();

                    // 2. Load cloud save with forceCloud = true so discarded local guest slots never override cloud save
                    await updateGameInfo(dbUser, { session, forceCloud: true, verifiedPacks: verifiedPackId ? [verifiedPackId] : [] });
                    if (hasCheckoutReturn) {
                        await finalizePostCheckoutFlow();
                    } else {
                        UI.showModal("Cloud Save Loaded", `Welcome back! Loaded your account character (${cloudName}).`);
                        syncPurchasesFromCloud(null, false);
                    }
                }
            );
            // Backdrop and Escape must not implicitly discard the guest.
            setModalBlockingState(true);
            return;
        }

        // SCENARIO 2: Guest Save exists, and Cloud Save is confirmed absent -> Auto Migration
        if (hasGuestSave && cloudResult.status === 'no_save') {
            stageGuestMigration(session, guestSave);
            state.gameState = migrateState(guestSave);
            if (state.gameState?.user) {
                GameLogic.backfillRelationshipGender(state.gameState.user.relationships);
            }
            
            const saved = await saveGame(true);
            if (!isCurrent()) return;

            if (typeof renderLifeDashboard === "function") {
                await renderLifeDashboard(state.gameState);
                if (session.status === 'conflict') return;
                if (!saved) {
                    UI.showModal("Cloud Save Failed", session.sizeWarning || "Your guest character could not be synced. Try saving again in Settings.");
                    return;
                } else if (!hasCheckoutReturn) {
                    UI.showModal("Character Saved!", `Welcome ${Utils.escapeHtml(user.nickname || 'Player')}! Your character has been saved to your account.`);
                }
            }
            await finalizePostCheckoutFlow();
            return;
        }

        // SCENARIO 3: Cloud Save cleanly loaded -> Load Cloud Save into UI
        if (cloudResult.status === 'success' && dbUser) {
            await updateGameInfo(dbUser, { session, verifiedPacks: verifiedPackId ? [verifiedPackId] : [] });
        } else if (cloudResult.status === 'no_save') {
            // SCENARIO 4: Legitimate clean account with no cloud save -> Check local slot recovery or route to Character Creation
            let localRecovered = null;
            let recoveredSlotId = 'slot_1';
            try {
                const store = getSlotsStore({ includeCurrent: false });
                const activeId = store.activeSlotId || 'slot_1';
                const activeSlot = store.slots[activeId] || Object.values(store.slots)[0];
                if (activeSlot?.data?.user) {
                    localRecovered = migrateState(activeSlot.data);
                    recoveredSlotId = activeId;
                    if (localRecovered) localRecovered._slotId = activeId;
                }
            } catch (e) {}

            if (localRecovered && localRecovered.user) {
                console.log(`Recovered active character (${localRecovered.user.username}) from local slot (${recoveredSlotId}). Syncing to cloud...`);
                state.gameState = localRecovered;
                GameLogic.backfillRelationshipGender(state.gameState.user.relationships);
                saveGame(true);
                if (state.gameState.user.lifeStatus === "Deceased") {
                    console.log("Dead character recovered from local slot. Locking to death screen.");
                    const cause = state.gameState.user.deathCause || "natural causes";
                    if (typeof renderDeathScreen === "function") {
                        await renderDeathScreen(state.gameState.user, cause);
                    }
                } else if (typeof renderLifeDashboard === "function") {
                    await renderLifeDashboard(state.gameState);
                }
            } else {
                console.log("No save file found on new account. Starting Character Creation.");
                await renderCharCreation();
            }
        } else {
            // SCENARIO 5: Cloud load FAILED (auth_error, rate_limited, network_error)
            console.warn(`[InitGame] Cloud load failed with status: ${cloudResult.status} (${cloudResult.error}). Checking local recovery...`);

            // Only an explicitly owned cache can be played offline. Do not
            // upload anything until a successful load establishes a revision.
            const store = getSlotsStore({ includeCurrent: false });
            const recoveredSlotId = store.activeSlotId;
            const localRecovered = store.slots[recoveredSlotId]?.data;
            session.status = 'offline';
            session.hydrating = false;
            session.revision = store.cloudRevision;

            if (localRecovered && localRecovered.user) {
                localRecovered._slotId = recoveredSlotId;
                console.log(`Playing from local cached slot (${recoveredSlotId}) due to cloud load failure.`);
                state.gameState = localRecovered;
                GameLogic.backfillRelationshipGender(state.gameState.user.relationships);
                if (typeof renderLifeDashboard === "function") {
                    await renderLifeDashboard(state.gameState);
                }
                if (cloudResult.status === 'auth_error') {
                    UI.showModal("Session Notice", "Your session has expired. You are playing from local save cache. Please log in again to sync progress to cloud.");
                } else {
                    UI.showModal("Offline Notice", "Could not connect to cloud sync service. Loaded character from local device storage. Reload when connected to resume cloud saves.");
                }
            } else {
                // Cloud failed AND local recovery failed: NEVER boot to Character Creation!
                const isAuth = cloudResult.status === 'auth_error';
                const title = isAuth ? "Session Expired" : "Unable to Load Cloud Save";
                const message = isAuth
                    ? "Your login session could not be verified to fetch your cloud save. Please sign in again or retry to continue your character."
                    : (cloudResult.status === 'rate_limited'
                        ? "Too many requests to the cloud service. Please wait a moment and click Retry."
                        : "A network error occurred while retrieving your cloud save. Please check your connection and retry.");

                showCloudLoadRecoveryModal({
                    title,
                    message,
                    errorType: isAuth ? 'auth' : (cloudResult.status === 'rate_limited' ? 'rate_limit' : 'network'),
                    onRetry: () => initGame(),
                    onLogin: () => login()
                });
            }
        }

        // Apply verified purchased pack to active user state immediately if verified
        await finalizePostCheckoutFlow();

    } else {
        // Guest Mode - Resolve ads for guest and check Multi-Save Slots Store first
        console.log("Guest mode detected.");
        if (state.userAuthId) clearGameState();
        setVerifiedPurchases([]);
        resolveAdState([]);

        const store = getSlotsStore({ includeCurrent: false });
        const activeSlotId = store.activeSlotId || 'slot_1';
        let loadedState = store.slots[activeSlotId]?.data;
        if (loadedState) loadedState._slotId = activeSlotId;

        if (!loadedState) {
            const rawGuest = Utils.guestStorage.loadGame();
            if (rawGuest) {
                loadedState = migrateState(rawGuest);
                if (loadedState) loadedState._slotId = activeSlotId;
            }
        }
        
        if (loadedState && loadedState.user) {
            state.gameState = loadedState;
            GameLogic.backfillRelationshipGender(state.gameState.user?.relationships);

            if (state.gameState.user.lifeStatus === "Deceased") {
                console.log("Guest character is deceased. Locking to death screen.");
                const cause = state.gameState.user.deathCause || "natural causes";
                if (typeof renderDeathScreen === "function") {
                    await renderDeathScreen(state.gameState.user, cause);
                }
            } else {
                console.log(`Loading active save slot (${loadedState._slotId}) from storage...`);
                if (typeof renderLifeDashboard === "function") {
                    await renderLifeDashboard(state.gameState);
                } else {
                    console.error("renderLifeDashboard function not found!");
                }
            }
        } else {
            // No guest save - show login screen
            renderLoginScreen();
        }
        if (purchaseSuccess === 'true' || checkoutSessionId) {
            UI.showModal("Sign In to Restore Purchases", "Sign in to the account used at checkout, then select Restore Purchases in the Store.");
        } else if (purchaseCancelled === 'true') {
            UI.showModal("Checkout Cancelled", "Your payment session was cancelled. No charges were made.");
        }
    }
};

if (!isTestEnv && typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => onload());
    } else {
        onload();
    }
}
