import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { addLog } from '../player/mainScreen.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { unlockAchievement } from '../../core/achievementManager.js';
import { SoundManager } from '../../core/soundManager.js';

const get = id => document.getElementById(id);

let activeLineup = null;
let selectedLane = 1;
let currentBetAmount = 100;
let isHorseRaceRunning = false;
let activeRaceInterval = null;
let activeRaceRunId = 0;

/**
 * Resets module state and clears any active race animation interval (for unit tests).
 */
export function _resetHorseRacingStateForTesting() {
    if (activeRaceInterval) {
        clearInterval(activeRaceInterval);
        activeRaceInterval = null;
    }
    isHorseRaceRunning = false;
    activeLineup = null;
    selectedLane = 1;
    currentBetAmount = 100;
    activeRaceRunId += 1;
}

function getMaxWagerForUser(user) {
    const cash = Math.floor(Number(user?.money) || 0);
    return Math.max(GameLogic.HORSE_RACE_MIN_BET, Math.min(cash, GameLogic.HORSE_RACE_MAX_BET));
}

function clampWager(rawValue, maxWager) {
    const parsed = Math.floor(Number(rawValue) || 0);
    if (parsed < GameLogic.HORSE_RACE_MIN_BET) return GameLogic.HORSE_RACE_MIN_BET;
    return Math.min(maxWager, parsed);
}

function getSelectedHorse(lineup) {
    if (!Array.isArray(lineup) || lineup.length === 0) return null;
    return lineup.find(h => h.lane === Number(selectedLane)) || lineup[0];
}

function updateModalContents(title, htmlContent) {
    const modalOverlay = get('modal-overlay');
    if (modalOverlay && !modalOverlay.classList.contains('hidden')) {
        UI.replaceModalContent(title, htmlContent);
    } else {
        UI.showCustomModal(title, htmlContent);
    }
}

function syncPayoutPreview(wager) {
    const previewEl = get('horse-race-payout-preview');
    const selectedHorse = getSelectedHorse(activeLineup);
    if (!previewEl || !selectedHorse) return;
    const safeWager = Math.max(0, Math.floor(Number(wager) || 0));
    const potentialPayout = safeWager * selectedHorse.payoutMultiplier;
    previewEl.textContent = Utils.formatMoney(potentialPayout);
}

function bindBetInputListener(maxWager) {
    const input = get('horse-race-bet-amt');
    if (!input) return;
    input.addEventListener('input', (e) => {
        const raw = Math.floor(Number(e.target.value) || 0);
        currentBetAmount = Math.min(maxWager, Math.max(0, raw));
        syncPayoutPreview(raw);
    });
}

