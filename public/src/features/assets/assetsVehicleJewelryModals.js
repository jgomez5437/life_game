import { isDeadNPC } from '../relationships/npcStatus.js';
import { jewelryIcon } from '../../ui/jewelryIcons.js';
import { ownedVehicleIcon, vehicleLabel, paintLabel } from './vehicleAppearance.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { addLog } from '../player/mainScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { renderAssets } from './assetsScreen.js';
import { unlockAchievement } from '../../core/achievementManager.js';

const get = id => document.getElementById(id);

// The router parses numeric IDs from data-args, including those stored as strings in old saves.
const matchesVehicle = (asset, id) => asset.category === 'vehicle' && String(asset.id) === String(id);

export const renderVehicleManager = (id) => {
    const user = state.gameState.user;

    const vehicle = user.assets.find(a => matchesVehicle(a, id));
    if (!vehicle) {
        renderAssets();
        return;
    }

    if (vehicle.name && typeof vehicle.name === 'string' && vehicle.name.startsWith('New ')) {
        vehicle.name = vehicle.name.replace(/^New\s+/i, '');
    }

    const currentAge = user.age || 18;
    const acquiredAge = vehicle.acquiredAge !== undefined ? vehicle.acquiredAge : currentAge;
    const ownedYears = Math.max(0, currentAge - acquiredAge);

    const damage = 100 - vehicle.condition;
    const baseRepairCost = damage * 20;
    const luxuryMultiplier = Math.max(1, vehicle.value / 20000);
    const repairCost = Math.floor(baseRepairCost * luxuryMultiplier);

    const canRepair = user.money >= repairCost && vehicle.condition < 100;
    const hasLoan = vehicle.loan && vehicle.loan.remainingBalance > 0;
    const insuranceFee = Math.max(20, Math.floor(vehicle.value * 0.008));
    const stars = "★".repeat(vehicle.reliability || 3) + "☆".repeat(5 - (vehicle.reliability || 3));

    UI.updateBottomNav('assets');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto overflow-y-auto pb-8">
            <div class="mb-3">
                <button type="button" data-action="renderAssets" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Assets
                </button>
            </div>

            <div class="text-center mb-4">
                <div class="w-18 h-18 w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center border-4 border-slate-700 mx-auto mb-3">
                    ${ownedVehicleIcon(vehicle)}
                </div>
                <div class="flex items-center justify-center gap-2 mb-0.5 flex-wrap">
                    <h2 class="text-2xl font-bold text-white">${Utils.escapeHtml(vehicle.name)}</h2>
                    ${vehicle.isPrimary ? `<span class="bg-blue-900/80 text-blue-300 text-[10px] font-bold px-2 py-0.5 rounded border border-blue-700">Primary Ride</span>` : ''}
                </div>
                <div class="text-green-400 font-bold text-lg">${Utils.formatMoney(vehicle.value)}</div>
                <div class="text-slate-400 text-xs mt-1">
                    ${paintLabel(vehicle)} · Owned: <strong class="text-white">${ownedYears} yr${ownedYears === 1 ? '' : 's'}</strong> ·
                    Reliability: <strong class="text-amber-400">${stars}</strong>
                    ${vehicle.statusBonus > 0 ? ` · <span class="text-amber-300 font-bold">+${vehicle.statusBonus} Status</span>` : ''}
                </div>
            </div>

            <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3.5 space-y-3">
                <div>
                    <div class="flex justify-between text-xs mb-1.5">
                        <span class="text-slate-300 font-bold uppercase tracking-wider">Condition</span>
                        <span class="${vehicle.condition < 50 ? 'text-red-400' : 'text-green-400'} font-bold">${vehicle.condition}%</span>
                    </div>
                    <div class="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                        <div class="h-full ${vehicle.condition < 50 ? 'bg-red-500' : 'bg-green-500'} transition-all duration-500" style="width: ${vehicle.condition}%"></div>
                    </div>
                </div>

                ${hasLoan ? `
                    <div class="bg-slate-900 p-2.5 rounded-lg border border-amber-900/50 flex items-center justify-between text-xs">
                        <span class="text-amber-400 font-bold">Auto Loan (${Utils.formatMoney(vehicle.loan.monthlyPayment)}/mo)</span>
                        <strong class="text-white">${Utils.formatMoney(vehicle.loan.remainingBalance)} left</strong>
                    </div>
                ` : ''}

                <!-- Inline Toggle Pills -->
                <div class="grid grid-cols-2 gap-2 pt-1">
                    <button type="button" data-action="setPrimaryVehicle" data-args="${Utils.escapeHtml(String(vehicle.id))}" class="${vehicle.isPrimary ? 'bg-blue-600/20 border-blue-500 text-blue-300' : 'bg-slate-900 hover:bg-slate-700 border-slate-700 text-slate-300'} border py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-between transition">
                        <span><i class="fas fa-star mr-1"></i>Primary</span>
                        <span>${vehicle.isPrimary ? 'ON' : 'OFF'}</span>
                    </button>
                    <button type="button" data-action="toggleInsureVehicle" data-args="${Utils.escapeHtml(String(vehicle.id))}" class="${vehicle.insured ? 'bg-teal-600/20 border-teal-500 text-teal-300' : 'bg-slate-900 hover:bg-slate-700 border-slate-700 text-slate-300'} border py-2 px-2.5 rounded-lg text-xs font-bold flex items-center justify-between transition">
                        <span><i class="fas fa-shield-alt mr-1"></i>Insured</span>
                        <span>${vehicle.insured ? 'ON' : Utils.formatMoney(insuranceFee)}</span>
                    </button>
                </div>
            </div>

            <!-- 2x2 Action Grid -->
            <div class="grid grid-cols-2 gap-2.5">
                <button type="button" data-action="takeJoyride" data-args="${Utils.escapeHtml(String(vehicle.id))}" class="bg-slate-800 hover:bg-slate-700 p-3.5 rounded-xl border border-slate-700 text-left transition">
                    <div class="flex items-center gap-2 text-purple-400 font-bold text-sm mb-0.5"><i class="fas fa-route"></i> Joyride</div>
                    <div class="text-[11px] text-slate-400">+Happiness</div>
                </button>

                <button type="button" data-action="repairVehicle" data-args="${Utils.escapeHtml(String(vehicle.id))}, ${repairCost}"
                    ${canRepair ? '' : 'disabled'}
                    class="${canRepair ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white' : 'bg-slate-800 opacity-50 cursor-not-allowed border-slate-700 text-slate-500'} p-3.5 rounded-xl border text-left transition">
                    <div class="flex items-center gap-2 text-blue-400 font-bold text-sm mb-0.5"><i class="fas fa-wrench"></i> Repair</div>
                    <div class="text-[11px] text-slate-400">${vehicle.condition >= 100 ? '100% Condition' : Utils.formatMoney(repairCost)}</div>
                </button>

                <button type="button" data-action="openGiftVehicleModal" data-args="${Utils.escapeHtml(String(vehicle.id))}" class="bg-slate-800 hover:bg-slate-700 p-3.5 rounded-xl border border-slate-700 text-left transition">
                    <div class="flex items-center gap-2 text-amber-400 font-bold text-sm mb-0.5"><i class="fas fa-gift"></i> Gift Car</div>
                    <div class="text-[11px] text-slate-400">+Relationship</div>
                </button>

                <button type="button" data-action="confirmSellVehicle" data-args="${Utils.escapeHtml(String(vehicle.id))}" class="bg-red-900/30 hover:bg-red-900/50 p-3.5 rounded-xl border border-red-800/50 text-left transition">
                    <div class="flex items-center gap-2 text-red-400 font-bold text-sm mb-0.5"><i class="fas fa-dollar-sign"></i> Sell</div>
                    <div class="text-[11px] text-red-300">${Utils.formatMoney(vehicle.value)}</div>
                </button>
            </div>
        </div>
    `;
};

export const repairVehicle = (id, cost) => {
    const user = state.gameState.user;
    const vehicle = user.assets.find(a => matchesVehicle(a, id));

    if (vehicle && user.money >= cost) {
        user.money -= cost;
        vehicle.condition = 100;
        vehicle.value = Math.floor(vehicle.value * 1.05);

        addLog(`Repaired ${vehicle.name} for ${Utils.formatMoney(cost)}.`, 'neutral');
        saveGame();
        UI.updateHeader(user);
        renderVehicleManager(id);
    }
};

export const confirmSellVehicle = (id) => {
    const user = state.gameState?.user;
    const vehicle = (user?.assets || []).find(a => matchesVehicle(a, id));
    if (!vehicle) return;
    const salePrice = Number(vehicle.value) || 0;
    const loanPayoff = Math.max(0, Number(vehicle.loan?.remainingBalance) || 0);
    const netProceeds = salePrice - loanPayoff;
    const loanNote = loanPayoff > 0
        ? `<br><span class="text-xs text-slate-400">Auto loan payoff: -${Utils.formatMoney(loanPayoff)} · Net: <strong class="${netProceeds >= 0 ? 'text-green-400' : 'text-red-400'}">${Utils.formatMoney(netProceeds)}</strong></span>`
        : '';

    UI.showConfirm(
        'Sell Vehicle?',
        `Sell <strong>${Utils.escapeHtml(vehicleLabel(vehicle))}</strong> for <span class="text-green-400 font-bold">${Utils.formatMoney(salePrice)}</span>?${loanNote}`,
        'Confirm Sale',
        () => sellVehicle(id),
        'Cancel'
    );
};

export const sellVehicle = (id) => {
    const user = state.gameState?.user;
    if (!user) return;
    const index = (user.assets || []).findIndex(a => matchesVehicle(a, id));
    if (index === -1) return;

    const vehicle = user.assets[index];
    const salePrice = Number(vehicle.value) || 0;
    const loanPayoff = Math.max(0, Number(vehicle.loan?.remainingBalance) || 0);
    const netProceeds = salePrice - loanPayoff;

    if (netProceeds < 0 && (user.money || 0) < Math.abs(netProceeds)) {
        UI.showModal("Insufficient Funds", `You need ${Utils.formatMoney(Math.abs(netProceeds))} cash to pay off the remaining auto loan balance upon selling this vehicle.`);
        return;
    }

    user.money = (Number(user.money) || 0) + netProceeds;
    user.assets.splice(index, 1);

    const suffix = loanPayoff > 0 ? ` (paid off ${Utils.formatMoney(loanPayoff)} loan)` : '';
    addLog(`Sold ${vehicle.name} for ${Utils.formatMoney(salePrice)}${suffix}.`, 'good');
    saveGame();
    UI.updateHeader(user);
    renderAssets();
};

// --- JEWELRY ASSET MANAGER ---
const matchesJewelry = (asset, id) => asset?.category === 'jewelry' && id != null && String(asset.id) === String(id);

export const renderJewelryManager = (id) => {
    const user = state.gameState.user;
    const item = (user.assets || []).find(a => matchesJewelry(a, id));
    if (!item) {
        renderAssets();
        return;
    }

    const insureFee = Math.max(10, Math.floor(item.value * 0.005));

    UI.updateBottomNav('assets');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto overflow-y-auto pb-8">
            <div class="mb-3">
                <button type="button" data-action="renderAssets" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Assets
                </button>
            </div>

            <div class="text-center mb-4">
                <div class="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center border-4 border-slate-700 mx-auto mb-3 shadow-lg">
                    ${jewelryIcon(item)}
                </div>
                <h2 class="text-2xl font-bold text-white">${Utils.escapeHtml(item.name)}</h2>
                <div class="text-green-400 font-bold text-lg mt-0.5">${Utils.formatMoney(item.value)}</div>
                <p class="text-slate-400 text-xs capitalize mt-0.5">${Utils.escapeHtml(item.tier || 'Fine')} ${Utils.escapeHtml(item.type)} · Bought for ${Utils.formatMoney(item.purchasePrice)}</p>
            </div>

            <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3.5 space-y-3 text-xs">
                <div class="flex justify-between items-center">
                    <span class="text-slate-400">Annual Appreciation</span>
                    <span class="font-bold text-amber-400">+${((item.appreciationRate || 0) * 100).toFixed(1)}%/yr</span>
                </div>

                <!-- Inline Toggles -->
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-action="toggleWearJewelry" data-args="&apos;${Utils.escapeHtml(item.id)}&apos;" class="${item.wearing ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-slate-900 hover:bg-slate-700 border-slate-700 text-white'} border py-2 px-2.5 rounded-lg font-bold flex items-center justify-between transition">
                        <span><i class="fas fa-user-check mr-1"></i>Equipped</span>
                        <span>${item.wearing ? 'ON' : 'OFF'}</span>
                    </button>
                    <button type="button" data-action="toggleInsureJewelry" data-args="&apos;${Utils.escapeHtml(item.id)}&apos;" class="${item.insured ? 'bg-blue-600/20 border-blue-500 text-blue-300' : 'bg-slate-900 hover:bg-slate-700 border-slate-700 text-slate-300'} border py-2 px-2.5 rounded-lg font-bold flex items-center justify-between transition">
                        <span><i class="fas fa-shield-alt mr-1"></i>Insured</span>
                        <span>${item.insured ? 'ON' : Utils.formatMoney(insureFee)}</span>
                    </button>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
                <button type="button" data-action="openGiftJewelryModal" data-args="&apos;${Utils.escapeHtml(item.id)}&apos;" class="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white p-3.5 rounded-xl text-left transition">
                    <div class="flex items-center gap-2 text-pink-400 font-bold text-sm mb-0.5"><i class="fas fa-gift"></i> Gift</div>
                    <div class="text-[11px] text-slate-400">To family/partner</div>
                </button>

                <button type="button" data-action="confirmSellJewelry" data-args="&apos;${Utils.escapeHtml(item.id)}&apos;" class="bg-red-900/30 hover:bg-red-900/50 border border-red-800 text-red-300 p-3.5 rounded-xl text-left transition">
                    <div class="flex items-center gap-2 text-red-400 font-bold text-sm mb-0.5"><i class="fas fa-dollar-sign"></i> Sell</div>
                    <div class="text-[11px] text-red-300">${Utils.formatMoney(item.value)}</div>
                </button>
            </div>
        </div>
    `;
};

