import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { state } from '../../../public/src/core/state.js';
import { buildExportSavePayload, parseAndSanitizeImportedSave } from '../../../public/src/core/saveJsonIo.js';
import { UI } from '../../../public/src/ui/ui.js';
import { jewelryIcon } from '../../../public/src/ui/jewelryIcons.js';
import { renderShoppingHub, renderJewelryDealer, openJewelryDetailsModal, buyJewelry } from '../../../public/src/features/assets/goShoppingScreen.js';
import { renderAssets, renderJewelryManager, toggleWearJewelry, toggleInsureJewelry, sellJewelry, openGiftJewelryModal, confirmGiftJewelry } from '../../../public/src/features/assets/assetsScreen.js';
import { handleProposeAction, openRingSelectionModal, proposeWithRing } from '../../../public/src/features/relationships/relationshipScreen.js';

const items = GameLogic.JEWELRY_FOR_SALE;
const counts = {ring:14, watch:15, necklace:8, earrings:6, bracelet:6, tiara:3};

test('each catalog piece has unique valid artwork and can be matched by name in old saves', () => {
    const designs = new Set();
    expect(items).toHaveLength(52);
    for (const item of items) {
        const svg = jewelryIcon(item);
        const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
        expect(root.localName).toBe('svg');
        expect(root.getAttribute('data-jewelry')).toBe(item.id);
        expect(svg).not.toMatch(/NaN|undefined/);
        expect(jewelryIcon({name:item.name, type:item.type, id:'old'})).toBe(svg);
        expect(jewelryIcon({catalogId:item.id})).toBe(svg);
        expect(item.price).toBeGreaterThan(0);
        expect(item.appreciationRate).toBeGreaterThanOrEqual(0);
        designs.add(root.innerHTML);
    }
    expect(designs.size).toBe(items.length);
    expect(jewelryIcon({catalogId:'toString',type:'<script>'})).not.toContain('<script>');
});