function renderBettingModalContent(user) {
    const maxWager = getMaxWagerForUser(user);
    const wager = clampWager(currentBetAmount, maxWager);
    currentBetAmount = wager;

    const selectedHorse = getSelectedHorse(activeLineup);
    if (selectedHorse) {
        selectedLane = selectedHorse.lane;
    }

    const potentialPayout = selectedHorse ? wager * selectedHorse.payoutMultiplier : 0;

    const horsesHtml = (activeLineup || []).map(horse => {
        const isSelected = horse.lane === selectedLane;
        const isLongshot = horse.odds >= GameLogic.HORSE_RACE_LONGSHOT_MIN_ODDS;
        const rowClasses = isSelected
            ? 'border-emerald-400 bg-emerald-950/40 ring-1 ring-emerald-500/40'
            : 'border-slate-700 bg-slate-800/80 hover:border-slate-500';
        const oddsClasses = isLongshot
            ? 'bg-amber-950/70 text-amber-300 border-amber-600/60'
            : 'bg-slate-900 text-emerald-300 border-slate-600/70';

        return `
            <button data-action="selectRaceHorse" data-args="${horse.lane}" class="w-full p-2.5 rounded-xl border ${rowClasses} flex items-center justify-between gap-2 transition text-left">
                <div class="flex items-center gap-2.5 min-w-0 flex-1">
                    <span class="w-6 h-6 rounded-md ${horse.silk.bg} ${horse.silk.text} border ${horse.silk.border} flex items-center justify-center text-xs font-extrabold shrink-0">
                        ${horse.lane}
                    </span>
                    <span class="text-xs font-bold text-white truncate">${Utils.escapeHtml(horse.name)}</span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                    ${isSelected ? '<span class="text-[9px] font-extrabold uppercase text-emerald-300">Pick</span>' : ''}
                    <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-md border ${oddsClasses}">
                        ${Utils.escapeHtml(horse.oddsLabel)}
                    </span>
                </div>
            </button>
        `;
    }).join('');

    const preset25 = Math.min(25, maxWager);
    const preset100 = Math.min(100, maxWager);
    const preset500 = Math.min(500, maxWager);

    return `
        <div class="space-y-3 text-left">
            <div class="flex items-center justify-between bg-slate-900/80 border border-slate-700/80 rounded-xl px-3 py-2">
                <div class="text-xs">
                    <span class="text-slate-400">Bankroll:</span>
                    <strong class="text-emerald-400 ml-1">${Utils.formatMoney(user.money)}</strong>
                </div>
                <button data-action="refreshHorseRaceLineup" class="text-[11px] font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 px-2.5 py-1 rounded-lg transition flex items-center gap-1">
                    <i class="fas fa-sync-alt text-[10px]"></i> New Race
                </button>
            </div>

            <div class="space-y-1.5">
                <div class="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider px-0.5">
                    <span>Select Runner</span>
                    <span>Win Odds</span>
                </div>
                <div class="space-y-1.5" id="horse-race-lineup">
                    ${horsesHtml}
                </div>
            </div>

            <div class="pt-2 border-t border-slate-700/80 space-y-2">
                <div class="flex items-center justify-between text-xs">
                    <label for="horse-race-bet-amt" class="font-bold text-slate-400 uppercase tracking-wider text-[11px]">
                        Wager ($25 – $100K)
                    </label>
                    <span class="text-slate-300">
                        Pays: <strong id="horse-race-payout-preview" class="text-emerald-400">${Utils.formatMoney(potentialPayout)}</strong>
                    </span>
                </div>
                <input
                    type="number"
                    id="horse-race-bet-amt"
                    value="${wager}"
                    min="${GameLogic.HORSE_RACE_MIN_BET}"
                    max="${maxWager}"
                    class="w-full bg-slate-900 border border-slate-600 rounded-xl py-2 px-3 text-white text-center font-bold text-base outline-none focus:border-emerald-500"
                >
                <div class="grid grid-cols-4 gap-1.5">
                    <button data-action="setHorseRaceBet" data-args="${preset25}" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-1.5 rounded-lg font-bold border border-slate-700 transition">${Utils.formatMoney(preset25)}</button>
                    <button data-action="setHorseRaceBet" data-args="${preset100}" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-1.5 rounded-lg font-bold border border-slate-700 transition">${Utils.formatMoney(preset100)}</button>
                    <button data-action="setHorseRaceBet" data-args="${preset500}" class="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs py-1.5 rounded-lg font-bold border border-slate-700 transition">${Utils.formatMoney(preset500)}</button>
                    <button data-action="setHorseRaceBet" data-args="'max'" class="bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs py-1.5 rounded-lg font-bold border border-slate-700 transition">Max</button>
                </div>
            </div>

            <div class="flex gap-2 pt-2 border-t border-slate-700/80">
                <button data-action="confirmHorseRaceBet" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition shadow flex items-center justify-center gap-1.5">
                    <i class="fas fa-flag-checkered"></i> Place Bet & Race
                </button>
                <button data-action="closeAllModals" class="px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold py-2.5 rounded-xl text-xs transition">
                    Close
                </button>
            </div>
        </div>
    `;
}

