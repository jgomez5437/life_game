import { propertyLabel } from '../../core/propertyCatalog.js';
import { propertyIcon } from '../../ui/propertyIcons.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { captureAnnualSnapshot } from '../../core/timeMachine.js';
import { addLog } from '../player/mainScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { renderAssets } from './assetsScreen.js';

const get = id => document.getElementById(id);

export const renderPropertyManager = (id) => {
    const user = state.gameState.user;
    const property = (user.assets || []).find(a => a.id === id);

    if (!property) {
        renderAssets();
        return;
    }

    if (property.condition === undefined) property.condition = 100;
    if (property.maxCondition === undefined) property.maxCondition = 100;

    const hasMortgage = property.mortgage && property.mortgage.remainingBalance > 0;
    const remainingBalance = hasMortgage ? property.mortgage.remainingBalance : 0;
    const monthlyPayment = hasMortgage ? property.mortgage.monthlyPayment : 0;
    const canPayOff = hasMortgage && user.money >= remainingBalance;

    const maintenanceCost = GameLogic.calculateMaintenanceCost(property);
    const canMaintain = user.money >= maintenanceCost && property.condition < property.maxCondition;
    const isRenovatedThisYear = property.renovatedThisYear || (user.age !== undefined && property.lastRenovationAge === user.age);
    const isPristine = property.condition >= 100 && property.maxCondition >= 100;
    const isManaged = GameLogic.isPropertyManaged(user, property);

    UI.updateBottomNav('assets');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto overflow-y-auto pb-6">
            <div class="mb-3">
                <button type="button" data-action="renderAssets" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Assets
                </button>
            </div>

            <div class="text-center mb-5">
                <div class="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center border-4 border-slate-700 mx-auto mb-3">
                    ${propertyIcon(property.type, property.clubId)}
                </div>
                <h2 class="text-2xl font-bold text-white">${Utils.escapeHtml(property.name)}</h2>
                <div class="text-green-400 font-bold text-lg mt-0.5">${Utils.formatMoney(property.value)}</div>
                <p class="text-slate-400 text-xs capitalize">${Utils.escapeHtml(property.type)}${property.city ? ` · ${Utils.escapeHtml(property.city)}` : ''}</p>
            </div>

            <!-- CONDITION & UPKEEP CARD -->
            <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3.5">
                <div class="flex justify-between text-xs mb-2">
                    <span class="text-slate-300 font-bold uppercase tracking-wider">Property Condition</span>
                    <span class="${property.condition < 40 ? 'text-red-400' : 'text-green-400'} font-bold">${property.condition}% <span class="text-slate-400 font-normal">/ ${property.maxCondition}% max</span></span>
                </div>
                <div class="w-full bg-slate-900 h-3 rounded-full overflow-hidden mb-2">
                    <div class="h-full ${property.condition < 40 ? 'bg-red-500' : property.condition < 75 ? 'bg-yellow-500' : 'bg-green-500'} transition-all duration-500" style="width: ${property.condition}%"></div>
                </div>
                <p class="text-[11px] text-slate-400 mb-3">
                    ${property.condition < 40 ? "Disrepair is hurting market value." : "Routine maintenance keeps condition up to max cap."}
                </p>

                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-action="doPropertyMaintenance" data-args="${Utils.escapeHtml(String(property.id))}"
                        ${canMaintain ? '' : 'disabled'}
                        class="${canMaintain ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'} py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition">
                        <span><i class="fas fa-wrench mr-1"></i>Maintain</span>
                        <span class="text-[10px] opacity-90">${Utils.formatMoney(maintenanceCost)}</span>
                    </button>

                    <button type="button" data-action="openPropertyRenovationModal" data-args="${Utils.escapeHtml(String(property.id))}"
                        class="bg-amber-600 hover:bg-amber-500 text-white py-2.5 px-3 rounded-xl font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition">
                        <span><i class="fas fa-hammer mr-1"></i>Renovations</span>
                        <span class="text-[10px] opacity-90">${isRenovatedThisYear ? 'Done This Year' : (isPristine ? '100% Pristine' : 'Boost Cap & Value')}</span>
                    </button>
                </div>
            </div>

            <!-- LANDLORD / RENTAL STATUS CARD -->
            <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3.5">
                <h3 class="font-bold text-white text-sm mb-2 flex items-center justify-between">
                    <span class="flex items-center gap-2">
                        <i class="fas fa-user-tie text-blue-400"></i> Rental Management
                    </span>
                    ${property.isRented && property.tenant ? `
                        <span class="bg-green-900/60 text-green-400 text-[10px] px-2 py-0.5 rounded-full font-bold border border-green-700/60">Occupied</span>
                    ` : `
                        <span class="bg-slate-700 text-slate-300 text-[10px] px-2 py-0.5 rounded-full font-bold">Vacant</span>
                    `}
                </h3>

                ${property.isRented && property.tenant ? `
                    ${isManaged ? `
                        <div class="bg-indigo-950/60 border border-indigo-800/70 rounded-xl p-2.5 mb-2.5 flex items-center justify-between">
                            <div class="flex items-center gap-2">
                                <div class="w-8 h-8 rounded-full overflow-hidden border border-indigo-400 bg-slate-800 shrink-0">
                                    ${renderAvatar(user.propertyManager)}
                                </div>
                                <div>
                                    <div class="text-[10px] uppercase font-bold text-indigo-300">Managed by ${Utils.escapeHtml(user.propertyManager.name)}</div>
                                    <div class="text-[11px] text-slate-300">10% Fee (${Utils.formatMoney(Math.round(property.tenant.monthlyRent * 0.10))}/mo)</div>
                                </div>
                            </div>
                            <div class="text-right text-xs text-green-400 font-bold">${Utils.formatMoney(Math.round(property.tenant.monthlyRent * 0.90))}/mo net</div>
                        </div>
                    ` : ''}
                    <div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex items-center gap-3">
                        <div class="w-12 h-12 rounded-full overflow-hidden border-2 border-blue-500/60 bg-slate-800 shrink-0">
                            ${renderAvatar(property.tenant)}
                        </div>
                        <div class="flex-1 min-w-0 space-y-0.5">
                            <div class="flex justify-between items-center gap-2">
                                <h4 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(property.tenant.name)}</h4>
                                <span class="font-bold ${property.tenant.quality === 'excellent' ? 'text-green-400' : property.tenant.quality === 'good' ? 'text-blue-400' : 'text-amber-400'} uppercase text-[10px] bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 shrink-0">${Utils.escapeHtml(property.tenant.quality)}</span>
                            </div>
                            <div class="text-xs text-blue-400 font-semibold">${Utils.escapeHtml(property.tenant.type)}</div>
                            <div class="flex justify-between items-center text-[11px] pt-1 border-t border-slate-800">
                                <span class="text-slate-400">Rent: <strong class="text-green-400">${Utils.formatMoney(property.tenant.monthlyRent)}/mo</strong></span>
                                <span class="text-slate-400">Lease: <strong class="text-slate-200">${property.tenant.leaseYears} yr${property.tenant.leaseYears === 1 ? '' : 's'}</strong></span>
                            </div>
                        </div>
                    </div>
                    <button type="button" data-action="confirmEvictTenant" data-args="${Utils.escapeHtml(String(property.id))}" class="w-full mt-2.5 bg-red-900/40 hover:bg-red-900/70 border border-red-800 text-red-200 font-bold py-2 rounded-xl text-xs transition">
                        Evict Tenant
                    </button>
                ` : `
                    <p class="text-xs text-slate-400 mb-3">Screen tenant applicants to earn passive monthly rental income.</p>
                    <button type="button" data-action="openTenantScreening" data-args="${Utils.escapeHtml(String(property.id))}" class="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition">
                        <i class="fas fa-bullhorn"></i> Screen & Lease Property
                    </button>
                `}
            </div>

            <!-- FINANCIAL STATUS -->
            <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3.5 space-y-2">
                <h3 class="font-bold text-white text-sm border-b border-slate-700 pb-2">Financial Status</h3>
                ${hasMortgage ? `
                    <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Mortgage Balance</span>
                        <span class="text-yellow-400 font-bold">${Utils.formatMoney(remainingBalance)}</span>
                    </div>
                    <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Monthly Payment</span>
                        <span class="text-red-400 font-bold">${Utils.formatMoney(monthlyPayment)}/mo</span>
                    </div>
                    <button type="button" data-action="payOffMortgage" data-args="${Utils.escapeHtml(String(property.id))}"
                        ${canPayOff ? '' : 'disabled'}
                        class="w-full mt-2 ${canPayOff ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'} py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-between transition">
                        <span><i class="fas fa-check-circle mr-1.5"></i>Pay Off Mortgage Early</span>
                        <span>${Utils.formatMoney(remainingBalance)}</span>
                    </button>
                ` : `
                    <div class="flex justify-between text-xs">
                        <span class="text-slate-400">Ownership</span>
                        <span class="text-green-400 font-bold">Paid Off (Free & Clear)</span>
                    </div>
                `}
            </div>

            <button type="button" data-action="openSellPropertyModal" data-args="${Utils.escapeHtml(String(property.id))}" class="bg-red-900/40 p-3.5 rounded-xl border border-red-800/50 flex items-center justify-between hover:bg-red-900/60 transition group">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-red-900/30 flex items-center justify-center text-red-400">
                        <i class="fas fa-dollar-sign"></i>
                    </div>
                    <div class="text-left">
                        <h3 class="font-bold text-white text-sm group-hover:text-red-300">Sell Property</h3>
                        <div class="text-xs text-red-300">${hasMortgage ? 'Net equity: ' + Utils.formatMoney(Math.max(0, property.value - remainingBalance)) : 'Est. value: ' + Utils.formatMoney(property.value)}</div>
                    </div>
                </div>
                <i class="fas fa-chevron-right text-red-400/60 text-xs"></i>
            </button>
        </div>
    `;
};

export const openPropertyRenovationModal = (id) => {
    const user = state.gameState?.user;
    const property = (user?.assets || []).find(a => a.id === id);
    if (!property) return;

    if (property.condition === undefined) property.condition = 100;
    if (property.maxCondition === undefined) property.maxCondition = 100;

    const renovationOptions = GameLogic.calculateRenovationOptions(property);
    const isRenovatedThisYear = property.renovatedThisYear || (user.age !== undefined && property.lastRenovationAge === user.age);
    const isPristine = property.condition >= 100 && property.maxCondition >= 100;

    const renovationHtml = renovationOptions.map(opt => {
        const canAffordRenov = user.money >= opt.cost;
        const canRenovate = canAffordRenov && !isRenovatedThisYear && !isPristine;

        let btnText = 'Renovate';
        if (isRenovatedThisYear) btnText = 'Done This Year';
        else if (isPristine) btnText = 'Pristine (100%)';
        else if (!canAffordRenov) btnText = "Can't Afford";

        return `
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex flex-col gap-2">
                <div class="flex justify-between items-start gap-2">
                    <div>
                        <h4 class="font-bold text-white text-sm">${opt.name}</h4>
                        <p class="text-xs text-slate-400 leading-snug">${opt.desc}</p>
                    </div>
                    <span class="text-green-400 font-bold text-sm shrink-0">${Utils.formatMoney(opt.cost)}</span>
                </div>
                <div class="flex items-center justify-between text-[11px] text-slate-300 pt-2 border-t border-slate-800 gap-2">
                    <div>
                        <span class="text-blue-400 font-bold">+${opt.condGain}% Cond</span> ·
                        <span class="text-purple-400 font-bold">+${opt.maxCondGain}% Cap</span> ·
                        <span class="text-green-400 font-bold">Up to +${opt.valueBoostRatio * 100}% Val</span>
                    </div>
                    <button type="button" data-action="doPropertyRenovation" data-args="${Utils.escapeHtml(String(property.id))}, '${Utils.escapeHtml(String(opt.id))}'"
                        ${canRenovate ? '' : 'disabled'}
                        class="${canRenovate ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed'} px-2.5 py-1.5 rounded-lg font-bold text-xs transition shrink-0">
                        ${btnText}
                    </button>
                </div>
            </div>
        `;
    }).join('');

    UI.showCustomModal({
        title: `Renovations - ${Utils.escapeHtml(propertyLabel(property))}`,
        content: `
            <div class="space-y-3 text-left">
                <p class="text-xs text-slate-400">Renovations raise your property's max condition cap and boost market value. Limited to once per year.</p>
                <div class="space-y-2">${renovationHtml}</div>
            </div>
        `,
        showCloseBtn: true
    });
};

export const doPropertyMaintenance = (id) => {
    const user = state.gameState.user;
    const result = GameLogic.performPropertyMaintenance(user, id);

    if (result.success) {
        addLog(`Performed routine maintenance on ${result.propertyName} for ${Utils.formatMoney(result.cost)}.`, 'good');
        saveGame();
        UI.updateHeader(user);
        renderPropertyManager(id);
        UI.showModal("Maintenance Completed", `Restored ${Utils.escapeHtml(result.propertyName)}'s condition to ${result.restoredCondition}% (Max cap: ${result.maxCondition}%).`);
    } else {
        UI.showModal("Maintenance Failed", result.reason);
    }
};

