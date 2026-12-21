import { SCHOOL_ACTIVITIES as catalog, SCHOOL_TEAMS, restoreSchoolActivities } from '../schoolActivitiesData.js';
import { hasPurchasedPack } from '../state.js';
import { adjustStat, isAlive } from './playerStatsLogic.js';
import { getSkillXp, getSkillState } from './educationSkillsLogic.js';
import { evaluateAthleteProspect, generateAthleteContract, getSchoolSportsDraftBonus, signAthleteContract } from './athleteCareerLogic.js';

const roll = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const slot = item => item.sport ? 'sport' : 'club';
const ensure = user => user.schoolActivities ??= restoreSchoolActivities(null, user.age);

export function activityStage(user, age = user.age) {
    if (age < 12 || user.inPrison || user.gradSchoolEnrolled || user.universityGraduated) return null;
    if (user.universityEnrolled) return 'university';
    if (user.highSchoolGraduated || user.hasGED || (age >= 18 && !user.highSchoolRetained)) return null;
    return age < 14 ? 'middle' : 'high';
}

export function activityRole(item, performance) {
    const roles = item.sport ? ['Reserve', 'Team Member', 'Starter', 'Star Player', 'Team Captain']
        : ['New Member', 'Member', 'Contributor', 'Officer', 'Club President'];
    return roles[performance >= 85 ? 4 : Math.floor(performance / 25)];
}

function previousPerformance(data, id, stage) {
    const high = data?.records['high/' + id];
    if (stage === 'university' && high) return high.performance;
    return stage === 'middle' ? 0 : data?.records['middle/' + id]?.performance || 0;
}

export function tryoutChance(user, id) {
    const stage = activityStage(user);
    if (!stage || !Object.hasOwn(SCHOOL_TEAMS, id)) return 0;
    const prior = previousPerformance(user.schoolActivities, id, stage);
    const experience = Math.min(10, prior / 10 + getSchoolSportsDraftBonus(user, id) / 4);
    const score = { middle: 25, high: 15, university: 5 }[stage] + 0.35 * (user.health ?? 0)
        + 0.30 * getSkillXp(user, 'conditioning') + 0.25 * getSkillXp(user, id) + experience;
    return Math.max(5, Math.min(95, Math.round(score)));
}

function activate(user, id, stage) {
    const data = ensure(user);
    const item = catalog[id];
    const skill = item.skill ? getSkillXp(user, item.skill) : user.smarts;
    const start = 20 + Math.round((skill || 0) / 5);
    const carry = Math.round(previousPerformance(data, id, stage) * 0.6);
    data.records[stage + '/' + id] ??= {
        performance: Math.max(start, carry), years: 0, effort: 0, awards: 0, lastAward: ''
    };
    data.stage = stage;
    data.active[slot(item)] = id;
}

function train(user, item, extraEffort) {
    const xp = extraEffort ? 8 : 4;
    if (item.skill) {
        const skill = getSkillState(user, item.skill);
        skill.xp = Math.min(100, skill.xp + xp);
    }
    if (item.sport) {
        const fitness = getSkillState(user, 'conditioning');
        fitness.xp = Math.min(100, fitness.xp + Math.ceil(xp / 2));
    }
    if (item.stat !== 'happiness' || !extraEffort) adjustStat(user, item.stat, item.skill ? 1 : 2);
}

