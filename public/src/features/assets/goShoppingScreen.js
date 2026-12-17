import { jewelryIcon } from '../../ui/jewelryIcons.js';
import { propertyLabel } from '../../core/propertyCatalog.js';
import { propertyIcon } from '../../ui/propertyIcons.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { addLog } from '../player/mainScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import {
    getMarketplaceTabsHtml,
    renderVehicleDealer,
    openVehicleDetailsModal,
    buyVehicleCash,
    buyVehicleLoan,
    openTradeInModal,
    executeTradeInPurchase,
    buyVehicle
} from './vehicleDealerModals.js';

export {
    getMarketplaceTabsHtml,
    renderVehicleDealer,
    openVehicleDetailsModal,
    buyVehicleCash,
    buyVehicleLoan,
    openTradeInModal,
    executeTradeInPurchase,
    buyVehicle
};

const get = id => document.getElementById(id);

// Unified Marketplace entrypoint: jumps straight into active category tab
export const renderShoppingHub = () => {
    const user = state.gameState.user;

    if ((user.age || 0) <= 12) {
        UI.showModal("Too Young", "You must be at least 13 years old to go shopping (Age 13+ required).");
        return;
    }

    if ((user.age || 0) >= 16) {
        renderVehicleDealer();
    } else {
        renderJewelryDealer();
    }
};

// Real Estate Screen
export const renderRealEstateDealer = () => {
    const user = state.gameState.user;

    if ((user.age || 0) < 18) {
        UI.showModal("Too Young", "You must be at least 18 years old to buy real estate.");
        return;
    }

    const properties = GameLogic.getPropertyCatalog(user.city);

    const propertyListHtml = properties.map(prop => {
        const monthlyMortgage = GameLogic.calculateMonthlyMortgage(prop.price);
        const qualification = GameLogic.canAffordMortgage(user, monthlyMortgage);
        const canCash = user.money >= prop.price;
        const canMortgage = !!qualification?.allowed;

        return `
            <button type="button" data-action="openRealEstateDetailsModal" data-args="${prop.id}"
                class="w-full text-left bg-slate-800 hover:bg-slate-750 hover:border-slate-500 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between gap-3 mb-2.5 transition group">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center border border-slate-600 shrink-0">
                        ${propertyIcon(prop.type)}
                    </div>
                    <div class="min-w-0 flex-1">
                        <h3 class="font-bold text-white text-sm truncate group-hover:text-green-300 transition">${Utils.escapeHtml(prop.name)}</h3>
                        <div class="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                            ${prop.market
                                ? '<span class="font-bold text-sky-400">Local</span>'
                                : `<span class="capitalize">${Utils.escapeHtml(prop.type)}</span>`}
                            <span>·</span>
                            <span class="${canCash || canMortgage ? 'text-emerald-400' : 'text-slate-500'} font-semibold">
                                ${canCash ? 'Cash or Loan' : (canMortgage ? 'Mortgage Eligible' : 'Locked')}
                            </span>
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-2.5 shrink-0">
                    <div class="text-right">
                        <div class="text-green-400 font-bold text-sm">${Utils.formatMoney(prop.price)}</div>
                        <div class="text-[11px] text-slate-400">${Utils.formatMoney(monthlyMortgage)}/mo est.</div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-500 group-hover:text-white text-xs"></i>
                </div>
            </button>
        `;
    }).join('');

    UI.updateBottomNav('assets');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto w-full min-w-0">
            <div class="mb-3 flex items-center justify-between">
                <button type="button" data-action="renderAssets" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Assets
                </button>
                <span class="text-xs font-bold text-green-400">Cash: ${Utils.formatMoney(user.money)}</span>
            </div>

            ${getMarketplaceTabsHtml('realestate', user)}

            <div class="mb-3 px-1">
                <h2 class="text-xl font-bold text-white">Century 21 Real Estate</h2>
                <p class="text-slate-400 text-xs mt-0.5">${user.city ? `<strong class="text-white">${Utils.escapeHtml(user.city)}</strong> · ` : ''}${properties.length} listings · Cash or 30-year mortgage</p>
            </div>

            <div class="flex-1 overflow-y-auto overflow-x-hidden pb-6">
                ${propertyListHtml}
            </div>
        </div>
    `;
};

function availableProperty(user, propertyId) {
    if ((user.age || 0) < 18) {
        UI.showModal("Too Young", "You must be at least 18 years old to buy real estate.");
        return;
    }
    const prop = GameLogic.getPropertyCatalog(user.city).find(p => String(p.id) === String(propertyId));
    if (!prop) UI.showModal("Listing Unavailable", "This property is not available in your current city.");
    return prop;
}

export const openRealEstateDetailsModal = (propertyId) => {
    const user = state.gameState.user;
    const prop = availableProperty(user, propertyId);
    if (!prop) return;

    const canCash = user.money >= prop.price;
    const monthlyMortgage = GameLogic.calculateMonthlyMortgage(prop.price);
    const qualification = GameLogic.canAffordMortgage(user, monthlyMortgage);
    const canMortgage = !!qualification?.allowed;

    const modalHtml = `
        <div class="space-y-4 text-left">
            <div class="flex items-start gap-3">
                <div class="w-20 h-20 rounded-full bg-slate-900 flex items-center justify-center border border-slate-600 shrink-0">
                    ${propertyIcon(prop.type)}
                </div>
                <div class="min-w-0 flex-1">
                    <h4 class="font-bold text-white text-base leading-tight">${Utils.escapeHtml(prop.name)}</h4>
                    <p class="text-xs text-slate-400 leading-relaxed mt-1">${Utils.escapeHtml(prop.desc)}</p>
                    ${prop.market ? `<p class="text-xs font-bold text-sky-400 mt-1">Local to ${Utils.escapeHtml(user.city)}</p>` : ''}
                </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5 bg-slate-900/70 p-3 rounded-xl border border-slate-700/70 text-xs">
                <div>
                    <span class="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">Cash Price</span>
                    <span class="text-green-400 font-bold text-sm">${Utils.formatMoney(prop.price)}</span>
                </div>
                <div>
                    <span class="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">30-Yr Fixed Est.</span>
                    <span class="text-blue-400 font-bold text-sm">${Utils.formatMoney(monthlyMortgage)}/mo</span>
                </div>
            </div>

            ${!canMortgage && qualification?.reason ? `
                <div class="bg-amber-950/40 border border-amber-700/50 rounded-xl p-2.5 text-xs text-amber-200">
                    <i class="fas fa-info-circle text-amber-400 mr-1"></i>${Utils.escapeHtml(qualification.reason)}
                </div>
            ` : ''}

            <div class="space-y-2 pt-1">
                <button type="button" data-action="buyPropertyCash" data-args="${prop.id}"
                    ${canCash ? '' : 'disabled'}
                    class="w-full py-2.5 px-4 rounded-xl font-bold text-sm transition flex items-center justify-between ${canCash ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}">
                    <span><i class="fas fa-money-bill-wave mr-2"></i>Pay Cash</span>
                    <span>${Utils.formatMoney(prop.price)}</span>
                </button>

                <button type="button" data-action="buyPropertyMortgage" data-args="${prop.id}"
                    ${canMortgage ? '' : 'disabled'}
                    class="w-full py-2.5 px-4 rounded-xl font-bold text-sm transition flex items-center justify-between ${canMortgage ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}">
                    <span><i class="fas fa-landmark mr-2"></i>Apply for Mortgage</span>
                    <span>${Utils.formatMoney(monthlyMortgage)}/mo</span>
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: prop.name,
        content: modalHtml,
        showCloseBtn: true
    });
};

