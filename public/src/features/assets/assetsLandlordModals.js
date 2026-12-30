import { capturePreAgeSnapshot, includeYearOutcome } from '../player/lifeLogRenderer.js';
import { propertyLabel } from '../../core/propertyCatalog.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { captureAnnualSnapshot } from '../../core/timeMachine.js';
import { addLog } from '../player/mainScreen.js';
import { processNextFuneral } from '../relationships/funeralScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { renderPropertyManager } from './assetsPropertySalesModals.js';
import { checkPeriodicAchievements } from '../../core/achievementManager.js';

export const openTenantScreening = (propertyId) => {
    const user = state.gameState.user;
    const property = (user.assets || []).find(a => a.id === propertyId);
    if (!property) return;

    const applicants = GameLogic.generateTenantApplicants(property);
    property._screeningApplicants = applicants;

    const applicantsHtml = applicants.map(app => `
        <div class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center gap-3">
            <div class="w-12 h-12 rounded-full overflow-hidden border-2 border-slate-600 bg-slate-900 shrink-0">
                ${renderAvatar(app)}
            </div>
            <div class="flex-1 min-w-0 space-y-1">
                <div class="flex justify-between items-start gap-2">
                    <div class="min-w-0">
                        <h4 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(app.name)}</h4>
                        <span class="text-xs text-blue-400 font-semibold">${Utils.escapeHtml(app.type)}</span>
                    </div>
                    <div class="text-right shrink-0">
                        <div class="text-green-400 font-bold text-sm">${Utils.formatMoney(app.monthlyRent)}/mo</div>
                        <div class="text-[11px] text-slate-400">${app.leaseYears}-Yr Lease</div>
                    </div>
                </div>
                <p class="text-xs text-slate-300 leading-snug">${Utils.escapeHtml(app.desc)}</p>
                <div class="flex items-center justify-between pt-2 border-t border-slate-700">
                    <span class="text-[11px] ${app.quality === 'excellent' ? 'text-green-400' : app.quality === 'good' ? 'text-blue-400' : 'text-amber-400'} font-bold uppercase">Credit: ${Utils.escapeHtml(app.quality)}</span>
                    <button type="button" data-action="acceptTenantLease" data-args="${Utils.escapeHtml(String(property.id))}, '${Utils.escapeHtml(String(app.id))}'" class="bg-green-600 hover:bg-green-500 text-white px-3 py-1.5 rounded-lg font-bold text-xs transition">
                        Sign Lease
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    UI.showCustomModal({
        title: `Screen Applicants - ${Utils.escapeHtml(propertyLabel(property))}`,
        content: `
            <div class="space-y-3 text-left">
                <p class="text-slate-300 text-xs">Choose a tenant for <strong class="text-white">${Utils.escapeHtml(propertyLabel(property))}</strong>:</p>
                <div class="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                    ${applicantsHtml}
                </div>
            </div>
        `,
        showCloseBtn: true
    });
};

export const acceptTenantLease = (propertyId, applicantId) => {
    const user = state.gameState.user;
    const result = GameLogic.acceptTenantLease(user, propertyId, applicantId);

    if (result.success) {
        addLog(`Signed a ${result.tenant.leaseYears}-year lease with ${result.tenant.name} for ${result.propertyName} (${Utils.formatMoney(result.tenant.monthlyRent)}/month).`, 'good');
        checkPeriodicAchievements(user);
        saveGame();
        UI.closeAllModals();
        UI.updateHeader(user);
        renderPropertyManager(propertyId);
        UI.showModal("Lease Signed!", `You rented ${Utils.escapeHtml(result.propertyName)} to ${Utils.escapeHtml(result.tenant.name)} for ${Utils.formatMoney(result.tenant.monthlyRent)}/month!`);
    } else {
        UI.showModal("Lease Error", Utils.escapeHtml(result.reason));
    }
};

export const evictTenantAction = (propertyId) => {
    const user = state.gameState.user;
    const result = GameLogic.evictTenant(user, propertyId);

    if (result.success) {
        addLog(`Evicted tenant ${result.tenantName} from ${result.propertyName}. Property is now vacant.`, 'neutral');
        saveGame();
        UI.updateHeader(user);
        renderPropertyManager(propertyId);
        UI.showModal("Tenant Evicted", `You evicted ${Utils.escapeHtml(result.tenantName)} from ${Utils.escapeHtml(result.propertyName)}.`);
    } else {
        UI.showModal("Eviction Failed", Utils.escapeHtml(result.reason));
    }
};

export const confirmEvictTenant = (propertyId) => {
    const user = state.gameState?.user;
    const property = (user?.assets || []).find(a => a.id === propertyId);
    if (!property || !property.tenant) return;

    UI.showConfirm(
        'Evict Tenant?',
        `Evict <strong>${Utils.escapeHtml(property.tenant.name)}</strong> from ${Utils.escapeHtml(propertyLabel(property))}? Rental income will stop immediately.`,
        'Evict Tenant',
        () => evictTenantAction(propertyId),
        'Cancel'
    );
};

export const processNextTenantDefaultEvent = () => {
    if (!state.gameState || !state.gameState.user) return;
    const queue = state.gameState.pendingTenantEvents;
    if (!queue || queue.length === 0) {
        processNextFuneral();
        return;
    }

    const event = queue[0];
    const user = state.gameState.user;

    if (event.eventType === 'manager_report') {
        const report = user?.propertyManager?.lastReport;
        if (!report) {
            queue.shift();
            processNextTenantDefaultEvent();
            return;
        }
        renderAnnualManagerReportModal(report, true);
        return;
    }

    const property = (user.assets || []).find(a => a && String(a.id) === String(event.propertyId));

    if (!property || !property.isRented || !property.tenant ||
        (event.tenantId != null && String(property.tenant.id) !== String(event.tenantId))) {
        queue.shift();
        processNextTenantDefaultEvent();
        return;
    }

    if (GameLogic.isPropertyManaged(user, property)) {
        queue.shift();
        processNextTenantDefaultEvent();
        return;
    }

    const tenantAvatarObj = event.tenant || { name: event.tenantName, age: 35 };
    const remainingNonReport = queue.filter(e => e.eventType !== 'manager_report').length;
    const counterBadge = remainingNonReport > 1
        ? `<div class="text-right mb-1"><span class="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300">Event 1 of ${remainingNonReport}</span></div>`
        : '';

    const safeEventPropId = Utils.escapeHtml(String(event.propertyId));
    const safeEventTenantId = Utils.escapeHtml(String(event.tenantId ?? ''));

    if (event.eventType === 'lease_expiration') {
        const modalHtml = `
            <div class="space-y-3.5">
                ${counterBadge}
                <div class="bg-blue-900/30 p-4 rounded-xl border border-blue-700/50 text-center">
                    <div class="w-14 h-14 rounded-full overflow-hidden border-2 border-blue-400 bg-slate-800 mx-auto mb-2">
                        ${renderAvatar(tenantAvatarObj)}
                    </div>
                    <h3 class="text-white font-bold text-base">${Utils.escapeHtml(event.tenantName)} Wants to Renew!</h3>
                    <p class="text-slate-300 text-xs mt-1">
                        Lease ended for <strong class="text-white">${Utils.escapeHtml(event.propertyName)}</strong> (${event.requestedYears}-yr renewal).
                    </p>
                    <div class="mt-2.5 text-blue-300 font-bold text-sm bg-blue-950/60 py-1.5 rounded-lg border border-blue-800/60">
                        Current Rent: ${Utils.formatMoney(event.currentRent)}/mo
                    </div>
                </div>

                <div class="space-y-2">
                    <button type="button" data-action="renewLeaseSameRate" data-args="${safeEventPropId}, '${safeEventTenantId}'" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                        <span><i class="fas fa-file-contract mr-1.5"></i>Same Rate (${Utils.formatMoney(event.currentRent)}/mo)</span>
                        <span class="text-[11px] text-blue-200">${event.requestedYears}-Yr</span>
                    </button>

                    <button type="button" data-action="renewLeaseWithIncrease" data-args="${safeEventPropId}, '${safeEventTenantId}'" class="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                        <span><i class="fas fa-chart-line mr-1.5"></i>+5% Increase (${Utils.formatMoney(event.increasedRent)}/mo)</span>
                        <span class="text-[11px] text-green-200">Offer</span>
                    </button>

                    <button type="button" data-action="declineLeaseRenewal" data-args="${safeEventPropId}" class="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                        <span><i class="fas fa-times-circle text-red-400 mr-1.5"></i>Don't Renew</span>
                        <span class="text-[11px] text-slate-400">Vacate</span>
                    </button>
                </div>
            </div>
        `;

        UI.showCustomModal({
            title: `Lease Expiration - ${Utils.escapeHtml(event.propertyName)}`,
            content: modalHtml,
            showCloseBtn: false
        });
        return;
    }

    if (event.eventType === 'damage') {
        const modalHtml = `
            <div class="space-y-3.5">
                ${counterBadge}
                <div class="bg-amber-900/30 p-4 rounded-xl border border-amber-700/50 text-center">
                    <div class="w-14 h-14 rounded-full overflow-hidden border-2 border-amber-400 bg-slate-800 mx-auto mb-2">
                        ${renderAvatar(tenantAvatarObj)}
                    </div>
                    <h3 class="text-white font-bold text-base">${Utils.escapeHtml(event.tenantName)} Caused Damage</h3>
                    <p class="text-slate-300 text-xs mt-1">Damaged <strong class="text-white">${Utils.escapeHtml(event.propertyName)}</strong> (-10% condition).</p>
                    <div class="mt-2.5 text-amber-300 font-bold text-sm bg-amber-950/60 py-1.5 rounded-lg border border-amber-800/60">
                        Est. Repair Cost: ${Utils.formatMoney(event.repairCost)}
                    </div>
                </div>

                <div class="space-y-2">
                    <button type="button" data-action="demandTenantRepairPayment" data-args="${safeEventPropId}, '${safeEventTenantId}'" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                        <span><i class="fas fa-wrench mr-1.5"></i>Ask to Pay Repairs</span>
                        <span class="text-[11px] text-blue-200">Attempt Recovery</span>
                    </button>

                    <button type="button" data-action="forgiveTenantDamage" data-args="${safeEventPropId}, '${safeEventTenantId}'" class="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                        <span><i class="fas fa-heart text-amber-400 mr-1.5"></i>Forgive & Absorb Damage</span>
                        <span class="text-[11px] text-slate-400">-10% Cond</span>
                    </button>

                    <button type="button" data-action="evictTenantFromEvent" data-args="${safeEventPropId}" class="w-full bg-red-900/50 hover:bg-red-800/70 border border-red-700 text-red-200 font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                        <span><i class="fas fa-user-slash mr-1.5"></i>Evict Tenant</span>
                        <span class="text-[11px] text-red-300">Vacate</span>
                    </button>
                </div>
            </div>
        `;

        UI.showCustomModal({
            title: `Tenant Damage - ${Utils.escapeHtml(event.propertyName)}`,
            content: modalHtml,
            showCloseBtn: false
        });
        return;
    }

    const modalHtml = `
        <div class="space-y-3.5">
            ${counterBadge}
            <div class="bg-red-900/30 p-4 rounded-xl border border-red-700/50 text-center">
                <div class="w-14 h-14 rounded-full overflow-hidden border-2 border-red-400 bg-slate-800 mx-auto mb-2">
                    ${renderAvatar(tenantAvatarObj)}
                </div>
                <h3 class="text-white font-bold text-base">${Utils.escapeHtml(event.tenantName)} is Overdue</h3>
                <p class="text-slate-300 text-xs mt-1"><strong class="text-white">${Utils.escapeHtml(event.propertyName)}</strong> is <span class="text-red-400 font-bold">2 months behind</span> on rent.</p>
                <div class="mt-2.5 text-red-300 font-bold text-sm bg-red-950/60 py-1.5 rounded-lg border border-red-800/60">
                    Overdue: ${Utils.formatMoney(event.missedAmount)}
                </div>
            </div>

            <div class="space-y-2">
                <button type="button" data-action="demandTenantRentPayment" data-args="${safeEventPropId}, '${safeEventTenantId}'" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                    <span><i class="fas fa-hand-holding-usd mr-1.5"></i>Ask to Pay Overdue Rent</span>
                    <span class="text-[11px] text-blue-200">Attempt Recovery</span>
                </button>

                <button type="button" data-action="forgiveTenantRent" data-args="${safeEventPropId}, '${safeEventTenantId}'" class="w-full bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                    <span><i class="fas fa-heart text-amber-400 mr-1.5"></i>Forgive Debt</span>
                    <span class="text-[11px] text-slate-400">Waive ${Utils.formatMoney(event.missedAmount)}</span>
                </button>

                <button type="button" data-action="evictTenantFromEvent" data-args="${safeEventPropId}" class="w-full bg-red-900/50 hover:bg-red-800/70 border border-red-700 text-red-200 font-bold py-2.5 rounded-xl text-xs flex items-center justify-between px-3.5 transition">
                    <span><i class="fas fa-user-slash mr-1.5"></i>Evict Tenant</span>
                    <span class="text-[11px] text-red-300">Vacate</span>
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: `Tenant Overdue - ${Utils.escapeHtml(event.propertyName)}`,
        content: modalHtml,
        showCloseBtn: false
    });
};