export const toggleWearJewelry = (id) => {
    const user = state.gameState.user;
    const item = (user.assets || []).find(a => matchesJewelry(a, id));
    if (!item) return;

    item.wearing = !item.wearing;
    if (item.wearing) {
        addLog(`You put on your ${item.name}.`, 'good');
    } else {
        addLog(`You stored your ${item.name} safely back in your vault.`, 'neutral');
    }
    saveGame();
    renderJewelryManager(id);
};

export const toggleInsureJewelry = (id) => {
    const user = state.gameState.user;
    const item = (user.assets || []).find(a => matchesJewelry(a, id));
    if (!item) return;

    item.insured = !item.insured;
    if (item.insured) {
        addLog(`Insured ${item.name} for an annual fee of ${Utils.formatMoney(Math.max(10, Math.floor(item.value * 0.005)))}.`, 'good');
    } else {
        addLog(`Cancelled insurance policy on ${item.name}.`, 'neutral');
    }
    saveGame();
    renderJewelryManager(id);
};

export const confirmSellJewelry = (id) => {
    const user = state.gameState?.user;
    const item = (user?.assets || []).find(a => matchesJewelry(a, id));
    if (!item) return;

    UI.showConfirm(
        'Sell Jewelry?',
        `Sell or pawn <strong>${Utils.escapeHtml(item.name)}</strong> for <span class="text-green-400 font-bold">${Utils.formatMoney(item.value)}</span>?`,
        'Confirm Sale',
        () => sellJewelry(id),
        'Cancel'
    );
};