function addOwnedProperty(user, prop, mortgage) {
    if (!user.assets) user.assets = [];
    let id = Date.now();
    while (user.assets.some(asset => String(asset.id) === String(id))) id++;
    const property = {
        id,
        name: prop.name,
        type: prop.type,
        city: user.city,
        value: prop.price,
        purchasePrice: prop.price,
        condition: 100,
        category: "property",
        mortgage
    };
    user.assets.push(property);
    return property;
}

export const buyPropertyCash = (propertyId) => {
    const user = state.gameState.user;
    const prop = availableProperty(user, propertyId);

    if (!prop) return;

    if (user.money < prop.price) {
        UI.showModal("Insufficient Funds", "You do not have enough cash to purchase this property outright.");
        return;
    }

    user.money -= prop.price;

    const property = addOwnedProperty(user, prop, null);

    GameLogic.adjustStat(user, 'happiness', 20);
    addLog(`Purchased ${propertyLabel(property)} for ${Utils.formatMoney(prop.price)} in cash. (+20 Happiness)`, 'good');
    saveGame();
    UI.closeAllModals();
    UI.updateHeader(user);
    renderRealEstateDealer();
    UI.showModal("Property Purchased", `Congratulations! You bought ${Utils.escapeHtml(propertyLabel(property))} for ${Utils.formatMoney(prop.price)} in cash.`);
};