// A delayed or repeated action must never consume a different tenant's decision.
function takeTenantEvent(types, propertyId, tenantId) {
    const queue = state.gameState?.pendingTenantEvents;
    const event = queue?.[0];
    if (!event || !types.includes(event.eventType) || String(event.propertyId) !== String(propertyId)) return null;
    if (tenantId != null && event.tenantId != null && String(event.tenantId) !== String(tenantId)) return null;
    return queue.shift();
}

export const demandTenantRepairPayment = (propertyId, tenantId) => {
    const user = state.gameState.user;
    const event = takeTenantEvent(['damage'], propertyId, tenantId);
    if (!event) return;
    const { repairCost } = event;
    propertyId = event.propertyId;

    const roll = Math.random();
    UI.closeAllModals();
    if (roll < 0.70) {
        addLog(`Asked tenant ${event ? event.tenantName : 'tenant'} to pay for repairs on ${event ? event.propertyName : 'property'}. They agreed and paid ${Utils.formatMoney(repairCost)}!`, 'good');
        UI.updateHeader(user);
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Repairs Covered!", `Tenant ${event ? Utils.escapeHtml(event.tenantName) : ''} agreed to pay the ${Utils.formatMoney(repairCost)} for property repairs.`, () => processNextTenantDefaultEvent());
    } else {
        const prop = (user.assets || []).find(a => a.id === propertyId);
        if (prop) prop.condition = Math.max(0, (prop.condition ?? 100) - 10);
        addLog(`Asked tenant ${event ? event.tenantName : 'tenant'} to pay for repairs, but they refused. Property condition decreased by 10%.`, 'bad');
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Payment Refused", `Tenant ${event ? Utils.escapeHtml(event.tenantName) : ''} refused to pay for repairs. Property condition decreased by 10%.`, () => processNextTenantDefaultEvent());
    }
};