export const sellJewelry = (id) => {
    const user = state.gameState.user;
    const index = (user.assets || []).findIndex(a => matchesJewelry(a, id));
    if (index === -1) return;

    const item = user.assets[index];
    user.money += item.value;
    user.assets.splice(index, 1);

    addLog(`Sold ${item.name} for ${Utils.formatMoney(item.value)}.`, 'good');
    saveGame();
    UI.updateHeader(user);
    renderAssets();
    UI.showModal("Item Sold", `You sold ${Utils.escapeHtml(item.name)} for ${Utils.formatMoney(item.value)}.`);
};

export const openGiftJewelryModal = (id) => {
    const user = state.gameState.user;
    const item = (user.assets || []).find(a => matchesJewelry(a, id));
    if (!item) return;

    const relationships = (user.relationships || []).filter(rel => !isDeadNPC(rel));
    if (relationships.length === 0) {
        UI.showModal("No Relationships", "You don't have any family or friends to gift this item to!");
        return;
    }

    const relHtml = relationships.map(rel => `
        <button type="button" data-action="confirmGiftJewelry" data-args="&apos;${Utils.escapeHtml(item.id)}&apos;, &apos;${Utils.escapeHtml(rel.id)}&apos;" class="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-pink-500 text-white font-bold p-3 rounded-xl mb-2 flex items-center justify-between transition">
            <div class="text-left">
                <div class="text-sm text-white font-bold">${Utils.escapeHtml(rel.name)}</div>
                <div class="text-xs text-slate-400 capitalize">${Utils.escapeHtml(rel.type)} · ${rel.status}%</div>
            </div>
            <i class="fas fa-gift text-pink-400"></i>
        </button>
    `).join('');

    UI.showCustomModal({
        title: `Gift ${Utils.escapeHtml(item.name)}`,
        content: `
            <div class="space-y-3 text-left">
                <p class="text-xs text-slate-400">Choose who will receive this item:</p>
                <div class="max-h-60 overflow-y-auto custom-scrollbar pr-1">${relHtml}</div>
            </div>
        `,
        showCloseBtn: true
    });
};

