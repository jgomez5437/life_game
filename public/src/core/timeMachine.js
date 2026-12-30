import { state, hasPurchasedPack } from './state.js';
import { UI } from '../ui/ui.js';
import { Utils } from '../ui/utils.js';
import { GameLogic } from './gameLogic.js';
import { deepClone, sanitizeGameState, migrateState, saveToSlot } from './saveSlotManager.js';
import { getUnlockedAchievements } from './achievementManager.js';
import { SoundManager } from './soundManager.js';
import { resetLifeLogView } from '../features/player/lifeLogRenderer.js';

const buyPack = async (...args) => (await import('../features/store/storeScreen.js')).buyPack(...args);

export const MAX_SNAPSHOTS = 5;

/**
 * Captures an annual snapshot of the current game state.
 * Maintains up to 5 annual snapshots in gameState.snapshots.
 */
export function captureAnnualSnapshot(gameState) {
    if (!gameState || !gameState.user || gameState.user.lifeStatus === 'Deceased') {
        return;
    }

    if (!Array.isArray(gameState.snapshots)) {
        gameState.snapshots = [];
    }

    // Clone state excluding snapshots to prevent recursive bloat
    const { snapshots, ...life } = gameState;
    const clonedState = deepClone(sanitizeGameState(life));

    const currentAge = gameState.user.age;

    // Prune lifeLog inside snapshot to only events up to the snapshot's age
    if (Array.isArray(clonedState.lifeLog)) {
        clonedState.lifeLog = clonedState.lifeLog.filter(l => l.age <= currentAge);
    }
    
    // Remove any existing snapshot for the exact same age
    gameState.snapshots = snapshots.filter(s => s.age !== currentAge);

    // Push new annual snapshot
    gameState.snapshots.push({
        age: currentAge,
        timestamp: Date.now(),
        summary: {
            jobTitle: gameState.user.jobTitle || 'Unemployed',
            money: gameState.user.money || 0,
            health: gameState.user.health ?? 100,
            happiness: gameState.user.happiness ?? 100,
            city: gameState.user.city || 'Unknown'
        },
        data: clonedState
    });

    // Enforce 5 snapshot rolling limit
    if (gameState.snapshots.length > MAX_SNAPSHOTS) {
        gameState.snapshots = gameState.snapshots.slice(-MAX_SNAPSHOTS);
    }
}

/**
 * Rewinds character state to target age snapshot.
 */
