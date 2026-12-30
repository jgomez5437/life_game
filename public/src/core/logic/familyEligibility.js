import { isAlive } from './playerStatsLogic.js';

export function isLivingRel(r) {
    return Boolean(r && typeof r === 'object' && isAlive(r));
}

export function isDirectChildRel(r) {
    if (!r || isGrandchildRel(r) || isInLawRel(r)) return false;
    return r.category === 'child' || ['Son', 'Daughter', 'Child'].includes(r.type);
}

export function needsMajorConsultation(rel, history = []) {
    return isDirectChildRel(rel) && isLivingRel(rel) && rel.age === 18 && !rel.majorConsulted &&
        !history.some(h => h.eventId === 'child_major_approval' && h.npcId != null && String(h.npcId) === String(rel.id));
}

export function isSpouseRel(r) {
    return Boolean(r && r.category !== 'ex' && !String(r.type).startsWith('Ex-') &&
        (r.category === 'spouse' || ['Husband', 'Wife', 'Spouse'].includes(r.type)));
}

export function isGrandchildRel(r) {
    return Boolean(r && (r.type === 'Grandson' || r.type === 'Granddaughter' || r.type === 'Grandchild'));
}

export function isInLawRel(r) {
    return Boolean(r && (r.type === 'Son-in-Law' || r.type === 'Daughter-in-Law'));
}

export function getLivingChildren(user) {
    if (!user || !Array.isArray(user.relationships)) return [];
    return user.relationships.filter(r => isDirectChildRel(r) && isLivingRel(r));
}

export function isRomanticPartner(r) {
    if (!isLivingRel(r) || r.category === 'ex' || String(r.type).startsWith('Ex-') || r.type === 'Secret Affair') return false;
    return isSpouseRel(r) || r.category === 'partner' ||
        ['Girlfriend', 'Boyfriend', 'Partner', 'Fiancé', 'Fiancée', 'Fiance'].includes(r.type);
}

export function getPartner(user) {
    if (!Array.isArray(user?.relationships)) return null;
    return user.relationships.find(r => isSpouseRel(r) && isLivingRel(r)) ||
        user.relationships.find(isRomanticPartner) || null;
}
