import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { addLog, renderLifeDashboard } from '../player/mainScreen.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils, COUNTRIES_DATA } from '../../ui/utils.js';
import { unlockAchievement, checkPeriodicAchievements } from '../../core/achievementManager.js';
import { renderMoreDashboard } from './moreScreen.js';

const get = id => document.getElementById(id);

function refreshActiveHealthScreen() {
    if (document.getElementById('more-options-screen')) {
        renderMoreDashboard();
    } else if (document.getElementById('life-history-card')) {
        renderLifeDashboard();
    }
    if (typeof UI.refreshDesktopPanels === 'function') {
        UI.refreshDesktopPanels();
    }
}

export function openGymModal() {
    const user = state.gameState?.user;
    if (!user) return;
    if ((user.age || 0) < 12) {
        UI.showModal("Too Young", "You must be at least 12 years old to use the gym.");
        return;
    }

    const { boost, cost } = GameLogic.calculateOneTimeGymVisit();
    const isMember = Boolean(user.gymMembership);
    const workoutCostLabel = isMember ? 'Free (Member)' : Utils.formatMoney(cost);
    const maxGymVisits = 4;
    const visitsUsed = user.gymVisitsThisYear || 0;
    const visitsLeft = Math.max(0, maxGymVisits - visitsUsed);
    const dietKey = user.diet || (user.hasBetterDiet ? 'balanced' : 'junk');
    const dietPlan = GameLogic.getDietPlan ? GameLogic.getDietPlan(dietKey) : { gymBonus: 1 };
    const effectiveBoost = (dietPlan?.gymBonus || 1) > 1 ? Math.max(boost + 1, Math.round(boost * dietPlan.gymBonus)) : boost;

    const html = `
        <div class="space-y-3 text-left">
            <div class="p-3 rounded-xl border ${isMember ? 'border-blue-500/60 bg-blue-950/30' : 'border-slate-700 bg-slate-800/80'}">
                <div class="text-xs text-slate-400 uppercase font-bold tracking-wider">Membership Status</div>
                <div class="text-sm font-bold text-white mt-0.5 flex items-center gap-2">
                    ${isMember ? 'Active Gym Member' : 'Not a Member'}
                    ${isMember ? '<span class="text-[10px] bg-blue-600 text-white font-bold px-2 py-0.5 rounded-full">ACTIVE</span>' : ''}
                </div>
                <div class="text-xs text-slate-400 mt-0.5">
                    ${isMember ? '$50/mo ($600/yr) • Unlimited free workouts &amp; +1 annual Health' : 'Pay $20 per visit or join for $50/mo'}
                </div>
                <div class="text-[11px] text-cyan-300 font-semibold mt-1">
                    Annual sessions remaining: ${visitsLeft} / ${maxGymVisits}${(dietPlan?.gymBonus || 1) > 1 ? ' · Keto +Gym Bonus Active' : ''}
                </div>
            </div>

            <button type="button" data-action="visitGymOneTime" ${visitsLeft <= 0 ? 'disabled' : ''} class="w-full ${visitsLeft <= 0 ? 'bg-slate-700 opacity-60 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500'} text-white font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-between">
                <span class="flex items-center gap-2"><i class="fas fa-dumbbell"></i> ${visitsLeft <= 0 ? 'Annual Limit Reached (4/4)' : `Workout Today (+${effectiveBoost} Health, +Looks, +3 Happiness)`}</span>
                <span class="font-extrabold">${workoutCostLabel}</span>
            </button>

            ${isMember ? `
                <button type="button" data-action="cancelGymMembership" class="w-full bg-red-900/50 hover:bg-red-800/70 text-red-200 border border-red-700/60 font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-center gap-2">
                    <i class="fas fa-times-circle"></i> Cancel Gym Membership
                </button>
            ` : `
                <button type="button" data-action="buyGymMembership" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-center gap-2">
                    <i class="fas fa-id-card"></i> Join Gym Membership ($50/mo)
                </button>
            `}
        </div>
    `;

    UI.showCustomModal({
        title: "Gym & Fitness",
        content: html,
        showCloseBtn: true
    });
}