export function rewindToAge(targetAge) {
    const isOwned = hasPurchasedPack('time_machine');
    if (!isOwned) {
        UI.showCustomModal({
            title: "Time Machine Locked",
            content: `
                <div class="space-y-3 text-left">
                    <div class="bg-slate-900 p-3.5 rounded-xl border border-cyan-500/40 flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-cyan-950/60 text-cyan-400 border border-cyan-500/40 flex items-center justify-center text-lg shrink-0">
                            <i class="fas fa-hourglass-half"></i>
                        </div>
                        <div>
                            <div class="text-sm font-bold text-white">Time Machine & Multi-Save</div>
                            <div class="text-xs text-cyan-400 font-semibold">$1.99 One-Time Purchase</div>
                        </div>
                    </div>
                    <p class="text-xs text-slate-300 leading-relaxed">
                        Unlock the <strong>Time Machine</strong> to rewind up to 5 years, undo accidental mistakes or deaths, and manage up to 10 save slots.
                    </p>
                </div>
            `,
            confirmText: "Unlock ($1.99)",
            cancelText: "Cancel",
            onConfirm: () => buyPack('time_machine')
        });
        return;
    }

    const currentState = state.gameState;
    if (!currentState || !Array.isArray(currentState.snapshots)) {
        UI.showModal("Time Machine Error", "No past timeline snapshots found for this character.");
        return;
    }

    const snapshotObj = currentState.snapshots.find(s => s.age === Number(targetAge));
    if (!snapshotObj) {
        UI.showModal("Timeline Error", `Could not find timeline snapshot for Age ${targetAge}.`);
        return;
    }

    // Restore state from snapshot using schema validation and migration
    const restoredState = migrateState(snapshotObj.data);
    if (!restoredState || !restoredState.user) {
        UI.showModal("Timeline Error", `Corrupted timeline data for Age ${targetAge}.`);
        return;
    }

    // Restore surviving status if deceased
    if (restoredState.user) {
        restoredState.user.isDead = false;
        restoredState.user.isAlive = true;
        delete restoredState.user.deathCause;
        delete restoredState.user.deathAge;
        restoredState.user.lifeStatus = GameLogic?.checkLifeStatus ? GameLogic.checkLifeStatus(restoredState.user) : (restoredState.user.age < 18 ? "Student" : "Adult");
    }

    // Rewinding a character cannot roll back an account's trophy collection
    // or replace it with trophies from another player's imported backup.
    if (state.userAuthId) restoredState.achievements = getUnlockedAchievements();

    // Keep snapshots up to target age
    restoredState.snapshots = currentState.snapshots.filter(s => s.age <= targetAge);

    // Preserve current slot binding so rewind doesn't corrupt save targets
    const currentSlotId = currentState._slotId;

    // Apply restored state
    state.gameState = restoredState;
    state.gameState._slotId = currentSlotId;
    resetLifeLogView();

    // Delayed imports must not overwrite a newer life or its focused controls.
    const loadedGame = state.gameState;

    // Immediately update Header and Avatar DOM
    if (UI && typeof UI.updateHeader === 'function') {
        UI.updateHeader(state.gameState.user);
    }
    const avatarElem = document.getElementById('avatar-container');
    if (avatarElem) {
        import('../ui/avatarRenderer.js').then(m => {
            if (state.gameState !== loadedGame) return;
            if (typeof m.renderAvatar === 'function') {
                avatarElem.innerHTML = m.renderAvatar(state.gameState.user);
            }
        }).catch(() => {});
    }

    // Save and re-render main dashboard
    if (typeof window !== 'undefined' && typeof window.saveGame === 'function') {
        window.saveGame();
    }
    if (typeof window !== 'undefined' && typeof window.renderLifeDashboard === 'function') {
        window.renderLifeDashboard(state.gameState);
    } else {
        import('../features/player/mainScreen.js').then(m => {
            if (state.gameState !== loadedGame) return;
            if (typeof m.renderLifeDashboard === 'function') {
                m.renderLifeDashboard(state.gameState);
            }
        }).catch(() => {});
    }

    SoundManager.play('timeWarp');
    UI.showModal("Time Rewound!", `Successfully traveled back in time to Age ${targetAge}!`);
}

/**
 * Renders the Time Machine timeline scrubber modal.
 */
