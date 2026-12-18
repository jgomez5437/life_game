import { currentTier, spaLimit, suspended } from '../../core/clubBenefits.js';
import { membershipSummary, refreshMembership, tierStyle, showDirectory, showStaff } from './clubStaff.js';
import { state, addLog } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { checkClubMembership } from '../../core/clubMembership.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { clubIcon } from '../../ui/clubIcons.js';
import { vehicleIcon, vehiclePaints, paintKey } from '../../ui/vehicleIcons.js';
import { offers, quote, purchase, availableTo } from './clubOffers.js';

const sections = {
    islands: ['Private islands', 18],
    cars: ['Hypercars', 16],
    retreats: ['Spa retreats', 0],
    staff: ['Personal staff', 18]
};

export function previewClubPaint(id, paint) {
    const art = document.getElementById('club-car-' + id);
    if (art) art.innerHTML = vehicleIcon(id, paint);
}

export function renderPrivateClub() {
    const user = state.gameState?.user;
    if (!user || suspended(user) || user.lifeStatus === 'Deceased') return false;
    const worth = checkClubMembership(state.gameState);
    if (!user.clubMember) return false;

    UI.updateBottomNav('more');
    UI.renderScreen(`<div id="private-club-screen" class="fade-in max-w-lg mx-auto pb-6">
        <button type="button" data-action="renderMoreDashboard" data-args="'privateClub'"
            class="mb-3 text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
            <i class="fas fa-arrow-left"></i> Back to More
        </button>
        <section class="club-panel" aria-label="The Private Club" style="${tierStyle(currentTier(user))}">
            <h3>The Private Club</h3>
            <div id="club-membership">${membershipSummary(user, worth)}</div>
            <div class="club-choices">${Object.entries(sections).map(([key, [name]]) =>
                `<button type="button" data-action="openPrivateClub" data-args="'${key}'">
                    ${key === 'cars' ? vehicleIcon(101, 'red') : clubIcon(key)}${name}</button>`).join('')}
            </div>
        </section>
    </div>`);
    document.querySelector('#private-club-screen [data-action="renderMoreDashboard"]')?.focus();
    return true;
}

function offerRow(user, item) {
    const { gains, error, price: cost } = quote(user, item);
    const car = item.type === 'hypercar';
    const ownedAsset = user.assets?.find(asset => asset.clubId === item.id);
    const art = car ? vehicleIcon(item.id, ownedAsset?.paint) : clubIcon(item.id);
    const owned = Boolean(ownedAsset);
    const price = Utils.formatMoney(cost);
    return `<article class="club-offer">
        <div class="club-art" ${car ? `id="club-car-${item.id}"` : ''}>${art}</div>
        <div><strong>${item.name}</strong>
            <p>${gains || item.city || 'Collector edition'}${error && !owned ? ' · ' + price : ''}</p>
            ${car && !owned ? `<select data-action="previewClubPaint" data-args="${item.id}" aria-label="Paint for ${item.name}" id="club-paint-${item.id}">
                ${Object.entries(vehiclePaints).map(([key, paint]) =>
                    `<option value="${key}">${paint.label} paint</option>`).join('')}</select>` : ''}
            <button type="button" data-action="chooseClubOffer" data-args="${item.id}" ${error ? 'disabled' : ''}>
                ${owned ? 'Owned' : error || (item.boosts ? 'Book' : 'Buy') + ' · ' + price}
            </button>
        </div>
    </article>`;
}

export function openPrivateClub(group) {
    const user = state.gameState?.user;
    if (!user?.clubMember || suspended(user)) return;
    if (user.clubPromotion) {
        user.clubPromotion = false;
        const label = document.querySelector('.club-rank small');
        if (label) label.textContent = 'Lifetime member';
    }
    if (group === 'tiers') return showDirectory(user);
    if (group === 'staff') return showStaff(user);
    if (!Object.hasOwn(sections, group)) return;
    const [title, age] = sections[group];
    const note = group === 'retreats' ? `${Math.max(0, spaLimit(user) - (user.clubRetreats || 0))} of ${spaLimit(user)} visits left this year. Gains reflect your current stats.`
        : group === 'cars' ? 'Own a club car to unlock private track days.'
        : 'Own an island to unlock getaways and parties.';
    const rows = offers.filter(item => item.group === group &&
        (!item.boosts || group === 'retreats' || availableTo(user, item)));
    UI.showCustomModal({
        title,
        content: `<div class="club-panel" style="${tierStyle(currentTier(user))}"><small>Cash · ${Utils.formatMoney(user.money)}</small>
            <p>${user.age < age ? 'Available at age ' + age + '.' : note}</p>
            ${user.age < age ? '' : rows.map(item => offerRow(user, item)).join('')}</div>`,
        showCloseBtn: true
    });
}

export function chooseClubOffer(id) {
    const user = state.gameState?.user;
    const item = offers.find(entry => entry.id === id);
    if (!item || !availableTo(user, item)) return;
    const { gains, error, price: cost } = quote(user, item);
    if (error) return UI.showModal('Private Club', error);
    const paint = paintKey(document.getElementById('club-paint-' + id)?.value);
    const name = item.name + (item.group === 'cars' && !item.boosts ? ' · ' + vehiclePaints[paint].label : '');
    const price = Utils.formatMoney(cost);
    const details = gains ? '<br>' + gains : '';
    UI.showConfirm(name, `Pay ${price} in cash?${details}<br>Remaining cash · ${Utils.formatMoney(user.money - cost)}`,
        item.boosts ? 'Confirm booking' : 'Confirm purchase', () => {
            if (state.gameState?.user !== user || quote(user, item).price !== cost || !purchase(user, id, paint)) {
                UI.closeAllModals();
                return UI.showModal('Private Club', 'This offer is no longer available. No payment was taken.');
            }
            const message = `${item.boosts ? 'Booked' : 'Purchased'} ${name} for ${price}.`;
            addLog(message + (gains ? ' ' + gains : ''), 'good');
            saveGame();
            UI.updateHeader(state.gameState.user);
            refreshMembership(state.gameState.user);
            UI.closeAllModals();
            openPrivateClub(item.group);
            UI.showModal('Private Club', message + details);
        });
}
