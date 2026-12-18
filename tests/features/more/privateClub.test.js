import { roles } from '../../../public/src/core/clubBenefits.js';
import { clubIcon } from '../../../public/src/ui/clubIcons.js';
import { propertyIcon } from '../../../public/src/ui/propertyIcons.js';
import { state } from '../../../public/src/core/state.js';
import { saveToSlot, migrateState } from '../../../public/src/core/saveSlotManager.js';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { checkClubMembership } from '../../../public/src/core/clubMembership.js';
import { renderMoreDashboard, returnToClubStaff, renderPrivateClub } from '../../../public/src/features/more/moreScreen.js';
import { openPrivateClub, chooseClubOffer } from '../../../public/src/features/more/privateClub.js';
import { cars, islands, retreats, purchase, quote } from '../../../public/src/features/more/clubOffers.js';
import { UI } from '../../../public/src/ui/ui.js';

beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = '<div id="modal-overlay"><div id="modal-content"></div><div id="modal-actions"></div></div>';
    UI.closeAllModals();
    state.gameState = { user: { age: 30, money: 2500000, health: 80, happiness: 40, assets: [] }, lifeLog: [] };
});

test('locked progress accounts for debt, and direct actions cannot bypass the gate', () => {
    const game = state.gameState;
    game.user.assets.push({ category: 'property', value: 100, mortgage: { remainingBalance: 101 } });
    document.body.insertAdjacentHTML('beforeend', '<div id="game-container"></div>');
    renderMoreDashboard();
    expect(document.querySelector('#more-options-screen').textContent).toContain('Private Club');
    expect(document.querySelector('[data-action="renderPrivateClub"]')).toBeNull();
    expect(renderPrivateClub()).toBe(false);
    openPrivateClub('retreats');
    expect(document.querySelector('.club-offer')).toBeNull();
    expect(purchase(game.user, retreats[0].id)).toBe(false);
    game.user.money++;
    renderMoreDashboard();
    expect(document.querySelector('[data-action="renderPrivateClub"]').textContent).toContain('Gold member');
    expect(document.querySelector('.club-panel')).toBeNull();
    document.getElementById('more-options-list').scrollTop = 220;
    expect(renderPrivateClub()).toBe(true);
    expect(document.querySelectorAll('#private-club-screen .club-choices button')).toHaveLength(4);
    expect(document.querySelector('#private-club-screen [data-action="renderMoreDashboard"]')).toBeTruthy();
    expect(document.activeElement.dataset.args).toBe("'privateClub'");
    renderMoreDashboard('privateClub');
    expect(document.querySelector('#private-club-screen')).toBeNull();
    expect(document.getElementById('more-options-list').scrollTop).toBe(220);
    expect(document.activeElement.dataset.action).toBe('renderPrivateClub');
    renderMoreDashboard();
    expect(document.getElementById('more-options-list').scrollTop).toBe(0);
    expect(game.user.clubMember).toBe(true);
});

test('saving at the threshold unlocks before opening More and survives spending and reloading', () => {
    saveToSlot();
    expect(state.gameState.user.clubMember).toBe(true);
    state.gameState.user.money = 0;
    saveToSlot();
    const restored = migrateState(JSON.parse(localStorage.getItem('life_game_slots')).slots.slot_1.data);
    expect(restored.user.clubMember).toBe(true);
    expect(restored.lifeLog.flatMap(row => row.events).filter(e => e.msg.includes('Private Club'))).toHaveLength(1);
    expect(migrateState({ user: { money: 0 } }).user.clubMember).toBe(false);
});

test('legacy saves qualify and spa quotes respect caps without changing stats', () => {
    const game = migrateState(state.gameState);
    const user = game.user;
    expect(quote(user, retreats[0]).gains).toBe('+20 Health · +25 Happiness');
    expect(user.health).toBe(80);
    expect(purchase(user, 301)).toBe(true);
    expect(user).toMatchObject({ health: 100, happiness: 65, money: 2485000 });
    expect(purchase(user, 302)).toBe(true);
    const restored = migrateState(game).user;
    expect(restored.clubRetreats).toBe(2);
    expect(purchase(restored, 301)).toBe(false);
    expect(restored.money).toBe(2435000);
});

