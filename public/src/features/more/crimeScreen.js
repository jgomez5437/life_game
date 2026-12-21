import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { renderLifeDashboard, addLog, triggerPlayerDeath } from '../player/mainScreen.js';
import { loadModuleWithRecovery } from '../../core/moduleLoader.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { unlockAchievement } from '../../core/achievementManager.js';
import { SoundManager } from '../../core/soundManager.js';

const get = id => document.getElementById(id);

export function returnFromCrimeOrArrest(user) {
    const activeUser = user || state.gameState?.user;
    UI.closeAllModals();
    if (activeUser && activeUser.careerTrack === 'mafia_syndicate') {
        loadModuleWithRecovery('jobCareerManager', m => {
            if (m && typeof m.renderCareerManager === 'function') m.renderCareerManager();
        });
    } else {
        renderCrimeDashboard();
    }
}

export function finishCourtSentencing() {
    const user = state.gameState?.user;
    UI.closeAllModals();
    if (user && user.inPrison) {
        loadModuleWithRecovery('prison', m => {
            if (m && typeof m.renderPrisonDashboard === 'function') m.renderPrisonDashboard();
        });
    } else if (user && user.careerTrack === 'mafia_syndicate') {
        loadModuleWithRecovery('jobCareerManager', m => {
            if (m && typeof m.renderCareerManager === 'function') m.renderCareerManager();
        });
    } else {
        renderCrimeDashboard();
    }
}

let activeCrimeFilter = 'all';

export function setCrimeCategoryFilter(filter) {
    activeCrimeFilter = typeof filter === 'string' && filter ? filter : 'all';
    renderCrimeDashboard();
}

const CRIME_SECTIONS = {
    juvenile: { label: 'Mischief', icon: 'fa-ghost', color: 'text-amber-400' },
    petty: { label: 'Street &amp; Petty Crimes', icon: 'fa-user-ninja', color: 'text-emerald-400' },
    violent: { label: 'Violent Crimes', icon: 'fa-skull', color: 'text-red-400' },
    heist: { label: 'High-Stakes Heists', icon: 'fa-sack-dollar', color: 'text-purple-400' }
};

function renderCrimeSection(key, crimes) {
    const s = CRIME_SECTIONS[key];
    return `
        <div class="space-y-2">
            <div class="text-xs font-bold uppercase tracking-wider ${s.color} px-1 flex items-center gap-1.5">
                <i class="fas ${s.icon}"></i> ${s.label}
            </div>
            <div class="grid grid-cols-1 gap-2">${crimes.map(c => renderCrimeCard(c)).join('')}</div>
        </div>`;
}