export const forgiveTenantDamage = (propertyId, tenantId) => {
    const user = state.gameState.user;
    const event = takeTenantEvent(['damage'], propertyId, tenantId);
    if (!event) return;
    propertyId = event.propertyId;

    const prop = (user.assets || []).find(a => a.id === propertyId);
    if (prop) prop.condition = Math.max(0, (prop.condition ?? 100) - 10);

    addLog(`Forgave tenant ${event ? event.tenantName : ''} for property damage on ${event ? event.propertyName : 'property'} (-10% condition).`, 'neutral');
    if (typeof saveGame === 'function') saveGame();
    UI.hideModal();
    processNextTenantDefaultEvent();
};

export const demandTenantRentPayment = (propertyId, tenantId) => {
    const user = state.gameState.user;
    const queue = state.gameState.pendingTenantEvents || [];
    const event = queue[0];
    if (event?.eventType !== 'overdue' || String(event.propertyId) !== String(propertyId)
        || String(event.tenantId) !== String(tenantId)) return;
    const missedAmount = Number(event.missedAmount);
    if (!Number.isFinite(missedAmount) || missedAmount <= 0) return;
    queue.shift();

    const roll = Math.random();
    UI.closeAllModals();
    if (roll < 0.70) {
        const before = capturePreAgeSnapshot(user);
        user.money += missedAmount;
        addLog(`Demanded overdue rent from ${event ? event.tenantName : 'tenant'}. They paid back ${Utils.formatMoney(missedAmount)}!`, 'good');
        includeYearOutcome(state.gameState, before);
        UI.updateHeader(user);
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Rent Recovered!", `Tenant ${event ? Utils.escapeHtml(event.tenantName) : ''} apologized and paid the full ${Utils.formatMoney(missedAmount)} in overdue rent.`, () => processNextTenantDefaultEvent());
    } else {
        addLog(`Demanded overdue rent from ${event ? event.tenantName : 'tenant'}, but they were unable to pay ${Utils.formatMoney(missedAmount)}.`, 'bad');
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Payment Refused", `Tenant ${event ? Utils.escapeHtml(event.tenantName) : ''} claimed they cannot afford to pay the overdue rent.`, () => processNextTenantDefaultEvent());
    }
};