export const doPropertyRenovation = (id, optionId) => {
    const user = state.gameState.user;
    const result = GameLogic.renovateProperty(user, id, optionId);

    if (result.success) {
        addLog(`Renovated ${result.propertyName} (${result.optionName}) for ${Utils.formatMoney(result.cost)}. Value increased by ${Utils.formatMoney(result.valueIncrease)}!`, 'major');
        saveGame();
        UI.closeAllModals();
        UI.updateHeader(user);
        renderPropertyManager(id);
        UI.showModal("Renovation Complete!", `Your ${Utils.escapeHtml(result.propertyName)} underwent a ${Utils.escapeHtml(result.optionName)}! Condition is now ${result.newCondition}% (Max: ${result.newMaxCondition}%) and property value increased to ${Utils.formatMoney(result.newValue)}.`);
    } else {
        UI.showModal("Renovation Failed", result.reason);
    }
};

export const openBulkPropertyMaintenanceModal = () => {
    const user = state.gameState?.user;
    if (!user) return;

    const summary = GameLogic.getBulkPropertyMaintenanceSummary(user);
    if (summary.totalProperties === 0) {
        UI.showModal("No Properties", "You don't own any properties to repair or maintain.");
        return;
    }

    const { maintain, restore } = summary;
    if (maintain.count === 0 && restore.count === 0) {
        if (restore.skippedCooldownCount > 0) {
            UI.showModal(
                "Renovation Cooldown Active",
                "All of your properties are already maintained at their current max condition, and any remaining properties were already renovated this year."
            );
        } else {
            UI.showModal("All Properties Pristine", "All of your properties are already at 100% condition and 100% max capacity!");
        }
        return;
    }

    const maintainMap = new Map(maintain.items.map(item => [item.propertyId, item]));

    const breakdownHtml = restore.items.map(item => {
        const maintItem = maintainMap.get(item.propertyId);
        const condColor = item.condition < 40 ? 'text-red-400' : item.condition < 75 ? 'text-yellow-400' : 'text-green-400';
        const isCooldownMaint = item.actionType === 'maintenance' && item.optionName && item.optionName.includes('Cooldown');
        const restoreLabel = isCooldownMaint ? 'Max Maint' : '100% Restore';
        return `
            <div class="bg-slate-900 p-3 rounded-lg border border-slate-700/80 text-xs space-y-1">
                <div class="flex justify-between items-center gap-2">
                    <span class="font-bold text-white truncate">${Utils.escapeHtml(item.propertyName)}</span>
                    <span class="${condColor} font-bold shrink-0">${item.condition}% <span class="text-slate-400 font-normal">/ ${item.maxCondition}% max</span></span>
                </div>
                <div class="flex justify-between items-center text-[11px] text-slate-400">
                    <span>Maint: ${maintItem ? `<span class="text-blue-300 font-semibold">${Utils.formatMoney(maintItem.cost)}</span>` : 'At cap'}</span>
                    <span>${restoreLabel}: <span class="text-emerald-300 font-semibold">${Utils.formatMoney(item.cost)}</span> <span class="text-slate-500">(${Utils.escapeHtml(item.optionName)})</span></span>
                </div>
            </div>
        `;
    }).join('');

    const canConfirmMaintain = maintain.count > 0 && maintain.canAfford;
    const canConfirmRestore = restore.count > 0 && restore.canAfford;

    let maintainBtnTitle = `Routine Maintenance All (${maintain.count} ${maintain.count === 1 ? 'Property' : 'Properties'})`;
    let maintainBtnCost = Utils.formatMoney(maintain.totalCost);
    if (maintain.count === 0) {
        maintainBtnTitle = 'Routine Maintenance All — Already at Max Cap';
        maintainBtnCost = '$0';
    } else if (!maintain.canAfford) {
        maintainBtnTitle = 'Routine Maintenance All — Insufficient Funds';
    }

    let restoreBtnTitle = `Full Restore / Renovate All to 100% (${restore.count} ${restore.count === 1 ? 'Property' : 'Properties'})`;
    let restoreBtnCost = Utils.formatMoney(restore.totalCost);
    if (restore.count === 0) {
        restoreBtnTitle = 'Full Restore All — On Annual Cooldown';
        restoreBtnCost = '$0';
    } else if (!restore.canAfford) {
        restoreBtnTitle = 'Full Restore / Renovate All — Insufficient Funds';
    }

    const restoreBreakdownParts = [];
    if (restore.maintenanceCount > 0) restoreBreakdownParts.push(`${restore.maintenanceCount} routine maint`);
    if (restore.renovationCount > 0) restoreBreakdownParts.push(`${restore.renovationCount} renovation${restore.renovationCount === 1 ? '' : 's'}`);
    if (restore.totalValueIncrease > 0) restoreBreakdownParts.push(`Est. +${Utils.formatMoney(restore.totalValueIncrease)} value`);

    const cooldownNoticeHtml = restore.skippedCooldownCount > 0 ? `
        <div class="bg-amber-950/50 border border-amber-700/60 text-amber-200 text-[11px] px-3 py-2 rounded-lg flex items-start gap-2">
            <i class="fas fa-info-circle mt-0.5 text-amber-400"></i>
            <span>${restore.skippedCooldownCount} ${restore.skippedCooldownCount === 1 ? 'property was' : 'properties were'} already renovated this year and cannot be renovated again until next year.</span>
        </div>
    ` : '';

    const modalHtml = `
        <div class="space-y-4">
            <div class="bg-slate-900 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between text-xs">
                <span class="text-slate-400 font-bold uppercase">Your Available Cash</span>
                <span class="text-green-400 font-extrabold text-base">${Utils.formatMoney(summary.userMoney)}</span>
            </div>

            <div class="space-y-2 max-h-48 overflow-y-auto pr-1">
                ${breakdownHtml}
            </div>

            ${cooldownNoticeHtml}

            <div class="space-y-2.5 pt-1">
                <button data-action="confirmBulkPropertyMaintenance" data-args="'maintain'"
                    ${canConfirmMaintain ? '' : 'disabled'}
                    class="w-full ${canConfirmMaintain ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'} p-3 rounded-xl text-left transition">
                    <div class="flex items-center justify-between gap-2 text-xs font-bold">
                        <span class="flex items-center gap-2"><i class="fas fa-wrench"></i> ${maintainBtnTitle}</span>
                        <span class="shrink-0">${maintainBtnCost}</span>
                    </div>
                    <div class="text-[11px] ${canConfirmMaintain ? 'text-blue-100' : 'text-slate-500'} mt-1">
                        Restores each property's condition up to its current max condition cap.
                    </div>
                </button>

                <button data-action="confirmBulkPropertyMaintenance" data-args="'restore'"
                    ${canConfirmRestore ? '' : 'disabled'}
                    class="w-full ${canConfirmRestore ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'} p-3 rounded-xl text-left transition">
                    <div class="flex items-center justify-between gap-2 text-xs font-bold">
                        <span class="flex items-center gap-2"><i class="fas fa-hammer"></i> ${restoreBtnTitle}</span>
                        <span class="shrink-0">${restoreBtnCost}</span>
                    </div>
                    <div class="text-[11px] ${canConfirmRestore ? 'text-emerald-100' : 'text-slate-500'} mt-1">
                        ${restoreBreakdownParts.length > 0 ? restoreBreakdownParts.join(' • ') : 'Restores eligible properties to 100% condition & 100% max cap.'}
                    </div>
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: 'Repair & Maintain All Properties',
        content: modalHtml,
        showCloseBtn: true
    });
};

export const confirmBulkPropertyMaintenance = (mode = 'maintain') => {
    const user = state.gameState?.user;
    if (!user) return;

    const result = GameLogic.performBulkPropertyMaintenance(user, mode);
    if (!result.success) {
        UI.showModal("Bulk Repair Failed", result.reason);
        return;
    }

    UI.hideModal();

    if (mode === 'restore') {
        const valueNote = result.totalValueIncrease > 0
            ? ` Property values increased by ${Utils.formatMoney(result.totalValueIncrease)}!`
            : '';
        addLog(
            `Restored ${result.updatedCount} ${result.updatedCount === 1 ? 'property' : 'properties'} (${result.maintainedCount} maintained, ${result.renovatedCount} renovated) for ${Utils.formatMoney(result.totalCost)}.${valueNote}`,
            result.renovatedCount > 0 ? 'major' : 'good'
        );
    } else {
        addLog(
            `Performed routine maintenance on ${result.maintainedCount} ${result.maintainedCount === 1 ? 'property' : 'properties'} for ${Utils.formatMoney(result.totalCost)}.`,
            'good'
        );
    }

    captureAnnualSnapshot(state.gameState);
    saveGame();
    UI.updateHeader(state.gameState?.user || user);
    renderAssets();

    const valueDetail = result.totalValueIncrease > 0
        ? ` Total property value increased by ${Utils.formatMoney(result.totalValueIncrease)}.`
        : '';
    const title = mode === 'restore' ? 'Properties Restored!' : 'Maintenance Completed!';
    const summaryText = mode === 'restore'
        ? `Successfully updated ${result.updatedCount} ${result.updatedCount === 1 ? 'property' : 'properties'} (${result.maintainedCount} routine maintenance, ${result.renovatedCount} renovations) for ${Utils.formatMoney(result.totalCost)}.${valueDetail}`
        : `Completed routine maintenance on ${result.maintainedCount} ${result.maintainedCount === 1 ? 'property' : 'properties'} for ${Utils.formatMoney(result.totalCost)}.`;

    UI.showModal(title, summaryText);
};

export const payOffMortgage = (id) => {
    const user = state.gameState.user;
    const property = (user.assets || []).find(a => a.id === id);

    if (!property || !property.mortgage) return;

    const cost = property.mortgage.remainingBalance;
    if (user.money >= cost) {
        user.money -= cost;
        property.mortgage = null;

        addLog(`Paid off remaining mortgage of ${Utils.formatMoney(cost)} on ${propertyLabel(property)}!`, 'good');
        saveGame();
        UI.updateHeader(user);
        renderPropertyManager(id);
        UI.showModal("Mortgage Paid Off!", `You now own ${Utils.escapeHtml(propertyLabel(property))} free and clear!`);
    }
};

export const openSellPropertyModal = (id) => {
    const user = state.gameState.user;
    const property = (user.assets || []).find(a => a.id === id);
    if (!property) return;

    const alreadyListed = Boolean(property.listedThisYear);
    const saleTiers = GameLogic.calculatePropertySaleTiers(property);

    const tiersHtml = saleTiers.map(tier => `
        <button data-action="submitPropertyListing" data-args="${Utils.escapeHtml(String(property.id))}, '${Utils.escapeHtml(String(tier.id))}'" ${alreadyListed ? 'disabled' : ''}
            class="w-full ${alreadyListed ? 'bg-slate-800/50 border-slate-700/60 opacity-50 cursor-not-allowed' : 'bg-slate-800 hover:bg-slate-700 border-slate-700 group'} border p-3.5 rounded-xl flex items-center justify-between text-left transition">
            <div>
                <h4 class="font-bold text-white text-sm ${alreadyListed ? '' : 'group-hover:text-green-300'} transition">${tier.name}</h4>
                <p class="text-xs text-slate-400">${tier.desc}</p>
            </div>
            <div class="text-right shrink-0">
                <span class="font-bold text-green-400 text-base">${Utils.formatMoney(tier.price)}</span>
            </div>
        </button>
    `).join('');

    const modalHtml = `
        <div class="space-y-4 text-left">
            <div class="bg-slate-900 p-4 rounded-xl border border-slate-700 text-center">
                <div class="text-xs text-slate-400 font-bold uppercase">Estimated Market Value</div>
                <div class="text-2xl font-bold text-green-400 mt-1">${Utils.formatMoney(property.value)}</div>
                <div class="text-xs text-slate-400 mt-1">${Utils.escapeHtml(propertyLabel(property))}</div>
            </div>

            ${alreadyListed ? `
                <div class="bg-amber-950/50 border border-amber-600/50 rounded-xl p-3 text-xs text-amber-200 text-center font-semibold">
                    <i class="fas fa-clock text-amber-400 mr-1"></i> Already listed this year. Age up to relist next year.
                </div>
            ` : '<p class="text-xs text-slate-300 text-center">Select a listing strategy to solicit buyer offers (1 attempt/year):</p>'}

            <div class="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                ${tiersHtml}
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: `Sell Property - ${Utils.escapeHtml(propertyLabel(property))}`,
        content: modalHtml,
        showCloseBtn: true
    });
};

