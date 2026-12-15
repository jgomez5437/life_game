import { jest } from '@jest/globals';
import { state } from '../../../public/src/core/state.js';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { UI } from '../../../public/src/ui/ui.js';
import {
    isDeadNPC,
    addNewRelationship,
    renderRelationships,
    renderPersonInteraction,
    openRelationshipConfirm,
    performRelationshipAction,
    spendTimeWithAll,
    handleProposeAction,
    openRingSelectionModal,
    proposeWithRing,
    handleMakeAMove,
    renderSteamyHookupModal,
    confirmHookupChoice,
    handleEndAffair,
    renderAgeUpCheatingDiscoveredModal,
    handleCheatingConfrontationChoice
} from '../../../public/src/features/relationships/relationshipScreen.js';
import {
    openWeddingPlanner,
    confirmWeddingPlan,
    openNameChangeChoice,
    chooseNameChange
} from '../../../public/src/features/relationships/romanceScreen.js';
import {
    renderGodModeAvatarModal,
    saveGodModeAvatar
} from '../../../public/src/features/store/godModeAvatarEditor.js';
import { renderClassmates } from '../../../public/src/features/education/manageEducationScreen.js';

describe('Dead NPC Interaction Guard (H-13)', () => {
    let mockUI;

    beforeEach(() => {
        // Prepare DOM container
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="modal-overlay" class="hidden"></div>
            <div id="modal-title"></div>
            <div id="modal-content"></div>
            <div id="modal-actions" class="hidden"></div>
            <div id="avatar-container"></div>
            <div id="header-money"></div>
            <div id="header-age"></div>
        `;

        mockUI = {
            showModal: jest.fn(),
            showConfirm: jest.fn((title, msg, btn, cb) => cb && cb()),
            renderScreen: jest.fn(),
            updateHeader: jest.fn(),
            hideModal: jest.fn()
        };
        UI.showModal = mockUI.showModal;
        UI.showConfirm = mockUI.showConfirm;
        UI.renderScreen = mockUI.renderScreen;
        UI.updateHeader = mockUI.updateHeader;
        UI.hideModal = mockUI.hideModal;
        if (typeof UI.hideToast === 'function') {
            UI.hideToast({ immediate: true });
        }

        state.gameState = {
            _slotId: 'slot_1',
            user: {
                name: 'Main Character',
                username: 'Main Character',
                age: 25,
                gender: 'male',
                money: 100000,
                health: 100,
                happiness: 100,
                smarts: 80,
                looks: 80,
                purchases: ['god_mode', 'time_machine'],
                assets: [
                    { id: 'ring_1', name: 'Diamond Ring', category: 'jewelry', type: 'ring', value: 15000 }
                ],
                relationships: [
                    {
                        id: 'npc_alive_partner',
                        name: 'Alive Partner',
                        age: 25,
                        gender: 'female',
                        type: 'Girlfriend',
                        category: 'partner',
                        status: 80
                    },
                    {
                        id: 'npc_dead_flag',
                        name: 'Deceased Partner',
                        age: 30,
                        gender: 'female',
                        type: 'Girlfriend',
                        category: 'partner',
                        status: 80,
                        isDead: true
                    },
                    {
                        id: 'npc_deceased_status',
                        name: 'Deceased Status Friend',
                        age: 40,
                        gender: 'male',
                        type: 'Friend',
                        category: 'friend',
                        status: 90,
                        lifeStatus: 'Deceased'
                    },
                    {
                        id: 'npc_death_cause',
                        name: 'Deceased Cause Friend',
                        age: 70,
                        gender: 'female',
                        type: 'Friend',
                        category: 'friend',
                        status: 85,
                        deathCause: 'Old Age'
                    },
                    {
                        id: 'npc_classmate_dead',
                        name: 'Dead Classmate',
                        age: 16,
                        gender: 'male',
                        type: 'Classmate',
                        category: 'classmate',
                        isCurrentClassmate: true,
                        status: 60,
                        isDead: true
                    }
                ],
                deceasedFamily: []
            },
            pendingFunerals: [],
            lifeLog: []
        };
    });

    describe('isDeadNPC & GameLogic.isAlive checks', () => {
        test('isDeadNPC identifies deceased characters across all death flags', () => {
            expect(isDeadNPC(null)).toBe(true);
            expect(isDeadNPC(undefined)).toBe(true);

            // Living character
            const living = state.gameState.user.relationships[0];
            expect(isDeadNPC(living)).toBe(false);

            // Living character with serialized null death fields
            expect(isDeadNPC({ id: 'npc_living_1', name: 'Living Friend', type: 'Friend', health: 90, age: 25, deathCause: null, deathAge: null })).toBe(false);

            // Marked isDead: true
            const deadFlag = state.gameState.user.relationships[1];
            expect(isDeadNPC(deadFlag)).toBe(true);

            // Marked lifeStatus: 'Deceased'
            const deceasedStatus = state.gameState.user.relationships[2];
            expect(isDeadNPC(deceasedStatus)).toBe(true);

            // Marked deathCause
            const deathCause = state.gameState.user.relationships[3];
            expect(isDeadNPC(deathCause)).toBe(true);

            // Marked deathAge
            expect(isDeadNPC({ id: 'npc_dead_age', name: 'Late Elder', type: 'Grandparent', deathAge: 90 })).toBe(true);

            // In pendingFunerals queue
            state.gameState.pendingFunerals = [{ id: 'npc_funeral_target', name: 'Funeral Person', type: 'Friend' }];
            expect(isDeadNPC({ id: 'npc_funeral_target', name: 'Funeral Person', type: 'Friend' })).toBe(true);

            // In deceasedFamily
            state.gameState.user.deceasedFamily = [{ id: 'npc_ancestor_1', name: 'Passed Mother' }];
            expect(isDeadNPC({ id: 'npc_ancestor_1', name: 'Passed Mother' })).toBe(true);
        });

        test('GameLogic.isAlive returns false for dead characters and true for living', () => {
            expect(GameLogic.isAlive(null)).toBe(false);
            expect(GameLogic.isAlive({ isDead: true })).toBe(false);
            expect(GameLogic.isAlive({ lifeStatus: 'Deceased' })).toBe(false);
            expect(GameLogic.isAlive({ deathCause: 'Illness' })).toBe(false);
            expect(GameLogic.isAlive({ deathAge: 85 })).toBe(false);
            expect(GameLogic.isAlive({ health: 0 })).toBe(false);
            expect(GameLogic.isAlive({ health: 100 })).toBe(true);
            expect(GameLogic.isAlive({ health: 100, deathCause: null, deathAge: null })).toBe(true);
        });

        test('GameLogic.getAvailableInteractions and isInteractionBlocked block dead NPCs', () => {
            const living = state.gameState.user.relationships[0];
            const dead = state.gameState.user.relationships[1];

            expect(GameLogic.getAvailableInteractions(living, state.gameState.user).length).toBeGreaterThan(0);
            expect(GameLogic.getAvailableInteractions(dead, state.gameState.user)).toEqual([]);

            const blockedResult = GameLogic.isInteractionBlocked('compliment', dead, state.gameState.user);
            expect(blockedResult.blocked).toBe(true);
            expect(blockedResult.reason).toBe('Deceased');
        });
    });

    describe('Relationship Screen & Actions with Dead NPCs', () => {
        test('renderRelationships excludes dead NPCs from rendered category lists', () => {
            renderRelationships();
            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain('Alive Partner');
            expect(container.innerHTML).not.toContain('Deceased Partner');
            expect(container.innerHTML).not.toContain('Deceased Status Friend');
            expect(container.innerHTML).not.toContain('Deceased Cause Friend');
        });

        test('renderPersonInteraction blocks opening interaction modal for dead NPC', () => {
            renderPersonInteraction('npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");
        });

        test('openRelationshipConfirm and performRelationshipAction block actions on dead NPC', () => {
            const initialMoney = state.gameState.user.money;
            openRelationshipConfirm('npc_dead_flag', 'give_gift');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");

            performRelationshipAction('npc_dead_flag', 'give_gift');
            expect(state.gameState.user.money).toBe(initialMoney);
        });

        test('spendTimeWithAll ignores deceased contacts', () => {
            const living = state.gameState.user.relationships[0];
            const dead = state.gameState.user.relationships[1];
            const initialLivingStatus = living.status;
            const initialDeadStatus = dead.status;

            spendTimeWithAll();

            expect(living.status).toBe(initialLivingStatus + 15);
            expect(dead.status).toBe(initialDeadStatus);
            expect(mockUI.showModal).toHaveBeenCalledWith('Success', expect.stringContaining('You spent time with 1 people'));
        });

        test('proposal flow blocks dead partner', () => {
            handleProposeAction('npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");

            openRingSelectionModal('npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");

            const initialRingCount = state.gameState.user.assets.length;
            proposeWithRing('npc_dead_flag', 'ring_1');
            expect(state.gameState.user.assets.length).toBe(initialRingCount);
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");
        });

        test('make a move and hookup flow block dead NPC', () => {
            handleMakeAMove('npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");

            const deadNpc = state.gameState.user.relationships[1];
            renderSteamyHookupModal(deadNpc, 'test');
            // Does not render
            expect(mockUI.showModal).not.toHaveBeenCalledWith('Steamy Opportunity', expect.anything());

            confirmHookupChoice('protection');
            // No currentHookupPersonId set
            expect(state.gameState.user.isExpecting).toBeUndefined();
        });

        test('handleEndAffair blocks dead NPC', () => {
            handleEndAffair('npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");
        });
    });

    describe('Romance & Wedding Screen with Dead NPCs', () => {
        test('openWeddingPlanner and confirmWeddingPlan block dead partners without deducting money', () => {
            const initialMoney = state.gameState.user.money;

            openWeddingPlanner('npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Interact", "This person has passed away.");

            confirmWeddingPlan('npc_dead_flag', 0);
            expect(state.gameState.user.money).toBe(initialMoney);
            expect(state.gameState.user.relationships[1].category).toBe('partner');
        });

        test('openNameChangeChoice and chooseNameChange block dead partners', () => {
            const initialUsername = state.gameState.user.username;
            openNameChangeChoice('npc_dead_flag');
            chooseNameChange('npc_dead_flag', 'take_spouse');
            expect(state.gameState.user.username).toBe(initialUsername);
        });
    });

    describe('God Mode Appearance Editor with Dead NPCs', () => {
        test('renderGodModeAvatarModal and saveGodModeAvatar block editing deceased NPCs', () => {
            renderGodModeAvatarModal('person', 'npc_dead_flag');
            expect(mockUI.showModal).toHaveBeenCalledWith("Cannot Edit", "Cannot edit the appearance of a deceased character.");
        });
    });

    describe('Education Classmates with Dead Classmates', () => {
        test('renderClassmates filters out dead classmates', () => {
            renderClassmates();
            const container = document.getElementById('game-container');
            // Should not render Dead Classmate
            expect(container?.innerHTML || '').not.toContain('Dead Classmate');
        });
    });

    describe('Classmate and Friend Back Button Routing', () => {
        beforeEach(() => {
            state.gameState.user.relationships.push({
                id: 'npc_classmate_friend',
                name: 'Befriended Classmate',
                age: 16,
                gender: 'female',
                type: 'Friend',
                category: 'friend',
                isCurrentClassmate: true,
                status: 75
            });
            state.gameState.user.relationships.push({
                id: 'npc_pure_classmate',
                name: 'Pure Classmate',
                age: 16,
                gender: 'male',
                type: 'Classmate',
                category: 'classmate',
                isCurrentClassmate: true,
                status: 40
            });
        });

        test('renderRelationships includes renderRelationships in data-args for friend cards', () => {
            renderRelationships();
            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain(`data-action="renderPersonInteraction" data-args="'npc_classmate_friend', 'renderRelationships'"`);
        });

        test('clicking a friend who is also a current classmate from Social routes back to Relationships', () => {
            renderPersonInteraction('npc_classmate_friend', 'renderRelationships');
            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain('data-action="renderRelationships"');
            expect(container.innerHTML).toContain('Back to Relationships');
        });

        test('clicking a classmate from Classmates screen routes back to Classmates', () => {
            renderPersonInteraction('npc_classmate_friend', 'renderClassmates');
            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain('data-action="renderClassmates"');
            expect(container.innerHTML).toContain('Back to Classmates');
        });

        test('pure classmate defaults to renderClassmates when no backAction provided', () => {
            renderPersonInteraction('npc_pure_classmate');
            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain('data-action="renderClassmates"');
            expect(container.innerHTML).toContain('Back to Classmates');
        });

        test('befriended classmate defaults to renderRelationships when no backAction provided', () => {
            renderPersonInteraction('npc_classmate_friend');
            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain('data-action="renderRelationships"');
            expect(container.innerHTML).toContain('Back to Relationships');
        });

        test('performing an action preserves the active back button destination', () => {
            jest.useFakeTimers();
            // Open from Social
            renderPersonInteraction('npc_classmate_friend', 'renderRelationships');
            
            // Perform an action
            performRelationshipAction('npc_classmate_friend', 'compliment');
            jest.runAllTimers();

            const container = document.getElementById('game-container');
            expect(container.innerHTML).toContain('data-action="renderRelationships"');
            expect(container.innerHTML).toContain('Back to Relationships');
            jest.useRealTimers();
        });
    });

    describe('Person Interaction Screen Layout', () => {
        test('renders with whole-page scrolling container without inner overflow-y-auto trap or h-full', () => {
            const living = state.gameState.user.relationships[0];
            renderPersonInteraction(living.id);
            const container = document.getElementById('game-container');
            const outerDiv = container.querySelector('.fade-in');
            expect(outerDiv).not.toBeNull();
            expect(outerDiv.classList.contains('h-full')).toBe(false);
            expect(outerDiv.classList.contains('max-w-lg')).toBe(true);
            expect(container.querySelector('.overflow-y-auto')).toBeNull();
            expect(container.querySelector('.custom-scrollbar')).toBeNull();
        });
    });

    describe('Social Action Floating Confirmation Toast & Scroll Preservation', () => {
        afterEach(() => {
            UI.hideToast({ immediate: true });
            jest.useRealTimers();
        });

        test('routine social action displays floating bottom toast outside #game-container without inline banner', () => {
            jest.useFakeTimers();
            renderPersonInteraction('npc_alive_partner', 'renderRelationships');

            performRelationshipAction('npc_alive_partner', 'call_chat');

            const container = document.getElementById('game-container');
            expect(container.innerHTML).not.toContain('Call to Chat complete');
            expect(container.querySelector('.fa-circle-check')).toBeNull();

            const toastHost = document.getElementById('ui-toast-host');
            expect(toastHost).not.toBeNull();
            expect(toastHost.parentElement).toBe(document.body);
            expect(container.contains(toastHost)).toBe(false);

            const toast = toastHost.querySelector('.ui-toast.ui-toast-good');
            expect(toast).not.toBeNull();
            expect(toast.textContent).toContain('Call to Chat complete (+10 Status -> 90%).');
        });

        test('social confirmation toast auto-dismisses after 3000ms and closes immediately on click anywhere', () => {
            jest.useFakeTimers();
            renderPersonInteraction('npc_alive_partner', 'renderRelationships');

            // 1. Auto-dismiss at 3000ms
            performRelationshipAction('npc_alive_partner', 'call_chat');
            expect(document.querySelector('#ui-toast-host .ui-toast')).not.toBeNull();
            jest.advanceTimersByTime(2999);
            expect(document.querySelector('#ui-toast-host .ui-toast')).not.toBeNull();
            jest.advanceTimersByTime(1);
            expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();

            // 2. Immediate dismiss on clicking anywhere on the screen
            performRelationshipAction('npc_alive_partner', 'compliment');
            expect(document.querySelector('#ui-toast-host .ui-toast')).not.toBeNull();
            document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
            expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
        });

        test('preserves #game-container.scrollTop on same-person action refresh and resets when opening another person', () => {
            jest.useFakeTimers();
            state.gameState.user.relationships.push({
                id: 'npc_second_living',
                name: 'Second Friend',
                age: 26,
                gender: 'male',
                type: 'Friend',
                category: 'friend',
                status: 60
            });

            const container = document.getElementById('game-container');
            renderPersonInteraction('npc_alive_partner', 'renderRelationships');
            container.scrollTop = 260;

            performRelationshipAction('npc_alive_partner', 'compliment');
            expect(container.scrollTop).toBe(260);

            renderPersonInteraction('npc_second_living', 'renderRelationships');
            expect(container.scrollTop).toBe(0);
        });

        test('modal-bearing actions (ask_out, break_up, file_divorce) show modal without floating toast and include divorce settlement', () => {
            // 1. break_up on existing partner
            renderPersonInteraction('npc_alive_partner', 'renderRelationships');
            performRelationshipAction('npc_alive_partner', 'break_up');
            expect(mockUI.showModal).toHaveBeenCalledWith('Break Up', expect.stringContaining('Alive Partner'));
            expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();

            // 2. ask_out on eligible friend (after partner breakup; exclude dead partner fixture)
            state.gameState.user.relationships = state.gameState.user.relationships.filter(r => !r.isDead);
            state.gameState.user.relationships.push({
                id: 'npc_crush_friend',
                name: 'Crush Friend',
                age: 24,
                gender: 'female',
                type: 'Friend',
                category: 'friend',
                status: 75
            });
            mockUI.showModal.mockClear();
            renderPersonInteraction('npc_crush_friend', 'renderRelationships');
            performRelationshipAction('npc_crush_friend', 'ask_out');
            expect(mockUI.showModal).toHaveBeenCalledWith('Success', expect.stringContaining('Girlfriend'));
            expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();

            // 3. file_divorce on spouse includes settlement amount in modal and no toast
            state.gameState.user.relationships.push({
                id: 'npc_spouse',
                name: 'Spouse Partner',
                age: 28,
                gender: 'female',
                type: 'Wife',
                category: 'spouse',
                status: 70
            });
            state.gameState.user.money = 100000;
            mockUI.showModal.mockClear();
            renderPersonInteraction('npc_spouse', 'renderRelationships');
            performRelationshipAction('npc_spouse', 'file_divorce');
            expect(mockUI.showModal).toHaveBeenCalledWith(
                'Divorced',
                expect.stringContaining('Divorce settlement paid: $47,500.')
            );
            expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
        });
    });
});

