import { GameLogic } from '../../core/gameLogic.js';
import { state, addLog } from '../../core/state.js';
import { AvatarLogic } from '../../core/avatarLogic.js';
import { SoundManager } from '../../core/soundManager.js';

export function handleRelationships(user) {
    // Guard clause prevents crashes if the array is missing or malformed
    if (!user.relationships || !Array.isArray(user.relationships)) return;
    
    if (!state.gameState.pendingFunerals) {
        state.gameState.pendingFunerals = [];
    }
    
    // Iterate backwards so we can splice safely
    for (let i = user.relationships.length - 1; i >= 0; i--) {
        const rel = user.relationships[i];
        if (!rel || GameLogic.hasDeathRecord(rel)) continue;
        rel.age++;
        
        // Progress NPC Occupation and check for milestones (defer 18yo child awaiting major consultation)
        const deferAge18Child = (rel.category === 'child' || rel.type === 'Son' || rel.type === 'Daughter') && rel.age === 18 && !rel.majorConsulted && user.age >= 30 && user.age <= 120 && !(state.gameState?.completedEventsHistory || []).some(h => h.eventId === 'child_major_approval' && h.npcId === rel.id);
        const milestoneMsg = GameLogic.progressNPCOccupation(rel, user.age, user.city || null, Math.random, { deferAge18Child });
        if (milestoneMsg) {
            addLog(milestoneMsg, occupationLogType(rel));
        }
        
        // Check Mortality
        const deathCheck = GameLogic.checkMortality(rel.age, rel.health ?? 100);
        if (deathCheck.isDead) {
            rel.deathCause = deathCheck.cause;
            rel.yearDied = user.age;

            const isSpouseRel = rel.category === 'spouse' || ['Wife', 'Husband', 'Spouse'].includes(rel.type);
            if (isSpouseRel) {
                const marriedAge = typeof rel.marriedAtAge === 'number'
                    ? rel.marriedAtAge
                    : (typeof user.marriedAtAge === 'number' ? user.marriedAtAge : null);
                if (typeof marriedAge === 'number') {
                    rel.yearsMarried = Math.max(1, user.age - marriedAge);
                }
                user.lateSpouse = {
                    name: rel.name,
                    type: rel.type,
                    deathAge: rel.age,
                    deathCause: rel.deathCause,
                    yearDied: user.age,
                    ...(typeof rel.yearsMarried === 'number' ? { yearsMarried: rel.yearsMarried } : {})
                };
            }

            if (rel.type === 'Teacher' && (user.isStudent || (user.age >= 5 && user.age <= 18))) {
                if (!state.gameState.pendingTeacherReplacements) {
                    state.gameState.pendingTeacherReplacements = [];
                }
                state.gameState.pendingTeacherReplacements.push({
                    deceasedTeacherName: rel.name
                });
            }

            if (rel.spouseOfChildId) {
                const linkedChild = user.relationships.find(c => c && c.id === rel.spouseOfChildId);
                if (linkedChild) {
                    linkedChild.spouseId = null;
                    linkedChild.isWidowed = true;
                }
            }

            if (rel.category === 'child' || rel.type === 'Son' || rel.type === 'Daughter') {
                user.relationships.forEach(other => {
                    if (!other || other.id === rel.id) return;
                    if (other.spouseOfChildId === rel.id) {
                        other.isWidowed = true;
                        other.spouseOfChildName = rel.name;
                    }
                    if (other.parentChildId === rel.id) {
                        other.parentChildName = rel.name;
                    }
                });
            }

            state.gameState.pendingFunerals.push(rel);
            
            // Remove them from active relationships immediately
            user.relationships.splice(i, 1);
            continue; // Skip the rest of the updates for this person
        }
        
        // Passive relationship decay
        const previousStatus = rel.status || 0;
        rel.status = GameLogic.calculateRelationshipDecay(previousStatus, rel.interactedThisYear, rel.category, user.age);
        
        // Category shift logic
        const newCategory = GameLogic.checkRelationshipCategoryShift(rel.category, rel.status, rel.type);
        if (newCategory) {
            if (newCategory === 'enemy') {
                addLog(`${rel.name} is now your Enemy due to neglect!`, 'bad');
                rel.type = 'Enemy';
            } else if (newCategory === 'friend') {
                addLog(`You made amends with ${rel.name}. They are now a Friend.`, 'good');
                rel.type = 'Friend';
            }
            rel.category = newCategory;
        }
        
        // Reset interaction flag for next year
        rel.interactedThisYear = false;
    }

    // Adult children random marriage & grandchild birth progression
    if (typeof GameLogic.processAdultChildrenMilestones === 'function') {
        const milestoneRes = GameLogic.processAdultChildrenMilestones(user);
        if (milestoneRes && Array.isArray(milestoneRes.events)) {
            milestoneRes.events.forEach(ev => {
                if (ev && ev.msg) addLog(ev.msg, ev.type || 'good');
            });
        }
    }
    
    // Reset global interaction flags
    user.hasSpentTimeWithAll = false;
    user.hasMetSomeoneThisYear = false;
    user.socialOutingsCountThisYear = 0;
}

export function handlePregnancy(user) {
    if (!user.isExpecting) return;

    const isMale = Math.random() < 0.5;
    const lastName = GameLogic.getLastName(user.username);
    const firstName = GameLogic.getRandomFirstName(isMale ? 'male' : 'female');

    const childId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'rel_' + Date.now() + Math.random().toString(36).substring(2, 9);
    const childOcc = GameLogic.generateNPCOccupation(0);
    const child = {
        id: childId,
        name: `${firstName} ${lastName}`,
        age: 0,
        type: isMale ? 'Son' : 'Daughter',
        gender: isMale ? 'male' : 'female',
        status: 100,
        category: 'child',
        interactedThisYear: false,
        appearance: AvatarLogic.generateRandomAppearance(childId, isMale ? 'male' : 'female'),
        ...childOcc
    };

    if (!user.relationships) user.relationships = [];
    user.relationships.push(child);
    addLog(`You had a baby ${isMale ? 'boy' : 'girl'}! Welcome, ${child.name}.`, 'good');
    SoundManager.play('newBaby');

    user.isExpecting = false;
    user.expectingWithId = null;
}

// Bumps the avatar cache version for the player and every relationship once
// per in-game year so avatarRenderer.js recomputes aged hair color/wrinkle
// opacity, rather than re-deriving them on every single UI render.
export function handleAppearanceAging(user) {
    user.avatarVersion = (user.avatarVersion || 0) + 1;
    (user.relationships || []).forEach(rel => {
        rel.avatarVersion = (rel.avatarVersion || 0) + 1;
    });
}

export function occupationLogType(person) {
    if (person.occupationType === 'unemployed') return 'bad';
    if (person.occupationType === 'retired') return 'neutral';
    return 'good';
}