test.each([[cars[0], 'vehicle', 403], [islands[0], 'property', 402]])(
    'club asset %s counts toward wealth and unlocks activities only while owned', (offer, category, activity) => {
        const user = state.gameState.user;
        user.money = 30000000;
        checkClubMembership(state.gameState);
        expect(purchase(user, activity)).toBe(false);
        expect(purchase(user, offer.id, 'red')).toBe(true);
        expect(purchase(user, offer.id)).toBe(false);
        expect(user.assets[0]).toMatchObject({ category, value: offer.price, clubId: offer.id });
        if (category === 'vehicle') expect(user.assets[0]).toMatchObject({ paint: 'red', isPrimary: true });
        expect(GameLogic.calculateFinancialBreakdown(user).netWorth.netWorth).toBe(30000000);
        const restored = migrateState(state.gameState).user;
        expect(purchase(restored, activity)).toBe(true);
        if (category === 'property') expect(purchase(restored, 401)).toBe(true);
        expect(restored.happiness).toBeGreaterThan(40);
        restored.assets = [];
        expect(purchase(restored, activity)).toBe(false);
    }
);

test('cancelling or losing funds before confirming cannot charge the player', () => {
    checkClubMembership(state.gameState);
    openPrivateClub('retreats');
    chooseClubOffer(301);
    document.getElementById('modal-cancel').click();
    expect(state.gameState.user.money).toBe(2500000);
    chooseClubOffer(301);
    state.gameState.user.money = 1;
    document.getElementById('modal-confirm').click();
    expect(state.gameState.user).toMatchObject({ money: 1, health: 80 });
});

test('club offers use distinct illustrations and keep island artwork in Assets', () => {
    checkClubMembership(state.gameState);
    state.gameState.user.assets = [{ clubId: 201 }, { clubId: 101 }];
    const icons = new Set();
    for (const group of ['islands', 'cars', 'retreats']) {
        openPrivateClub(group);
        document.querySelectorAll('.club-art svg').forEach(svg => icons.add(svg.innerHTML));
        UI.closeAllModals();
    }
    expect(icons.size).toBe(19);
    for (const island of islands) {
        const svg = new DOMParser().parseFromString(propertyIcon('island', island.id), 'image/svg+xml');
        expect(svg.documentElement.localName).toBe('svg');
        expect(propertyIcon('island', island.id)).toBe(clubIcon(island.id));
    }
});

test('Gold shows all seven fixed salaries and benefits with one hire action per role', () => {
    checkClubMembership(state.gameState);
    openPrivateClub('staff');
    const rows = [...document.querySelectorAll('.club-offer')];
    expect(rows).toHaveLength(7);
    for (const [index, role] of roles.entries()) {
        const row = rows[index];
        expect(row.textContent).toContain(role.name);
        expect(row.textContent).toContain(role.benefit);
        expect(row.textContent).toContain(role.salary.toLocaleString('en-US') + '/yr');
        const button = row.querySelector('[data-action="manageClubStaff"]');
        expect(button.disabled).toBe(false);
        expect(button.textContent).toBe('Hire');
    }
});

test('the staff portrait opens the same relationship and reflects social actions', async () => {
    const { manageClubStaff } = await import('../../../public/src/features/more/clubStaff.js');
    const { performRelationshipAction } = await import('../../../public/src/features/relationships/relationshipScreen.js');
    document.body.insertAdjacentHTML('beforeend', '<div id="game-container"></div>');
    checkClubMembership(state.gameState);
    openPrivateClub('staff');
    expect(document.querySelectorAll('.staff-portrait > svg')).toHaveLength(7);
    const advisor = '[data-staff-role="advisor"]';
    const preview = document.querySelector(advisor + ' .staff-name').textContent;
    manageClubStaff('advisor', 'Hire');
    document.getElementById('modal-confirm').click();
    const person = state.gameState.user.relationships[0];
    expect(document.querySelector(advisor + ' .staff-name').textContent).toBe(preview);
    await manageClubStaff('advisor', 'Interact');
    expect(document.querySelector('[data-person-interaction-id]').dataset.personInteractionId).toBe(person.id);
    performRelationshipAction(person.id, 'spend_time');
    expect(state.gameState.user.relationships[0].status).toBe(65);
    returnToClubStaff();
    expect(document.querySelector('#private-club-screen')).toBeTruthy();
    expect(document.querySelector(advisor).textContent).toContain('Relationship 65%');
    expect(document.activeElement.closest(advisor)).toBeTruthy();
    expect(document.activeElement.textContent).toBe('Interact');
});