export const forgiveTenantRent = (propertyId, tenantId) => {
    const event = takeTenantEvent(['overdue'], propertyId, tenantId);
    if (!event) return;

    addLog(`Forgave overdue rent for tenant ${event ? event.tenantName : ''}.`, 'neutral');
    if (typeof saveGame === 'function') saveGame();
    UI.hideModal();
    processNextTenantDefaultEvent();
};

export const evictTenantFromEvent = (propertyId) => {
    const user = state.gameState.user;
    const event = takeTenantEvent(['damage', 'overdue'], propertyId);
    if (!event) return;
    propertyId = event.propertyId;

    if (event.eventType === 'damage') {
        const prop = (user.assets || []).find(a => a.id === propertyId);
        if (prop) prop.condition = Math.max(0, (prop.condition ?? 100) - 10);
    }

    const result = GameLogic.evictTenant(user, propertyId);
    if (state.gameState && Array.isArray(state.gameState.pendingTenantEvents)) {
        state.gameState.pendingTenantEvents = state.gameState.pendingTenantEvents.filter(e => e.propertyId !== propertyId);
    }
    UI.closeAllModals();
    if (typeof saveGame === 'function') saveGame();
    if (result.success) {
        addLog(`Evicted tenant ${result.tenantName} from ${result.propertyName}. Property is now vacant.`, 'bad');
        UI.updateHeader(user);
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Tenant Evicted", `You evicted ${Utils.escapeHtml(result.tenantName)} from ${Utils.escapeHtml(result.propertyName)}. The property is now vacant.`, () => processNextTenantDefaultEvent());
    } else {
        processNextTenantDefaultEvent();
    }
};

