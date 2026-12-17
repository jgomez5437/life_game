import { state } from '../../../public/src/core/state.js';
import { UI } from '../../../public/src/ui/ui.js';
import { businessIcon } from '../../../public/src/ui/businessIcons.js';
import { BUSINESS_INDUSTRIES, HQ_TIERS } from '../../../public/src/features/business/businessTypes.js';
import { renderBusinessSetup, initBusiness } from '../../../public/src/features/business/createBusinessScreen.js';
import { setBusinessTab, openHQUpgradeModal, upgradeHQTier } from '../../../public/src/features/business/businessDashboard.js';

const icons = container => [...document.querySelectorAll(`#${container} [data-business-icon]`)]
    .map(svg => svg.dataset.businessIcon);

test('each headquarters and industry has unique, valid artwork at dashboard size', () => {
    const catalog = [...HQ_TIERS, ...Object.values(BUSINESS_INDUSTRIES)];
    const designs = new Set();
    for (const { id } of catalog) {
        const svg = new DOMParser().parseFromString(businessIcon(id), 'image/svg+xml').documentElement;
        expect(svg.localName).toBe('svg');
        expect(svg.getAttribute('data-business-icon')).toBe(id);
        expect(svg.getAttribute('width')).toBe('48');
        expect(svg.getAttribute('aria-hidden')).toBe('true');
        expect(svg.innerHTML).not.toMatch(/undefined|NaN/);
        designs.add(svg.innerHTML);
    }
    expect(designs.size).toBe(catalog.length);
    expect(businessIcon('<script>')).not.toContain('<script>');
});

beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = `<main id="game-container"></main>
        <div id="modal-overlay" class="hidden"><div id="modal-title"></div>
        <div id="modal-content"></div><div id="modal-actions"></div></div>`;
    UI.closeAllModals();
    state.gameState = {
        _slotId: 'slot_1', lifeLog: [], snapshots: [],
        user: { username: 'Sam', age: 30, city: 'Miami', country: 'United States',
            money: 10000000, health: 100, happiness: 70, assets: [], relationships: [] }
    };
});

test('clicking industry artwork, founding and relocating keep both dashboard views in sync', async () => {
    await import('../../../public/src/core/actionRouter.js');
    renderBusinessSetup();
    expect(icons('game-container')).toEqual(Object.keys(BUSINESS_INDUSTRIES));
    for (const id of Object.keys(BUSINESS_INDUSTRIES)) {
        const target = document.querySelector(`#ind-${id} svg path`);
        target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(state.gameState.user.industry).toBe(id);
    }
    const industry = state.gameState.user.industry;
    document.getElementById('inp-comp-name').value = 'Harbor Works';
    initBusiness();
    expect(icons('game-container')).toEqual([industry, 'garage']);
    const slots = JSON.parse(localStorage.getItem('life_game_slots'));
    expect(slots.slots.slot_1.data.user).toMatchObject({ industry, hqTier: 'garage', hasBusiness: true });
    state.gameState.user.compCash = 10000000;
    for (const tier of HQ_TIERS.slice(1)) {
        setBusinessTab('operations');
        openHQUpgradeModal();
        expect(icons('modal-content')).toEqual(HQ_TIERS.map(h => h.id));
        const balance = state.gameState.user.compCash;
        upgradeHQTier(tier.id);
        upgradeHQTier(tier.id); // A second click must not buy the same move twice.
        expect(state.gameState.user.compCash).toBe(balance - tier.cost);
        expect(icons('game-container')).toEqual([industry, tier.id]);
        setBusinessTab('overview');
        expect(icons('game-container')).toEqual([industry, tier.id]);
    }
});

test('relocating checks capacity and funds before charging or changing artwork', () => {
    UI.closeAllModals();
    state.gameState = {
        user: { hasBusiness: true, employees: 6, compCash: 40000, hqTier: 'incubator', employeeMorale: 70 }
    };
    openHQUpgradeModal();
    const modal = document.getElementById('modal-content');
    expect(modal.textContent).toContain('Too small for current staff');
    expect(modal.querySelector('[data-action="upgradeHQTier"][data-args*="garage"]')).toBeNull();
    upgradeHQTier('garage');
    upgradeHQTier('office_park');
    expect(state.gameState.user).toMatchObject({ compCash: 40000, hqTier: 'incubator', employeeMorale: 70 });
    UI.closeAllModals();
});

test('an obsolete HQ in a save shows the same fallback on the dashboard and relocation list', () => {
    Object.assign(state.gameState.user, {
        companyName: 'Old Works', industry: 'tech_saas', hasBusiness: true,
        employees: 5, hqTier: 'obsolete', compCash: 50000
    });
    setBusinessTab('overview');
    expect(icons('game-container')).toEqual(['tech_saas', 'garage']);
    openHQUpgradeModal();
    const garage = document.querySelector('#modal-content [data-business-icon="garage"]');
    expect(garage.parentElement.parentElement.textContent).toContain('Current');
    UI.closeAllModals();
});