export const confirmGiftJewelry = (jewelryId, relationshipId) => {
    const user = state.gameState.user;
    const itemIndex = (user.assets || []).findIndex(a => matchesJewelry(a, jewelryId));
    const person = (user.relationships || []).find(r => String(r.id) === String(relationshipId));

    if (itemIndex === -1 || isDeadNPC(person)) return;

    const item = user.assets[itemIndex];
    user.assets.splice(itemIndex, 1);

    const statusBoost = Math.min(100 - (person.status || 0), 35, Math.max(15, Math.floor(Math.log10(Math.max(10, item.value)) * 8)));
    person.status = Math.min(100, (person.status || 0) + statusBoost);
    person.interactedThisYear = true;

    addLog(`You gifted a ${item.name} (${Utils.formatMoney(item.value)}) to ${person.name}! (+${statusBoost}% Status)`, 'good');
    saveGame();
    UI.closeAllModals();
    renderAssets();
    UI.showModal("Gift Received!", `${Utils.escapeHtml(person.name)} was thrilled to receive the ${Utils.escapeHtml(item.name)}! Your relationship improved by +${statusBoost}%.`);
};

export const setPrimaryVehicle = (id) => {
    const user = state.gameState.user;
    const target = user.assets?.find(a => matchesVehicle(a, id));
    if (!target) return;

    user.assets.forEach(a => {
        if (a.category === 'vehicle') {
            a.isPrimary = a === target;
        }
    });

    addLog(`Set ${vehicleLabel(target)} as your primary ride!`, 'good');

    saveGame();
    renderVehicleManager(id);
};

