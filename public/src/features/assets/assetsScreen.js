import { pendingCreatorEvent, socialAge, socialSummary } from '../../core/logic/socialMediaLogic.js';
import { jewelryIcon } from '../../ui/jewelryIcons.js';
import { propertyIcon } from '../../ui/propertyIcons.js';
import { ownedVehicleIcon, paintLabel } from './vehicleAppearance.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { renderDeathScreen } from '../player/mainScreen.js';
import { processNextFuneral, processNextTeacherReplacement } from '../relationships/funeralScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
export * from './assetsPropertySalesModals.js';
export * from './assetsLandlordModals.js';
export * from './assetsVehicleJewelryModals.js';

const get = id => document.getElementById(id);

let _assetFilter = 'all'; // 'all' | 'property' | 'vehicle' | 'jewelry'

export function setAssetFilter(filter) {
    _assetFilter = ['all', 'property', 'vehicle', 'jewelry'].includes(filter) ? filter : 'all';
    renderAssets();
}

// --- HELPER: Generates the HTML for the list of properties ---
function getPropertyListHtml(assets) {
    const user = state.gameState?.user;
    const properties = assets.filter(a => a.category === 'property');

    if (properties.length === 0) {
        return `<div class="bg-slate-800 p-4 rounded-xl border border-slate-700 text-slate-400 italic text-xs text-center">You don't own any real estate yet.</div>`;
    }

    const isManagerHired = GameLogic.isPropertyManagerHired(user);

    return properties.map(p => {
        const isRented = p.isRented && p.tenant;
        const monthlyRent = p.tenant?.monthlyRent || p.tenant?.rent || 0;
        const tenantBadge = isRented
            ? `<span class="bg-green-900/60 text-green-300 border border-green-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold"><i class="fas fa-user-check text-[8px] mr-0.5"></i> Rented (${Utils.formatMoney(monthlyRent)}/mo)</span>`
            : `<span class="bg-slate-700 text-slate-300 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Vacant</span>`;

        const managedBadge = isRented && isManagerHired
            ? `<span class="bg-indigo-900/60 text-indigo-300 border border-indigo-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold"><i class="fas fa-user-tie text-[8px] mr-0.5"></i> Managed</span>`
            : '';

        const hasMortgage = p.mortgage && Number(p.mortgage.remainingBalance) > 0;
        const mortgageBadge = hasMortgage
            ? `<span class="bg-amber-900/60 text-amber-300 border border-amber-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold"><i class="fas fa-landmark text-[8px] mr-0.5"></i> Mortgage (${Utils.formatMoney(Math.round(p.mortgage.monthlyPayment || 0))}/mo)</span>`
            : `<span class="bg-blue-900/40 text-blue-300 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Paid Off</span>`;

        const cond = p.condition ?? 100;
        const condColor = cond < 40 ? 'text-red-400' : cond < 75 ? 'text-amber-400' : 'text-emerald-400';

        return `
            <button type="button" data-action="renderPropertyManager" data-args="&apos;${p.id}&apos;" class="w-full text-left cursor-pointer hover:bg-slate-700 transition bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between gap-2 mb-2.5 group">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center border border-slate-600 group-hover:border-slate-500 shrink-0">
                        ${propertyIcon(p.type, p.clubId)}
                    </div>
                    <div class="min-w-0 flex-1">
                        <h4 class="font-bold text-white text-sm group-hover:text-green-300 transition truncate">${Utils.escapeHtml(p.name)}</h4>
                        <div class="text-xs text-slate-400 flex items-center gap-1.5 mt-1 flex-wrap">
                            ${p.city ? `<span>${Utils.escapeHtml(p.city)}</span>` : ''}
                            ${tenantBadge}
                            ${managedBadge}
                            ${mortgageBadge}
                        </div>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <div class="text-green-400 font-bold text-sm">${Utils.formatMoney(p.value)}</div>
                    <div class="text-[10px] ${condColor} font-semibold mt-0.5">${cond}% Cond</div>
                </div>
            </button>
        `;
    }).join('');
}

