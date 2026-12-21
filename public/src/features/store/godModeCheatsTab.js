import { state, hasPurchasedPack, addLog } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { GameLogic } from '../../core/gameLogic.js';
import { SKILL_TRACKS } from '../../core/constants.js';
import { LIFE_EVENTS } from '../../core/eventManager.js';
import { checkPeriodicAchievements } from '../../core/achievementManager.js';

let activeEventSearchQuery = '';

function guardGodMode(actionLabel = 'use this cheat') {
    if (!hasPurchasedPack('god_mode')) {
        UI.showModal("God Mode Locked", `You must unlock God Mode from The Spot store to ${actionLabel}.`);
        return false;
    }
    const user = state.gameState?.user;
    return Boolean(user && GameLogic.isAlive(user));
}

function getCheatFeedbackHtml(feedbackMessage = '') {
    if (!feedbackMessage) return '';
    return `
        <div id="god-mode-feedback" class="text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-center gap-2 mb-3">
            <i class="fas fa-check-circle text-emerald-400 shrink-0"></i>
            <span>${Utils.escapeHtml(feedbackMessage)}</span>
        </div>
    `;
}

export function renderGodModeCheatsTab(user, feedbackMessage = '') {
    const cashFormatted = Utils.formatMoney(user?.money || 0);
    const diseaseCount = Array.isArray(user?.diseases) ? user.diseases.length : 0;
    const recordCount = Array.isArray(user?.criminalRecord) ? user.criminalRecord.length : 0;

    return `
        <div id="god-cheats-tab-content" class="space-y-3 text-left">
            ${getCheatFeedbackHtml(feedbackMessage)}

            <!-- Cash Injection -->
            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-700 space-y-2">
                <div class="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span><i class="fas fa-sack-dollar text-emerald-400 mr-1.5"></i> Bank Balance</span>
                    <span class="text-emerald-400 font-extrabold">${cashFormatted}</span>
                </div>
                <div class="grid grid-cols-3 gap-1.5">
                    <button type="button" data-action="godModeAddCash" data-args="100000" class="py-1.5 px-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/40 font-bold text-xs transition">+$100k</button>
                    <button type="button" data-action="godModeAddCash" data-args="1000000" class="py-1.5 px-2 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/40 font-bold text-xs transition">+$1M</button>
                    <button type="button" data-action="godModeAddCash" data-args="100000000" class="py-1.5 px-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 border border-amber-500/40 font-bold text-xs transition">+$100M</button>
                </div>
                <div class="flex gap-1.5 pt-1">
                    <input type="number" id="god-custom-cash" placeholder="Set custom cash..." class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500">
                    <button type="button" data-action="godModeSetCustomCash" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition shrink-0">Set Cash</button>
                </div>
            </div>

            <!-- Age Control -->
            <div class="bg-slate-900/80 p-3 rounded-xl border border-slate-700 space-y-2">
                <div class="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span><i class="fas fa-hourglass-half text-cyan-400 mr-1.5"></i> Age Manipulation</span>
                    <span class="text-cyan-300 font-extrabold">Age ${user?.age ?? 0}</span>
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                    <button type="button" data-action="godModeAgeJump" data-args="1" class="py-1.5 px-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/40 font-bold text-xs transition">+1 Year</button>
                    <button type="button" data-action="godModeAgeJump" data-args="5" class="py-1.5 px-2 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/40 font-bold text-xs transition">+5 Years</button>
                </div>
                <div class="flex gap-1.5 pt-1">
                    <input type="number" id="god-custom-age" min="0" max="120" placeholder="Set age (0–120)..." class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500">
                    <button type="button" data-action="godModeSetCustomAge" class="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs transition shrink-0">Set Age</button>
                </div>
            </div>

            <!-- World & Character Sweeps -->
            <div class="grid grid-cols-1 gap-2">
                <button type="button" data-action="godModeCureAndClear" class="w-full py-2.5 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 text-rose-200 border border-rose-500/40 font-bold text-xs transition flex items-center justify-between">
                    <span><i class="fas fa-kit-medical text-rose-400 mr-1.5"></i> Cure All Diseases &amp; Clear Record</span>
                    <span class="text-[10px] text-rose-300">${diseaseCount} Ill / ${recordCount} Felonies</span>
                </button>
                <button type="button" data-action="godModeMaxRelationships" class="w-full py-2.5 px-3 rounded-xl bg-pink-600/20 hover:bg-pink-600/35 text-pink-200 border border-pink-500/40 font-bold text-xs transition flex items-center justify-between">
                    <span><i class="fas fa-heart text-pink-400 mr-1.5"></i> Max All Relationships (100%)</span>
                    <span class="text-[10px] text-pink-300">${Array.isArray(user?.relationships) ? user.relationships.length : 0} People</span>
                </button>
                <button type="button" data-action="godModeMaxSkills" class="w-full py-2.5 px-3 rounded-xl bg-violet-600/20 hover:bg-violet-600/35 text-violet-200 border border-violet-500/40 font-bold text-xs transition flex items-center justify-between">
                    <span><i class="fas fa-graduation-cap text-violet-400 mr-1.5"></i> Max All Skills &amp; Instruments (100 XP)</span>
                    <span class="text-[10px] text-violet-300">All Tracks</span>
                </button>
            </div>
        </div>
    `;
}