export function visitGymOneTime() {
    const user = state.gameState.user;
    if ((user.age || 0) < 12) {
        UI.showModal("Too Young", "You must be at least 12 to go to the gym.");
        return;
    }
    if ((user.gymVisitsThisYear || 0) >= 4) {
        UI.showModal("Annual Limit Reached", "You've already completed all 4 gym sessions this year. Rest up and come back next year!");
        return;
    }
    const { boost, cost } = GameLogic.calculateOneTimeGymVisit();
    const actualCost = user.gymMembership ? 0 : cost;

    if (actualCost <= 0 || (user.money || 0) >= actualCost) {
        if (actualCost > 0) user.money -= actualCost;
        const dietKey = user.diet || (user.hasBetterDiet ? 'balanced' : 'junk');
        const dietPlan = GameLogic.getDietPlan ? GameLogic.getDietPlan(dietKey) : { gymBonus: 1 };
        const gymMult = dietPlan?.gymBonus || 1;
        const healthGain = gymMult > 1 ? Math.max(boost + 1, Math.round(boost * gymMult)) : boost;
        const baseLooks = Math.floor(Math.random() * 4) + 2;
        const looksGain = gymMult > 1 ? Math.round(baseLooks * gymMult) : baseLooks;
        user.gymVisitsThisYear = (user.gymVisitsThisYear || 0) + 1;
        GameLogic.adjustStat(user, 'health', healthGain);
        GameLogic.adjustStat(user, 'looks', looksGain);
        GameLogic.adjustStat(user, 'happiness', 3);
        const bonusNote = gymMult > 1 ? ' (Keto Fitness Bonus!)' : '';
        const msg = `Worked out at the gym${bonusNote}! Restored +${healthGain}% Health, +3% Happiness, and gained +${looksGain} Looks.`;
        addLog(msg, 'good');
        UI.updateHeader(user);
        if (typeof window.saveGame === 'function') window.saveGame();
        else saveGame();
        UI.closeAllModals();
        UI.showModal("Workout Complete", `<p class="text-slate-300 text-sm">${msg}</p>`);
        refreshActiveHealthScreen();
    } else {
        UI.showModal("Not enough money", "You cannot afford the one-time gym fee.");
    }
}

export function buyGymMembership() {
    const user = state.gameState.user;
    if ((user.age || 0) < 12) {
        UI.showModal("Too Young", "You must be at least 12 to join the gym.");
        return;
    }
    user.gymMembership = true;
    addLog("You bought a gym membership.", 'good');
    UI.updateHeader(user);
    if (typeof window.saveGame === 'function') window.saveGame();
    else saveGame();
    UI.closeAllModals();
    UI.showModal("Gym Membership Active", `<p class="text-slate-300 text-sm">You joined the gym ($50/mo). Enjoy unlimited workouts!</p>`);
    refreshActiveHealthScreen();
}

export function cancelGymMembership() {
    const user = state.gameState.user;
    user.gymMembership = false;
    addLog("You cancelled your gym membership.", 'neutral');
    UI.updateHeader(user);
    if (typeof window.saveGame === 'function') window.saveGame();
    else saveGame();
    UI.closeAllModals();
    UI.showModal("Membership Cancelled", `<p class="text-slate-300 text-sm">You cancelled your gym membership and will no longer be billed $50/mo.</p>`);
    refreshActiveHealthScreen();
}

export function startBetterDiet() {
    selectDiet('balanced');
}

export function cancelBetterDiet() {
    selectDiet('junk');
}