export function renderTimeMachineModal() {
    const currentState = state.gameState;
    if (!currentState || !currentState.user) return;

    // Ensure at least current state is captured if snapshots array is empty
    if (!Array.isArray(currentState.snapshots) || currentState.snapshots.length === 0) {
        captureAnnualSnapshot(currentState);
    }

    const isOwned = hasPurchasedPack('time_machine');
    const snapshots = (currentState.snapshots || []).slice().sort((a, b) => b.age - a.age);

    let snapshotsHTML = '';
    if (snapshots.length === 0) {
        snapshotsHTML = `
            <div class="text-center py-8 bg-slate-900/60 rounded-xl border border-slate-800">
                <i class="fas fa-clock text-3xl text-slate-600 mb-2"></i>
                <p class="text-slate-400 text-xs">No past timeline snapshots recorded yet.</p>
                <p class="text-slate-500 text-[10px] mt-1">Snapshots are automatically saved each year when you age up.</p>
            </div>
        `;
    } else {
        snapshotsHTML = snapshots.map(s => {
            const isCurrentAge = s.age === currentState.user.age;
            const snapMoney = s.summary?.money ?? s.data?.user?.money ?? 0;
            const snapJob = s.summary?.jobTitle ?? s.data?.user?.jobTitle ?? 'Unemployed';
            const moneyFormatted = Utils ? Utils.formatMoney(snapMoney) : '$' + Number(snapMoney).toLocaleString();

            return `
                <div class="bg-slate-900 border ${isCurrentAge ? 'border-amber-500/50' : 'border-slate-700'} p-3.5 rounded-xl flex items-center justify-between gap-3 hover:border-cyan-500/40 transition">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-cyan-950/60 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-black text-sm shrink-0">
                            ${s.age}
                        </div>
                        <div>
                            <div class="text-xs font-bold text-white flex items-center gap-1.5">
                                Age ${s.age} ${isCurrentAge ? '<span class="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded">Current</span>' : ''}
                            </div>
                            <div class="text-[11px] text-slate-400 mt-0.5">
                                ${Utils.escapeHtml(snapJob)} • <span class="text-emerald-400 font-semibold">${moneyFormatted}</span>
                            </div>
                        </div>
                    </div>

                    ${isCurrentAge ? `
                        <button disabled class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-slate-500 cursor-default border border-slate-700">
                            Present
                        </button>
                    ` : `
                        <button data-action="executeTimeRewind" data-args="${s.age}" class="px-3 py-1.5 rounded-lg text-xs font-extrabold ${isOwned ? 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-500/20' : 'bg-slate-800 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-950'} transition flex items-center gap-1">
                            <i class="fas ${isOwned ? 'fa-undo' : 'fa-lock'} text-[10px]"></i> ${isOwned ? 'Rewind' : 'Preview'}
                        </button>
                    `}
                </div>
            `;
        }).join('');
    }

    const modalHTML = `
        <div class="space-y-4 text-left">
            <div class="bg-gradient-to-r from-cyan-950/60 via-slate-900 to-slate-900 border border-cyan-500/30 p-4 rounded-xl flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center text-xl shrink-0">
                        <i class="fas fa-hourglass-half"></i>
                    </div>
                    <div>
                        <h3 class="text-sm font-extrabold text-white">Time Machine Engine</h3>
                        <p class="text-xs text-cyan-300">Rewind up to ${MAX_SNAPSHOTS} years of life snapshots</p>
                    </div>
                </div>
                ${isOwned ? `
                    <span class="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <i class="fas fa-check"></i> Unlocked
                    </span>
                ` : `
                    <span class="text-[10px] uppercase font-bold text-amber-300 bg-amber-950/80 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <i class="fas fa-store"></i> $1.99 Perk
                    </span>
                `}
            </div>

            <div class="text-xs text-slate-300 leading-relaxed">
                Select a previous age below to travel back in time. All decisions, wealth, and events will revert to that exact year snapshot.
            </div>

            <div class="space-y-2 max-h-60 overflow-y-auto pr-1">
                ${snapshotsHTML}
            </div>

            ${!isOwned ? `
                <div class="bg-amber-950/30 border border-amber-500/30 p-3 rounded-xl flex items-center justify-between gap-2">
                    <div class="text-xs text-amber-200">
                        <i class="fas fa-bolt text-amber-400 mr-1"></i> Unlock full Time Machine & Multi-Save Slots for $1.99
                    </div>
                    <button data-action="buyPack" data-args="'time_machine'" class="px-3 py-1.5 rounded-lg text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 shrink-0 transition">
                        Unlock Now
                    </button>
                </div>
            ` : ''}

            <button data-action="hideModal" class="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-2.5 rounded-xl text-xs transition border border-slate-600 flex items-center justify-center gap-2 mt-2">
                <i class="fas fa-times"></i> Close Time Machine
            </button>
        </div>
    `;

    UI.showCustomModal({
        title: "Time Machine & Timeline Scrubber",
        content: modalHTML,
        confirmText: null,
        cancelText: null,
        showCloseBtn: true
    });
}

/**
 * Legacy Reincarnation Vault (Time Machine exclusive):
 * Spawns a fresh Age-0 life inheriting the chosen ancestor's identity seed,
 * appearance traits, country/city, and lineage history.
 */
