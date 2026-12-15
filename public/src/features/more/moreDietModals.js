import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { addLog, renderLifeDashboard } from '../player/mainScreen.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { renderMoreDashboard } from './moreScreen.js';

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
