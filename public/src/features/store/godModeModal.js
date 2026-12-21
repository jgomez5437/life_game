import { state, hasPurchasedPack } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { GameLogic } from '../../core/gameLogic.js';
import { buyPack } from './storeScreen.js';
import {
    renderGodModeCheatsTab,
    renderGodModeEventsTab,
    godModeAddCash,
    godModeSetCustomCash,
    godModeAgeJump,
    godModeSetCustomAge,
    godModeCureAndClear,
    godModeMaxRelationships,
    godModeMaxSkills,
    godModeFilterEvents,
    godModeTriggerEvent
} from './godModeCheatsTab.js';

export {
    godModeAddCash,
    godModeSetCustomCash,
    godModeAgeJump,
    godModeSetCustomAge,
    godModeCureAndClear,
    godModeMaxRelationships,
    godModeMaxSkills,
    godModeFilterEvents,
    godModeTriggerEvent
};

let activeGodModeTab = 'stats';

function getFeedbackHtml(message = '') {
    if (!message) return '<div id="god-mode-feedback" class="hidden"></div>';
    return `
        <div id="god-mode-feedback" class="text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-center gap-2">
            <i class="fas fa-check-circle text-emerald-400 shrink-0"></i>
            <span>${Utils.escapeHtml(message)}</span>
        </div>
    `;
}

function buildStatsTabHtml(user, feedbackMessage = '') {
    const h = user.health ?? 100;
    const hap = user.happiness ?? 100;
    const sm = user.smarts ?? 50;
    const lk = user.looks ?? 50;

    return `
        <div class="space-y-3.5 text-left">
            ${getFeedbackHtml(feedbackMessage)}

            <div class="space-y-3 bg-slate-900/80 p-3.5 rounded-xl border border-slate-700">
                <div>
                    <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                        <span><i class="fas fa-heart text-emerald-400 mr-1"></i> Health</span>
                        <span id="god-health-val" class="text-emerald-400">${h}%</span>
                    </div>
                    <input type="range" id="god-health" min="1" max="100" value="${h}" data-live-target="god-health-val" data-live-suffix="%" class="w-full accent-emerald-500">
                </div>

                <div>
                    <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                        <span><i class="fas fa-smile text-amber-400 mr-1"></i> Happiness</span>
                        <span id="god-happiness-val" class="text-amber-400">${hap}%</span>
                    </div>
                    <input type="range" id="god-happiness" min="0" max="100" value="${hap}" data-live-target="god-happiness-val" data-live-suffix="%" class="w-full accent-amber-400">
                </div>

                <div>
                    <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                        <span><i class="fas fa-brain text-blue-400 mr-1"></i> Smarts</span>
                        <span id="god-smarts-val" class="text-blue-400">${sm}%</span>
                    </div>
                    <input type="range" id="god-smarts" min="0" max="100" value="${sm}" data-live-target="god-smarts-val" data-live-suffix="%" class="w-full accent-blue-500">
                </div>

                <div>
                    <div class="flex justify-between text-xs font-bold text-slate-300 mb-1">
                        <span><i class="fas fa-sparkles text-pink-400 mr-1"></i> Looks</span>
                        <span id="god-looks-val" class="text-pink-400">${lk}%</span>
                    </div>
                    <input type="range" id="god-looks" min="0" max="100" value="${lk}" data-live-target="god-looks-val" data-live-suffix="%" class="w-full accent-pink-500">
                </div>

                <div class="grid grid-cols-2 gap-2 pt-1">
                    <button type="button" data-action="maxGodModeStats" class="py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1">
                        <i class="fas fa-bolt"></i> Max All (100%)
                    </button>
                    <button type="button" data-action="applyGodModeStats" class="py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-1">
                        <i class="fas fa-save"></i> Save Changes
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
                <button type="button" data-action="renderGodModeAvatarModal" data-args="'self'" class="py-2.5 px-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5">
                    <i class="fas fa-user-edit"></i> Edit Avatar
                </button>
                <button type="button" data-action="openSocialAvatarPicker" class="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl font-bold text-xs transition flex items-center justify-center gap-1.5">
                    <i class="fas fa-users"></i> Social Circle
                </button>
            </div>
        </div>
    `;
}

function buildGodModeContent(feedbackMessage = '') {
    const user = state.gameState?.user;
    if (!user) return '';

    const tabBtnClass = (tabKey) => activeGodModeTab === tabKey
        ? 'bg-amber-500 text-slate-950 font-extrabold shadow-sm'
        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700 font-bold';

    let bodyHtml = '';
    if (activeGodModeTab === 'cheats') {
        bodyHtml = renderGodModeCheatsTab(user, feedbackMessage);
    } else if (activeGodModeTab === 'events') {
        bodyHtml = renderGodModeEventsTab(user, '', feedbackMessage);
    } else {
        bodyHtml = buildStatsTabHtml(user, feedbackMessage);
    }

    return `
        <div id="god-mode-studio-modal" class="space-y-3.5 text-left">
            <div class="bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-900 border border-amber-500/30 p-3 rounded-xl flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5">
                    <div class="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center text-base shrink-0">
                        <i class="fas fa-crown"></i>
                    </div>
                    <div>
                        <h3 class="text-xs font-extrabold text-white">God Mode Studio</h3>
                        <p class="text-[11px] text-amber-300">Tune stats, trigger cheats &amp; life events</p>
                    </div>
                </div>
                <span class="text-[10px] uppercase font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                    <i class="fas fa-check"></i> Active
                </span>
            </div>

            <div class="grid grid-cols-3 gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-700/80">
                <button type="button" data-action="switchGodModeTab" data-args="'stats'" class="py-1.5 px-2 rounded-lg text-[11px] transition ${tabBtnClass('stats')}">Stats &amp; Avatar</button>
                <button type="button" data-action="switchGodModeTab" data-args="'cheats'" class="py-1.5 px-2 rounded-lg text-[11px] transition ${tabBtnClass('cheats')}">Cheats</button>
                <button type="button" data-action="switchGodModeTab" data-args="'events'" class="py-1.5 px-2 rounded-lg text-[11px] transition ${tabBtnClass('events')}">Custom Events</button>
            </div>

            <div id="god-mode-tab-body">
                ${bodyHtml}
            </div>
        </div>
    `;
}