export const submitPropertyListing = (propertyId, tierId) => {
    const user = state.gameState.user;
    const property = (user.assets || []).find(a => a.id === propertyId);
    if (!property) return;

    if (property.listedThisYear) {
        UI.showModal("Annual Listing Limit", `You have already listed ${Utils.escapeHtml(propertyLabel(property))} this year. Wait until next year to try another asking price.`);
        return;
    }

    const result = GameLogic.generatePropertyBuyerOffer(property, tierId, { enforceAnnualLimit: true, markListed: true, user });

    if (result.hasOffer) {
        saveGame();
        const buyer = result.buyer;
        const modalHtml = `
            <div class="space-y-4">
                <div class="bg-green-900/30 p-4 rounded-xl border border-green-700/50 text-center shadow-lg">
                    <div class="w-16 h-16 rounded-full overflow-hidden border-2 border-green-400 bg-slate-800 mx-auto mb-2 shadow-md">
                        ${renderAvatar(buyer)}
                    </div>
                    <h3 class="text-white font-bold text-lg">Offer Received!</h3>
                    <p class="text-slate-300 text-sm mt-1">
                        <span class="font-bold text-white">${Utils.escapeHtml(buyer.name)}</span> submitted an offer to purchase <span class="font-bold text-white">${Utils.escapeHtml(propertyLabel(property))}</span>.
                    </p>
                    <div class="mt-3 bg-slate-900 p-3 rounded-lg border border-slate-700 space-y-1.5 text-xs text-left">
                        <div class="flex justify-between">
                            <span class="text-slate-400">Buyer Offer:</span>
                            <span class="font-bold text-green-400 text-sm">${Utils.formatMoney(result.offerAmount)}</span>
                        </div>
                        ${result.remainingMortgage > 0 ? `
                            <div class="flex justify-between">
                                <span class="text-slate-400">Mortgage Payoff:</span>
                                <span class="font-bold text-yellow-400">-${Utils.formatMoney(result.remainingMortgage)}</span>
                            </div>
                        ` : ''}
                        ${result.capitalGainsTax > 0 ? `
                            <div class="flex justify-between">
                                <span class="text-slate-400">Capital gains tax</span>
                                <span class="font-bold text-yellow-400">-${Utils.formatMoney(result.capitalGainsTax)}</span>
                            </div>
                        ` : ''}
                        <div class="flex justify-between border-t border-slate-800 pt-1.5 text-sm">
                            <span class="text-white font-bold">${result.netProceeds < 0 ? 'Cash due at sale' : 'Net cash proceeds'}</span>
                            <span class="font-bold ${result.netProceeds < 0 ? 'text-red-400' : 'text-green-300'}">${Utils.formatMoney(Math.abs(result.netProceeds))}</span>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                    <button type="button" data-action="acceptBuyerOffer" data-args="${Utils.escapeHtml(String(property.id))}" class="bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl text-xs transition">
                        Accept Offer
                    </button>
                    <button type="button" data-action="rejectBuyerOffer" data-args="${Utils.escapeHtml(String(property.id))}" class="bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-3 rounded-xl text-xs transition">
                        Reject Offer
                    </button>
                </div>
            </div>
        `;

        const offerTitle = `Buyer Offer - ${Utils.escapeHtml(propertyLabel(property))}`;
        if (UI.isModalOpen()) {
            UI.replaceModalContent(offerTitle, modalHtml, { showCloseBtn: true });
        } else {
            UI.showCustomModal({
                title: offerTitle,
                content: modalHtml,
                showCloseBtn: true
            });
        }
    } else {
        addLog(`Listed ${propertyLabel(property)} at ${result.tierName} (${Utils.formatMoney(result.listPrice)}), but no buyers submitted an offer.`, 'neutral');
        saveGame();
        UI.closeAllModals();
        UI.showModal("No Offers Received", `No buyers submitted an offer for ${Utils.escapeHtml(propertyLabel(property))} at this price point. You can list it again next year.`);
    }
};