export const renewLeaseSameRate = (propertyId, tenantId) => {
    const user = state.gameState.user;
    const event = takeTenantEvent(['lease_expiration'], propertyId, tenantId);
    if (!event) return;
    const { requestedYears, currentRent } = event;
    propertyId = event.propertyId;

    const property = (user.assets || []).find(a => a.id === propertyId);
    if (property && property.tenant) {
        property.tenant.leaseYears = requestedYears;
        property.tenant.renewalPending = false;
    }

    addLog(`Renewed ${event ? event.tenantName : 'tenant'}'s lease on ${event ? event.propertyName : 'property'} for ${requestedYears} year(s) at ${Utils.formatMoney(currentRent)}/mo.`, 'good');
    if (typeof saveGame === 'function') saveGame();
    UI.hideModal();
    processNextTenantDefaultEvent();
};

export const renewLeaseWithIncrease = (propertyId, tenantId) => {
    const user = state.gameState.user;
    const event = takeTenantEvent(['lease_expiration'], propertyId, tenantId);
    if (!event) return;
    const { requestedYears, increasedRent } = event;
    propertyId = event.propertyId;

    const property = (user.assets || []).find(a => a.id === propertyId);

    const roll = Math.random();
    UI.closeAllModals();
    if (roll < 0.80) {
        if (property && property.tenant) {
            property.tenant.leaseYears = requestedYears;
            property.tenant.monthlyRent = increasedRent;
            property.tenant.renewalPending = false;
        }
        addLog(`Tenant ${event ? event.tenantName : 'tenant'} accepted the 5% rent increase (${Utils.formatMoney(increasedRent)}/mo) for a ${requestedYears}-year lease on ${event ? event.propertyName : 'property'}!`, 'good');
        UI.updateHeader(user);
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Increase Accepted!", `Tenant ${event ? Utils.escapeHtml(event.tenantName) : ''} accepted the 5% rent increase to ${Utils.formatMoney(increasedRent)}/month.`, () => processNextTenantDefaultEvent());
    } else {
        GameLogic.evictTenant(user, propertyId);
        if (state.gameState && Array.isArray(state.gameState.pendingTenantEvents)) {
            state.gameState.pendingTenantEvents = state.gameState.pendingTenantEvents.filter(e => e.propertyId !== propertyId);
        }
        addLog(`Tenant ${event ? event.tenantName : 'tenant'} rejected the 5% rent increase and moved out of ${event ? event.propertyName : 'property'}.`, 'neutral');
        UI.updateHeader(user);
        if (typeof saveGame === 'function') saveGame();
        UI.showModal("Increase Rejected", `Tenant ${event ? Utils.escapeHtml(event.tenantName) : ''} rejected the 5% rent increase and moved out. The property is now vacant.`, () => processNextTenantDefaultEvent());
    }
};