function renderLiveTrackHtml(lineup, chosenLane, wager, selectedHorse, initialFrame, initialCommentary) {
    const lanesHtml = lineup.map(horse => {
        const pct = Math.min(100, Math.max(0, Number(initialFrame?.[horse.lane]) || 5));
        const isPick = horse.lane === Number(chosenLane);
        return `
            <div class="space-y-1">
                <div class="flex items-center justify-between text-[11px] gap-2">
                    <div class="flex items-center gap-1.5 min-w-0">
                        <span class="w-4 h-4 rounded ${horse.silk.bg} ${horse.silk.text} flex items-center justify-center text-[10px] font-extrabold shrink-0">${horse.lane}</span>
                        <span class="font-bold truncate ${isPick ? 'text-emerald-300' : 'text-slate-200'}">${Utils.escapeHtml(horse.name)}</span>
                        ${isPick ? '<span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-600/60 shrink-0">YOUR PICK</span>' : ''}
                    </div>
                    <span class="text-[10px] font-bold text-slate-400 shrink-0">${Utils.escapeHtml(horse.oddsLabel)}</span>
                </div>
                <div class="bg-slate-900 border ${isPick ? 'border-emerald-500/60' : 'border-slate-700'} h-6 rounded-lg relative overflow-hidden">
                    <div id="horse-bar-${horse.lane}" class="h-full ${horse.silk.bar} opacity-35 transition-all duration-200 ease-linear" style="width: ${pct}%"></div>
                    <div id="horse-marker-${horse.lane}" class="absolute top-0 bottom-0 flex items-center transition-all duration-200 ease-linear" style="left: max(4px, calc(${pct}% - 18px))">
                        <span class="inline-block -scale-x-100 text-sm leading-none">🐎</span>
                    </div>
                    <span class="absolute right-1.5 top-0 bottom-0 flex items-center text-xs pointer-events-none">🏁</span>
                </div>
            </div>
        `;
    }).join('');

    return `
        <div class="space-y-3 text-left">
            <div class="bg-slate-900/90 border border-amber-500/40 rounded-xl px-3 py-2 flex items-center gap-2">
                <i class="fas fa-bullhorn text-amber-400 text-xs shrink-0"></i>
                <span id="horse-race-commentary" class="text-xs font-semibold text-amber-200">${Utils.escapeHtml(initialCommentary)}</span>
            </div>

            <div id="horse-race-track" class="space-y-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
                ${lanesHtml}
            </div>

            <div class="text-center text-[11px] text-slate-400">
                Backing <strong class="text-white">${Utils.escapeHtml(selectedHorse?.name || '')}</strong> (${Utils.escapeHtml(selectedHorse?.oddsLabel || '')}) for <strong class="text-emerald-400">${Utils.formatMoney(wager)}</strong>
            </div>
        </div>
    `;
}

function renderResultHtml(result) {
    const podiumMedals = ['🥇', '🥈', '🥉'];
    const podiumHtml = result.finishingOrder.slice(0, 3).map((horse, idx) => {
        const isPick = horse.lane === result.selectedHorse.lane;
        return `
            <div class="flex items-center justify-between px-2.5 py-1.5 rounded-lg border ${isPick ? 'border-emerald-500/60 bg-emerald-950/30' : 'border-slate-700/70 bg-slate-900/70'} text-xs">
                <div class="flex items-center gap-2 min-w-0">
                    <span class="shrink-0">${podiumMedals[idx]}</span>
                    <span class="w-4 h-4 rounded ${horse.silk.bg} ${horse.silk.text} flex items-center justify-center text-[10px] font-extrabold shrink-0">${horse.lane}</span>
                    <span class="font-bold text-white truncate">${Utils.escapeHtml(horse.name)}</span>
                    ${isPick ? '<span class="text-[9px] font-extrabold uppercase text-emerald-300 shrink-0">(You)</span>' : ''}
                </div>
                <span class="text-[11px] font-bold text-slate-400 shrink-0">${Utils.escapeHtml(horse.oddsLabel)}</span>
            </div>
        `;
    }).join('');

    const headline = result.isLongshotWin
        ? '🏆 LONGSHOT UPSET! 🏆'
        : result.isWin
            ? '🏆 WINNER!'
            : 'PHOTO FINISH';
    const headlineColor = result.isLongshotWin
        ? 'text-amber-300'
        : result.isWin
            ? 'text-emerald-400'
            : 'text-red-400';

    return `
        <div class="text-center py-2 space-y-3">
            <div>
                <div class="text-3xl mb-1">${result.isWin ? '🐎💨' : '🏁'}</div>
                <h3 class="text-xl font-extrabold ${headlineColor}">${headline}</h3>
                <p class="text-xs text-slate-300 mt-1">${Utils.escapeHtml(result.msg)}</p>
            </div>

            <div class="space-y-1.5 text-left">
                <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-0.5">Official Podium</div>
                ${podiumHtml}
            </div>

            <div class="flex gap-2 pt-2 border-t border-slate-700/80">
                <button data-action="openHorseRacingModal" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition">Next Race</button>
                <button data-action="closeAllModals" class="flex-1 bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-2.5 rounded-xl text-xs transition">Exit Track</button>
            </div>
        </div>
    `;
}

