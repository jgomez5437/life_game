import { appendLifeEvent } from '../state.js';
import { adjustStat, isAlive } from './playerStatsLogic.js';
import { getPartner } from './familyEligibility.js';

export const INFIDELITY_EVENT = 'infidelity_discovery';

export function discoveryPartner(game, npcId) {
    if (!isAlive(game?.user) || game.user.inPrison || npcId == null) return null;
    const partner = getPartner(game.user);
    if (partner?.id == null || String(partner.id) !== String(npcId)) return null;
    return partner;
}

// Commit consequences with the birthday, independent of modal rendering or retries.
export function queueDiscovery(game, discovery) {
    const partner = discoveryPartner(game, discovery?.partnerId);
    if (!partner) return null;
    const queue = game.pendingEvents ??= [];
    if (queue.some(item => item.eventId === INFIDELITY_EVENT)) return null;
    const item = {
        eventId: INFIDELITY_EVENT,
        npcId: String(partner.id),
        affairName: discovery.affairName || 'someone else'
    };
    queue.push(item);
    partner.status = Math.max(0, (partner.status || 0) - 60);
    adjustStat(game.user, 'happiness', -20);
    appendLifeEvent(game, `${partner.name} discovered your infidelity with ${item.affairName}.`, 'bad');
    return item;
}

export function discoveryIsNext(game) {
    return game?.pendingEvents?.[0]?.eventId === INFIDELITY_EVENT &&
        !game.pendingTenantEvents?.length && !game.pendingFunerals?.length && !game.pendingTeacherReplacements?.length;
}