export const declineLeaseRenewal = (propertyId) => {
    const user = state.gameState.user;
    const event = takeTenantEvent(['lease_expiration'], propertyId);
    if (!event) return;
    propertyId = event.propertyId;

    GameLogic.evictTenant(user, propertyId);
    if (state.gameState && Array.isArray(state.gameState.pendingTenantEvents)) {
        state.gameState.pendingTenantEvents = state.gameState.pendingTenantEvents.filter(e => e.propertyId !== propertyId);
    }
    addLog(`Declined lease renewal for tenant ${event ? event.tenantName : 'tenant'} on ${event ? event.propertyName : 'property'}. Property is now vacant.`, 'neutral');
    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();
    UI.hideModal();
    processNextTenantDefaultEvent();
};

export function getAnnualManagerReportHtml(report, isAgeUpFlow = true) {
    const user = state.gameState?.user;
    const pm = user?.propertyManager;
    if (!pm || !report) return '';

    const propsList = report.properties || [];
    const propsHtml = propsList.map(p => `
        <div class="bg-slate-900/90 p-2.5 rounded-lg border border-slate-700/80 flex justify-between items-center text-xs">
            <div class="min-w-0 pr-2">
                <div class="font-bold text-white truncate">${Utils.escapeHtml(p.propertyName)}</div>
                <div class="text-[11px] text-slate-400 truncate">Tenant: <span class="text-slate-200">${Utils.escapeHtml(p.tenantName)}</span> · ${Utils.escapeHtml(p.note)}</div>
            </div>
            <div class="text-right shrink-0">
                <div class="text-green-400 font-bold">${Utils.formatMoney(p.gross)}</div>
                <div class="text-[10px] text-slate-400">Net: ${Utils.formatMoney(p.net)}</div>
            </div>
        </div>
    `).join('') || '<div class="text-xs text-slate-400 italic text-center py-2">No active rentals collected this year.</div>';

    const activityList = report.activity || [];
    const activityHtml = activityList.map(a => {
        const iconClass = String(a.icon || 'fa-info-circle').replace(/[^a-zA-Z0-9_\-\s]/g, '');
        return `
        <div class="text-xs text-slate-300 flex items-start gap-2 bg-slate-900/50 p-2 rounded-lg border border-slate-800">
            <i class="fas ${iconClass || 'fa-info-circle'} text-indigo-400 mt-0.5"></i>
            <span>${Utils.escapeHtml(a.text)}</span>
        </div>
    `;
    }).join('');

    const repairs = report.repairs || [];
    const pendingRepairs = repairs.filter(r => r.status === 'pending');

    const repairsHtml = repairs.map(r => {
        const safeRepairId = Utils.escapeHtml(r.id);
        const safeIcon = String(r.icon || 'fa-wrench').replace(/[^a-zA-Z0-9_\-\s]/g, '') || 'fa-wrench';
        let actionContent = '';
        if (r.status === 'approved') {
            actionContent = `<span class="bg-green-900/60 text-green-300 border border-green-700 text-[10px] uppercase px-2 py-0.5 rounded font-bold"><i class="fas fa-check mr-1"></i>Approved (${Utils.formatMoney(r.cost)})</span>`;
        } else if (r.status === 'declined') {
            actionContent = `<span class="bg-red-900/60 text-red-300 border border-red-700 text-[10px] uppercase px-2 py-0.5 rounded font-bold"><i class="fas fa-times mr-1"></i>Declined (-${r.conditionLoss}% Cond)</span>`;
        } else {
            const canAfford = (user?.money || 0) >= r.cost;
            actionContent = `
                <div class="flex items-center gap-2">
                    <button type="button" data-action="approveManagerRepairAction" data-args="'${safeRepairId}'"
                        ${canAfford ? '' : 'disabled'}
                        class="${canAfford ? 'bg-green-600 hover:bg-green-500 text-white' : 'bg-slate-700 opacity-50 cursor-not-allowed text-slate-400'} px-2.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1">
                        <i class="fas fa-wrench"></i> Approve (${Utils.formatMoney(r.cost)})
                    </button>
                    <button type="button" data-action="declineManagerRepairAction" data-args="'${safeRepairId}'"
                        class="bg-slate-700 hover:bg-slate-600 text-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-bold transition">
                        Decline
                    </button>
                </div>
            `;
        }

        return `
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-700/80 space-y-2">
                <div class="flex justify-between items-start gap-2">
                    <div class="min-w-0">
                        <div class="font-bold text-white text-xs flex items-center gap-1.5">
                            <i class="fas ${safeIcon} text-amber-400"></i>
                            ${Utils.escapeHtml(r.type)}
                        </div>
                        <div class="text-[11px] text-slate-400 truncate">${Utils.escapeHtml(r.propertyName)} · ${Utils.escapeHtml(r.tenantName)}</div>
                    </div>
                    <span class="text-amber-300 font-bold text-xs shrink-0">${Utils.formatMoney(r.cost)}</span>
                </div>
                <p class="text-[11px] text-slate-300">${Utils.escapeHtml(r.desc)}</p>
                <div class="flex justify-between items-center pt-1 border-t border-slate-800 text-[10px] text-slate-400 gap-2 flex-wrap">
                    <span>+${r.conditionGain}% if approved / -${r.conditionLoss}% if declined</span>
                    <div>${actionContent}</div>
                </div>
            </div>
        `;
    }).join('');

    const approveAllBtn = pendingRepairs.length > 1 ? `
        <button type="button" data-action="approveAllManagerRepairsAction" class="w-full bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-1.5 mb-2">
            <i class="fas fa-check-double"></i> Approve All Pending Repairs (${pendingRepairs.length})
        </button>
    ` : '';

    return `
        <div class="space-y-3.5 text-left">
            <!-- MANAGER HEADER -->
            <div class="bg-indigo-950/60 p-3.5 rounded-xl border border-indigo-700/60 flex items-center gap-3">
                <div class="w-12 h-12 rounded-full overflow-hidden border-2 border-indigo-400 bg-slate-800 shrink-0">
                    ${renderAvatar(pm)}
                </div>
                <div class="min-w-0">
                    <h3 class="text-white font-bold text-base truncate">${Utils.escapeHtml(pm.name)}</h3>
                    <p class="text-indigo-300 text-xs font-semibold">Annual Rental Portfolio Report · Age ${report.age}</p>
                </div>
            </div>

            <!-- FINANCIAL SUMMARY -->
            <div class="bg-slate-800 p-3 rounded-xl border border-slate-700 grid grid-cols-3 gap-2 text-center">
                <div class="bg-slate-900/80 p-2 rounded-lg border border-slate-700/50">
                    <div class="text-[9px] uppercase font-bold text-slate-400">Gross Rent</div>
                    <div class="text-green-400 font-bold text-xs mt-0.5">${Utils.formatMoney(report.gross)}</div>
                </div>
                <div class="bg-slate-900/80 p-2 rounded-lg border border-slate-700/50">
                    <div class="text-[9px] uppercase font-bold text-amber-400">10% Fee</div>
                    <div class="text-amber-400 font-bold text-xs mt-0.5">-${Utils.formatMoney(report.fee)}</div>
                </div>
                <div class="bg-slate-900/80 p-2 rounded-lg border border-slate-700/50">
                    <div class="text-[9px] uppercase font-bold text-emerald-400">Net to You</div>
                    <div class="text-emerald-300 font-bold text-xs mt-0.5">+${Utils.formatMoney(report.net)}</div>
                </div>
            </div>

            <!-- REPAIRS (Shown prominently above accordions when present) -->
            ${repairs.length > 0 ? `
                <div class="bg-slate-800 p-3 rounded-xl border border-slate-700 space-y-2">
                    <div class="flex justify-between items-center">
                        <div class="text-slate-300 font-bold uppercase text-[10px] flex items-center gap-1.5">
                            <i class="fas fa-tools text-amber-400"></i> Repair Requests (${repairs.length})
                        </div>
                        ${pendingRepairs.length > 0 ? '<span class="text-[10px] text-amber-400 font-bold">Action Needed</span>' : '<span class="text-[10px] text-green-400 font-bold">All Resolved</span>'}
                    </div>
                    ${approveAllBtn}
                    <div class="space-y-2">${repairsHtml}</div>
                </div>
            ` : ''}

            <!-- PER PROPERTY RENT ACCORDION -->
            <details class="bg-slate-800 rounded-xl border border-slate-700">
                <summary class="px-3.5 py-2.5 text-slate-300 font-bold uppercase text-[10px] flex items-center justify-between cursor-pointer select-none">
                    <span class="flex items-center gap-1.5"><i class="fas fa-building text-indigo-400"></i> Collected Rent by Property (${propsList.length})</span>
                    <span class="text-emerald-300">+${Utils.formatMoney(report.net)}</span>
                </summary>
                <div class="px-3 pb-3 space-y-1.5 max-h-40 overflow-y-auto">${propsHtml}</div>
            </details>

            <!-- ACTIVITY ACCORDION -->
            ${activityHtml ? `
                <details class="bg-slate-800 rounded-xl border border-slate-700">
                    <summary class="px-3.5 py-2.5 text-slate-300 font-bold uppercase text-[10px] flex items-center justify-between cursor-pointer select-none">
                        <span class="flex items-center gap-1.5"><i class="fas fa-clipboard-check text-indigo-400"></i> Portfolio Activity (${activityList.length})</span>
                    </summary>
                    <div class="px-3 pb-3 space-y-1.5 max-h-36 overflow-y-auto">${activityHtml}</div>
                </details>
            ` : ''}

            ${isAgeUpFlow ? `
                <div class="pt-1">
                    <button type="button" data-action="dismissManagerReportAction" class="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl text-xs transition shadow-lg shadow-indigo-900/40">
                        <i class="fas fa-check mr-1.5"></i> Done & Continue
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

function updateManagerReportModal(report) {
    const isAgeUpFlow = Array.isArray(state.gameState?.pendingTenantEvents) && state.gameState.pendingTenantEvents[0]?.eventType === 'manager_report';
    const user = state.gameState?.user;
    const pm = user?.propertyManager;
    const title = pm ? `Annual Report from ${Utils.escapeHtml(pm.name)}` : "Annual Rental Report";
    UI.replaceModalContent(title, getAnnualManagerReportHtml(report, isAgeUpFlow), { showCloseBtn: !isAgeUpFlow });
}

export const renderAnnualManagerReportModal = (report, isAgeUpFlow = true) => {
    const user = state.gameState?.user;
    const pm = user?.propertyManager;
    const title = pm ? `Annual Report from ${Utils.escapeHtml(pm.name)}` : "Annual Rental Report";
    const content = getAnnualManagerReportHtml(report, isAgeUpFlow);

    UI.showCustomModal({
        title,
        content,
        showCloseBtn: !isAgeUpFlow
    });
};

export const viewLastManagerReport = () => {
    const user = state.gameState?.user;
    if (!user || !user.propertyManager || !user.propertyManager.lastReport) {
        UI.showModal("No Report Available", "Your property manager hasn't submitted an annual report yet. You will receive one after you age up.");
        return;
    }
    renderAnnualManagerReportModal(user.propertyManager.lastReport, false);
};

export const approveManagerRepairAction = (repairId) => {
    const user = state.gameState?.user;
    if (!user) return;
    const before = capturePreAgeSnapshot(user);
    const result = GameLogic.resolveManagerRepair(user, repairId, true);
    if (!result.success) {
        UI.showModal("Repair Failed", result.reason);
        return;
    }
    includeYearOutcome(state.gameState, before);
    captureAnnualSnapshot(state.gameState);
    saveGame();
    UI.updateHeader(user);
    updateManagerReportModal(user.propertyManager?.lastReport);
};

export const declineManagerRepairAction = (repairId) => {
    const user = state.gameState?.user;
    if (!user) return;
    const result = GameLogic.resolveManagerRepair(user, repairId, false);
    if (!result.success) {
        UI.showModal("Action Failed", result.reason);
        return;
    }
    captureAnnualSnapshot(state.gameState);
    saveGame();
    UI.updateHeader(user);
    updateManagerReportModal(user.propertyManager?.lastReport);
};

export const approveAllManagerRepairsAction = () => {
    const user = state.gameState?.user;
    if (!user) return;
    const pending = GameLogic.getPendingManagerRepairs(user);
    if (pending.length === 0) return;

    const before = capturePreAgeSnapshot(user);
    let approvedCount = 0;
    for (const r of pending) {
        const res = GameLogic.resolveManagerRepair(user, r.id, true);
        if (res.success) {
            approvedCount++;
        } else {
            break;
        }
    }
    if (approvedCount > 0) {
        includeYearOutcome(state.gameState, before);
        captureAnnualSnapshot(state.gameState);
        saveGame();
        UI.updateHeader(user);
    }
    updateManagerReportModal(user.propertyManager?.lastReport);
};

export const dismissManagerReportAction = () => {
    const queue = state.gameState?.pendingTenantEvents;
    if (queue && queue.length > 0 && queue[0].eventType === 'manager_report') {
        queue.shift();
    }
    UI.closeAllModals();
    processNextTenantDefaultEvent();
};