export function openHorseRacingModal() {
    if (isHorseRaceRunning) return;
    const user = state.gameState?.user;
    if (!user) return;

    if ((user.age || 0) < 18) {
        UI.showModal('Age Restriction', 'You must be at least 18 years old to bet on horse racing.');
        return;
    }
    if ((user.money || 0) < GameLogic.HORSE_RACE_MIN_BET) {
        UI.showModal('Insufficient Cash', `You need at least ${Utils.formatMoney(GameLogic.HORSE_RACE_MIN_BET)} to bet on horse racing.`);
        return;
    }

    activeLineup = GameLogic.generateHorseRaceLineup();
    selectedLane = activeLineup[0]?.lane || 1;
    const maxWager = getMaxWagerForUser(user);
    currentBetAmount = clampWager(currentBetAmount, maxWager);

    const html = renderBettingModalContent(user);
    updateModalContents('Derby Downs Horse Racing', html);
    bindBetInputListener(maxWager);
}

export function refreshHorseRaceLineup() {
    if (isHorseRaceRunning) return;
    const user = state.gameState?.user;
    if (!user) return;

    const betInput = get('horse-race-bet-amt');
    if (betInput && betInput.value !== '') {
        currentBetAmount = Math.floor(Number(betInput.value) || currentBetAmount);
    }

    activeLineup = GameLogic.generateHorseRaceLineup();
    selectedLane = activeLineup[0]?.lane || 1;

    const maxWager = getMaxWagerForUser(user);
    const html = renderBettingModalContent(user);
    updateModalContents('Derby Downs Horse Racing', html);
    bindBetInputListener(maxWager);
}

export function selectRaceHorse(lane) {
    if (isHorseRaceRunning || !Array.isArray(activeLineup) || activeLineup.length === 0) return;
    const user = state.gameState?.user;
    if (!user) return;

    const betInput = get('horse-race-bet-amt');
    if (betInput && betInput.value !== '') {
        currentBetAmount = Math.floor(Number(betInput.value) || currentBetAmount);
    }

    const found = activeLineup.find(h => h.lane === Number(lane));
    if (found) {
        selectedLane = found.lane;
    }

    const maxWager = getMaxWagerForUser(user);
    const html = renderBettingModalContent(user);
    updateModalContents('Derby Downs Horse Racing', html);
    bindBetInputListener(maxWager);
}

export function setHorseRaceBet(preset) {
    if (isHorseRaceRunning) return;
    const user = state.gameState?.user;
    if (!user) return;

    const maxWager = getMaxWagerForUser(user);
    const newVal = preset === 'max'
        ? maxWager
        : clampWager(parseInt(preset, 10) || GameLogic.HORSE_RACE_MIN_BET, maxWager);

    currentBetAmount = newVal;
    const betInput = get('horse-race-bet-amt');
    if (betInput) {
        betInput.value = String(newVal);
    }
    syncPayoutPreview(newVal);
}