// --- HELPER: Generates the HTML for the list of vehicles ---
function getVehicleListHtml(assets) {
    const vehicles = assets.filter(a => a.category === 'vehicle');

    if (vehicles.length === 0) {
        return `<div class="bg-slate-800 p-4 rounded-xl border border-slate-700 text-slate-400 italic text-xs text-center">You don't own any vehicles.</div>`;
    }

    return vehicles.map(v => {
        const condColor = v.condition > 70 ? 'text-green-400' : v.condition > 40 ? 'text-yellow-400' : 'text-red-400';
        const primaryBadge = v.isPrimary ? `<span class="bg-blue-900/60 text-blue-300 border border-blue-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Primary</span>` : '';
        const insuredBadge = v.insured ? `<span class="bg-emerald-900/60 text-emerald-300 border border-emerald-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Insured</span>` : '';
        const loanBadge = v.loan && Number(v.loan.remainingBalance) > 0
            ? `<span class="bg-amber-900/60 text-amber-300 border border-amber-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Financed</span>`
            : '';

        return `
            <button type="button" data-action="renderVehicleManager" data-args="&apos;${v.id}&apos;" class="w-full text-left cursor-pointer hover:bg-slate-700 transition bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between gap-2 mb-2.5 group">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center border border-slate-600 group-hover:border-slate-500 shrink-0">
                        ${ownedVehicleIcon(v)}
                    </div>
                    <div class="min-w-0 flex-1">
                        <h4 class="font-bold text-white text-sm group-hover:text-blue-300 transition truncate">${Utils.escapeHtml(v.name)}</h4>
                        <div class="text-xs text-slate-400 flex items-center gap-1.5 mt-1 flex-wrap">
                            <span>${paintLabel(v)}</span>
                            <span>Cond: <strong class="${condColor}">${v.condition}%</strong></span>
                            ${primaryBadge}
                            ${insuredBadge}
                            ${loanBadge}
                        </div>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <div class="text-green-400 font-bold text-sm">${Utils.formatMoney(v.value)}</div>
                    <i class="fas fa-chevron-right text-slate-500 text-xs mt-0.5"></i>
                </div>
            </button>
        `;
    }).join('');
}

// --- HELPER: Generates the HTML for the list of jewelry ---
function getJewelryListHtml(assets) {
    const jewelry = assets.filter(a => a.category === 'jewelry');

    if (jewelry.length === 0) {
        return `<div class="bg-slate-800 p-4 rounded-xl border border-slate-700 text-slate-400 italic text-xs text-center">You don't own any jewelry or luxury items.</div>`;
    }

    return jewelry.map(j => {
        const wearingBadge = j.wearing ? `<span class="bg-emerald-900/60 text-emerald-300 border border-emerald-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Equipped</span>` : '';
        const insuredBadge = j.insured ? `<span class="bg-blue-900/60 text-blue-300 border border-blue-700 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold">Insured</span>` : '';

        return `
            <button type="button" data-action="renderJewelryManager" data-args="&apos;${Utils.escapeHtml(j.id)}&apos;" class="w-full text-left cursor-pointer hover:bg-slate-700 transition bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between gap-2 mb-2.5 group">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center border border-slate-600 group-hover:border-slate-500 shrink-0">
                        ${jewelryIcon(j)}
                    </div>
                    <div class="min-w-0 flex-1">
                        <h4 class="font-bold text-white text-sm group-hover:text-amber-300 transition truncate">${Utils.escapeHtml(j.name)}</h4>
                        <div class="text-xs text-slate-400 capitalize flex items-center gap-1.5 mt-1 flex-wrap">
                            <span class="text-amber-400 font-bold">${Utils.escapeHtml(j.type)}</span>
                            ${wearingBadge}
                            ${insuredBadge}
                        </div>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <div class="text-green-400 font-bold text-sm">${Utils.formatMoney(j.value)}</div>
                    <i class="fas fa-chevron-right text-slate-500 text-xs mt-0.5"></i>
                </div>
            </button>
        `;
    }).join('');
}

