import { employee, candidate } from '../../core/clubPeople.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { renderPersonInteraction } from '../../core/lazyActions.js';
import { state, addLog } from '../../core/state.js';
import { changeStaff } from '../../core/clubMembership.js';
import { tiers, tierNumber, currentTier, roles, payroll, suspended } from '../../core/clubBenefits.js';
import { calculateUserMonthlyOutflow, calculateNetWorth } from '../../core/logic/cashflowTaxLogic.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { clubIcon } from '../../ui/clubIcons.js';

const money = n => Utils.formatMoney(n);

export function tierStyle(tier) {
    return `--club-accent:${tier.color};--club-bg:${tier.bg}`;
}

export function membershipSummary(user, worth) {
    const rank = tierNumber(user);
    const tier = currentTier(user);
    const next = tiers[rank];
    return `<div class="club-rank">
        ${clubIcon('tier' + rank)}
        <div><small>${user.clubPromotion ? 'New tier' : 'Current tier'}</small>
        <strong>${tier.name}</strong></div>
        <button type="button" data-action="openPrivateClub" data-args="'tiers'">All tiers</button>
    </div>
    <p>Gold is yours for life. Higher tiers reflect your net worth on each birthday.</p>
    ${next ? `<progress aria-label="Progress to ${next.name}" value="${Math.min(next.threshold, Math.max(0, worth))}" max="${next.threshold}"></progress>
        <p>${money(worth)} net worth · ${next.name} at ${money(next.threshold)}</p>`
        : `<p>${money(worth)} net worth · Highest tier</p>`}`;
}

export function refreshMembership(user) {
    const summary = document.getElementById('club-membership');
    if (summary) summary.innerHTML = membershipSummary(user, calculateNetWorth(user));
}

export function showDirectory(user) {
    const rank = tierNumber(user);
    const cards = tiers.map((tier, i) => {
        return `<article class="club-panel" style="${tierStyle(tier)}">
            <div class="club-rank">${clubIcon('tier' + (i + 1))}
            <div><small>${rank === i + 1 ? 'Current' : i === 0 ? 'Permanent' : 'Annual'} · ${money(tier.threshold)}</small>
            <strong>${tier.name}</strong></div></div>
        </article>`;
    }).join('');
    UI.showCustomModal({ title: 'Membership tiers', showCloseBtn: true,
        content: `<div class="club-directory"><p>Gold is permanent. Higher tiers can rise or fall each birthday. Only your card and emblem change. All members get the same access and prices.</p>${cards}</div>` });
}

function staffRow(user, role) {
    const hired = employee(user, role.id);
    const active = Boolean(hired);
    const person = hired ?? candidate(user, role);
    const price = role.salary;
    const reason = user.age < 18 ? 'Available at 18'
        : !active && user.money < price ? 'Insufficient cash' : '';
    const action = active ? 'Dismiss' : 'Hire';
    return `<article class="club-offer" data-staff-role="${role.id}">
        <div class="staff-portrait">${renderAvatar(person)}<span>${clubIcon(role.id)}</span></div>
        <div><strong>${role.name}</strong>
        <p class="staff-name">${Utils.escapeHtml(person.name)} · ${person.age}</p>
        <p>${active ? 'Employed' : 'Available'} · ${money(price)}/yr</p>
        <p>${role.benefit}</p>
        ${active ? `<p>${Utils.escapeHtml(person.type)} · Relationship ${person.status}%</p>
            <button type="button" data-action="manageClubStaff" data-args="'${role.id}', 'Interact'">Interact</button>` : ''}
        <button type="button" data-action="manageClubStaff" data-args="'${role.id}', '${action}'" ${reason ? 'disabled' : ''}>${reason || action}</button></div>
    </article>`;
}

export function showStaff(user, focusRole) {
    const cost = payroll(user);
    UI.showCustomModal({ title: 'Personal Staff', showCloseBtn: true,
        content: `<div class="club-panel" style="${tierStyle(currentTier(user))}">
        <small>${user.clubStaff?.length || 0} employed · ${money(user.money)} cash</small>
        <h3>${money(cost)} / year</h3>
        <p>${money(cost / 12)} monthly equivalent. One hire per role. Fixed salaries are paid upfront and renewed automatically each birthday in hiring order. Unaffordable contracts end.</p>
        ${roles.map(role => staffRow(user, role)).join('')}</div>` });
    if (focusRole && roles.some(role => role.id === focusRole)) {
        const row = document.querySelector(`#modal-content [data-staff-role="${focusRole}"]`);
        row?.querySelector('button:enabled')?.focus({ preventScroll: true });
        row?.scrollIntoView?.({ block: 'nearest' });
    }
}

export function manageClubStaff(id, action) {
    const user = state.gameState?.user;
    const role = roles.find(r => r.id === id);
    const hire = action === 'Hire';
    if (action === 'Interact' && user?.clubMember && role && !suspended(user)) {
        const person = employee(user, id);
        if (!person || !user.clubStaff?.includes(id)) return;
        UI.closeAllModals();
        return renderPersonInteraction(person.id, 'returnToClubStaff');
    }
    if (!role || !user || user.age < 18 || suspended(user) || !user.clubMember ||
        (!hire && action !== 'Dismiss') || Boolean(user.clubStaff?.includes(id)) === hire) return;
    const price = role.salary;
    if (hire && user.money < price) return;
    const terms = hire ? `Pay ${money(price)} now for one year. Renews automatically each birthday while affordable. No refunds. Services and renewals pause in prison.<br>Cash remaining · ${money(user.money - price)}`
        : 'Benefits end immediately. No refund will be issued. You can still find them in Relationships.';
    const person = hire ? candidate(user, role) : employee(user, id);
    if (!person) return;
    UI.showConfirm(`${action} ${person.name}?`, `${role.name} · ${role.benefit}<br>${terms}<br>New annual payroll · ${money(payroll(user) + (hire ? price : -price))}`, action, () => {
        UI.closeAllModals();
        if (state.gameState?.user !== user || !changeStaff(user, id, hire)) {
            return UI.showModal('Personal Staff', 'The contract changed. No payment was taken.');
        }
        addLog(hire ? `Hired ${person.name} as my ${role.name} for ${money(price)} a year.` : `Dismissed ${person.name}, my ${role.name}.`);
        user.monthlyOutflow = calculateUserMonthlyOutflow(user);
        saveGame();
        UI.updateHeader(state.gameState.user);
        refreshMembership(state.gameState.user);
        showStaff(state.gameState.user, id);
    });
}