export function confirmHorseRaceBet() {
    if (isHorseRaceRunning) return;
    const user = state.gameState?.user;
    if (!user) return;

    if (!GameLogic.isAlive(user)) {
        UI.showModal('Unavailable', 'Cannot gamble while dead or at 0 HP.');
        return;
    }
    if ((user.age || 0) < 18) {
        UI.showModal('Age Restriction', 'You must be at least 18 years old to bet on horse racing.');
        return;
    }

    const betInput = get('horse-race-bet-amt');
    const rawWager = betInput ? betInput.value : currentBetAmount;
    const wager = Math.floor(Number(rawWager) || 0);

    if (wager < GameLogic.HORSE_RACE_MIN_BET || wager > GameLogic.HORSE_RACE_MAX_BET) {
        UI.showModal(
            'Invalid Bet',
            `Horse racing wagers must be between ${Utils.formatMoney(GameLogic.HORSE_RACE_MIN_BET)} and ${Utils.formatMoney(GameLogic.HORSE_RACE_MAX_BET)}.`
        );
        return;
    }
    if ((user.money || 0) < wager) {
        UI.showModal('Insufficient Funds', `You do not have ${Utils.formatMoney(wager)} to place this bet.`);
        return;
    }

    if (!Array.isArray(activeLineup) || activeLineup.length === 0) {
        activeLineup = GameLogic.generateHorseRaceLineup();
        selectedLane = activeLineup[0]?.lane || 1;
    }

    const lineup = activeLineup.map(h => ({ ...h }));
    const chosenHorse = getSelectedHorse(lineup);
    if (!chosenHorse) return;
    const chosenLane = chosenHorse.lane;

    const winner = GameLogic.pickHorseRaceWinner(lineup);
    const simulation = GameLogic.buildHorseRaceSimulation(lineup, winner.lane);
    const { frames, commentary } = simulation;
    const initialFrame = frames[0] || {};
    const initialCommentary = commentary[0]?.text || 'And they are off!';

    isHorseRaceRunning = true;
    activeRaceRunId += 1;
    const runId = activeRaceRunId;

    const trackHtml = renderLiveTrackHtml(lineup, chosenLane, wager, chosenHorse, initialFrame, initialCommentary);
    updateModalContents('Race in Progress...', trackHtml);

    const closeBtn = get('modal-close-btn');
    if (closeBtn) {
        closeBtn.classList.add('hidden');
    }

    let step = 0;

    const finishHorseRace = () => {
        if (runId !== activeRaceRunId) return;
        try {
            const result = GameLogic.runHorseRace(user, lineup, chosenLane, wager, winner.lane);
            if (result.success) {
                if (result.isLongshotWin) {
                    SoundManager.play('jackpot');
                    unlockAchievement('dark_horse_whisperer', user);
                } else if (result.isWin) {
                    SoundManager.play('casinoWin');
                } else {
                    SoundManager.play('casinoLose');
                }

                const happinessDelta = result.isWin
                    ? (result.isLongshotWin || result.netProfit >= 5000 ? 15 : 6)
                    : (wager >= 5000 ? -8 : -3);
                GameLogic.adjustStat(user, 'happiness', happinessDelta);

                addLog(
                    result.isWin ? `Horse Racing Win! ${result.msg}` : `Horse Racing Loss. ${result.msg}`,
                    result.isWin ? 'good' : 'bad'
                );

                if (typeof window !== 'undefined' && typeof window.saveGame === 'function') {
                    window.saveGame();
                } else {
                    saveGame();
                }
                UI.updateHeader(user);

                const trackEl = get('horse-race-track');
                const modalOverlay = get('modal-overlay');
                if (trackEl || (modalOverlay && !modalOverlay.classList.contains('hidden'))) {
                    UI.replaceModalContent('Race Results', renderResultHtml(result));
                }
            }
        } finally {
            isHorseRaceRunning = false;
            if (activeRaceInterval) {
                clearInterval(activeRaceInterval);
                activeRaceInterval = null;
            }
        }
    };

    activeRaceInterval = setInterval(() => {
        if (runId !== activeRaceRunId) {
            if (activeRaceInterval) {
                clearInterval(activeRaceInterval);
                activeRaceInterval = null;
            }
            return;
        }

        step += 1;
        if (step >= frames.length) {
            if (activeRaceInterval) {
                clearInterval(activeRaceInterval);
                activeRaceInterval = null;
            }
            finishHorseRace();
            return;
        }

        const frame = frames[step];
        for (const horse of lineup) {
            const pct = Math.min(100, Math.max(0, Number(frame[horse.lane]) || 0));
            const barEl = get(`horse-bar-${horse.lane}`);
            const markerEl = get(`horse-marker-${horse.lane}`);
            if (barEl) barEl.style.width = `${pct}%`;
            if (markerEl) markerEl.style.left = `max(4px, calc(${pct}% - 18px))`;
        }

        const cue = commentary.find(c => c.frame === step);
        if (cue) {
            const commentaryEl = get('horse-race-commentary');
            if (commentaryEl) commentaryEl.textContent = cue.text;
        }
    }, 200);
}