export const toggleInsureVehicle = (id) => {
    const user = state.gameState.user;
    const vehicle = (user.assets || []).find(a => matchesVehicle(a, id));
    if (!vehicle) return;

    vehicle.insured = !vehicle.insured;
    const fee = Math.max(20, Math.floor(vehicle.value * 0.008));

    if (vehicle.insured) {
        addLog(`Insured your ${vehicle.name} (${Utils.formatMoney(fee)}/year premium).`, 'good');
    } else {
        addLog(`Cancelled auto insurance policy for ${vehicle.name}.`, 'neutral');
    }

    saveGame();
    renderVehicleManager(id);
};

export const takeJoyride = (id) => {
    const user = state.gameState.user;
    const vehicle = (user.assets || []).find(a => matchesVehicle(a, id));
    if (!vehicle) return;

    if (vehicle.condition < 15) {
        UI.showModal("Engine Malfunction", "This car is in too terrible condition to drive! Repair it first.");
        return;
    }

    const roll = Math.random();

    if (roll < 0.60) {
        GameLogic.adjustStat(user, 'happiness', 8);
        addLog(`Took your ${vehicle.name} out for a scenic highway cruise. Loved every minute! (+8 Happiness)`, 'good');
        UI.showModal("Scenic Cruise", `You had a fantastic time cruising around in your ${Utils.escapeHtml(vehicleLabel(vehicle))}. People turned their heads! (+8 Happiness)`);
    } else if (roll < 0.85) {
        GameLogic.adjustStat(user, 'happiness', 4);
        addLog(`Took a quick drive around town in your ${vehicle.name}. (+4 Happiness)`, 'good');
        UI.showModal("Nice Drive", `Enjoyed a relaxing drive around the city in your ${Utils.escapeHtml(vehicleLabel(vehicle))}. (+4 Happiness)`);
    } else if (roll < 0.95) {
        const fine = Math.min(350, Math.floor(vehicle.value * 0.005) + 150);
        user.money = Math.max(0, user.money - fine);
        GameLogic.adjustStat(user, 'happiness', -5);
        addLog(`Pulled over while driving your ${vehicle.name}! Received a ${Utils.formatMoney(fine)} speeding ticket. (-5 Happiness)`, 'bad');
        UI.showModal("Speeding Ticket!", `A police officer caught you speeding in your ${Utils.escapeHtml(vehicleLabel(vehicle))}! Fined ${Utils.formatMoney(fine)}. (-5 Happiness)`);
    } else if (roll < 0.96) {
        const scratch = Math.floor(Math.random() * 8) + 5;
        vehicle.condition = Math.max(0, vehicle.condition - scratch);
        GameLogic.adjustStat(user, 'happiness', -10);
        if (vehicle.insured) {
            addLog(`Minor fender bender in your ${vehicle.name}! Insured policy covered all major repairs. (-${scratch}% condition, -10 Happiness)`, 'bad');
            UI.showModal("Fender Bender!", `You clipped a curb in your ${Utils.escapeHtml(vehicleLabel(vehicle))}. Fortunately, your auto insurance policy covered the repair process! (-10 Happiness)`);
        } else {
            addLog(`Scratched your ${vehicle.name} while parking! (-${scratch}% condition, -10 Happiness)`, 'bad');
            UI.showModal("Car Scratch!", `You accidentally scraped your ${Utils.escapeHtml(vehicleLabel(vehicle))} against a pillar. (-${scratch}% condition, -10 Happiness)`);
        }
    } else {
        const dmgPct = Math.floor(Math.random() * 26) + 15;
        vehicle.condition = Math.max(0, vehicle.condition - dmgPct);
        const rawHpLoss = Math.floor(Math.random() * 36) + 20;
        const curHp = typeof user.health === 'number' ? user.health : 100;
        user.health = Math.max(1, curHp - rawHpLoss);
        GameLogic.adjustStat(user, 'happiness', -25);

        if (user.health <= 5 && user.health > 0) {
            unlockAchievement('near_death_experience', user);
        }

        const insuredNote = vehicle.insured ? ' Insurance covered major structural repairs.' : '';
        addLog(`High-speed crash in your ${vehicle.name}! You barely survived.${insuredNote} (-${rawHpLoss} Health, -${dmgPct}% condition, -25 Happiness)`, 'bad');
        UI.showModal("Major Crash!", `You lost control of your ${Utils.escapeHtml(vehicleLabel(vehicle))} at high speed! Paramedics rushed to the scene.${insuredNote} (-${rawHpLoss} Health, -25 Happiness)`);
    }

    saveGame();
    UI.updateHeader(user);
    renderVehicleManager(id);
};