describe('Fine jewelry and watches', () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = `<main id="game-container"></main>
            <div id="modal-overlay" class="hidden"><h2 id="modal-title"></h2>
            <button id="modal-close-btn"></button><div id="modal-content"></div><div id="modal-actions"></div></div>`;
        UI.closeAllModals();
        state.gameState = {
            _slotId: 'slot_1', lifeLog: [], snapshots: [],
            user: { username:'Sam', country:'United States', city:'Miami', age:25, health:100,
                money:1000000, assets:[], happiness:75, relationships:[{id:'partner',name:'Alex',type:'Partner',status:75}] }
        };
    });

    test('each tab shows its own pieces in price order and stays active after buying', () => {
        state.gameState.user.age = 13;
        renderShoppingHub();
        expect(document.querySelectorAll('#game-container [data-jewelry]')).toHaveLength(52);
        for (const [type,count] of Object.entries(counts)) {
            renderJewelryDealer(type);
            const expected = items.filter(item=>item.type===type).sort((a,b)=>a.price-b.price);
            expect(expected).toHaveLength(count);
            expect([...document.querySelectorAll('#game-container [data-jewelry]')].map(node=>node.dataset.jewelry))
                .toEqual(expected.map(item=>item.id));
            const id = expected[0].id;
            openJewelryDetailsModal(id);
            expect(document.querySelector('#modal-content svg').dataset.jewelry).toBe(id);
            buyJewelry(id);
            expect(document.querySelector('#jewelry-tab-nav [aria-pressed="true"]').dataset.category).toBe(type);
            expect(state.gameState.user.assets.at(-1).catalogId).toBe(id);
            UI.closeAllModals();
        }
    });

    test('purchase requires sufficient funds and age 13', () => {
        const user = state.gameState.user;
        user.age = 12;
        buyJewelry('watch_6');
        expect(user.money).toBe(1000000);
        user.age = 13;
        user.money = 64;
        buyJewelry('watch_6');
        expect(state.gameState.user.assets).toHaveLength(0);
        expect(state.gameState.user.money).toBe(64);
    });

    test('a watch retains its art and value through ownership, insurance, restoration and sale', () => {
        buyJewelry('watch_12');
        UI.closeAllModals();
        const id = state.gameState.user.assets[0].id;
        toggleWearJewelry(id);
        toggleInsureJewelry(id);
        const saved = JSON.stringify(buildExportSavePayload(state.gameState));
        state.gameState = parseAndSanitizeImportedSave(saved).gameState;
        const watch = state.gameState.user.assets[0];
        expect(watch).toMatchObject({wearing:true, insured:true, catalogId:'watch_12'});
        const result = GameLogic.updateOwnedJewelry(state.gameState.user);
        expect(result.totalAppreciation).toBe(975);
        expect(result.totalInsurancePaid).toBe(167);
        renderAssets();
        expect(document.querySelector('[data-action="renderJewelryManager"] svg').dataset.jewelry).toBe('watch_12');
        renderJewelryManager(id);
        expect(document.querySelector('#game-container [data-jewelry]').dataset.jewelry).toBe('watch_12');
        const balance = state.gameState.user.money;
        sellJewelry(id);
        expect(state.gameState.user.money).toBe(balance + watch.value);
        expect(state.gameState.user.assets).toHaveLength(0);
    });

    test('proposal selection only shows owned rings and gifting removes the correct item', () => {
        buyJewelry('ring_9');
        buyJewelry('watch_2');
        UI.closeAllModals();
        const [ring,watch] = state.gameState.user.assets;
        openRingSelectionModal('partner');
        const icons = document.querySelectorAll('#modal-content [data-jewelry]');
        expect(icons).toHaveLength(1);
        expect(icons[0].dataset.jewelry).toBe('ring_9');
        proposeWithRing('partner',watch.id);
        expect(state.gameState.user.assets).toHaveLength(2);
        confirmGiftJewelry(ring.id,'partner');
        expect(state.gameState.user.assets).toEqual([watch]);
    });

    test('routed numeric IDs only act on jewelry, even when another asset shares the ID', () => {
        const user = state.gameState.user;
        const car = {id:42, category:'vehicle', name:'Car', value:20000};
        const watch = {id:'42', category:'jewelry', type:'watch', value:400, name:'Stainless Steel Watch'};
        user.assets = [car, watch];
        toggleWearJewelry(42);
        toggleInsureJewelry(42);
        expect(state.gameState.user.assets[1]).toMatchObject({wearing:true, insured:true});
        expect(state.gameState.user.assets[0].wearing).toBeUndefined();
        sellJewelry(42);
        sellJewelry(42);
        confirmGiftJewelry(42, 'partner');
        expect(state.gameState.user.assets).toEqual([car]);
        expect(state.gameState.user.money).toBe(1000400);
    });

    test('gift picker excludes deceased people and rechecks the recipient before transfer', () => {
        buyJewelry('watch_6');
        UI.closeAllModals();
        const user = state.gameState.user;
        const watch = user.assets[0];
        user.relationships.push({id:'late', name:'Pat', isAlive:false});
        openGiftJewelryModal(watch.id);
        expect(document.querySelectorAll('[data-action="confirmGiftJewelry"]')).toHaveLength(1);
        user.relationships[0].isDead = true;
        confirmGiftJewelry(watch.id, 'partner');
        expect(user.assets).toEqual([watch]);
    });

    test('a proposal consumes exactly the selected legacy ring once', () => {
        buyJewelry('ring_9');
        buyJewelry('ring_9');
        UI.closeAllModals();
        const user = state.gameState.user;
        const [first, second] = user.assets;
        second.id = '123';
        proposeWithRing('partner', 123);
        proposeWithRing('partner', 123);
        expect(state.gameState.user.assets).toEqual([first]);
    });

    test('proposal shopping shortcut, filters and icon clicks route through to purchase', async () => {
        await import('../../../public/src/core/actionRouter.js');
        const click = async selector => {
            const target = document.querySelector(selector);
            expect(target).not.toBeNull();
            target.dispatchEvent(new MouseEvent('click', {bubbles:true}));
            await new Promise(resolve => setTimeout(resolve, 0));
        };
        handleProposeAction('partner');
        await click('#modal-content [data-action="renderJewelryDealer"]');
        expect(document.querySelectorAll('#game-container [data-jewelry]')).toHaveLength(14);
        await click('#jewelry-tab-nav [data-category="watch"]');
        await click('#game-container [data-jewelry="watch_6"] path');
        await click('#modal-content [data-action="buyJewelry"]');
        expect(state.gameState.user.assets[0].catalogId).toBe('watch_6');
        expect(state.gameState.user.money).toBe(999935);
    });
});
