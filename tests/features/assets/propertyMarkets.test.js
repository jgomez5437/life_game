import { jest } from '@jest/globals';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { state } from '../../../public/src/core/state.js';
import { buildExportSavePayload, parseAndSanitizeImportedSave } from '../../../public/src/core/saveJsonIo.js';
import { COUNTRIES_DATA } from '../../../public/src/ui/utils.js';
import { UI } from '../../../public/src/ui/ui.js';
import { propertyIcon } from '../../../public/src/ui/propertyIcons.js';
import {
    renderRealEstateDealer, openRealEstateDetailsModal, buyPropertyCash, buyPropertyMortgage
} from '../../../public/src/features/assets/goShoppingScreen.js';
import { renderAssets, renderPropertyManager, openSellPropertyModal, submitPropertyListing, acceptBuyerOffer } from '../../../public/src/features/assets/assetsScreen.js';

const listings = city => GameLogic.getPropertyCatalog(city);
const types = city => listings(city).map(p => p.type);
const catalog = GameLogic.PROPERTIES_FOR_SALE;

test('every playable city gets local choices and every listing has distinct, valid SVG artwork', () => {
    const offered = new Set();
    for (const city of COUNTRIES_DATA.flatMap(country => country.cities)) {
        const props = listings(city);
        expect(props.some(p => p.market)).toBe(true);
        expect(props.map(p => p.price)).toEqual(props.map(p => p.price).sort((a,b) => a-b));
        props.forEach(p => offered.add(p.id));
    }
    expect(offered.size).toBe(catalog.length);
    const art = new Set();
    for (const prop of catalog) {
        const svg = new DOMParser().parseFromString(propertyIcon(prop.type), 'image/svg+xml').documentElement;
        expect(svg.localName).toBe('svg');
        expect(svg.getAttribute('viewBox')).toBe('0 0 128 128');
        art.add(svg.innerHTML);
    }
    expect(art.size).toBe(catalog.length);
    expect(propertyIcon('retired')).toBe(propertyIcon('house'));
});

test('regional choices follow geography and unknown locations keep standard listings', () => {
    expect(types('Miami')).toEqual(expect.arrayContaining(['estate','cottage','oceanview']));
    expect(types('Tucson')).toEqual(expect.arrayContaining(['adobe','chalet']));
    expect(types('Chicago')).toContain('cabin');
    expect(types('Venice')).toContain('canal');
    expect(types('Paris')).toContain('loft');
    expect(types('Tucson')).not.toContain('estate');
    expect(listings(undefined)).toEqual(catalog.filter(p => !p.market));
});