function isLivingRel(r) {
    return Boolean(r && GameLogic.isAlive(r) && !r.isDead && r.lifeStatus !== 'Deceased' && !r.deathCause);
}

function reconcileAgeFlags(user) {
    if (user.age < 18) {
        user.universityEnrolled = false;
        user.gradSchoolEnrolled = false;
        if (user.careerTrack) {
            user.careerTrack = null;
            user.jobTitle = null;
            user.jobSalary = 0;
            user.salary = 0;
            user.careerLevel = 0;
        }
    } else if (!user.universityEnrolled && !user.gradSchoolEnrolled && !user.highSchoolRetained) {
        user.isStudent = false;
    }
}

function buildGodEventsRowsHtml(user, searchQuery = activeEventSearchQuery) {
    const q = String(searchQuery || '').trim().toLowerCase();
    const clonedUser = user ? { ...user, lifeEventFlags: { ...(user.lifeEventFlags || {}) } } : null;
    const eventsList = Object.entries(LIFE_EVENTS || {})
        .map(([key, evt]) => {
            if (!evt) return null;
            let previewTitle = evt.title || key;
            try {
                if (typeof evt.render === 'function' && clonedUser) {
                    const rawTarget = evt.getTargetNPC ? evt.getTargetNPC(clonedUser, state.gameState) : ((clonedUser.relationships || []).find(isLivingRel) || null);
                    const target = rawTarget ? { ...rawTarget } : null;
                    const rendered = evt.render(clonedUser, target);
                    if (rendered?.title) previewTitle = rendered.title;
                }
            } catch (e) {}
            if (q) {
                const hay = `${key} ${evt.id || ''} ${evt.title || ''} ${previewTitle} ${evt.category || ''}`.toLowerCase();
                if (!hay.includes(q)) return null;
            }
            return { key, evt, previewTitle };
        })
        .filter(Boolean)
        .slice(0, 40);

    return eventsList.length === 0
        ? `<div class="text-center py-6 text-xs text-slate-400">No matching life events found.</div>`
        : eventsList.map(({ key, evt, previewTitle }) => {
            const ageSpan = (evt.minAge !== undefined || evt.maxAge !== undefined)
                ? `Age ${evt.minAge ?? 0}–${evt.maxAge ?? 120}`
                : 'Any Age';

            return `
                <div class="bg-slate-900/90 border border-slate-700/80 rounded-xl p-2.5 flex items-center justify-between gap-2">
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-white truncate">${Utils.escapeHtml(previewTitle)}</div>
                        <div class="text-[10px] text-slate-400 truncate">${Utils.escapeHtml(key)} • ${Utils.escapeHtml(ageSpan)}</div>
                    </div>
                    <button type="button" data-action="godModeTriggerEvent" data-args="'${Utils.escapeHtml(key)}'" class="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-[11px] shrink-0 transition">
                        Trigger
                    </button>
                </div>
            `;
        }).join('');
}