export function switchGodModeTab(tabName = 'stats') {
    if (!hasPurchasedPack('god_mode')) {
        renderLockedGodModeModal();
        return;
    }
    const valid = ['stats', 'cheats', 'events'];
    activeGodModeTab = valid.includes(tabName) ? tabName : 'stats';

    const title = document.getElementById('modal-title')?.textContent || "God Mode Studio";
    if (document.getElementById('god-mode-studio-modal')) {
        UI.replaceModalContent(title, buildGodModeContent(), { showCloseBtn: true });
    } else {
        renderGodModeModal();
    }
}

export function openSocialAvatarPicker() {
    UI.closeAllModals();
    import('../relationships/relationshipScreen.js').then(m => {
        if (typeof m.renderRelationships === 'function') m.renderRelationships();
    });
}

function renderLockedGodModeModal() {
    UI.showCustomModal({
        title: "God Mode Locked",
        content: `
            <div class="space-y-3 text-left">
                <div class="bg-slate-900 p-3.5 rounded-xl border border-amber-500/40 flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
                        <i class="fas fa-bolt"></i>
                    </div>
                    <div>
                        <div class="text-sm font-bold text-white">God Mode &amp; Stat Editor</div>
                        <div class="text-xs text-amber-400 font-semibold">$2.99 One-Time Purchase</div>
                    </div>
                </div>
                <p class="text-xs text-slate-300 leading-relaxed">
                    Unlock <strong>God Mode</strong> to freely edit your character's stats, cash, age, skills, custom life events, and full vector SVG avatar appearances!
                </p>
            </div>
        `,
        confirmText: "Unlock God Mode ($2.99)",
        cancelText: "Cancel",
        onConfirm: () => buyPack('god_mode'),
        showCloseBtn: true
    });
}

/**
 * Opens the unified God Mode Stat Editor modal.
 */
export function renderGodModeModal(feedbackMessage = '') {
    if (!hasPurchasedPack('god_mode')) {
        renderLockedGodModeModal();
        return;
    }

    const html = buildGodModeContent(feedbackMessage);
    if (!html) return;

    UI.showCustomModal({
        title: "God Mode Stat Editor",
        content: html,
        confirmText: null,
        cancelText: null,
        showCloseBtn: true
    });
}

export function maxGodModeStats() {
    if (!hasPurchasedPack('god_mode')) {
        UI.showModal("God Mode Locked", "You must unlock God Mode from The Spot store to use this cheat.");
        return;
    }
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user)) return;
    GameLogic.setStat(user, 'health', 100);
    GameLogic.setStat(user, 'happiness', 100);
    GameLogic.setStat(user, 'smarts', 100);
    GameLogic.setStat(user, 'looks', 100);
    user.diseases = [];
    user.isSick = false;
    user.hasFlu = false;
    saveGame();
    UI.updateHeader(user);

    if (document.getElementById('god-mode-studio-modal')) {
        activeGodModeTab = 'stats';
        const title = document.getElementById('modal-title')?.textContent || "God Mode Stat Editor";
        UI.replaceModalContent(title, buildGodModeContent("All stats maxed out to 100%!"), { showCloseBtn: true });
    } else {
        UI.showModal("God Mode", "All stats maxed out to 100%!");
    }
}

export function applyGodModeStats() {
    if (!hasPurchasedPack('god_mode')) {
        UI.showModal("God Mode Locked", "You must unlock God Mode from The Spot store to edit character stats.");
        return;
    }
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user)) return;
    const h = document.getElementById('god-health');
    const hap = document.getElementById('god-happiness');
    const sm = document.getElementById('god-smarts');
    const lk = document.getElementById('god-looks');

    if (h) GameLogic.setStat(user, 'health', Math.max(1, Math.min(100, parseInt(h.value, 10) || 1)));
    if (hap) GameLogic.setStat(user, 'happiness', parseInt(hap.value, 10) || 0);
    if (sm) GameLogic.setStat(user, 'smarts', parseInt(sm.value, 10) || 0);
    if (lk) GameLogic.setStat(user, 'looks', parseInt(lk.value, 10) || 0);

    saveGame();
    UI.updateHeader(user);

    if (document.getElementById('god-mode-studio-modal')) {
        activeGodModeTab = 'stats';
        const title = document.getElementById('modal-title')?.textContent || "God Mode Stat Editor";
        UI.replaceModalContent(title, buildGodModeContent("Character stats updated via God Mode."), { showCloseBtn: true });
    } else {
        UI.showModal("Stats Updated", "Character stats have been updated via God Mode.");
    }
}

/**
 * Opens the unified God Mode Control Center modal (combines stat sliders, cheats & custom events).
 */
export function openGodModeHubModal() {
    if (!hasPurchasedPack('god_mode')) {
        renderLockedGodModeModal();
        return;
    }

    const html = buildGodModeContent();
    if (!html) return;

    UI.showCustomModal({
        title: "God Mode Control Center",
        content: html,
        confirmText: null,
        cancelText: null,
        showCloseBtn: true
    });
}