export const acceptBuyerOffer = (propertyId) => {
    const user = state.gameState.user;
    const result = GameLogic.completePropertySale(user, propertyId);

    if (result.success) {
        const pending = state.gameState.pendingTenantEvents;
        if (Array.isArray(pending)) {
            state.gameState.pendingTenantEvents = pending.filter(event => event.propertyId !== propertyId);
        }
        const buyerName = result.buyerName || "the buyer";
        const taxNote = result.capitalGainsTax > 0 ? ` (${Utils.formatMoney(result.capitalGainsTax)} capital gains tax)` : '';
        if (result.remainingMortgage > 0) {
            addLog(`Sold ${result.propertyName} to ${buyerName} for ${Utils.formatMoney(result.offerAmount)}, paying off ${Utils.formatMoney(result.remainingMortgage)} mortgage${taxNote}. Net proceeds: ${Utils.formatMoney(result.netProceeds)}.`, 'good');
        } else {
            addLog(`Sold ${result.propertyName} to ${buyerName} for ${Utils.formatMoney(result.offerAmount)}${taxNote}. Net proceeds: ${Utils.formatMoney(result.netProceeds)}.`, 'good');
        }

        saveGame();
        UI.closeAllModals();
        UI.updateHeader(user);
        renderAssets();
        UI.showModal("Property Sold!", `Congratulations! You sold ${Utils.escapeHtml(result.propertyName)} to ${Utils.escapeHtml(buyerName)} for ${Utils.formatMoney(result.offerAmount)}${taxNote}. Net proceeds: ${Utils.formatMoney(result.netProceeds)}.`);
    } else {
        UI.showModal("Sale Error", result.reason);
    }
};