export const openGiftVehicleModal = (id) => {
    const user = state.gameState.user;
    const vehicle = (user.assets || []).find(a => matchesVehicle(a, id));
    if (!vehicle) return;

    const rels = (user.relationships || []).filter(r => r && !isDeadNPC(r));
    if (rels.length === 0) {
        UI.showModal("No Recipients", "You don't have any living family or friends to gift this vehicle to!");
        return;
    }

    const html = `
        <div class="space-y-3 text-left">
            <p class="text-xs text-slate-300">Choose who to gift your <strong class="text-white">${Utils.escapeHtml(vehicleLabel(vehicle))}</strong> to:</p>
            <div class="max-h-60 overflow-y-auto space-y-2 pr-1">
                ${rels.map(r => `
                    <button type="button" data-action="confirmGiftVehicle" data-args="${Utils.escapeHtml(String(vehicle.id))}, '${Utils.escapeHtml(String(r.id))}'" class="w-full flex items-center justify-between bg-slate-800 hover:bg-slate-700 p-3 rounded-xl border border-slate-700 text-left transition">
                        <div>
                            <div class="font-bold text-white text-sm">${Utils.escapeHtml(r.name)}</div>
                            <div class="text-xs text-slate-400 capitalize">${Utils.escapeHtml(r.type || r.relationship)} · Status: ${r.status}%</div>
                        </div>
                        <span class="bg-amber-600 text-white font-bold px-2.5 py-1 rounded-lg text-xs">Gift</span>
                    </button>
                `).join('')}
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: `Gift ${Utils.escapeHtml(vehicleLabel(vehicle))}`,
        content: html,
        showCloseBtn: true
    });
};

export const confirmGiftVehicle = (vehicleId, personId) => {
    const user = state.gameState?.user;
    if (!user) return;
    const index = (user.assets || []).findIndex(a => matchesVehicle(a, vehicleId));
    if (index === -1) return;

    const vehicle = user.assets[index];
    if (Math.max(0, Number(vehicle.loan?.remainingBalance) || 0) > 0) {
        UI.showModal("Active Auto Loan", "Pay off the auto loan before gifting this vehicle.");
        return;
    }
    const person = (user.relationships || []).find(r => String(r.id) === String(personId));
    if (!person || isDeadNPC(person)) {
        UI.showModal("Recipient Unavailable", "You cannot gift a vehicle to a deceased person.");
        return;
    }

    const boost = Math.floor(Math.random() * 16) + 25;
    person.status = Math.min(100, (person.status || 50) + boost);

    user.assets.splice(index, 1);

    addLog(`Gifted your ${vehicleLabel(vehicle)} to ${person.name}! (+${boost}% Relationship Status)`, 'good');
    saveGame();
    UI.closeAllModals();
    UI.showModal("Vehicle Gifted!", `You gave your ${Utils.escapeHtml(vehicleLabel(vehicle))} to ${Utils.escapeHtml(person.name)}! They were overwhelmed with gratitude (+${boost}% Relationship).`);
    renderAssets();
};
