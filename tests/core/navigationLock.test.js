import { jest } from '@jest/globals';
import { state } from '../../public/src/core/state.js';
import { UI } from '../../public/src/ui/ui.js';
import '../../public/src/core/main.js';

describe('Global Navigation Locking (Router & Modal Interception)', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <div id="modal-overlay" class="hidden">
                <div id="modal-title"></div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
                <button id="modal-confirm-btn" data-action="hideModal">Confirm</button>
            </div>
            <div id="game-container"></div>
            <nav id="bottom-nav">
                <button id="nav-assets" data-action="renderAssets">Assets</button>
                <button id="nav-work" data-action="renderActivities">Work</button>
                <button id="nav-home" data-action="ageUp">Age Up</button>
            </nav>
            <header id="header">
                <button id="header-settings-btn" data-action="openSettingsModal">Settings</button>
            </header>
        `;

        state.gameState = {
            user: {
                username: 'Test Subject',
                age: 30,
                money: 50000,
                health: 100,
                happiness: 100,
                lifeStatus: 'Living',
                deathCause: ''
            },
            pendingFunerals: [],
            pendingTeacherReplacements: [],
            lifeLog: []
        };
        localStorage.clear();
    });

    test('When a modal is open, clicks outside modal-overlay are dropped', () => {
        UI.showModal('Active Modal', 'Please resolve this first');
        expect(UI.isModalOpen()).toBe(true);

        const assetsBtn = document.getElementById('nav-assets');
        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
        
        // Clicks on bottom nav button outside modal
        assetsBtn.dispatchEvent(clickEvent);

        // Container should not have been updated to assets
        expect(document.getElementById('game-container').innerHTML).toBe('');
    });

    test('When a modal is open, clicks inside modal-overlay are executed', () => {
        UI.showModal('Active Modal', 'Please resolve this first');
        expect(UI.isModalOpen()).toBe(true);

        const modalBtn = document.getElementById('modal-confirm-btn');
        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
        modalBtn.dispatchEvent(clickEvent);

        expect(UI.isModalOpen()).toBe(false);
    });

    test('When character is Deceased, non-death actions are intercepted and blocked', async () => {
        state.gameState.user.lifeStatus = 'Deceased';
        state.gameState.user.deathCause = 'Old Age';

        const assetsBtn = document.getElementById('nav-assets');
        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
        assetsBtn.dispatchEvent(clickEvent);

        // Allow microtask queue to resolve lazy module loading
        await new Promise(resolve => setTimeout(resolve, 50));

        // Bottom nav is hidden and death screen rendered
        expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
        expect(document.getElementById('game-container').innerHTML).toContain('You Died');
    });

    test('When funerals are pending, non-funeral actions are intercepted and blocked', async () => {
        state.gameState.pendingFunerals = [{
            id: 'rel_1',
            name: 'Uncle Bob',
            type: 'Uncle',
            age: 65,
            deathCause: 'Heart Attack',
            category: 'family'
        }];

        const workBtn = document.getElementById('nav-work');
        const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
        workBtn.dispatchEvent(clickEvent);

        // Allow microtask queue to resolve
        await new Promise(resolve => setTimeout(resolve, 50));

        // User should not be able to navigate to work screen
        expect(document.getElementById('game-container').innerHTML).not.toContain('Current Status');
    });

    test('Manager report Done is not hijacked by a pending life event and clears the report from the queue', async () => {
        state.gameState.user.propertyManager = { hired: true, name: 'Pat Manager', lastReport: { age: 30, properties: [], activity: [], repairs: [] } };
        state.gameState.user.assets = [];
        state.gameState.pendingEvents = [{ eventId: 'nonexistent_event' }];
        state.gameState.pendingTenantEvents = [{ eventType: 'manager_report', age: 30 }];

        document.getElementById('game-container').innerHTML =
            '<button id="pm-done" data-action="dismissManagerReportAction">Done</button>';
        document.getElementById('pm-done').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

        await new Promise(resolve => setTimeout(resolve, 100));

        // The action ran instead of being intercepted by the life event lock
        expect(state.gameState.pendingTenantEvents.find(e => e.eventType === 'manager_report')).toBeUndefined();
    });

    test('Tenant popup actions are whitelisted while a life event is pending', async () => {
        state.gameState.user.assets = [];
        state.gameState.pendingEvents = [{ eventId: 'nonexistent_event' }];
        state.gameState.pendingTenantEvents = [{ eventType: 'overdue', propertyId: 'p1', tenantId: 't1' }];

        document.getElementById('game-container').innerHTML =
            '<button id="forgive" data-action="forgiveTenantRent" data-args="p1, \'t1\'">Forgive</button>';
        document.getElementById('forgive').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

        await new Promise(resolve => setTimeout(resolve, 100));

        // forgiveTenantRent shifts the queued tenant event; the lock would have left it untouched
        expect(state.gameState.pendingTenantEvents.length).toBe(0);
    });

    test('When character is Deceased, buyPack is allowed in DEATH_ACTION_WHITELIST', async () => {
        const { DEATH_ACTION_WHITELIST } = await import('../../public/src/core/actionRouter.js');
        expect(DEATH_ACTION_WHITELIST.has('buyPack')).toBe(true);
        expect(DEATH_ACTION_WHITELIST.has('restorePurchases')).toBe(true);
    });

    test('When character is incarcerated, outside actions like visitDoctor and renderAssets are blocked', async () => {
        state.gameState.user.inPrison = true;
        state.gameState.user.prisonSentenceRemaining = 3;
        const { PRISON_ACTION_WHITELIST, checkNavigationLock } = await import('../../public/src/core/navigationLocks.js');

        expect(PRISON_ACTION_WHITELIST.has('visitDoctor')).toBe(false);
        expect(PRISON_ACTION_WHITELIST.has('treatDisease')).toBe(false);
        expect(PRISON_ACTION_WHITELIST.has('generalCheckup')).toBe(false);
        expect(PRISON_ACTION_WHITELIST.has('renderAssets')).toBe(false);
        expect(checkNavigationLock(state.gameState, 'finishCourtSentencing')).toEqual({ allowed: true });
        expect(PRISON_ACTION_WHITELIST.has('ageUp')).toBe(true);
        expect(PRISON_ACTION_WHITELIST.has('handleYardWorkout')).toBe(true);

        expect(checkNavigationLock(state.gameState, 'visitDoctor')).toEqual({ allowed: false, reason: 'inPrison' });
        expect(checkNavigationLock(state.gameState, 'renderAssets')).toEqual({ allowed: false, reason: 'inPrison' });
        expect(checkNavigationLock(state.gameState, 'ageUp')).toEqual({ allowed: true });
    });

    test('When pendingTrial is active, outside navigation is blocked', async () => {
        state.gameState.user.pendingTrial = { crime: { name: 'Shoplifting' }, evidenceRating: 70, extraCharges: [] };
        const { checkNavigationLock } = await import('../../public/src/core/navigationLocks.js');

        expect(checkNavigationLock(state.gameState, 'renderAssets')).toEqual({ allowed: false, reason: 'pendingTrial' });
        expect(checkNavigationLock(state.gameState, 'openBribeModal')).toEqual({ allowed: true });
        expect(checkNavigationLock(state.gameState, 'handleArrestChoice')).toEqual({ allowed: true });
        expect(checkNavigationLock(state.gameState, 'selectLegalCounsel')).toEqual({ allowed: true });
    });
});