export function renderGodModeEventsTab(user, searchQuery = activeEventSearchQuery, feedbackMessage = '') {
    const rowsHtml = buildGodEventsRowsHtml(user, searchQuery);

    return `
        <div id="god-events-tab-content" class="space-y-3 text-left">
            ${getCheatFeedbackHtml(feedbackMessage)}

            <div class="flex gap-2">
                <input type="text" id="god-events-search" value="${Utils.escapeHtml(searchQuery || '')}" data-action="godModeFilterEvents" placeholder="Search life events by name or keyword..." class="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500">
            </div>

            <div id="god-events-list" class="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                ${rowsHtml}
            </div>
        </div>
    `;
}

function updateGodCheatsUi(feedbackMessage, tab = 'cheats') {
    const tabBody = document.getElementById('god-mode-tab-body');
    const user = state.gameState?.user;
    if (tabBody && user) {
        tabBody.innerHTML = tab === 'events'
            ? renderGodModeEventsTab(user, activeEventSearchQuery, feedbackMessage)
            : renderGodModeCheatsTab(user, feedbackMessage);
    } else if (feedbackMessage) {
        UI.showModal("God Mode", Utils.escapeHtml(feedbackMessage));
    }
}

export function godModeAddCash(amount) {
    if (!guardGodMode('modify bank cash')) return;
    const user = state.gameState.user;
    const delta = Number(amount) || 0;
    user.money = (user.money || 0) + delta;
    addLog(`God Mode granted ${Utils.formatMoney(delta)}.`, 'good');
    checkPeriodicAchievements(user);
    UI.updateHeader(user);
    saveGame();
    updateGodCheatsUi(`Added ${Utils.formatMoney(delta)} to bank balance.`);
}

export function godModeSetCustomCash() {
    if (!guardGodMode('set bank cash')) return;
    const user = state.gameState.user;
    const input = document.getElementById('god-custom-cash');
    const val = Number(input?.value);
    if (!input || input.value === '' || !Number.isFinite(val)) {
        updateGodCheatsUi('Enter a valid cash amount first.');
        return;
    }
    user.money = Math.round(val);
    addLog(`God Mode set bank balance to ${Utils.formatMoney(user.money)}.`, 'good');
    checkPeriodicAchievements(user);
    UI.updateHeader(user);
    saveGame();
    updateGodCheatsUi(`Set bank balance to ${Utils.formatMoney(user.money)}.`);
}

export function godModeAgeJump(delta = 1) {
    if (!guardGodMode('manipulate age')) return;
    const user = state.gameState.user;
    const years = Math.max(1, Math.min(100, parseInt(delta, 10) || 1));
    user.age = Math.min(125, (user.age || 0) + years);
    reconcileAgeFlags(user);
    user.lifeStatus = GameLogic.checkLifeStatus ? GameLogic.checkLifeStatus(user) : user.lifeStatus;
    addLog(`God Mode warped time forward by ${years} year${years > 1 ? 's' : ''} (Now Age ${user.age}).`, 'neutral');
    checkPeriodicAchievements(user);
    UI.updateHeader(user);
    saveGame();
    updateGodCheatsUi(`Warped +${years} year(s) to Age ${user.age}.`);
}

export function godModeSetCustomAge() {
    if (!guardGodMode('set age')) return;
    const user = state.gameState.user;
    const input = document.getElementById('god-custom-age');
    const parsed = parseInt(input?.value, 10);
    if (!input || input.value === '' || Number.isNaN(parsed)) {
        updateGodCheatsUi('Enter a valid age between 0 and 120.');
        return;
    }
    user.age = Math.max(0, Math.min(120, parsed));
    reconcileAgeFlags(user);
    if (Array.isArray(state.gameState.snapshots)) {
        state.gameState.snapshots = state.gameState.snapshots.filter(s => s && s.age <= user.age);
    }
    user.lifeStatus = GameLogic.checkLifeStatus ? GameLogic.checkLifeStatus(user) : user.lifeStatus;
    addLog(`God Mode set age to ${user.age}.`, 'neutral');
    checkPeriodicAchievements(user);
    UI.updateHeader(user);
    saveGame();
    updateGodCheatsUi(`Updated character age to ${user.age}.`);
}