describe('property purchase and relocation', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = `<main id="game-container"></main>
            <div id="modal-overlay" class="hidden"><h2 id="modal-title"></h2>
            <button id="modal-close-btn"></button><div id="modal-content"></div><div id="modal-actions"></div></div>`;
        UI.closeAllModals();
        state.gameState = {
            _slotId: 'slot_1', lifeLog: [], snapshots: [],
            user: { username: 'Sam', country: 'United States', city: 'Miami', age: 30, health: 100,
                money: 2000000, assets: [], jobTitle: 'Engineer', jobSalary: 300000, happiness: 75 }
        };
    });

    test.each([buyPropertyCash, buyPropertyMortgage])('%p keeps the property and its original city after moving and restoring', buy => {
        renderRealEstateDealer();
        expect(document.querySelectorAll('[data-action="openRealEstateDetailsModal"] svg')).toHaveLength(listings('Miami').length);
        openRealEstateDetailsModal(8);
        expect(document.querySelector('#modal-content svg')).not.toBeNull();
        buy(8);
        const user = state.gameState.user;
        const cottage = user.assets[0];
        expect(cottage).toMatchObject({ type: 'cottage', city: 'Miami', category: 'property', value: 360000 });
        if (buy === buyPropertyCash) {
            expect(user.money).toBe(1640000);
            expect(cottage.mortgage).toBeNull();
        } else {
            expect(cottage.mortgage.monthlyPayment).toBe(GameLogic.calculateMonthlyMortgage(360000));
        }
        expect(GameLogic.moveCountry(user, 'Germany', 'Munich').success).toBe(true);
        const parsed = parseAndSanitizeImportedSave(JSON.stringify(buildExportSavePayload(state.gameState)));
        expect(parsed.success).toBe(true);
        state.gameState = parsed.gameState;
        UI.closeAllModals();
        renderRealEstateDealer();
        expect(document.getElementById('game-container').textContent).not.toContain('Seaside Cottage');
        expect(document.getElementById('game-container').textContent).toContain('Mountain Chalet');
        renderAssets();
        const card = document.querySelector('[data-action="renderPropertyManager"]');
        expect(card.textContent).toContain('Miami');
        expect(card.querySelector('svg')).not.toBeNull();
        renderPropertyManager(cottage.id);
        expect(document.getElementById('game-container').textContent).toContain('Miami');
        const restored = state.gameState.user;
        expect(GameLogic.calculatePropertySaleTiers(restored.assets[0]).length).toBeGreaterThan(0);
        expect(GameLogic.acceptTenantLease(restored, cottage.id, 'applicant_reliable')).toMatchObject({
            success: true, propertyName: 'Seaside Cottage (Miami)'
        });
        GameLogic.processMortgagePayments(restored);
        GameLogic.updateOwnedProperties(restored);
        expect(restored.assets[0]).toMatchObject({ city: 'Miami', type: 'cottage', isRented: true });
        if (buy === buyPropertyMortgage) expect(restored.assets[0].mortgage.remainingBalance).toBeLessThan(360000);
    });

    test('out-of-market listings and underage buyers cannot bypass the dealer', () => {
        const user = state.gameState.user;
        openRealEstateDetailsModal(8);
        user.city = 'Tucson';
        for (const action of [openRealEstateDetailsModal, buyPropertyCash, buyPropertyMortgage]) {
            action(8);
            expect(document.getElementById('modal-title').textContent).toBe('Listing Unavailable');
        }
        user.age = 17;
        buyPropertyCash(11);
        buyPropertyMortgage(11);
        expect(state.gameState.user.assets).toEqual([]);
        expect(state.gameState.user.money).toBe(2000000);
    });

    test.each([
        ['below', 'Cash due at sale', -54000],
        ['above', 'Capital gains tax', 55080]
    ])('a %s market offer matches the balance change and only affects the selected city', (tier, label, delta) => {
        buyPropertyMortgage(8);
        const miamiId = state.gameState.user.assets[0].id;
        state.gameState.user.city = 'Los Angeles';
        buyPropertyCash(8);
        const [miami, la] = state.gameState.user.assets;
        expect(miami.id).not.toBe(la.id);
        state.gameState.pendingTenantEvents = [{ propertyId: miamiId }, { propertyId: la.id }];
        const before = state.gameState.user.money;
        UI.closeAllModals();
        openSellPropertyModal(miamiId);
        expect(document.getElementById('modal-content').textContent).toContain('Seaside Cottage (Miami)');
        const roll = jest.spyOn(Math, 'random').mockReturnValueOnce(0);
        try {
            submitPropertyListing(miamiId, tier);
        } finally {
            roll.mockRestore();
        }
        const preview = document.getElementById('modal-content').textContent;
        expect(preview).toContain(label);
        expect(preview).toContain(Math.abs(delta).toLocaleString('en-US'));
        acceptBuyerOffer(miamiId);
        expect(state.gameState.user.money).toBe(before + delta);
        expect(state.gameState.user.assets).toEqual([la]);
        expect(state.gameState.pendingTenantEvents).toEqual([{ propertyId: la.id }]);
    });

    test('every local property can be bought in an eligible city and shown in the manager', () => {
        const cities = COUNTRIES_DATA.flatMap(country => country.cities);
        for (const prop of catalog) {
            const user = state.gameState.user;
            user.city = cities.find(city => listings(city).includes(prop));
            user.money = prop.price;
            buyPropertyCash(prop.id);
            const owned = state.gameState.user.assets.at(-1);
            expect(owned).toMatchObject({ city: user.city, type: prop.type, name: prop.name });
            expect(state.gameState.user.money).toBe(0);
            UI.closeAllModals();
            renderPropertyManager(owned.id);
            expect(document.querySelector('#game-container svg').innerHTML).toContain('<path');
            expect(document.getElementById('game-container').textContent).toContain(prop.name);
        }
    });

    test('legacy beachfront homes remain manageable inland without inventing a location', () => {
        const user = state.gameState.user;
        user.city = 'Tucson';
        user.assets.push({id: 125, category: 'property', type: 'estate', name: 'Beachfront Estate', value: 6500000});
        renderPropertyManager(125);
        const screen = document.getElementById('game-container');
        expect(screen.querySelector('svg')).not.toBeNull();
        expect(screen.textContent).toContain('Beachfront Estate');
        expect(screen.textContent).not.toContain('Tucson');
    });
});
