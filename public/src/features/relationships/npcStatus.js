import { isLivingRel } from '../../core/logic/familyEligibility.js';
import { state } from '../../core/state.js';

export const isDeadNPC = (person) => {
    if (!isLivingRel(person)) return true;
    const sameId = other => person.id != null && other?.id != null && String(other.id) === String(person.id);
    const pending = state.gameState?.pendingFunerals || [];
    if (pending.some(d => sameId(d) || ((d?.id == null || person.id == null) &&
        person.name && d?.name === person.name && d.type === person.type))) return true;
    return (state.gameState?.user?.deceasedFamily || []).some(sameId);
};
