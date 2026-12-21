import { employee, employ, endEmployment, syncStaff } from './clubPeople.js';
import { calculateNetWorth, calculateUserMonthlyOutflow } from './logic/cashflowTaxLogic.js';
import { appendLifeEvent } from './state.js';
import { tiers, tierNumber, roles, suspended } from './clubBenefits.js';
import { adjustStat, isAlive } from './logic/playerStatsLogic.js';

export const CLUB_THRESHOLD = tiers[0].threshold;

// First admission is immediate. Only birthdays can change an existing rank.
export function checkClubMembership(game, { birthday = false } = {}) {
    const user = game?.user;
    if (!user) return;
    const worth = calculateNetWorth(user);
    const previous = tierNumber(user);
    const rank = previous && !birthday ? previous
        : Math.max(previous ? 1 : 0, tiers.filter(t => worth >= t.threshold).length);
    user.clubTier = rank;
    user.clubMember = rank > 0;
    if (rank !== previous) {
        const tier = tiers[rank - 1].name;
        user.clubPromotion = rank > previous;
        appendLifeEvent(game, previous
            ? `My Private Club tier changed from ${tiers[previous - 1].name} to ${tier} at my annual review.`
            : `I joined the Private Club at ${tier}. My membership is permanent!`,
            rank > previous ? 'major' : 'neutral');
    }
    return worth;
}

export function restoreStaff(user, saved) {
    if (!user.clubMember || user.age < 18 || !Array.isArray(saved)) return [];
    return [...new Set(saved)].filter(id => roles.some(role => role.id === id));
}

export function changeStaff(user, id, hire) {
    const role = roles.find(r => r.id === id);
    if (!role || !user || !isAlive(user) || suspended(user) || !(user.age >= 18) ||
        !user.clubMember) return false;
    syncStaff(user);
    const staff = user.clubStaff ?? [];
    if (hire === staff.includes(id)) return false;
    if (hire) {
        const cost = role.salary;
        if (!(user.money >= cost)) return false;
        user.money -= cost;
        employ(user, role);
        user.clubStaff = [...staff, id];
    } else {
        endEmployment(employee(user, id));
        user.clubStaff = staff.filter(key => key !== id);
    }
    return true;
}

// Run once after this year's health, tax and savings calculations. The roster
// represents prepaid contracts, in renewal order. Prison years skip this step.
export function finishStaffYear(game) {
    const user = game?.user;
    if (!user || !isAlive(user) || !user.clubStaff?.length || suspended(user) || user.clubProcessedAge === user.age) return;
    syncStaff(user);
    if (!user.clubStaff?.length) return;
    user.clubProcessedAge = user.age;
    const gains = {};
    const renewed = [];
    let paid = 0;
    for (const id of user.clubStaff) {
        const role = roles.find(r => r.id === id);
        for (const [stat, boost] of Object.entries(role.boosts ?? {})) {
            gains[stat] = (gains[stat] || 0) + adjustStat(user, stat, boost);
        }
        const cost = role.salary;
        if (user.money >= cost) {
            user.money -= cost;
            paid += cost;
            renewed.push(id);
        } else {
            const person = employee(user, id);
            endEmployment(person);
            appendLifeEvent(game, `My ${role.name} left because I couldn't afford the annual salary.`, 'bad');
        }
    }
    user.clubStaff = renewed;
    user.monthlyOutflow = calculateUserMonthlyOutflow(user);
    const nonZeroGains = Object.entries(gains).filter(([, gain]) => gain > 0);
    if (paid > 0 || nonZeroGains.length > 0) {
        const summary = nonZeroGains.map(([stat, gain]) => `+${gain} ${stat}`).join(', ');
        appendLifeEvent(game, `Personal staff · Paid $${paid.toLocaleString('en-US')} for renewals.${summary ? ' ' + summary : ''}`);
    }
}
