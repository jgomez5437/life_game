import { LIFE_EVENTS, EventManager } from '../../public/src/core/eventManager.js';
import { migrateState } from '../../public/src/core/stateMigration.js';
import { state } from '../../public/src/core/state.js';
import { processNextLifeEvent, selectLifeEventChoice } from '../../public/src/features/life/lifeEventModal.js';

const { discover_your_talent: clubs, get_ahead_financially: finance, the_next_chapter: retirement } = LIFE_EVENTS;
const employee = { age: 21, money: 2000, jobTitle: 'Teacher', studentLoans: 500 };
const retiree = { age: 55, isRetired: true, retiredFromJobTitle: 'Teacher', money: 0, happiness: 50 };

test.each([
    [clubs, { age: 12 }, 14],
    [finance, employee, 35],
    [retirement, retiree, 120]
])('$id respects age boundaries and saved history', (event, user, lastAge) => {
    expect(event.condition(user)).toBe(true);
    expect(event.condition({ ...user, age: user.age - 1 })).toBe(false);
    expect(event.condition({ ...user, age: lastAge })).toBe(true);
    expect(event.maxAge).toBe(lastAge);
    expect(event).toMatchObject({ probability: 0.25, priority: 25, oncePerLife: true });
    const saved = migrateState({
        user: { ...user, name: 'Alex', lifeEventFlags: { retiredSalary: 72000 } },
        completedEventsHistory: [{ eventId: event.id, age: user.age }],
        pendingEvents: [{ eventId: event.id, npcId: null }]
    });
    expect(saved.user.lifeEventFlags.retiredSalary).toBe(72000);
    expect(saved.pendingEvents[0].eventId).toBe(event.id);
    expect(EventManager.canTriggerEvent(event, saved.user, saved)).toBe(false);
});

test('school club XP stops at mastery without granting certifications', () => {
    expect(clubs.condition({ age: 13, highSchoolGraduated: true })).toBe(false);
    const user = { skills: { coding: { xp: 97 } } };
    expect(clubs.resolve(user, null, 'coding').badges[0].label).toBe('+3 coding XP');
    expect(user.skills.coding).toMatchObject({ xp: 100, certified: false, tiersCompleted: [] });
    expect(clubs.render(user).options[0].disabled).toBe(true);
    clubs.resolve(user, null, 'design');
    expect(user.skills.design.xp).toBe(10);
});

test.each([{ age: 36 }, { money: 1999 }, { isStudent: true }, { universityEnrolled: true },
    { gradSchoolEnrolled: true }, { jobTitle: null }, { studentLoans: 0 }])('finance excludes %j', patch => {
    expect(finance.condition({ ...employee, ...patch })).toBe(false);
});

test('extra payment never exceeds the outstanding balance or 1000', () => {
    for (const debt of [500, 1300]) {
        const user = { ...employee, studentLoans: debt };
        finance.resolve(user, null, 'repay');
        expect(user.studentLoans).toBe(Math.max(0, debt - 1000));
        expect(user.money).toBe(2000 - Math.min(debt, 1000));
    }
});

test('savings transfer preserves wealth and declining preserves cash', () => {
    const user = { ...employee };
    finance.resolve(user, null, 'keep');
    expect(user).toEqual(employee);
    finance.resolve(user, null, 'save');
    expect(user).toMatchObject({ money: 1000, investments: { savings: 1000 }, studentLoans: 500 });
});

test.each([[undefined, 2500], [72000, 7200], [400000, 15000]])('consulting on salary %s pays %d once', (retiredSalary, amount) => {
    const user = { ...retiree, lifeEventFlags: { retiredSalary } };
    retirement.resolve(user, null, 'consult');
    expect(user).toMatchObject({ money: amount, happiness: 45, isRetired: true });
});

test('retirement requires past work and caps mentor and health gains', () => {
    expect(retirement.condition({ age: 65, isRetired: true })).toBe(false);
    expect(retirement.condition({ ...retiree, isRetired: false })).toBe(false);
    const user = { ...retiree, smarts: 99, health: 98 };
    retirement.resolve(user, null, 'mentor');
    expect(user).toMatchObject({ happiness: 55, smarts: 100 });
    retirement.resolve(user, null, 'rest');
    expect(user.health).toBe(100);
});

test('hackathon requirements follow the description and the outcome shows one actual performance gain', () => {
    document.body.innerHTML = '<div id="modal-overlay" class="hidden"><div role="dialog"><div id="modal-content"></div></div></div>';
    const eventId = 'university_hackathon_finals';
    state.gameState = { user: { age: 20, health: 90, smarts: 75, schoolPerformance: 96, relationships: [], assets: [], money: 0 },
        pendingEvents: [{ eventId }], lifeLog: [] };
    processNextLifeEvent();
    const badges = document.querySelectorAll('.choice-copy > .choice-description + .choice-requirement');
    expect(badges).toHaveLength(2);
    expect(badges[1].textContent).toContain('Smarts 55+');
    selectLifeEventChoice(eventId, 'lead_tech_build', null);
    const outcome = document.querySelector('[data-testid="outcome-delta-badges"]').textContent;
    expect(outcome.match(/School Perf/g)).toHaveLength(1);
    expect(outcome).toContain('+4 School Perf');
});

test('a completed choice survives reload without paying twice or losing the following event', () => {
    document.body.innerHTML = '<div id="modal-overlay" class="hidden"><div role="dialog"><div id="modal-content"></div></div></div>';
    const next = { eventId: 'flu_season', npcId: null };
    state.gameState = {
        user: { ...employee, name: 'Alex', relationships: [], health: 85, assets: [] },
        pendingEvents: [{ eventId: finance.id, npcId: null }, next],
        lifeLog: [{ age: employee.age, events: [], summary: { cashDelta: 200, netWorthDelta: 200 } }]
    };
    processNextLifeEvent();
    selectLifeEventChoice(retirement.id, 'consult', null);
    selectLifeEventChoice(finance.id, 'unknown', null);
    expect(state.gameState.user.money).toBe(2000);
    selectLifeEventChoice(finance.id, 'save', null);
    selectLifeEventChoice(finance.id, 'save', null);
    const restored = migrateState(JSON.parse(JSON.stringify(state.gameState)));
    expect(restored.user.money).toBe(1000);
    expect(restored.user.investments.savings).toBe(1000);
    expect(restored.lifeLog[0].summary.cashDelta).toBe(-800);
    expect(restored.pendingEvents).toEqual([next]);
    expect(restored.lifeLog[0].events).toHaveLength(1);
});

test('a workshop respects school eligibility, mastery and the active club', () => {
    const user = { age: 14, schoolActivities: { active: { club: 'chess' } } };
    expect(clubs.condition({ ...user, hasGED: true })).toBe(false);
    expect(clubs.condition({ ...user, universityGraduated: true })).toBe(false);
    clubs.resolve(user, null, 'leadership');
    expect(user.schoolActivities.active.club).toBe('chess');
    expect(user.skills.leadership.xp).toBe(10);
    for (const key of ['leadership', 'coding', 'design']) user.skills[key].xp = 100;
    expect(clubs.condition(user)).toBe(false);
    const forced = clubs.render(user).options.find(o => !o.disabled);
    expect(forced.id).toBe('pass');
    expect(clubs.resolve(user, null, forced.id).log).toBeTruthy();
});
