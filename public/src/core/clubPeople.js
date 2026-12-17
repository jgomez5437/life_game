import { AvatarLogic, makeRng } from './avatarLogic.js';
import { FIRST_NAMES_MALE, FIRST_NAMES_FEMALE, LAST_NAMES } from './logic/npcGeneratorLogic.js';
import { roles } from './clubBenefits.js';

export const employee = (user, roleId) => user.relationships?.find(person => person.staffRole === roleId);

// Generate the same candidate for preview, confirmation and legacy save upgrades.
// Each role advances independently, so hiring a chef won't change the trainer.
export function candidate(user, role) {
    const sequence = user.staffHires?.[role.id] ?? 0;
    const rng = makeRng([user.username || user.name || 'Player', role.id, sequence].join(':'));
    const pick = list => list[Math.floor(rng() * list.length)];
    const gender = rng() < 0.5 ? 'male' : 'female';
    const id = `staff_${role.id}_${sequence}_${Math.floor(rng() * 1e9)}`;
    const first = pick(gender === 'male' ? FIRST_NAMES_MALE : FIRST_NAMES_FEMALE);
    return {
        id, name: `${first} ${pick(LAST_NAMES)}`, gender, age: 26 + Math.floor(rng() * 28),
        appearance: AvatarLogic.generateRandomAppearance(id, gender),
        category: 'friend', type: 'Friend', status: 50, interactedThisYear: false,
        staffRole: role.id, occupation: role.name, occupationType: 'job', income: role.salary
    };
}

export function employ(user, role) {
    user.relationships ??= [];
    user.staffHires ??= {};
    user.relationships.push(candidate(user, role));
    user.staffHires[role.id] = (user.staffHires[role.id] || 0) + 1;
}

export function endEmployment(person) {
    if (!person) return;
    delete person.staffRole;
    person.occupation = 'Unemployed';
    person.occupationType = 'unemployed';
    person.income = 0;
}

// People can leave Relationships through mortality, crime or prison events.
// Only old contracts without a hire count need a person created for them.
export function syncStaff(user) {
    if (!user.clubStaff?.length && !user.staffHires) return;
    const active = new Set();
    for (const person of user.relationships ?? []) {
        if (!person.staffRole) continue;
        const role = roles.find(r => r.id === person.staffRole);
        if (!role || !user.clubStaff?.includes(role.id) || active.has(role.id) ||
            person.isDead || person.isAlive === false || person.deathCause || person.lifeStatus === 'Deceased') {
            endEmployment(person);
            continue;
        }
        active.add(role.id);
        user.staffHires ??= {};
        user.staffHires[role.id] ||= 1;
    }
    user.clubStaff = (user.clubStaff ?? []).filter(id => {
        if (active.has(id)) return true;
        if (user.staffHires?.[id]) return false;
        const role = roles.find(r => r.id === id);
        if (!role) return false;
        employ(user, role);
        return true;
    });
}