export function changeActivity(user, action, id) {
    if (!user || !isAlive(user)) return;
    const stage = activityStage(user);
    if (!stage || !Object.hasOwn(catalog, id)) return;
    const data = ensure(user);
    const item = catalog[id];
    const key = slot(item);
    if (action === 'join') {
        if (data.active[key]) return;
        if (item.sport) {
            if (data.attempts[id] === user.age || user.careerTrack === 'pro_athlete') return;
            data.attempts[id] = user.age;
            if (roll(1, 100) > tryoutChance(user, id)) {
                return 'You missed the ' + item.name + ' cut. Improve Health, Strength & Conditioning and sport skills, then try again next year.';
            }
        }
        activate(user, id, stage);
        return 'You joined ' + item.name + '!';
    }
    if (data.active[key] !== id || data.stage !== stage) return;
    if (action === 'quit') {
        delete data.active[key];
        return 'You left ' + item.name + '.';
    }
    if (action !== 'effort' || data.effortAge === user.age) return;
    const record = data.records[stage + '/' + id];
    if (!record) return;
    data.effortAge = user.age;
    record.effort++;
    const gain = Math.min(100 - record.performance, roll(10, 18));
    const cost = roll(3, 6);
    const previousRole = activityRole(item, record.performance);
    record.performance += gain;
    const role = activityRole(item, record.performance);
    const promotion = previousRole === role ? '' : ' ' + promotionText(item, role);
    train(user, item, true);
    adjustStat(user, 'happiness', -cost);
    return 'You worked harder in ' + item.name + ' (+' + gain + ' performance, −' + cost + ' Happiness).' + promotion;
}

function promotionText(item, role) {
    if (role === 'Club President') return 'Your peers elected you president of ' + item.name + '!';
    return 'You became ' + role + ' in ' + item.name + '!';
}

export function fullRideChance(user, id, record) {
    if (!catalog[id]?.scholarship || !record || record.years < 2 || record.effort < 1 ||
        record.performance < 70 || !(user.schoolPerformance >= 50)) return 0;
    const p = record.performance;
    const base = p >= 95 ? 65 : p >= 90 ? 45 : p >= 80 ? 25 : 10;
    return Math.min(90, base + 5 * record.effort + (record.awards ? 10 : 0)
        + (user.schoolPerformance >= 85 ? 5 : 0) - (catalog[id].sport ? 0 : 10));
}

function seasonEvent(user, item, record, log) {
    const event = Math.random();
    if (event < 0.05) {
        adjustStat(user, item.sport ? 'health' : 'schoolPerformance', -3);
        log(item.name + (item.sport ? ' practice left you with a minor sprain (−3 Health).' : ' meetings cut into study time (−3 Grades).'), 'bad');
    } else if (event < 0.25 && record.performance >= 70) {
        record.awards++;
        record.lastAward = item.sport && event < 0.15 ? 'League Champion' : item.award;
        log('You earned ' + record.lastAward + ' in ' + item.name + '!', 'good');
    } else if (event < 0.35) {
        adjustStat(user, 'happiness', 3);
        log('Your ' + item.name + ' teammates applauded your performance (+3 Happiness).', 'good');
    }
}

// Age has already advanced. Resolve the outgoing class before graduation clears enrollment.
export function completeActivitySeason(user, log) {
    const data = user.schoolActivities;
    if (!data || data.resolvedAge === user.age) return;
    data.resolvedAge = user.age;
    data.scholarships = [];
    delete data.invite;
    const stage = activityStage(user, user.age - 1);
    if (!stage || stage !== data.stage) return;
    for (const id of Object.values(data.active)) {
        const item = catalog[id];
        const record = data.records[stage + '/' + id];
        if (!item || !record) continue;
        const oldRole = activityRole(item, record.performance);
        record.years++;
        record.performance = Math.min(100, record.performance + roll(2, 6));
        train(user, item, false);
        seasonEvent(user, item, record, log);
        const role = activityRole(item, record.performance);
        if (role !== oldRole) log(promotionText(item, role), 'good');
        if (!item.sport) continue;
        const bonus = Math.min(20, Math.round(record.performance * 0.15) + record.awards * 3);
        user.schoolSportsHistory ??= {};
        const best = Math.max(bonus, getSchoolSportsDraftBonus(user, id));
        // Older saves store an array. Named properties on an array disappear on JSON export.
        const history = user.schoolSportsHistory;
        if (Array.isArray(history)) {
            const entry = history.find(row => row?.sport === id || row?.sportKey === id);
            if (entry) entry.bonus = best;
            else history.push({ sport: id, bonus: best });
        } else {
            history[id] = { ...history[id], bonus: best };
        }
        if (stage === 'university' && canTurnPro(user) && record.performance >= 85 && user.health >= 50) {
            data.invite = { id, age: user.age };
            log('Pro ' + item.name + ' scouts want to recruit you! Visit Work & Education before your next birthday.', 'good');
        }
    }
}