// --- MAIN FUNCTION ---
export function renderAssets() {
    const user = state.gameState?.user;
    if (!user) return;

    if (user.lifeStatus === 'Deceased') {
        renderDeathScreen(user, user.deathCause || 'natural causes');
        return;
    }

    if (state.gameState?.pendingFunerals && state.gameState.pendingFunerals.length > 0) {
        processNextFuneral();
        return;
    }

    if (state.gameState?.pendingTeacherReplacements && state.gameState.pendingTeacherReplacements.length > 0) {
        processNextTeacherReplacement();
        return;
    }

    const monthlyOutflow = GameLogic.calculateUserMonthlyOutflow(user);
    user.monthlyOutflow = monthlyOutflow;

    const assets = user.assets || [];
    const properties = assets.filter(a => a.category === 'property');
    const vehicles = assets.filter(a => a.category === 'vehicle');
    const jewelry = assets.filter(a => a.category === 'jewelry');

    const totalAssetValue = assets.reduce((sum, a) => sum + (Number(a.value) || 0), 0);
    const totalDebt = (Number(user.studentLoans || user.studentLoan || 0)) + assets.reduce((sum, a) => {
        return sum + (Number(a.mortgage?.remainingBalance) || 0) + (Number(a.loan?.remainingBalance) || 0);
    }, 0);
    const netEquity = totalAssetValue - totalDebt;

    const vehicleHtml = getVehicleListHtml(assets);
    const propertyHtml = getPropertyListHtml(assets);
    const jewelryHtml = getJewelryListHtml(assets);

    const hasRealEstate = properties.length > 0;
    let propertyManagerCardHtml = '';
    if (hasRealEstate) {
        if (GameLogic.isPropertyManagerHired(user)) {
            const pm = user.propertyManager;
            const pmSummary = GameLogic.getPropertyManagerSummary(user);
            propertyManagerCardHtml = `
                <div class="bg-slate-800/90 border border-indigo-700/60 p-3 rounded-xl mb-3 flex items-center justify-between gap-2.5 shadow-sm">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1">
                        <div class="w-10 h-10 rounded-full overflow-hidden border border-indigo-400 bg-slate-900 shrink-0">
                            ${renderAvatar(pm)}
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-1.5">
                                <span class="font-bold text-white text-xs truncate">${Utils.escapeHtml(pm.name)}</span>
                                <span class="bg-indigo-900/70 text-indigo-300 border border-indigo-700/60 text-[9px] uppercase px-1.5 py-0.5 rounded font-bold shrink-0">Manager</span>
                            </div>
                            <div class="text-[11px] text-slate-400 truncate">
                                ${pmSummary.managedCount} Rental${pmSummary.managedCount === 1 ? '' : 's'} · <span class="text-green-400 font-semibold">${Utils.formatMoney(pmSummary.netMonthly)}/mo net</span>
                            </div>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        ${pm.lastReport ? `
                            <button type="button" data-action="viewLastManagerReport" class="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1.5 px-2.5 rounded-lg text-[11px] transition flex items-center gap-1">
                                <i class="fas fa-file-invoice-dollar"></i> Report
                            </button>
                        ` : ''}
                        <button type="button" data-action="openFirePropertyManagerConfirm" class="bg-slate-900 hover:bg-red-950/60 text-slate-300 hover:text-red-300 hover:border-red-800/80 font-bold py-1.5 px-2.5 rounded-lg text-[11px] transition border border-slate-700" title="Fire Property Manager">
                            Fire
                        </button>
                    </div>
                </div>
            `;
        } else {
            propertyManagerCardHtml = `
                <div class="bg-slate-800/90 p-3 rounded-xl border border-slate-700/80 mb-3 flex items-center justify-between gap-3 shadow-sm">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-9 h-9 rounded-xl bg-indigo-900/40 border border-indigo-700/50 flex items-center justify-center text-indigo-400 shrink-0">
                            <i class="fas fa-user-tie"></i>
                        </div>
                        <div class="min-w-0">
                            <h4 class="font-bold text-white text-xs">Hire Property Manager</h4>
                            <p class="text-[11px] text-slate-400 truncate">Auto-collect rent & handle renewals (10% fee).</p>
                        </div>
                    </div>
                    <button type="button" data-action="openHirePropertyManagerModal" class="shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-1.5 px-3 rounded-lg text-xs transition flex items-center gap-1">
                        <i class="fas fa-user-plus"></i> Hire
                    </button>
                </div>
            `;
        }
    }

    let bulkPropertyMaintenanceBtnHtml = '';
    if (hasRealEstate) {
        const bulkSummary = GameLogic.getBulkPropertyMaintenanceSummary(user);
        const hasPendingWork = bulkSummary.maintain.count > 0 || bulkSummary.restore.count > 0;
        if (hasPendingWork) {
            const labelCount = Math.max(bulkSummary.maintain.count, bulkSummary.restore.count);
            const previewLabel = bulkSummary.maintain.count > 0
                ? `Maint: ${Utils.formatMoney(bulkSummary.maintain.totalCost)}`
                : `Restore: ${Utils.formatMoney(bulkSummary.restore.totalCost)}`;
            bulkPropertyMaintenanceBtnHtml = `
                <button type="button" data-action="openBulkPropertyMaintenanceModal" class="w-full mb-3 bg-emerald-700 hover:bg-emerald-600 text-white font-bold py-2.5 px-3.5 rounded-xl text-xs transition flex items-center justify-between shadow-sm border border-emerald-500/40">
                    <span class="flex items-center gap-2">
                        <i class="fas fa-tools"></i> Repair & Maintain All Properties (${labelCount})
                    </span>
                    <span class="text-emerald-200 font-semibold">${previewLabel}</span>
                </button>
            `;
        } else {
            const hasCooldown = bulkSummary.restore.skippedCooldownCount > 0;
            const statusText = hasCooldown ? 'Renovation Cooldown' : '100% Pristine';
            const titleText = hasCooldown ? 'Properties Maintained (At Cap)' : 'All Properties Maintained';
            bulkPropertyMaintenanceBtnHtml = `
                <button type="button" disabled class="w-full mb-3 bg-slate-800/80 text-slate-500 font-bold py-2 px-3.5 rounded-xl text-xs flex items-center justify-between border border-slate-700/60 cursor-not-allowed">
                    <span class="flex items-center gap-2">
                        <i class="fas ${hasCooldown ? 'fa-clock text-amber-400/80' : 'fa-check-circle text-emerald-500/60'}"></i> ${titleText}
                    </span>
                    <span class="text-[11px]">${statusText}</span>
                </button>
            `;
        }
    }

    const filterTabs = [
        { id: 'all', label: `All (${assets.length})` },
        { id: 'property', label: `Properties (${properties.length})` },
        { id: 'vehicle', label: `Vehicles (${vehicles.length})` },
        { id: 'jewelry', label: `Jewelry (${jewelry.length})` }
    ];

    const filterChipsHtml = `
        <div class="grid grid-cols-4 gap-1 p-1 bg-slate-900 border border-slate-700/80 rounded-xl mb-4">
            ${filterTabs.map(t => `
                <button type="button" data-action="setAssetFilter" data-args="&apos;${t.id}&apos;" class="py-1.5 px-1 rounded-lg text-[11px] font-bold transition truncate ${
                    _assetFilter === t.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }">${t.label}</button>
            `).join('')}
        </div>
    `;

    const showProps = _assetFilter === 'all' || _assetFilter === 'property';
    const showVehicles = _assetFilter === 'all' || _assetFilter === 'vehicle';
    const showJewelry = _assetFilter === 'all' || _assetFilter === 'jewelry';

    const social = socialSummary(user);
    const creatorEvent = pendingCreatorEvent(user);
    const socialLocked = user.age < socialAge(user);
    const investmentsLocked = user.age < 14;
    UI.updateBottomNav('assets');
    const backBtnHtml = !UI.isBottomNavEnabled() ? `
        <div class="mb-3">
            <button type="button" data-action="renderLifeDashboard" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                <i class="fas fa-arrow-left"></i> Back to Dashboard
            </button>
        </div>
    ` : '';

    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            ${backBtnHtml}

            <h2 class="text-2xl font-bold mb-3 px-1">My Assets</h2>

            <!-- 3-KPI Portfolio Summary -->
            <div class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 mb-4 grid grid-cols-3 gap-2 text-center">
                <div>
                    <div class="text-[10px] text-slate-400 uppercase font-bold">Asset Value</div>
                    <div class="text-green-400 font-bold text-sm mt-0.5">${Utils.formatCompactMoney(totalAssetValue)}</div>
                </div>
                <div class="border-x border-slate-700 px-1">
                    <div class="text-[10px] text-slate-400 uppercase font-bold">Debt</div>
                    <div class="${totalDebt > 0 ? 'text-red-400' : 'text-slate-300'} font-bold text-sm mt-0.5">${Utils.formatCompactMoney(totalDebt)}</div>
                </div>
                <div>
                    <div class="text-[10px] text-slate-400 uppercase font-bold">Net Equity</div>
                    <div class="${netEquity >= 0 ? 'text-emerald-400' : 'text-red-400'} font-bold text-sm mt-0.5">${Utils.formatCompactMoney(netEquity)}</div>
                </div>
            </div>

            <div class="flex-1 overflow-y-auto pb-4">
                <!-- Primary Actions -->
                <div class="grid grid-cols-2 gap-2.5 mb-3">
                    <button type="button" data-action="renderShoppingHub" class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:bg-slate-750 hover:border-yellow-500/50 transition flex items-center gap-3 text-left">
                        <div class="w-9 h-9 rounded-xl bg-yellow-600/30 flex items-center justify-center text-yellow-500 shrink-0">
                            <i class="fas fa-shopping-cart"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="font-bold text-white text-sm truncate">Marketplace</div>
                            <div class="text-[11px] text-slate-400 truncate">Cars, Homes, Gems</div>
                        </div>
                    </button>

                    <button type="button" data-action="renderInvestmentsScreen" class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 ${investmentsLocked ? 'opacity-80 hover:border-amber-500/50' : 'hover:bg-slate-750 hover:border-emerald-500/50'} transition flex items-center gap-3 text-left">
                        <div class="w-9 h-9 rounded-xl ${investmentsLocked ? 'bg-amber-900/40 text-amber-400' : 'bg-emerald-600/30 text-emerald-400'} flex items-center justify-center shrink-0">
                            <i class="fas ${investmentsLocked ? 'fa-lock' : 'fa-chart-line'}"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="font-bold text-white text-sm truncate">Investments</div>
                            <div class="text-[11px] ${investmentsLocked ? 'text-amber-400' : 'text-slate-400'} truncate">${investmentsLocked ? 'Unlocks Age 14' : 'Stocks & Savings'}</div>
                        </div>
                    </button>
                </div>

                <button type="button" data-action="renderSocialMedia" class="w-full mb-3 bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-indigo-400 transition flex items-center gap-3 text-left">
                    <span class="w-9 h-9 rounded-xl bg-indigo-900/60 text-indigo-300 flex items-center justify-center">
                        <i class="fas ${socialLocked ? 'fa-lock' : 'fa-hashtag'}"></i>
                    </span>
                    <div class="flex-1">
                        <div class="font-bold text-white text-sm">Social Media ${!socialLocked && social.verified ? `<i class="fas fa-circle-check text-sky-400"></i> ${social.verified} verified` : ''}</div>
                        <div class="text-[11px] ${socialLocked ? 'text-amber-400' : 'text-slate-400'}">${socialLocked ? `Unlocks Age ${socialAge(user)}` : `${social.followers.toLocaleString()} followers · ${creatorEvent ? 'New creator event' : social.rank}`}</div>
                    </div>
                    <i class="fas fa-chevron-right text-xs text-slate-400"></i>
                </button>

                ${user.hasBusiness ? `
                    <button type="button" data-action="enterBusinessMode" class="w-full mb-4 bg-indigo-950/50 hover:bg-indigo-900/60 border border-indigo-700/60 px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left transition">
                        <div class="flex items-center gap-2.5 min-w-0">
                            <i class="fas fa-briefcase text-indigo-400"></i>
                            <div class="min-w-0">
                                <span class="text-xs font-bold text-white truncate block">${Utils.escapeHtml(user.companyName || 'My Company')}</span>
                                <span class="text-[11px] text-indigo-300">${Math.round((user.equityOwned ?? 1) * 100)}% equity · Treasury ${Utils.formatCompactMoney(user.compCash || 0)}</span>
                            </div>
                        </div>
                        <span class="text-xs font-bold text-indigo-300 shrink-0">Manage <i class="fas fa-chevron-right text-[10px] ml-0.5"></i></span>
                    </button>
                ` : ''}

                ${filterChipsHtml}

                ${showProps ? `
                    <div class="mb-5">
                        <h3 class="text-slate-400 font-bold mb-2 text-xs uppercase tracking-wider flex items-center gap-2 px-1">
                            <i class="fas fa-home text-green-400"></i> Properties
                        </h3>
                        ${propertyManagerCardHtml}
                        ${bulkPropertyMaintenanceBtnHtml}
                        <div>${propertyHtml}</div>
                    </div>
                ` : ''}

                ${showVehicles ? `
                    <div class="mb-5">
                        <h3 class="text-slate-400 font-bold mb-2 text-xs uppercase tracking-wider flex items-center gap-2 px-1">
                            <i class="fas fa-car text-blue-400"></i> Vehicles
                        </h3>
                        <div>${vehicleHtml}</div>
                    </div>
                ` : ''}

                ${showJewelry ? `
                    <div class="mb-4">
                        <h3 class="text-slate-400 font-bold mb-2 text-xs uppercase tracking-wider flex items-center gap-2 px-1">
                            <i class="fas fa-gem text-amber-400"></i> Jewelry & Luxury Goods
                        </h3>
                        <div>${jewelryHtml}</div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}