export function godModeCureAndClear() {
    if (!guardGodMode('cure diseases and clear criminal record')) return;
    const user = state.gameState.user;
    const wasInPrison = Boolean(user.inPrison);
    user.diseases = [];
    user.isSick = false;
    user.hasFlu = false;
    user.criminalRecord = [];
    user.pendingTrial = null;
    user.inPrison = false;
    user.prisonSentenceRemaining = 0;
    user.prisonTotalSentence = 0;
    user.prisonStats = null;
    user.cellmate = null;
    user.yardInmates = [];
    user.facilityName = null;
    GameLogic.setStat(user, 'health', 100);
    user.lifeStatus = GameLogic.checkLifeStatus ? GameLogic.checkLifeStatus(user) : user.lifeStatus;
    addLog('God Mode cured all illnesses and wiped your criminal record clean!', 'good');
    UI.updateHeader(user);
    saveGame();
    if (wasInPrison) {
        import('../player/mainScreen.js').then(m => {
            if (m && typeof m.renderLifeDashboard === 'function') m.renderLifeDashboard();
        }).catch(() => {});
    }
    updateGodCheatsUi('All diseases cured, health set to 100%, and criminal record expunged.');
}

export function godModeMaxRelationships() {
    if (!guardGodMode('max relationships')) return;
    const user = state.gameState.user;
    if (Array.isArray(user.relationships)) {
        user.relationships.forEach(rel => {
            if (isLivingRel(rel)) {
                rel.status = 100;
            }
        });
    }
    saveGame();
    updateGodCheatsUi('All relationships maximized to 100%!');
}

export function godModeMaxSkills() {
    if (!guardGodMode('max all skills')) return;
    const user = state.gameState.user;
    if (!user.skills || typeof user.skills !== 'object') {
        user.skills = {};
    }
    for (const track of (SKILL_TRACKS || [])) {
        if (!track || !track.key) continue;
        user.skills[track.key] = {
            xp: 100,
            certified: true,
            tiersCompleted: [1, 2, 3],
            parentApproved: true,
            deniedAge: null
        };
    }
    for (const key of Object.keys(user.skills)) {
        user.skills[key].xp = 100;
        user.skills[key].certified = true;
        user.skills[key].tiersCompleted = [1, 2, 3];
    }
    checkPeriodicAchievements(user);
    saveGame();
    updateGodCheatsUi('All skills & instruments mastered to 100 XP!');
}

export function godModeFilterEvents(query = '') {
    activeEventSearchQuery = String(query || '');
    const listEl = typeof document !== 'undefined' ? document.getElementById('god-events-list') : null;
    if (listEl && state.gameState?.user) {
        listEl.innerHTML = buildGodEventsRowsHtml(state.gameState.user, activeEventSearchQuery);
        return;
    }
    updateGodCheatsUi('', 'events');
}

export function godModeTriggerEvent(eventKey) {
    if (!guardGodMode('trigger custom life events')) return false;
    const evt = LIFE_EVENTS?.[eventKey];
    if (!evt) {
        updateGodCheatsUi(`Event "${eventKey}" was not found.`, 'events');
        return false;
    }

    const user = state.gameState.user;
    if (!Array.isArray(state.gameState.pendingEvents)) {
        state.gameState.pendingEvents = [];
    }

    const targetNPC = evt.getTargetNPC
        ? evt.getTargetNPC(user, state.gameState)
        : ((user.relationships || []).find(isLivingRel) || null);

    state.gameState.pendingEvents.unshift({
        eventId: eventKey,
        npcId: targetNPC?.id || null,
        forced: true
    });
    saveGame();

    if (typeof UI.closeAllModals === 'function') UI.closeAllModals();
    else UI.hideModal();

    import('../life/lifeEventModal.js').then(m => {
        if (m && typeof m.processNextLifeEvent === 'function') {
            m.processNextLifeEvent();
        }
    }).catch(() => {});

    return true;
}