export const rejectBuyerOffer = (propertyId) => {
    const user = state.gameState.user;
    const property = (user?.assets || []).find(a => a.id === propertyId);
    if (property) {
        delete property.activeOffer;
        saveGame();
    }
    UI.closeAllModals();
};


// --- PROPERTY MANAGER UI HANDLERS ---
let _candidateManager = null;

export const openHirePropertyManagerModal = () => {
    const user = state.gameState?.user;
    if (!user) return;
    const rented = (user.assets || []).filter(a => a.category === 'property' && a.isRented && a.tenant);
    if (rented.length === 0) {
        UI.showModal(
            "No Rented Properties",
            "You need at least one rented property before hiring a property manager. Buy a property and list it for rent first!"
        );
        return;
    }

    _candidateManager = GameLogic.generatePropertyManagerCandidate();
    const summary = GameLogic.getPropertyManagerSummary(user);

    const modalHtml = `
        <div class="space-y-4">
            <div class="bg-indigo-950/60 p-4 rounded-xl border border-indigo-700/60 text-center shadow-lg">
                <div class="w-20 h-20 rounded-full overflow-hidden border-2 border-indigo-400 bg-slate-800 mx-auto mb-2 shadow-md">
                    ${renderAvatar(_candidateManager)}
                </div>
                <h3 class="text-white font-bold text-lg">${Utils.escapeHtml(_candidateManager.name)}</h3>
                <p class="text-indigo-300 text-xs font-semibold">${Utils.escapeHtml(_candidateManager.title)}</p>
                <div class="mt-2 inline-block bg-indigo-900/80 text-indigo-200 text-xs font-bold px-3 py-1 rounded-full border border-indigo-600/70">
                    Fee: 10% of Collected Rent
                </div>
            </div>

            <div class="bg-slate-900 p-3.5 rounded-xl border border-slate-700/80 text-xs space-y-2 text-slate-300">
                <div class="font-bold text-white text-sm mb-1">What your manager handles:</div>
                <div class="flex items-start gap-2">
                    <i class="fas fa-check text-green-400 mt-0.5"></i>
                    <span><strong>Manages only rented properties</strong> (never your personal home or vacant units).</span>
                </div>
                <div class="flex items-start gap-2">
                    <i class="fas fa-check text-green-400 mt-0.5"></i>
                    <span><strong>Collects rent</strong> and resolves late payments quietly.</span>
                </div>
                <div class="flex items-start gap-2">
                    <i class="fas fa-check text-green-400 mt-0.5"></i>
                    <span><strong>Takes care of lease renewals</strong> and finds replacement tenants automatically.</span>
                </div>
                <div class="flex items-start gap-2">
                    <i class="fas fa-check text-green-400 mt-0.5"></i>
                    <span><strong>Contacts you for repairs</strong> so you can approve or decline each request.</span>
                </div>
            </div>

            <div class="bg-slate-800 p-3 rounded-xl border border-slate-700 text-xs space-y-1.5">
                <div class="text-slate-400 font-bold uppercase text-[10px]">Rental Portfolio Preview</div>
                <div class="flex justify-between text-slate-300">
                    <span>Active Rentals:</span>
                    <span class="font-bold text-white">${summary.managedCount} properties</span>
                </div>
                <div class="flex justify-between text-slate-300">
                    <span>Gross Monthly Rent:</span>
                    <span class="font-bold text-green-400">${Utils.formatMoney(summary.grossMonthly)}/mo</span>
                </div>
                <div class="flex justify-between text-slate-300">
                    <span>10% Management Fee:</span>
                    <span class="font-bold text-amber-400">-${Utils.formatMoney(summary.feeMonthly)}/mo</span>
                </div>
                <div class="flex justify-between text-white font-bold pt-1 border-t border-slate-700 text-sm">
                    <span>Net to You:</span>
                    <span class="text-green-400">${Utils.formatMoney(summary.netMonthly)}/mo</span>
                </div>
            </div>

            <div class="pt-1">
                <button type="button" data-action="confirmHirePropertyManager" class="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-lg shadow-indigo-900/40">
                    <i class="fas fa-handshake"></i> Hire ${Utils.escapeHtml(_candidateManager.name)} (10% Fee)
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "Hire a Property Manager",
        content: modalHtml,
        showCloseBtn: true
    });
};

export const confirmHirePropertyManager = () => {
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.hirePropertyManager(user, _candidateManager);
    if (!res.success) {
        UI.showModal("Hiring Failed", res.reason);
        return;
    }
    // Drop any pending legacy tenant events for managed properties
    if (state.gameState && Array.isArray(state.gameState.pendingTenantEvents)) {
        state.gameState.pendingTenantEvents = state.gameState.pendingTenantEvents.filter(e => {
            if (e.eventType === 'manager_report') return true;
            const prop = (user.assets || []).find(a => a.id === e.propertyId);
            return !GameLogic.isPropertyManaged(user, prop);
        });
    }
    addLog(`Hired ${res.manager.name} as your Property Manager (10% fee).`, 'good');
    captureAnnualSnapshot(state.gameState);
    saveGame();
    UI.hideModal();
    UI.updateHeader(user);
    renderAssets();
    UI.showModal(
        "Property Manager Hired!",
        `You have hired ${Utils.escapeHtml(res.manager.name)}! They will collect rent (taking a 10% fee), manage lease renewals, and contact you when repairs are needed.`
    );
};

export const openFirePropertyManagerConfirm = () => {
    const user = state.gameState?.user;
    if (!user || !user.propertyManager) return;
    const name = user.propertyManager.name;

    UI.showConfirm(
        "Fire Property Manager?",
        `Are you sure you want to fire ${Utils.escapeHtml(name)}? You will have to collect rent, handle tenant lease renewals, and screen new applicants yourself.`,
        "Fire Manager",
        () => {
            const res = GameLogic.firePropertyManager(user);
            if (res.success) {
                addLog(`Fired property manager ${name}. You are now managing your rentals yourself.`, 'neutral');
                captureAnnualSnapshot(state.gameState);
                saveGame();
                UI.updateHeader(user);
                renderAssets();
                UI.showModal("Manager Fired", `You have let ${Utils.escapeHtml(name)} go. You are now responsible for managing all your properties.`);
            }
        },
        "Keep Manager"
    );
};