export function openDietSelectionModal() {
    const user = state.gameState.user;
    if ((user.age || 0) <= 12) {
        UI.showModal("Too Young", "You must be at least 13 years old to manage your diet plan.");
        return;
    }
    const currentDietId = user.diet || (user.hasBetterDiet ? 'balanced' : 'junk');
    const plans = Object.values(GameLogic.DIET_PLANS);

    const html = `
        <div class="space-y-3">
            <p class="text-xs text-slate-300">Choosing or changing your diet plan requires paying the <strong>first month upfront immediately</strong>.</p>
            <div class="max-h-80 overflow-y-auto space-y-2 pr-1">
                ${plans.map(plan => {
                    const isSelected = currentDietId === plan.id;
                    const decayPct = Math.round((1 - (plan.healthDecayMod ?? 1)) * 100);
                    const decayChip = decayPct > 0
                        ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-700/50">-${decayPct}% Aging Decay</span>`
                        : decayPct < 0
                            ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-950/60 text-rose-300 border border-rose-700/50">+${Math.abs(decayPct)}% Decay Risk</span>`
                            : '';
                    const happyChip = plan.happinessBonus > 0
                        ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-700/50">+${plan.happinessBonus} Happ/yr</span>`
                        : '';
                    const gymChip = plan.gymBonus
                        ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-700/50">+20% Gym Gain</span>`
                        : '';
                    return `
                        <div class="p-3 rounded-xl border ${isSelected ? 'border-emerald-500 bg-emerald-950/30' : 'border-slate-700 bg-slate-800/80'} transition">
                            <div class="flex justify-between items-start mb-1.5">
                                <div>
                                    <div class="font-bold text-white text-sm flex items-center gap-2">
                                        ${plan.name}
                                        ${isSelected ? '<span class="text-[10px] bg-emerald-600 text-white font-bold px-2 py-0.5 rounded-full">ACTIVE</span>' : ''}
                                    </div>
                                    <div class="text-xs text-slate-400 mt-0.5">${plan.desc}</div>
                                </div>
                                <div class="text-right ml-3 shrink-0">
                                    <div class="font-bold text-sm ${plan.monthlyCost > 0 ? 'text-emerald-400' : 'text-slate-400'}">
                                        ${plan.monthlyCost > 0 ? `${Utils.formatMoney(plan.monthlyCost)}/mo` : 'Free'}
                                    </div>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-700/50">
                                <div class="flex flex-wrap gap-1">
                                    ${decayChip}${happyChip}${gymChip}
                                </div>
                                ${isSelected ? `
                                    <button disabled class="px-3 py-1 bg-slate-700 text-slate-400 text-xs font-bold rounded cursor-not-allowed">Current Plan</button>
                                ` : `
                                    <button type="button" data-action="selectDiet" data-args="${plan.id}" class="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded transition">
                                        ${plan.monthlyCost > 0 ? `Pay ${Utils.formatMoney(plan.monthlyCost)}` : 'Switch Free'}
                                    </button>
                                `}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "Choose Diet Plan",
        content: html,
        showCloseBtn: true
    });
}

export function selectDiet(dietId) {
    const user = state.gameState.user;
    const plan = GameLogic.getDietPlan(dietId);

    if (plan.monthlyCost > 0 && (user.money || 0) < plan.monthlyCost) {
        UI.showModal("Insufficient Funds", `You need ${Utils.formatMoney(plan.monthlyCost)} in cash to pay the upfront month fee for ${plan.name}.`);
        return;
    }

    if (plan.monthlyCost > 0) user.money -= plan.monthlyCost;
    user.diet = dietId;
    user.hasBetterDiet = (dietId !== 'junk');
    if (dietId !== 'junk') {
        user.everChangedFromJunkDiet = true;
        user.junkFoodStreak = 0;
    }

    addLog(`Switched diet plan to ${plan.name}.${plan.monthlyCost > 0 ? ` Paid ${Utils.formatMoney(plan.monthlyCost)} upfront.` : ''}`, 'good');
    UI.updateHeader(user);
    if (typeof window.saveGame === 'function') window.saveGame();
    else saveGame();
    UI.closeAllModals();
    refreshActiveHealthScreen();

    UI.showModal("Diet Plan Active", `You are now on the <strong>${plan.name}</strong>!${plan.monthlyCost > 0 ? ` Upfront 1-month fee of ${Utils.formatMoney(plan.monthlyCost)} deducted.` : ''}`);
}

export function openLotteryModal() {
    const user = state.gameState.user;
    if (!user) return;
    if ((user.age || 0) < 18) {
        UI.showModal("Too Young", "You must be at least 18 years old to play the lottery.");
        return;
    }
    const boughtCount = user.lotteryTicketsBoughtThisYear || 0;
    const ticketsLeft = 10 - boughtCount;
    const types = Object.values(GameLogic.LOTTERY_TYPES);
    const megaJackpot = GameLogic.getMegaJackpotAmount(user);

    const html = `
        <div class="space-y-3">
            <div class="flex justify-between items-center bg-slate-800 p-2.5 rounded-lg border border-slate-700 text-xs">
                <span class="text-slate-400">Annual Limit:</span>
                <span class="font-bold ${ticketsLeft > 0 ? 'text-amber-400' : 'text-red-400'}">${ticketsLeft} / 10 tickets remaining</span>
            </div>
            <div class="space-y-2.5">
                ${types.map(t => {
                    const isMega = t.id === 'mega';
                    return `
                        <div class="bg-slate-800 p-3 rounded-xl border ${isMega ? 'border-amber-500/60 bg-amber-950/20' : 'border-slate-700'} flex items-center justify-between">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-full bg-slate-900/80 flex items-center justify-center ${t.color} text-lg border border-slate-700">
                                    <i class="fas ${t.icon}"></i>
                                </div>
                                <div>
                                    <div class="font-bold text-white text-sm flex items-center gap-2">
                                        ${t.name}
                                    </div>
                                    <div class="text-xs text-slate-400">
                                        Cost: <strong class="text-emerald-400">${Utils.formatMoney(t.price)}</strong>
                                    </div>
                                    ${isMega ? `<div class="text-[11px] font-extrabold text-amber-400 mt-0.5"><i class="fas fa-trophy text-amber-400 mr-1"></i>EST. JACKPOT: ${Utils.formatMoney(megaJackpot)}</div>` : ''}
                                </div>
                            </div>
                            <button type="button" data-action="buyLotteryTicket" data-args="${t.id}" ${ticketsLeft <= 0 ? 'disabled' : ''} class="${ticketsLeft <= 0 ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-500 text-white'} font-bold px-3 py-1.5 text-xs rounded-lg transition shrink-0 ml-2">
                                Buy Ticket
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
            <button type="button" data-action="closeAllModals" class="w-full bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-300 font-bold py-2.5 rounded-xl text-xs transition mt-1">
                Close
            </button>
        </div>
    `;

    const modalOverlay = document.getElementById('modal-overlay');
    if (modalOverlay && !modalOverlay.classList.contains('hidden')) {
        UI.replaceModalContent("Lottery Station", html, { showCloseBtn: true });
    } else {
        UI.showCustomModal({
            title: "Lottery Station",
            content: html,
            showCloseBtn: true
        });
    }
}

let isLotteryProcessing = false;

export function buyLotteryTicket(ticketTypeId) {
    if (isLotteryProcessing) return;
    isLotteryProcessing = true;
    try {
        const user = state.gameState?.user;
        if (!user) return;
        const result = GameLogic.playLotteryTicket(ticketTypeId, user);

        if (!result.success) {
            UI.showModal("Lottery Notice", result.message);
            return;
        }

        if (result.payout > 0) {
            GameLogic.adjustStat(user, 'happiness', result.payout >= 50000 ? 50 : 25);
            if (result.payout >= 100000 || (ticketTypeId === 'mega' && result.payout >= 50000)) {
                unlockAchievement('mega_jackpot', user);
            }
            addLog(`Won ${Utils.formatMoney(result.payout)} on a ${result.ticketName}!`, 'good');
        } else {
            addLog(`Bought a ${result.ticketName} but didn't win anything.`, 'neutral');
        }

        if (typeof saveGame === 'function') saveGame();
        UI.updateHeader(user);
        const lotTabCount = document.getElementById('casino-lottery-tab-count');
        if (lotTabCount) lotTabCount.textContent = String(result.ticketsRemaining);
        const lotCardCount = document.getElementById('casino-lottery-card-count');
        if (lotCardCount) lotCardCount.textContent = `${result.ticketsRemaining} Left`;

        const outcomeHtml = result.payout > 0 ? `
            <div class="text-center py-3 space-y-3">
                <div class="text-4xl text-amber-400">🎉</div>
                <h3 class="text-xl font-bold text-emerald-400">${result.title}</h3>
                <p class="text-sm text-slate-300">Congratulations! <strong>+${Utils.formatMoney(result.payout)}</strong> has been added to your bank account.</p>
                <div class="text-xs text-slate-400">Tickets remaining this year: ${result.ticketsRemaining}/10</div>
                <div class="space-y-2 pt-1">
                    ${result.ticketsRemaining > 0 ? `<button type="button" data-action="openLotteryModal" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl text-xs transition">Play Again</button>` : ''}
                    <button type="button" data-action="closeAllModals" class="w-full bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-300 font-bold py-2.5 rounded-xl text-xs transition">Close</button>
                </div>
            </div>
        ` : `
            <div class="text-center py-3 space-y-3">
                <div class="text-4xl text-slate-500">🎟️</div>
                <h3 class="text-lg font-bold text-slate-300">${result.title}</h3>
                <p class="text-xs text-slate-400">Your numbers didn't hit this time.</p>
                <div class="text-xs text-slate-400">Tickets remaining this year: ${result.ticketsRemaining}/10</div>
                <div class="space-y-2 pt-1">
                    ${result.ticketsRemaining > 0 ? `<button type="button" data-action="openLotteryModal" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl text-xs transition">Try Again</button>` : ''}
                    <button type="button" data-action="closeAllModals" class="w-full bg-slate-700 hover:bg-slate-600 border border-slate-600 text-slate-300 font-bold py-2.5 rounded-xl text-xs transition">Close</button>
                </div>
            </div>
        `;

        UI.replaceModalContent("Lottery Reveal", outcomeHtml, { showCloseBtn: true });
        refreshActiveHealthScreen();
    } finally {
        isLotteryProcessing = false;
    }
}


export function visitDoctor() {
    const user = state.gameState?.user;
    if (!user) return;
    const activeDiseases = Array.isArray(user.diseases) ? user.diseases : [];
    if (activeDiseases.length > 0) {
        openMedicalClinicModal();
        return;
    }

    if ((user.age || 0) < 18) {
        generalCheckup();
        return;
    }

    const { boost, cost } = GameLogic.calculateMedicalVisit();
    UI.showCustomModal({
        title: "Confirm Routine Checkup",
        content: `<p class="text-xs text-slate-300 leading-relaxed">A routine medical checkup costs <strong>${Utils.formatMoney(cost)}</strong> and restores <strong>+${boost} Health</strong>. Would you like to book this visit?</p>`,
        confirmText: `Pay ${Utils.formatMoney(cost)} &amp; Visit`,
        cancelText: "Cancel",
        showCloseBtn: true,
        onConfirm: () => generalCheckup()
    });
}

export function openMedicalClinicModal() {
    const user = state.gameState?.user;
    if (!user) return;
    const activeDiseases = Array.isArray(user.diseases) ? user.diseases : [];
    const isMinor = (user.age || 0) < 18;
    const visitCost = isMinor ? 0 : GameLogic.calculateMedicalVisit().cost;
    const costLabel = isMinor ? 'Free (Parents)' : Utils.formatMoney(visitCost);

    const conditionsHtml = activeDiseases.map(d => {
        const def = GameLogic.getDiseaseDefinition ? GameLogic.getDiseaseDefinition(d.id) : null;
        const note = def?.note || '';
        const typeLabel = d.category === 'std' ? 'STD' : (d.category === 'chronic' ? 'Chronic' : 'Illness');
        const statusLabel = d.curable
            ? (d.selfResolving ? 'May clear on its own' : 'Needs treatment')
            : 'Lifelong (manageable)';
        const btnDisabled = d.treatedThisYear || (!isMinor && (user.money || 0) < visitCost);
        const btnText = d.treatedThisYear
            ? 'Treated This Year'
            : (d.curable ? `Treat (${costLabel})` : `Manage (${costLabel})`);

        return `
            <div class="bg-slate-900 border border-slate-700 rounded-xl p-3 space-y-2 text-left">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="text-sm font-bold text-white flex items-center gap-2">
                            <span>${Utils.escapeHtml(d.name)}</span>
                            <span class="text-[10px] px-1.5 py-0.5 rounded bg-rose-950/70 text-rose-300 border border-rose-700/50 font-semibold">${typeLabel}</span>
                        </div>
                        <div class="text-[11px] text-slate-400 mt-0.5">${Utils.escapeHtml(note)}</div>
                    </div>
                </div>
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                    <span class="text-[11px] text-slate-400">${statusLabel}</span>
                    <button type="button" data-action="treatDisease" data-args="'${Utils.escapeHtml(d.id)}'" ${btnDisabled ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg text-xs font-bold transition ${btnDisabled ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-red-700 hover:bg-red-600 text-white'}">
                        ${btnText}
                    </button>
                </div>
            </div>
        `;
    }).join('');

    const htmlContent = `
        <div class="space-y-3">
            <div class="text-xs text-slate-300 text-left">
                Select a condition to consult a doctor. Treatments have a chance to cure curable conditions or help manage lifelong ones.
            </div>
            <div class="space-y-2 max-h-72 overflow-y-auto pr-1">
                ${conditionsHtml}
            </div>
            <div class="pt-2 border-t border-slate-700/60">
                <button type="button" data-action="generalCheckup" class="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-2">
                    <i class="fas fa-stethoscope"></i> Routine Checkup (+10 Health · ${costLabel})
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "Medical Clinic",
        content: htmlContent,
        showCloseBtn: true
    });
}

export function treatDisease(diseaseId) {
    const user = state.gameState?.user;
    if (!user) return;

    const res = GameLogic.treatDiseaseAtDoctor(user, diseaseId);
    if (!res.success) {
        UI.showModal("Medical Clinic", `<p class="text-slate-300 text-sm">${Utils.escapeHtml(res.message)}</p>`);
        return;
    }

    addLog(res.message, res.cured ? 'good' : 'neutral');
    UI.updateHeader(user);
    if (typeof window.saveGame === 'function') window.saveGame();
    UI.closeAllModals();
    UI.showModal(
        res.cured ? "Condition Cured" : (res.managed ? "Care Plan Set" : "Treatment Update"),
        `<p class="text-slate-300 text-sm">${Utils.escapeHtml(res.message)}</p>`
    );
    refreshActiveHealthScreen();
}

export function generalCheckup() {
    const user = state.gameState?.user;
    if (!user) return;
    const { boost, cost: baseCost } = GameLogic.calculateMedicalVisit();
    const isMinor = (user.age || 0) < 18;
    const cost = isMinor ? 0 : baseCost;

    if (cost <= 0 || (user.money || 0) >= cost) {
        if (cost > 0) user.money -= cost;
        GameLogic.adjustStat(user, 'health', boost);
        const msg = isMinor
            ? "You visited the doctor for a checkup (covered by your parents) and feel healthier."
            : "You visited the doctor and feel much healthier.";
        addLog(msg, 'good');
        UI.updateHeader(user);
        if (typeof window.saveGame === 'function') window.saveGame();
        else saveGame();
        UI.closeAllModals();
        UI.showModal("Medical Checkup", `<p class="text-slate-300 text-sm">${Utils.escapeHtml(msg)} (+${boost} Health)</p>`);
        refreshActiveHealthScreen();
    } else {
        UI.showModal("Not enough money", "You cannot afford to visit the doctor.");
    }
}


export function openTravelModal() {
    const user = state.gameState.user;
    if ((user.age || 0) < 16) {
        UI.showModal("Too Young", "You must be at least 16 years old to travel.");
        return;
    }

    const htmlContent = `
        <div class="flex flex-col gap-3">
            <button type="button" data-action="bookTrip" data-args="1" class="bg-slate-700 hover:bg-slate-600 p-4 rounded-xl text-left border border-slate-600 transition">
                <div class="font-bold text-white text-lg">Local Getaway (${Utils.formatMoney(500)})</div>
                <div class="text-sm text-slate-400">A short break to refresh your mind. (+5 Health, +10 Happiness)</div>
            </button>
            <button type="button" data-action="bookTrip" data-args="2" class="bg-slate-700 hover:bg-slate-600 p-4 rounded-xl text-left border border-slate-600 transition">
                <div class="font-bold text-white text-lg">Cross-Country Trip (${Utils.formatMoney(2000)})</div>
                <div class="text-sm text-slate-400">Explore new horizons and take a breather. (+10 Health, +20 Happiness)</div>
            </button>
            <button type="button" data-action="bookTrip" data-args="3" class="bg-slate-700 hover:bg-slate-600 p-4 rounded-xl text-left border border-slate-600 transition">
                <div class="font-bold text-white text-lg border-l-4 border-yellow-400 pl-2">Luxury International Tour (${Utils.formatMoney(10000)})</div>
                <div class="text-sm text-slate-400 pl-3">A once-in-a-lifetime journey across the globe. (+15 Health, +35 Happiness)</div>
            </button>
        </div>
    `;
    UI.showCustomModal({
        title: "Travel & Vacations",
        content: htmlContent,
        showCloseBtn: true
    });
}

export function bookTrip(tier) {
    const user = state.gameState.user;
    if ((user.age || 0) < 16) {
        UI.showModal("Too Young", "You must be at least 16 years old to travel.");
        return;
    }
    
    const outcome = GameLogic.calculateTripOutcome(tier);
    if (user.money < outcome.cost) {
        UI.showModal("Not enough money", "You cannot afford this trip.");
        return;
    }
    
    user.money -= outcome.cost;
    user.money += outcome.moneyChange;
    
    GameLogic.adjustStat(user, 'health', outcome.healthChange);
    GameLogic.adjustStat(user, 'happiness', outcome.happinessChange || 10);
    
    let logType = 'good';
    if (outcome.healthChange < 0 || outcome.moneyChange < 0) logType = 'bad';
    else if (outcome.healthChange === 0 && outcome.moneyChange === 0) logType = 'neutral';
    
    addLog(`You went on a ${outcome.tripName}. ${outcome.eventMessage}`, logType);
    UI.updateHeader(user);
    if (typeof window.saveGame === 'function') window.saveGame();
    else saveGame();

    UI.closeAllModals();
    refreshActiveHealthScreen();

    UI.showModal("Trip Complete", `
        <div class="text-center">
            <i class="fas fa-plane-arrival text-4xl text-cyan-400 mb-4"></i>
            <p class="mb-4">${outcome.eventMessage}</p>
            <div class="flex justify-center gap-4 text-sm font-bold">
                <div class="${outcome.healthChange >= 0 ? 'text-green-400' : 'text-red-400'}">
                    <i class="fas fa-heart"></i> ${outcome.healthChange > 0 ? '+' : ''}${outcome.healthChange} Health
                </div>
                <div class="${(outcome.happinessChange || 0) >= 0 ? 'text-amber-400' : 'text-red-400'}">
                    <i class="fas fa-smile"></i> +${outcome.happinessChange || 0} Happiness
                </div>
                ${outcome.moneyChange !== 0 ? `
                <div class="${outcome.moneyChange > 0 ? 'text-green-400' : 'text-red-400'}">
                    <i class="fas fa-dollar-sign"></i> ${outcome.moneyChange > 0 ? '+' : ''}${outcome.moneyChange}
                </div>
                ` : ''}
            </div>
        </div>
    `);
}

export function openMoveCountryModal() {
    const user = state.gameState.user;

    if (user.age < 18) {
        UI.showModal("Too Young", "You must be at least 18 years old to relocate to another country.");
        return;
    }
    if (user.money < GameLogic.RELOCATION_COST) {
        UI.showModal("Insufficient Funds", `You need at least ${Utils.formatMoney(GameLogic.RELOCATION_COST)} to move to a new country.`);
        return;
    }

    const currentCountry = user.country || 'United States';
    const currentCity = user.city || 'New York';

    const targetCountries = COUNTRIES_DATA.filter(c => c.name !== currentCountry);
    const defaultTargetCountry = targetCountries[0] || COUNTRIES_DATA[0];
    const availableCities = defaultTargetCountry.cities.filter(c => c !== currentCity);

    const jobWarningHtml = user.jobTitle
        ? `<div class="bg-amber-950/40 border border-amber-800/60 p-2.5 rounded-lg text-amber-300 text-xs flex items-center gap-2">
            <i class="fas fa-exclamation-triangle text-amber-400 shrink-0"></i>
            <span>Relocating to another country will force you to leave your current position as <strong>${Utils.escapeHtml(user.jobTitle)}</strong>.</span>
           </div>`
        : '';

    const html = `
        <div class="space-y-4 text-left">
            <p class="text-xs text-slate-300">Moving to a new country costs <strong>${Utils.formatMoney(GameLogic.RELOCATION_COST)}</strong>. Your local currency, headers, and living cost calculations will update accordingly.</p>
            ${jobWarningHtml}
            <div class="space-y-3">
                <div>
                    <label class="block text-xs font-bold text-slate-400 mb-1">Target Country</label>
                    <select id="relocate-country-select" data-action="updateRelocateCityDropdown" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500">
                        ${targetCountries.map((c, idx) => `
                            <option value="${c.name}" ${idx === 0 ? 'selected' : ''}>
                                ${c.name}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div>
                    <label class="block text-xs font-bold text-slate-400 mb-1">Target City</label>
                    <select id="relocate-city-select" class="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500">
                        ${availableCities.map(city => `<option value="${city}">${city}</option>`).join('')}
                    </select>
                </div>
            </div>

            <div class="pt-2 border-t border-slate-700">
                <button type="button" data-action="confirmMoveCountry" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition">
                    Pay ${Utils.formatMoney(GameLogic.RELOCATION_COST)} &amp; Relocate
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "Relocate to New Country",
        content: html,
        showCloseBtn: true
    });
}

export function updateRelocateCityDropdown(selectedCountryName) {
    const user = state.gameState?.user || {};
    const currentCity = user.city || '';
    const selectedCountry = selectedCountryName || (get('relocate-country-select') ? get('relocate-country-select').value : '');
    const countryObj = COUNTRIES_DATA.find(c => c.name === selectedCountry) || COUNTRIES_DATA[0];
    const citySelect = get('relocate-city-select');
    if (citySelect && countryObj) {
        const availableCities = countryObj.cities.filter(c => c !== currentCity);
        citySelect.innerHTML = availableCities.map(c => `<option value="${c}">${c}</option>`).join('');
    }
}

export function confirmMoveCountry() {
    const user = state.gameState.user;
    const countrySelect = get('relocate-country-select');
    const citySelect = get('relocate-city-select');

    if (!countrySelect || !citySelect) return;

    const targetCountry = countrySelect.value;
    const targetCity = citySelect.value;

    const check = GameLogic.canMoveCountry(user, targetCountry);
    if (!check.allowed) {
        UI.showModal("Relocation Blocked", check.reason);
        return;
    }

    const partner = GameLogic.getPartner(user);

    if (partner) {
        const html = `
            <div class="space-y-4 text-left">
                <p class="text-xs text-slate-300">You are currently in a relationship with <strong>${Utils.escapeHtml(partner.name)}</strong> (${Utils.escapeHtml(partner.type)}). Do you want to ask them to relocate to <strong>${Utils.escapeHtml(targetCountry)}</strong> with you?</p>
                <div class="space-y-2 pt-2 border-t border-slate-700">
                    <button type="button" data-action="askPartnerToMove" data-args="&apos;${targetCountry}&apos;, &apos;${targetCity}&apos;" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-lg text-xs transition">
                        <i class="fas fa-heart mr-1"></i> Ask ${Utils.escapeHtml(partner.name)} to Move With You
                    </button>
                    <button type="button" data-action="confirmMoveAlone" data-args="&apos;${targetCountry}&apos;, &apos;${targetCity}&apos;" class="w-full bg-red-900/40 hover:bg-red-800/60 border border-red-700/50 text-red-300 font-bold py-2.5 rounded-lg text-xs transition">
                        <i class="fas fa-user-alt mr-1"></i> Move Alone (End Relationship)
                    </button>
                </div>
            </div>
        `;
        UI.replaceModalContent(`Relocate with ${Utils.escapeHtml(partner.name)}?`, html, { showCloseBtn: true });
        return;
    }

    executeRelocation(user, targetCountry, targetCity, false, null);
}

export function askPartnerToMove(targetCountry, targetCity) {
    const user = state.gameState.user;
    const partner = GameLogic.getPartner(user);

    if (!partner) {
        executeRelocation(user, targetCountry, targetCity, false, null);
        return;
    }

    const accepted = GameLogic.calculatePartnerRelocateAcceptance(partner);

    if (accepted) {
        partner.status = Math.min(100, (partner.status || 50) + 10);
        addLog(`${partner.name} agreed to move to ${targetCountry} with you!`, 'good');
        executeRelocation(user, targetCountry, targetCity, true, partner);
    } else {
        const html = `
            <div class="space-y-4 text-left">
                <div class="bg-red-950/40 border border-red-800/60 p-3 rounded-lg text-red-300 text-xs flex items-center gap-2">
                    <i class="fas fa-heart-broken text-red-400 text-base shrink-0"></i>
                    <span><strong>${Utils.escapeHtml(partner.name)}</strong> does not want to leave their home country and refused to relocate to <strong>${Utils.escapeHtml(targetCountry)}</strong>.</span>
                </div>
                <p class="text-xs text-slate-300">Would you like to end your relationship and move alone, or cancel and stay?</p>
                <div class="space-y-2 pt-2 border-t border-slate-700">
                    <button type="button" data-action="confirmMoveAlone" data-args="&apos;${targetCountry}&apos;, &apos;${targetCity}&apos;" class="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-lg text-xs transition">
                        Break Up &amp; Move Alone (${Utils.formatMoney(GameLogic.RELOCATION_COST)})
                    </button>
                </div>
            </div>
        `;
        UI.replaceModalContent(`${Utils.escapeHtml(partner.name)} Refused to Move`, html, { showCloseBtn: true });
    }
}

export function confirmMoveAlone(targetCountry, targetCity) {
    const user = state.gameState.user;
    const partner = GameLogic.getPartner(user);
    const partnerName = partner ? partner.name : null;

    if (partner) {
        GameLogic.breakUpWithPartner(user, partner);
        addLog(`Broke up with ${partnerName} and decided to move to ${targetCountry} alone.`, 'bad');
    }

    executeRelocation(user, targetCountry, targetCity, false, null, partnerName);
}

function executeRelocation(user, targetCountry, targetCity, partnerMovedWith, partnerObj = null, exPartnerName = null) {
    const prevCountry = user.country;
    const result = GameLogic.moveCountry(user, targetCountry, targetCity);

    if (!result.success) {
        UI.showModal("Relocation Failed", result.message);
        return;
    }

    user.relocationsCount = (user.relocationsCount || 0) + 1;
    if (!Array.isArray(user.visitedCountries)) {
        user.visitedCountries = prevCountry ? [prevCountry] : [];
    }
    if (targetCountry && !user.visitedCountries.includes(targetCountry)) {
        user.visitedCountries.push(targetCountry);
    }
    checkPeriodicAchievements(user);

    addLog(result.message, result.hadJob ? 'neutral' : 'good');
    UI.updateHeader(user);

    if (typeof saveGame === 'function') {
        saveGame();
    }

    UI.closeAllModals();
    refreshActiveHealthScreen();

    const partnerNoticeHtml = partnerMovedWith && partnerObj
        ? `<div class="mt-2 text-xs text-emerald-400 bg-emerald-950/40 p-2 rounded-lg border border-emerald-800/50"><i class="fas fa-heart mr-1"></i><strong>${Utils.escapeHtml(partnerObj.name)}</strong> moved with you! (+10 Relationship)</div>`
        : exPartnerName
        ? `<div class="mt-2 text-xs text-red-400 bg-red-950/40 p-2 rounded-lg border border-red-800/50"><i class="fas fa-heart-broken mr-1"></i>You broke up with <strong>${Utils.escapeHtml(exPartnerName)}</strong> to move alone.</div>`
        : '';

    const jobNoticeHtml = result.hadJob
        ? `<div class="mt-2 text-xs text-amber-400 bg-amber-950/40 p-2 rounded-lg border border-amber-800/50"><i class="fas fa-exclamation-circle mr-1"></i>You lost your position as <strong>${Utils.escapeHtml(result.oldJobTitle)}</strong> and must apply for a new job.</div>`
        : '';

    UI.showModal("Welcome to Your New Home!", `
        <div class="text-left space-y-2">
            <p class="text-sm text-slate-200">You have successfully relocated to <strong>${Utils.escapeHtml(targetCity)}, ${Utils.escapeHtml(targetCountry)}</strong>. ${Utils.formatMoney(result.cost)} was deducted for travel expenses.</p>
            ${partnerNoticeHtml}
            ${jobNoticeHtml}
        </div>
    `);
}