export function finishSchoolStage(user, log) {
    const data = user.schoolActivities;
    if (!data?.stage || data.stage === activityStage(user)) return;
    if (data.stage === 'high' && user.highSchoolGraduated && data.graduationAge == null) {
        data.graduationAge = user.age;
        for (const id of Object.values(data.active)) {
            const odds = fullRideChance(user, id, data.records['high/' + id]);
            if (odds && roll(1, 100) <= odds) {
                data.scholarships.push(id);
                log('You earned a full ride for ' + catalog[id].name + '! Enroll in University before your next birthday.', 'good');
            }
        }
    }
    data.active = {};
    delete data.stage;
}

export function activityScholarships(user) {
    const data = user.schoolActivities;
    return data && !user.inPrison && data.graduationAge === user.age && user.highSchoolGraduated && !user.universityEnrolled && !user.universityGraduated
        ? data.scholarships || [] : [];
}

export function recruitStudent(user, id) {
    if (!activityScholarships(user).includes(id)) return false;
    activate(user, id, 'university');
    user.schoolActivities.scholarships = [];
    return true;
}

// All leagues retire athletes at 42. A final-season invitation survives graduation.
function canTurnPro(user) {
    return !user.inPrison && user.age >= 18 && user.age < 42 && user.careerTrack !== 'pro_athlete'
        && (user.universityEnrolled || user.universityGraduated);
}

export function currentProInvite(user) {
    const invite = user?.schoolActivities?.invite;
    if (!invite || invite.age !== user.age || !canTurnPro(user) || !Object.hasOwn(SCHOOL_TEAMS, invite.id)) return null;
    const record = user.schoolActivities.records?.['university/' + invite.id];
    return record?.years > 0 && record.performance >= 85 ? invite : null;
}

export function universityContract(user, generate = false) {
    const invite = currentProInvite(user);
    if (!invite) return null;
    const { id } = invite;
    if (!invite.deal && generate) {
        const record = user.schoolActivities.records['university/' + id];
        let tier = record.performance >= 95 ? 2 : record.performance >= 90 ? 1 : 0;
        if (record.awards && evaluateAthleteProspect(user, id).prospectScore >= 75) tier = Math.min(2, tier + 1);
        const teams = SCHOOL_TEAMS[id];
        invite.deal = { team: teams[roll(0, teams.length - 1)], round: ['late', 'round2', 'round1'][tier], city: user.city };
    }
    if (!invite.deal) return null;
    const { team, round, city } = invite.deal;
    const contract = generateAthleteContract(id, 0, 0, true, round, city);
    contract.team = team;
    return contract;
}

export function signUniversityContract(user) {
    if (!user || !isAlive(user) || user.inPrison) return false;
    const contract = universityContract(user);
    if (!contract || !hasPurchasedPack('athlete_pack') || user.health < 50) return false;
    const data = user.schoolActivities;
    const id = data.invite.id;
    if (user.universityEnrolled) {
        user.universityEnrolled = false;
        user.universitySchoolYear = 0;
        user.isStudent = false;
        user.major = null;
        user.relationships = (user.relationships || []).filter(r => r.category !== 'classmate');
        for (const r of user.relationships) r.isCurrentClassmate = false;
    }
    data.active = {};
    delete data.stage;
    user.athleteDraftsEntered ??= {};
    user.athleteDraftsEntered[id] = true;
    signAthleteContract(user, id, contract, 0);
    return true;
}