export function renderCrimeDashboard() {
    const user = state.gameState?.user;
    if (!user) return;
    const age = user.age || 0;

    if (age < 12) {
        UI.showModal("Too Young", "You must be at least 12 years old to engage in mischief or crime.");
        loadModuleWithRecovery('more', m => {
            if (m && typeof m.renderMoreDashboard === 'function') m.renderMoreDashboard();
        });
        return;
    }

    const isTeen = age >= 12 && age < 18;
    const crimesList = Object.values(GameLogic.CRIMES);
    const byCat = cat => crimesList.filter(c => c.category === cat);
    const convictions = Array.isArray(user.criminalRecord) ? user.criminalRecord.length : 0;

    let bodyHtml;
    if (isTeen) {
        bodyHtml = `
            ${renderCrimeSection('juvenile', byCat('juvenile'))}
            <div class="bg-slate-800/80 p-4 rounded-xl border border-slate-700 text-center space-y-1">
                <div class="text-amber-400 font-bold text-xs"><i class="fas fa-lock mr-1"></i>Adult Underworld Locked</div>
                <div class="text-slate-400 text-xs">Petty street crimes, violent acts, and bank heists unlock at age 18.</div>
            </div>`;
    } else {
        const chips = [['all', 'All'], ['petty', 'Street'], ['violent', 'Violent'], ['heist', 'Heists'], ['juvenile', 'Mischief']];
        const filter = chips.some(([k]) => k === activeCrimeFilter) ? activeCrimeFilter : 'all';
        const keys = filter === 'all' ? ['petty', 'violent', 'heist'] : [filter];
        bodyHtml = `
            <div class="flex gap-1.5 overflow-x-auto touch-pan-x pb-1 -mx-1 px-1">
                ${chips.map(([k, label]) => `
                    <button data-action="setCrimeCategoryFilter" data-args="${k}" class="shrink-0 text-xs font-bold px-3 py-1.5 rounded-full border transition ${k === filter ? 'bg-red-700 text-white border-red-600' : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'}">${label}</button>
                `).join('')}
            </div>
            ${keys.map(k => renderCrimeSection(k, byCat(k))).join('')}`;
    }

    UI.updateBottomNav('more');
    get('game-container').innerHTML = `
        <div class="max-w-lg mx-auto pb-6">
            <div class="mb-4 flex items-center justify-between">
                <button data-action="renderMoreDashboard" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back
                </button>
                ${convictions > 0 ? `<span class="text-[11px] font-bold px-2.5 py-1 rounded-full bg-red-950/60 text-red-400 border border-red-800/50"><i class="fas fa-gavel mr-1"></i>${convictions} Conviction${convictions === 1 ? '' : 's'}</span>` : ''}
            </div>
            <div class="flex items-center gap-3 mb-3 px-1">
                <div class="w-10 h-10 rounded-xl bg-red-950/80 border border-red-800/60 flex items-center justify-center text-red-400 text-xl shrink-0 shadow">
                    <i class="fas fa-mask"></i>
                </div>
                <h2 class="text-2xl font-bold text-white">Underworld &amp; Crime</h2>
            </div>
            <div class="space-y-5">${bodyHtml}</div>
        </div>
    `;
}

function renderCrimeCard(crime) {
    const riskBadgeColor = crime.risk === 'low' ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/50'
        : crime.risk === 'medium' ? 'bg-amber-950/60 text-amber-400 border-amber-800/50'
        : 'bg-red-950/60 text-red-400 border-red-800/50';

    return `
        <div class="bg-slate-800 p-3 rounded-xl border border-slate-700 hover:border-slate-600 transition flex items-center justify-between">
            <div class="space-y-0.5 pr-2">
                <div class="font-bold text-white text-sm flex items-center gap-2">
                    ${crime.name}
                    <span class="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${riskBadgeColor}">${crime.risk} Risk</span>
                </div>
                ${crime.payoutMax > 0 ? `<div class="text-[11px] font-semibold text-emerald-400">Payout: Up to ${Utils.formatMoney(crime.payoutMax)}</div>` : ''}
            </div>
            <button data-action="openCrimeModal" data-args="${crime.id}" class="bg-red-700 hover:bg-red-600 text-white font-bold text-xs px-3.5 py-2 rounded-lg transition shrink-0">
                Commit
            </button>
        </div>
    `;
}