export const buyPropertyMortgage = (propertyId) => {
    const user = state.gameState.user;
    const prop = availableProperty(user, propertyId);

    if (!prop) return;

    const monthlyMortgage = GameLogic.calculateMonthlyMortgage(prop.price);
    const qualification = GameLogic.canAffordMortgage(user, monthlyMortgage);

    if (!qualification.allowed) {
        UI.showModal("Mortgage Application Denied", qualification.reason);
        return;
    }

    const property = addOwnedProperty(user, prop, {
        remainingBalance: prop.price,
        monthlyPayment: monthlyMortgage,
        originalPrincipal: prop.price,
        years: 30,
        annualRate: 0.065
    });

    GameLogic.adjustStat(user, 'happiness', 20);
    addLog(`Acquired ${propertyLabel(property)} with a mortgage (${Utils.formatMoney(monthlyMortgage)}/month). (+20 Happiness)`, 'good');
    saveGame();
    UI.closeAllModals();
    UI.updateHeader(user);
    renderRealEstateDealer();
    UI.showModal("Mortgage Approved!", `You acquired ${Utils.escapeHtml(propertyLabel(property))}! Your monthly mortgage payment is ${Utils.formatMoney(monthlyMortgage)}.`);
};

// --- JEWELRY STORE DEALER ---
export const renderJewelryDealer = (selectedCategory = 'all') => {
    UI.hideModal();
    const user = state.gameState.user;

    if ((user.age || 0) <= 12) {
        UI.showModal("Too Young", "You must be at least 13 years old to buy fine jewelry.");
        return;
    }

    const items = GameLogic.JEWELRY_FOR_SALE || [];

    const categories = [
        ['all', 'All Items'], ['ring', 'Rings'], ['watch', 'Watches'],
        ['necklace', 'Necklaces'], ['earrings', 'Earrings'],
        ['bracelet', 'Bracelets'], ['tiara', 'Tiaras']
    ];
    if (!categories.some(([key]) => key === selectedCategory)) selectedCategory = 'all';
    const categoryTabsHtml = categories.map(([key,label]) => {
        const selected = key === selectedCategory;
        const active = selected ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400 hover:text-white border border-slate-700';
        return `
            <button type="button" data-action="renderJewelryDealer" data-args="&apos;${key}&apos;" data-category="${key}" aria-pressed="${selected}" class="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition whitespace-nowrap ${active}">
                ${label}
            </button>
        `;
    }).join('');

    const filteredItems = items.filter(item => selectedCategory === 'all' || item.type === selectedCategory)
        .sort((a,b) => a.price - b.price);

    const itemListHtml = filteredItems.map(item => {
        const canAfford = user.money >= item.price;

        let tierBadge = 'bg-slate-700 text-slate-300';
        if (item.tier === 'fine') tierBadge = 'bg-blue-900/60 text-blue-300 border border-blue-700';
        else if (item.tier === 'luxury') tierBadge = 'bg-purple-900/60 text-purple-300 border border-purple-700';
        else if (item.tier === 'heirloom') tierBadge = 'bg-amber-900/60 text-amber-300 border border-amber-500';

        return `
            <button type="button" data-action="openJewelryDetailsModal" data-args="&apos;${item.id}&apos;" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 mb-2.5 flex items-center justify-between gap-2 group hover:border-amber-500/50 transition">
                <div class="flex items-center gap-3 min-w-0 flex-1">
                    <div class="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center border border-slate-700 shrink-0">
                        ${jewelryIcon(item)}
                    </div>
                    <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            <h4 class="font-bold text-white text-sm truncate group-hover:text-amber-300 transition">${Utils.escapeHtml(item.name)}</h4>
                            <span class="text-[9px] uppercase px-1.5 py-0.5 rounded font-bold whitespace-nowrap ${tierBadge}">${Utils.escapeHtml(item.tier)}</span>
                        </div>
                        <div class="text-xs text-slate-400 mt-0.5 capitalize">${Utils.escapeHtml(item.type)} · ${canAfford ? 'Available' : 'Over budget'}</div>
                    </div>
                </div>
                <div class="flex items-center gap-2 shrink-0 pl-2">
                    <div class="${canAfford ? 'text-green-400' : 'text-slate-400'} font-bold text-sm">${Utils.formatMoney(item.price)}</div>
                    <i class="fas fa-chevron-right text-slate-500 group-hover:text-white text-xs"></i>
                </div>
            </button>
        `;
    }).join('');

    UI.updateBottomNav('assets');
    const prevScrollLeft = document.getElementById('jewelry-tab-nav')?.scrollLeft;
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto w-full min-w-0">
            <div class="mb-3 flex items-center justify-between">
                <button type="button" data-action="renderAssets" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Assets
                </button>
                <span class="text-xs font-bold text-green-400">Cash: ${Utils.formatMoney(user.money)}</span>
            </div>

            ${getMarketplaceTabsHtml('jewelry', user)}

            <div class="mb-3 px-1">
                <h2 class="text-xl font-bold text-white">Jewelry & Luxury Boutique</h2>
                <p class="text-slate-400 text-xs mt-0.5">Fine jewelry, luxury watches, and proposal rings</p>
            </div>

            <div id="jewelry-tab-nav" class="shrink-0 flex gap-1.5 mb-3 overflow-x-auto pb-1 touch-pan-x overscroll-contain select-none">
                ${categoryTabsHtml}
            </div>

            <div class="flex-1 overflow-y-auto overflow-x-hidden pb-4 custom-scrollbar">
                ${itemListHtml || '<div class="text-slate-500 italic text-center py-8">No items available in this category.</div>'}
            </div>
        </div>
    `;

    UI.preserveTabScroll('jewelry-tab-nav', `[data-action="renderJewelryDealer"][data-args*="${selectedCategory}"]`, prevScrollLeft);
};

export const openJewelryDetailsModal = (itemId) => {
    const user = state.gameState.user;
    if ((user.age || 0) <= 12) {
        UI.showModal("Too Young", "You must be at least 13 years old to buy fine jewelry.");
        return;
    }

    const item = (GameLogic.JEWELRY_FOR_SALE || []).find(i => String(i.id) === String(itemId));
    if (!item) return;

    const canAfford = user.money >= item.price;

    const modalHtml = `
        <div class="space-y-4 text-left">
            <div class="flex items-start gap-3">
                <div class="w-24 h-24 rounded-full bg-slate-900 flex items-center justify-center border border-slate-700 shrink-0">
                    ${jewelryIcon(item)}
                </div>
                <div class="min-w-0 flex-1">
                    <h4 class="font-bold text-white text-base leading-tight">${Utils.escapeHtml(item.name)}</h4>
                    <p class="text-xs text-slate-400 leading-relaxed mt-1">${Utils.escapeHtml(item.desc)}</p>
                </div>
            </div>

            <div class="grid grid-cols-3 gap-2 bg-slate-900/70 p-3 rounded-xl border border-slate-700/70 text-xs text-center">
                <div>
                    <span class="text-[10px] uppercase text-slate-400 font-bold block">Price</span>
                    <span class="text-green-400 font-bold">${Utils.formatMoney(item.price)}</span>
                </div>
                <div>
                    <span class="text-[10px] uppercase text-slate-400 font-bold block">Tier</span>
                    <span class="text-amber-300 font-bold capitalize">${Utils.escapeHtml(item.tier)}</span>
                </div>
                <div>
                    <span class="text-[10px] uppercase text-slate-400 font-bold block">Appreciation</span>
                    <span class="text-emerald-400 font-bold">+${((item.appreciationRate || 0) * 100).toFixed(1)}%/yr</span>
                </div>
            </div>

            <button type="button" data-action="buyJewelry" data-args="&apos;${item.id}&apos;"
                ${canAfford ? '' : 'disabled'}
                class="w-full py-2.5 px-4 rounded-xl font-bold text-sm transition flex items-center justify-between ${canAfford ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-slate-700 text-slate-500 cursor-not-allowed'}">
                <span><i class="fas fa-gem mr-2"></i>${canAfford ? 'Buy Item' : 'Insufficient Funds'}</span>
                <span>${Utils.formatMoney(item.price)}</span>
            </button>
        </div>
    `;

    UI.showCustomModal({
        title: item.name,
        content: modalHtml,
        showCloseBtn: true
    });
};

export const buyJewelry = (itemId) => {
    const user = state.gameState.user;
    if ((user.age || 0) < 13) {
        UI.showModal("Too Young", "You must be at least 13 years old to buy fine jewelry.");
        return;
    }
    const item = (GameLogic.JEWELRY_FOR_SALE || []).find(i => i.id === itemId);
    if (!item) return;

    if (user.money < item.price) {
        UI.showModal("Insufficient Funds", "You cannot afford this item right now.");
        return;
    }

    const selectedCategory = document.querySelector('#jewelry-tab-nav [aria-pressed="true"]')?.dataset.category;
    user.money -= item.price;
    const newAsset = {
        id: 'jew_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        catalogId: item.id,
        name: item.name,
        type: item.type,
        tier: item.tier,
        category: "jewelry",
        value: item.price,
        purchasePrice: item.price,
        appreciationRate: item.appreciationRate || 0,
        wearing: false,
        insured: false,
        acquiredAge: user.age
    };

    if (!user.assets) user.assets = [];
    user.assets.push(newAsset);

    GameLogic.adjustStat(user, 'happiness', 5);
    addLog(`Purchased ${item.name} for ${Utils.formatMoney(item.price)}. (+5 Happiness)`, 'good');
    saveGame();
    UI.closeAllModals();
    UI.updateHeader(user);
    renderJewelryDealer(selectedCategory);
    UI.showModal("Purchase Successful", `You bought a ${item.name}! Check your Assets to wear, gift, or manage it.`);
};