export function reincarnateFromAncestor(ancestorIdOrIndex = 0) {
    if (!state.gameState || !state.gameState.user) return false;

    if (!hasPurchasedPack('time_machine')) {
        UI.showCustomModal({
            title: "Reincarnation Vault Locked",
            content: `
                <div class="space-y-3 text-left">
                    <div class="bg-slate-900 p-3.5 rounded-xl border border-cyan-500/40 flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-cyan-950/60 text-cyan-400 border border-cyan-500/40 flex items-center justify-center text-lg shrink-0">
                            <i class="fas fa-hourglass-half"></i>
                        </div>
                        <div>
                            <div class="text-sm font-bold text-white">Legacy Reincarnation Vault</div>
                            <div class="text-xs text-cyan-400 font-semibold">Included with Time Machine &amp; Multi-Save</div>
                        </div>
                    </div>
                    <p class="text-xs text-slate-300 leading-relaxed">
                        Unlock <strong>Time Machine &amp; Multi-Save Slots</strong> to reincarnate directly as any ancestor in your Family Graveyard!
                    </p>
                </div>
            `,
            confirmText: "Unlock Time Machine ($1.99)",
            cancelText: "Close",
            onConfirm: () => buyPack('time_machine')
        });
        return false;
    }

    const user = state.gameState.user;
    const pastLives = user.pastLives || state.gameState.pastLives || [];
    if (!Array.isArray(pastLives) || pastLives.length === 0) {
        UI.showModal("No Ancestors Yet", "Continue your lineage as an heir first so ancestors enter your Family Graveyard.");
        return false;
    }

    let ancestor = null;
    if (typeof ancestorIdOrIndex === 'number' || /^\d+$/.test(String(ancestorIdOrIndex))) {
        const idx = Number(ancestorIdOrIndex);
        ancestor = pastLives[idx] || null;
    }
    if (!ancestor) {
        ancestor = pastLives.find(a => a && a.id === ancestorIdOrIndex) || null;
    }
    if (!ancestor) return false;

    const currentSlotId = state.gameState._slotId || 'slot_1';
    const nextGen = Math.max((user.generation || 1) + 1, (ancestor.generation || 1) + 1);
    const stats = GameLogic.generateRandomStats
        ? GameLogic.generateRandomStats()
        : { health: 100, happiness: 100, smarts: 60, looks: 60 };
    const country = ancestor.country || user.country || 'United States';
    const city = ancestor.city || user.city || 'New York';
    const gender = ['male', 'female', 'non-binary'].includes(ancestor.gender) ? ancestor.gender : 'male';
    const purchases = Array.isArray(state.verifiedPurchases)
        ? [...state.verifiedPurchases]
        : (Array.isArray(user.purchases) ? [...user.purchases] : []);
    const preservedAchievements = state.userAuthId ? getUnlockedAchievements() : {};
    const clonedPastLives = deepClone(pastLives);

    const newUser = {
        username: ancestor.name || user.username || 'Reincarnated Soul',
        name: ancestor.name || user.username || 'Reincarnated Soul',
        gender,
        country,
        city,
        age: 0,
        money: 0,
        debt: 0,
        health: stats.health,
        happiness: stats.happiness,
        smarts: stats.smarts,
        looks: stats.looks,
        karma: 50,
        diet: 'junk',
        hasBetterDiet: false,
        junkFoodStreak: 0,
        everChangedFromJunkDiet: false,
        relocationsCount: 0,
        visitedCountries: [country],
        appearance: ancestor.appearance ? deepClone(ancestor.appearance) : null,
        assets: [],
        diseases: [],
        relationships: [],
        skills: {},
        purchases,
        pastLives: clonedPastLives,
        generation: nextGen,
        isDead: false,
        isAlive: true
    };

    const rawNextState = {
        _slotId: currentSlotId,
        user: newUser,
        pastLives: clonedPastLives,
        achievements: preservedAchievements,
        snapshots: [],
        pendingEvents: [],
        completedEventsHistory: [],
        lifeLog: [
            {
                age: 0,
                events: [
                    {
                        msg: `Reincarnation of ${ancestor.name} — a new cycle begins in ${city}!`,
                        color: 'text-cyan-300 font-bold'
                    }
                ]
            }
        ]
    };

    const migrated = migrateState(rawNextState);
    if (!migrated) return false;
    migrated._slotId = currentSlotId;
    if (state.userAuthId) {
        migrated.achievements = getUnlockedAchievements();
    }

    state.gameState = migrated;
    resetLifeLogView();
    captureAnnualSnapshot(state.gameState);
    saveToSlot(currentSlotId, newUser.username);
    if (typeof window !== 'undefined' && typeof window.saveGame === 'function') {
        window.saveGame(true);
    }
    SoundManager.play('timeWarp');

    if (typeof UI !== 'undefined') {
        if (typeof UI.closeAllModals === 'function') UI.closeAllModals();
        else if (typeof UI.hideModal === 'function') UI.hideModal();
        if (typeof UI.updateHeader === 'function') UI.updateHeader(state.gameState.user);
    }

    import('../features/player/mainScreen.js').then(m => {
        if (state.gameState === migrated && typeof m.renderLifeDashboard === 'function') {
            m.renderLifeDashboard(state.gameState);
        }
    }).catch(() => {});

    return true;
}