export function openCrimeModal(crimeId) {
    const user = state.gameState?.user;
    if (!user) return;
    if (!GameLogic.isAlive(user)) {
        UI.showModal("Action Blocked", "Cannot commit crimes while dead or at 0 HP.");
        return;
    }
    const crime = GameLogic.CRIMES[crimeId];

    if (!crime) {
        UI.showModal("Invalid Crime", "The requested crime is not available.");
        return;
    }

    const relationships = (Array.isArray(user.relationships) ? user.relationships : []).filter(r => GameLogic.isAlive(r));
    const hasTargets = relationships.length > 0 && ['assault', 'attempted_murder', 'murder', 'burglary'].includes(crime.id);

    const targetDropdownHtml = hasTargets ? `
        <div class="space-y-1">
            <label class="block text-xs font-bold text-slate-400">Select Specific Victim / Target</label>
            <select id="crime-target-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500">
                <option value="">-- Random Stranger / Target --</option>
                ${relationships.map(r => `<option value="${Utils.escapeHtml(String(r.id))}">${Utils.escapeHtml(r.name)} (${Utils.escapeHtml(r.type || r.category)})</option>`).join('')}
            </select>
        </div>
    ` : '';

    const modalHtml = `
        <div class="space-y-4 text-left">
            <div class="bg-red-950/30 border border-red-800/50 p-3 rounded-xl space-y-1">
                <div class="font-bold text-white text-base flex items-center justify-between">
                    <span>${crime.name}</span>
                    <span class="text-xs uppercase font-extrabold text-red-400">${String(crime.risk).toUpperCase()} RISK</span>
                </div>
                <p class="text-xs text-slate-300">${crime.desc}</p>
                ${crime.payoutMax > 0 ? `<div class="text-xs font-bold text-emerald-400 mt-1">Est. Payout: ${Utils.formatMoney(crime.payoutMin)} - ${Utils.formatMoney(crime.payoutMax)}</div>` : ''}
            </div>

            ${targetDropdownHtml}

            <p class="text-xs text-slate-400">
                <i class="fas fa-exclamation-triangle text-amber-400 mr-1"></i>
                Failing to pull off this crime risks law enforcement apprehension, arrest, court trial, heavy fines, and loss of employment.
            </p>

            <div class="flex gap-2 pt-2 border-t border-slate-700">
                <button data-action="commitCrimeAction" data-args="${crime.id}" class="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-lg text-xs transition">
                    Execute ${crime.name}
                </button>
                <button data-action="hideModal" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-lg text-xs transition">
                    Cancel
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: `Attempt ${crime.name}`,
        content: modalHtml,
        showCloseBtn: true
    });
}

export function commitCrimeAction(crimeId) {
    const user = state.gameState?.user;
    if (!user) return;

    const targetSelect = get('crime-target-select');
    const targetPersonId = targetSelect && targetSelect.value !== '' ? targetSelect.value : null;

    const result = GameLogic.attemptCrime(crimeId, user, targetPersonId);

    if (result?.success && (result.crime?.id === 'bank_robbery' || result.crime?.id === 'bank_heist')) {
        unlockAchievement('clean_getaway', user);
    }

    if (typeof saveGame === 'function') saveGame();

    UI.updateHeader(user);

    if (!result || (!result.success && !result.juvenileMischiefFailed && !result.arrested)) {
        UI.showModal("Action Blocked", result?.message || "Unable to commit crime at this time.");
        return;
    }

    if (result.success) {
        if (result.isMurder) {
            showMurderCoverUpModal(result.victimName);
            addLog(`Committed murder against ${result.victimName}. Case remains unsolved.`, 'bad');
        } else {
            addLog(result.message, 'good');
            const outcomeHtml = `
                <div class="text-center space-y-4 py-2">
                    <div class="w-16 h-16 rounded-2xl bg-emerald-950/80 border border-emerald-500/50 flex items-center justify-center text-3xl mx-auto shadow-xl text-emerald-400">
                        🥷
                    </div>
                    <div>
                        <div class="text-xs font-bold uppercase tracking-widest text-emerald-400">Crime Successful</div>
                        <h3 class="text-2xl font-black text-white">${result.crime.name}</h3>
                    </div>
                    <p class="text-xs text-slate-300 px-2 leading-relaxed">${result.message}</p>
                    ${result.payout > 0 ? `
                        <div class="bg-slate-900/90 p-3 rounded-xl border border-emerald-500/30 text-emerald-400 font-bold text-sm">
                            <i class="fas fa-coins mr-1.5"></i> Loot Acquired: +${Utils.formatMoney(result.payout)}
                        </div>
                    ` : ''}
                    <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700">
                        <button data-action="openCrimeModal" data-args="${result.crime.id}" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition">
                            Commit Again
                        </button>
                        <button data-action="returnFromCrimeOrArrest" class="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-xl text-xs transition">
                            Crime Hub
                        </button>
                    </div>
                </div>
            `;
            UI.showCustomModal("Crime Successful", outcomeHtml);
        }
    } else if (result.juvenileMischiefFailed) {
        addLog(result.message, 'bad');
        const caughtHtml = `
            <div class="text-center space-y-4 py-2">
                <div class="w-16 h-16 rounded-2xl bg-amber-950/80 border border-amber-500/50 flex items-center justify-center text-3xl mx-auto shadow-xl text-amber-400">
                    🙈
                </div>
                <div>
                    <div class="text-xs font-bold uppercase tracking-widest text-amber-400">Caught in the Act</div>
                    <h3 class="text-2xl font-black text-white">${result.crime.name} Failed</h3>
                </div>
                <p class="text-xs text-slate-300 px-2 leading-relaxed">${result.message}</p>
                <div class="bg-slate-900/90 p-3 rounded-xl border border-amber-500/30 text-amber-300 text-xs font-semibold">
                    <i class="fas fa-exclamation-circle mr-1.5"></i> Happiness reduced by 10-15%
                </div>
                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700">
                    <button data-action="openCrimeModal" data-args="${result.crime.id}" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl text-xs transition">
                        Try Again
                    </button>
                    <button data-action="returnFromCrimeOrArrest" class="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-xl text-xs transition">
                        Crime Hub
                    </button>
                </div>
            </div>
        `;
        UI.showCustomModal("Caught in the Act!", caughtHtml);
    } else if (result.arrested) {
        addLog(result.message, 'bad');
        showArrestModal(result.crime);
    }
}

export function showMurderCoverUpModal(victimName) {
    const html = `
        <div class="text-center space-y-4 py-2">
            <div class="w-16 h-16 rounded-full bg-red-950/80 border border-red-800/80 flex items-center justify-center text-red-500 text-3xl mx-auto shadow-xl">
                <i class="fas fa-user-secret"></i>
            </div>
            <div>
                <div class="text-xs font-bold uppercase tracking-widest text-red-400">Underworld File</div>
                <h3 class="text-2xl font-black text-white">Cold Case Established</h3>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed px-2">
                You successfully eliminated <strong class="text-white">${Utils.escapeHtml(victimName)}</strong>. Homicide detectives have established a crime scene, but found no forensic leads. Their contact profile has been erased.
            </p>
            <div class="bg-slate-900/90 p-3 rounded-xl border border-slate-800 text-left text-xs space-y-1">
                <div class="text-slate-400"><i class="fas fa-search text-amber-400 mr-1.5"></i>Investigation Status: <span class="text-amber-300 font-semibold">Inactive / Cold Case</span></div>
                <div class="text-slate-400"><i class="fas fa-user-shield text-emerald-400 mr-1.5"></i>Suspect Status: <span class="text-emerald-400 font-semibold">No Suspects Identified</span></div>
            </div>
            <button data-action="returnFromCrimeOrArrest" class="w-full bg-red-900/80 hover:bg-red-800 text-white font-bold py-2.5 rounded-lg text-xs transition">
                Leave Crime Scene
            </button>
        </div>
    `;
    UI.showCustomModal("Homicide Outcome", html);
}

export function showArrestModal(crime, extraCharges = []) {
    const user = state.gameState?.user;
    if (!user) return;
    const pending = user.pendingTrial || (crime ? { crime, extraCharges } : null);
    if (!pending) {
        returnFromCrimeOrArrest(user);
        return;
    }
    const hasAttemptedEscape = pending.extraCharges && pending.extraCharges.length > 0;

    const html = `
        <div class="text-left space-y-4">
            <div class="bg-red-950/60 border border-red-700/60 p-3.5 rounded-xl flex items-center gap-3">
                <div class="w-12 h-12 rounded-full bg-red-900/80 border border-red-500 flex items-center justify-center text-red-400 text-2xl shrink-0">
                    <i class="fas fa-handcuffs"></i>
                </div>
                <div>
                    <div class="text-xs font-extrabold uppercase tracking-wider text-red-400">POLICE APPREHENSION</div>
                    <h3 class="text-lg font-bold text-white">You Are Under Arrest!</h3>
                    <div class="text-xs text-slate-300">Charged with: <strong>${Utils.escapeHtml(pending.crime?.name || 'Unknown Offense')}</strong></div>
                </div>
            </div>

            ${hasAttemptedEscape ? `
                <div class="bg-red-950/80 border border-red-700 p-3 rounded-xl space-y-1">
                    <div class="text-xs font-bold text-red-400 flex items-center gap-1.5">
                        <i class="fas fa-lock text-red-400"></i> Apprehended & Handcuffed
                    </div>
                    <div class="text-xs text-amber-300 font-semibold">Charges Added: ${Utils.escapeHtml(pending.extraCharges.join(', '))}</div>
                    <p class="text-[11px] text-red-300 italic pt-0.5">Officers have physically restrained you. You cannot attempt to flee or bribe officers again.</p>
                </div>
            ` : '<p class="text-xs text-slate-300">Choose your response to the arresting officers:</p>'}

            <div class="space-y-2">
                <button data-action="handleArrestChoice" data-args="&apos;comply&apos;" class="w-full bg-blue-700 hover:bg-blue-600 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-between transition">
                    <span><i class="fas fa-hand-holding mr-2 text-white"></i>Comply & Cooperate</span>
                    <span class="text-[10px] text-blue-200">Proceed to Court</span>
                </button>

                ${!hasAttemptedEscape ? `
                <button data-action="openBribeModal" class="w-full bg-amber-900/40 hover:bg-amber-800/50 border border-amber-700/50 text-amber-200 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-between transition">
                    <span><i class="fas fa-coins mr-2 text-amber-400"></i>Attempt to Bribe Officer</span>
                    <span class="text-[10px] text-amber-400">Uses Looks & Cash</span>
                </button>

                <button data-action="handleArrestChoice" data-args="&apos;flee&apos;" class="w-full bg-red-900/40 hover:bg-red-800/50 border border-red-700/50 text-red-200 font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-between transition">
                    <span><i class="fas fa-running mr-2 text-red-400"></i>Flee on Foot</span>
                    <span class="text-[10px] text-red-400">Uses Health & Agility</span>
                </button>
                ` : `
                <div class="text-center py-1">
                    <span class="text-[11px] text-slate-500 font-semibold"><i class="fas fa-ban mr-1"></i> Flee & Bribe options disabled after failed escape</span>
                </div>
                `}
            </div>
        </div>
    `;

    SoundManager.play('arrest');
    UI.closeAllModals();
    UI.showCustomModal({
        title: "Police Arrest",
        content: html,
        showCloseBtn: false
    });
}

export function openBribeModal() {
    const user = state.gameState?.user;
    if (!user) return;

    const html = `
        <div class="space-y-3 text-left">
            <p class="text-xs text-slate-300">Offer the arresting officer cash under the table. Higher cash amounts and higher <strong>Looks</strong> increase bribe acceptance.</p>
            <div>
                <label class="block text-xs font-bold text-slate-400 mb-1">Bribe Cash Offer</label>
                <input id="bribe-amount-input" type="number" value="${Math.min(5000, user.money || 0)}" min="500" max="${user.money || 0}" step="500" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500">
                <div class="text-[11px] text-slate-400 mt-1">Available Cash: ${Utils.formatMoney(user.money || 0)}</div>
            </div>
            <div class="flex gap-2 pt-2 border-t border-slate-700">
                <button data-action="submitBribeAction" class="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2 rounded-lg text-xs transition">
                    Offer Cash Bribe
                </button>
                <button data-action="showArrestModal" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 rounded-lg text-xs transition">
                    Back
                </button>
            </div>
        </div>
    `;
    UI.showCustomModal({
        title: "Bribe Officer",
        content: html,
        showCloseBtn: false
    });
}

export function submitBribeAction() {
    const user = state.gameState?.user;
    if (!user) return;
    const input = get('bribe-amount-input');
    const amount = input ? parseInt(input.value, 10) : 0;

    const result = GameLogic.handleArrestAction(user, 'bribe', amount);

    UI.updateHeader(user);

    if (!result.success) {
        UI.showModal("Bribe Error", Utils.escapeHtml(result.message));
        return;
    }

    if (typeof saveGame === 'function') saveGame();

    if (result.outcome === 'escaped') {
        addLog(result.message, 'good');
        UI.showModal("Escaped Custody!", Utils.escapeHtml(result.message), () => returnFromCrimeOrArrest(user));
    } else {
        addLog(result.message, 'bad');
        showArrestModal(user.pendingTrial?.crime);
    }
}

export function handleArrestChoice(choice) {
    const user = state.gameState?.user;
    if (!user) return;
    const result = GameLogic.handleArrestAction(user, choice);

    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();

    if (result.outcome === 'flee_failed' && (user.health ?? user.stats?.health ?? 100) <= 0) {
        user.pendingTrial = null;
        addLog(result.message, 'bad');
        triggerPlayerDeath(user, 'injuries sustained while fleeing police.');
        return;
    }

    if (result.outcome === 'escaped') {
        addLog(result.message, 'good');
        UI.showModal("Escaped Custody!", Utils.escapeHtml(result.message), () => returnFromCrimeOrArrest(user));
    } else if (result.outcome === 'flee_failed') {
        addLog(result.message, 'bad');
        showArrestModal(user.pendingTrial?.crime);
    } else if (result.outcome === 'court') {
        showCourtArraignmentModal();
    }
}

export function showCourtArraignmentModal(errorMsg = null) {
    const user = state.gameState?.user;
    if (!user) return;
    const pending = user.pendingTrial;

    if (!pending) {
        returnFromCrimeOrArrest(user);
        return;
    }

    const html = `
        <div class="text-left space-y-4">
            ${errorMsg ? `
                <div class="bg-red-950/80 border border-red-700/80 p-3 rounded-xl text-xs text-red-300 font-bold flex items-center gap-2">
                    <i class="fas fa-exclamation-circle text-red-400"></i>
                    <span>${Utils.escapeHtml(errorMsg)}</span>
                </div>
            ` : ''}

            <div class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 space-y-1">
                <div class="text-xs font-bold uppercase tracking-wider text-indigo-400">State District Court Arraignment</div>
                <h3 class="text-lg font-bold text-white">Pending Charge: ${Utils.escapeHtml(pending.crime?.name || 'Unknown Offense')}</h3>
                <div class="text-xs text-slate-400">Prosecution Evidence Rating: <strong class="text-red-400">${pending.evidenceRating}%</strong></div>
                ${pending.extraCharges && pending.extraCharges.length > 0 ? `<div class="text-xs text-amber-300">Added Charges: ${Utils.escapeHtml(pending.extraCharges.join(', '))}</div>` : ''}
            </div>

            <p class="text-xs text-slate-300">Select your legal representation for trial:</p>

            <div class="space-y-2">
                <button data-action="selectLegalCounsel" data-args="&apos;public_defender&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 rounded-xl text-left transition flex items-center justify-between">
                    <div>
                        <div class="font-bold text-white text-sm">Public Defender</div>
                        <div class="text-xs text-slate-400">Court-appointed public defender</div>
                    </div>
                    <span class="text-xs font-bold text-emerald-400">FREE</span>
                </button>

                <button data-action="selectLegalCounsel" data-args="&apos;private_attorney&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 rounded-xl text-left transition flex items-center justify-between">
                    <div>
                        <div class="font-bold text-white text-sm">Criminal Defense Attorney</div>
                        <div class="text-xs text-slate-400">Experienced private defense counsel</div>
                    </div>
                    <span class="text-xs font-bold text-white">${Utils.formatMoney(2500)}</span>
                </button>

                <button data-action="selectLegalCounsel" data-args="&apos;top_lawyer&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 p-3 rounded-xl text-left transition flex items-center justify-between">
                    <div>
                        <div class="font-bold text-amber-300 text-sm flex items-center gap-1.5">
                            <i class="fas fa-crown text-amber-400"></i> High-Powered Law Firm
                        </div>
                        <div class="text-xs text-slate-400">Elite trial defense team</div>
                    </div>
                    <span class="text-xs font-bold text-amber-400">${Utils.formatMoney(25000)}</span>
                </button>
            </div>
        </div>
    `;

    const overlay = get('modal-overlay');
    if (errorMsg && overlay && !overlay.classList.contains('hidden')) {
        UI.replaceModalContent("Court Trial Arraignment", html, { showCloseBtn: false });
    } else {
        UI.closeAllModals();
        UI.showCustomModal({
            title: "Court Trial Arraignment",
            content: html,
            showCloseBtn: false
        });
    }
}

export function selectLegalCounsel(lawyerTier) {
    const user = state.gameState?.user;
    if (!user) return;
    const result = GameLogic.calculateTrialVerdict(user, lawyerTier);

    if (result && result.error) {
        showCourtArraignmentModal(result.error);
        return;
    }

    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();

    const overlay = get('modal-overlay');
    const isOverlayVisible = overlay && !overlay.classList.contains('hidden');

    if (result.verdict === 'not_guilty') {
        addLog(result.message, 'good');
        const acquitHtml = `
            <div class="text-center space-y-4 py-2">
                <div class="text-4xl">⚖️</div>
                <h3 class="text-2xl font-black text-emerald-400">NOT GUILTY</h3>
                <p class="text-xs text-slate-300 leading-relaxed">The jury returned a verdict of not guilty! You walked out of the courtroom a free individual.</p>
                <button data-action="returnFromCrimeOrArrest" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition">
                    Leave Courtroom
                </button>
            </div>
        `;
        UI.closeAllModals();
        UI.showCustomModal({
            title: "Acquitted!",
            content: acquitHtml,
            showCloseBtn: true,
            onClose: () => returnFromCrimeOrArrest(user)
        });
    } else {
        addLog(result.message, 'bad');

        const isMafia = user.careerTrack === 'mafia_syndicate';
        const jobStatusText = isMafia ? 'Retained (Syndicate Member)' : (result.crime?.category !== 'juvenile' ? 'Terminated' : 'N/A');
        const convictHtml = `
            <div class="text-center space-y-3">
                <div class="text-4xl">👨‍⚖️</div>
                <h3 class="text-xl font-bold text-red-400">GUILTY VERDICT</h3>
                <p class="text-xs text-slate-300">The judge read your formal sentence: <strong>${result.sentenceYears > 0 ? `${result.sentenceYears} years` : 'probation'}</strong> and <strong>${Utils.formatMoney(result.fine)}</strong> in court restitution.</p>
                <div class="bg-slate-900 p-2.5 rounded-lg text-xs text-slate-400 text-left space-y-1">
                    <div>• Court Fine Deducted: <span class="text-red-400">${Utils.formatMoney(result.fine)}</span></div>
                    <div>• Employment Status: <span class="text-slate-200">${jobStatusText}</span></div>
                    <div>• Criminal Record: <span class="text-amber-400">Permanent Record Updated</span></div>
                </div>
                <button data-action="finishCourtSentencing" class="w-full bg-red-700 hover:bg-red-600 text-white font-bold py-2.5 rounded-lg text-xs transition">
                    ${user.inPrison ? 'Enter Prison System' : 'Continue'}
                </button>
            </div>
        `;

        if (isOverlayVisible) {
            UI.replaceModalContent("Convicted & Sentenced", convictHtml, { showCloseBtn: false });
        } else {
            UI.showCustomModal({
                title: "Convicted & Sentenced",
                content: convictHtml,
                showCloseBtn: false
            });
        }
    }
}


