export const SCHOOL_TEAMS = {
    football: ['Chicago Thunder', 'Boston Sentinels', 'Seattle Orcas', 'Dallas Outlaws', 'Denver Summit', 'Atlanta Fire', 'Miami Surge', 'Phoenix Scorpions'],
    basketball: ['Miami Monarchs', 'Chicago Comets', 'Boston Royals', 'Seattle Rain', 'Austin Eclipse', 'Denver Rush', 'Oakland Waves', 'Brooklyn Knights'],
    baseball: ['Boston Falcons', 'Chicago Foxes', 'Miami Breakers', 'Denver Peaks', 'Seattle Cedars', 'Portland Pines', 'Dallas Copperheads', 'Austin Bats'],
    soccer: ['London Royals', 'Madrid Sol', 'Paris Meteors', 'Berlin Iron', 'Lisbon Tide', 'Milan Crown', 'Manchester Forge', 'Barcelona Breeze']
};

function sport(name, skill, icon) {
    return { name, skill, icon, sport: true, stat: 'health', scholarship: true, award: 'League MVP' };
}
function club(name, skill, stat, icon, award, scholarship = true) {
    return { name, skill, stat, icon, award, scholarship, sport: false };
}

export const SCHOOL_ACTIVITIES = {
    football: sport('American Football', 'football', 'football-ball'),
    basketball: sport('Basketball', 'basketball', 'basketball-ball'),
    baseball: sport('Baseball', 'baseball', 'baseball-ball'),
    soccer: sport('Soccer', 'soccer', 'futbol'),
    debate: club('Debate Club', 'leadership', 'smarts', 'comments', 'Best Speaker'),
    robotics: club('Robotics Club', 'coding', 'smarts', 'robot', 'Regional Robotics Champion'),
    band: club('School Band', 'saxophone', 'happiness', 'music', 'Outstanding Soloist'),
    choir: club('Choir', 'vocals', 'happiness', 'microphone', 'Festival Gold'),
    art: club('Art Club', 'design', 'happiness', 'palette', 'Best in Show'),
    council: club('Student Council', 'leadership', 'smarts', 'users', 'Student Leadership Award'),
    drama: club('Drama Club', 'vocals', 'happiness', 'theater-masks', 'Best Performance'),
    chess: club('Chess Club', null, 'smarts', 'chess', 'Regional Chess Champion'),
    newspaper: club('School Newspaper', 'leadership', 'smarts', 'newspaper', 'Student Journalism Award', false),
    service: club('Community Service', 'leadership', 'happiness', 'hands-helping', 'Volunteer of the Year', false)
};

export const SCHOOL_STAGES = ['middle', 'high', 'university'];
const bounded = (value, max = 100) => Math.min(max, Math.max(0, Math.floor(Number(value) || 0)));

// Keep only known activities and bounded season records from imported saves.
export function restoreSchoolActivities(raw, age) {
    const data = { records: {}, active: {}, attempts: {}, scholarships: [] };
    if (!raw) return data;
    for (const stage of SCHOOL_STAGES) {
        for (const [id, item] of Object.entries(SCHOOL_ACTIVITIES)) {
            const key = stage + '/' + id;
            const record = raw.records?.[key];
            if (!record || typeof record !== 'object') continue;
            data.records[key] = {
                performance: bounded(record.performance), years: bounded(record.years, 150),
                effort: bounded(record.effort, 150), awards: bounded(record.awards, 150),
                lastAward: [item.award, 'League Champion'].includes(record.lastAward) ? record.lastAward : ''
            };
        }
    }
    if (SCHOOL_STAGES.includes(raw.stage)) {
        data.stage = raw.stage;
        for (const slot of ['sport', 'club']) {
            const id = raw.active?.[slot];
            if (data.records[raw.stage + '/' + id] && SCHOOL_ACTIVITIES[id]?.sport === (slot === 'sport')) data.active[slot] = id;
        }
    }
    for (const id of Object.keys(SCHOOL_TEAMS)) {
        if (raw.attempts?.[id] === age) data.attempts[id] = age;
    }
    for (const field of ['effortAge', 'resolvedAge', 'graduationAge']) {
        if (raw[field] === age) data[field] = age;
    }
    if (data.graduationAge === age && Array.isArray(raw.scholarships)) {
        data.scholarships = Object.keys(SCHOOL_ACTIVITIES).filter(id => SCHOOL_ACTIVITIES[id].scholarship && raw.scholarships.includes(id) && data.records['high/' + id]);
    }
    const invite = raw.invite;
    if (invite?.age === age && Object.hasOwn(SCHOOL_TEAMS, invite.id) && data.records['university/' + invite.id]?.performance >= 85) {
        data.invite = { age, id: invite.id };
        const deal = invite.deal;
        if (deal && SCHOOL_TEAMS[invite.id].includes(deal.team) && ['late', 'round2', 'round1'].includes(deal.round)) {
            data.invite.deal = { team: deal.team, round: deal.round, city: String(deal.city || '').slice(0, 120) };
        }
    }
    return data;
}

export function endSchoolActivities(user) {
    if (user.schoolActivities) {
        user.schoolActivities.active = {};
        user.schoolActivities.scholarships = [];
        delete user.schoolActivities.stage;
        delete user.schoolActivities.invite;
    }
}
