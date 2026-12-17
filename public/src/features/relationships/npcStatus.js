import { state } from '../../core/state.js';

// --- DEAD NPC HELPER ---
/**
 * Checks if an NPC is deceased.
 * @param {object} person
 * @returns {boolean}
 */
export const isDeadNPC = (person) => {
    if (!person) return true;
    if (person.isDead === true || person.lifeStatus === 'Deceased' || person.isAlive === false) return true;
    if ((typeof person.deathCause === 'string' && person.deathCause.trim() !== '') || (typeof person.deathAge === 'number' && person.deathAge >= 0)) return true;
    if (typeof person.health === 'number' && !isNaN(person.health) && person.health <= 0 && typeof person.age === 'number') return true;
    const pendingFunerals = state.gameState?.pendingFunerals || [];
    if (pendingFunerals.some(d => d.id === person.id || (d.name === person.name && d.type === person.type))) {
        return true;
    }
    const deceasedFamily = state.gameState?.user?.deceasedFamily || [];
    if (deceasedFamily.some(d => d.id === person.id)) {
        return true;
    }
    return false;
};
