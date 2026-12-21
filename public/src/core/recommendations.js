import { isWorkingCreator, pendingCreatorEvent, platforms } from './logic/socialMediaLogic.js';
// ─────────────────────────────────────────────────────────────────────────────
// recommendations.js
// Pure, DOM-free helpers that power the desktop "Next Steps" panel.
//
// - Shared career / part-time job eligibility rules (single source of truth used
//   by careerJobsScreen.js, partTimeJobsScreen.js and the desktop panels).
// - buildRecommendations(user): returns plain data describing contextual
//   suggestions for the player's current life stage. No HTML is produced here.
// ─────────────────────────────────────────────────────────────────────────────
import { GameLogic } from './gameLogic.js';
import { Utils } from '../ui/utils.js';
import { CAREER_TRACKS, SPECIAL_CAREER_TRACKS, PRO_SPORTS_LEAGUES, PART_TIME_JOBS } from './constants.js';

// ─── CAREER ELIGIBILITY (moved verbatim from careerJobsScreen.js) ────────────

export const HIGH_TRUST_TRACKS = ['law_enforcement', 'banking', 'medicine', 'law', 'education_track', 'corp_finance'];

export function hasFelonyRecord(user) {
    if (!Array.isArray(user?.criminalRecord)) return false;
    return user.criminalRecord.some(r => r.severity === 'felony' && r.verdict === 'guilty');
}

export function hasGradDegree(user, reqGrad) {
    if (!user || !reqGrad) return false;
    return user.gradSchoolDegree === reqGrad || (Array.isArray(user.gradSchoolDegrees) && user.gradSchoolDegrees.includes(reqGrad));
}

export function getTrackWarnings(track, user) {
    const warnings = [];
    if (hasFelonyRecord(user) && HIGH_TRUST_TRACKS.includes(track.key))
        warnings.push('Background Check Failed (Felony Record)');
    if (track.reqGrad && !hasGradDegree(user, track.reqGrad))
        warnings.push(`Requires ${track.reqGrad}`);
    const hasSkillCert = GameLogic.hasCareerSkillCertification ? GameLogic.hasCareerSkillCertification(user, track.key) : null;
    if (!hasSkillCert) {
        if (track.reqDegree && !user.universityGraduated)
            warnings.push('University Degree Required');
        if (track.reqMajors && (!user.universityGraduated || !track.reqMajors.includes(user.major)))
            warnings.push(`Major: ${track.reqMajors.join(' or ')}`);
    }
    return warnings;
}

export function isTrackLocked(track, user) {
    if (hasFelonyRecord(user) && HIGH_TRUST_TRACKS.includes(track.key)) return true;
    if (track.reqGrad && !hasGradDegree(user, track.reqGrad)) return true;
    const hasSkillCert = GameLogic.hasCareerSkillCertification ? GameLogic.hasCareerSkillCertification(user, track.key) : null;
    if (!hasSkillCert) {
        if (track.reqDegree && !user.universityGraduated) return true;
        if (track.reqMajors && user.universityGraduated && !track.reqMajors.includes(user.major)) return true;
        if (track.reqMajors && !user.universityGraduated) return true;
    }
    return false;
}

// ─── PART-TIME ELIGIBILITY (mirrors partTimeJobsScreen.js / applyForJob) ─────

export function isPartTimeJobLocked(job, user) {
    const meetsUniversityReq = !job.reqUniversity || !!user.universityEnrolled || !!user.universityGraduated;
    const meetsAgeReq = !job.minAge || (user.age || 0) >= job.minAge;
    return !meetsUniversityReq || !meetsAgeReq;
}

export function isPartTimeTitle(title) {
    return !!title && PART_TIME_JOBS.some(j => j.title === title);
}

// ─── ELIGIBLE OPPORTUNITY LISTS ──────────────────────────────────────────────

/**
 * Careers the player can apply for right now, sorted by city-scaled starting salary (desc).
 * Mirrors the Work tab rule that full careers unlock at age 18.
 * @param {Object} user
 * @param {{limit?: number, minSalary?: number}} [opts]
 * @returns {Array<{key:string,label:string,icon:string,title:string,salary:number}>}
 */
export function getEligibleCareers(user, { limit = 3, minSalary = 0 } = {}) {
    if (!user || !GameLogic.isAlive(user) || user.inPrison || (user.age || 0) < 18) return [];
    return CAREER_TRACKS
        .filter(t => t.key !== user.careerTrack && !isTrackLocked(t, user))
        .map(t => {
            const bonuses = GameLogic.getCareerSkillBonuses ? GameLogic.getCareerSkillBonuses(user, t.key) : { startingLevel: 0, salaryMultiplier: 1.0 };
            const entryIdx = Math.min(bonuses.startingLevel || 0, t.levels.length - 1);
            const entry = t.levels[entryIdx];
            const baseScaled = GameLogic.calculateScaledSalary(entry.salary, user.city);
            const salary = Math.floor(baseScaled * (bonuses.salaryMultiplier || 1.0));
            return {
                key: t.key,
                label: t.label,
                icon: t.icon,
                title: entry.title,
                salary
            };
        })
        .filter(c => c.salary > minSalary)
        .sort((a, b) => b.salary - a.salary)
        .slice(0, limit);
}

/**
 * Part-time jobs the player can apply for right now, sorted by city-scaled annual pay (desc).
 * Part-time jobs unlock at age 15 (Work tab rule).
 * @param {Object} user
 * @param {{limit?: number}} [opts]
 * @returns {Array<{title:string,icon:string,hourly:number,salary:number}>}
 */
export function getEligiblePartTimeJobs(user, { limit = 2 } = {}) {
    if (!user || !GameLogic.isAlive(user) || user.inPrison || (user.age || 0) < 15) return [];
    const mult = GameLogic.getCityCostMultiplier(user.city);
    return PART_TIME_JOBS
        .filter(j => j.title !== user.jobTitle && !isPartTimeJobLocked(j, user))
        .map(j => ({
            title: j.title,
            icon: j.icon,
            hourly: Math.round(j.hourly * mult),
            salary: Math.round(j.salary * mult)
        }))
        .sort((a, b) => b.salary - a.salary)
        .slice(0, limit);
}

/** Number of career tracks that a bachelor's degree (any major) would open up. */
export function countDegreeCareers() {
    return CAREER_TRACKS.filter(t => t.reqDegree && !t.reqGrad).length;
}

// ─── ATTENTION FLAGS (mirror UI.updateBottomNav badge rules) ─────────────────

export function needsWorkAttention(user) {
    if (!user || !GameLogic.isAlive(user) || user.inPrison) return false;
    return (
        Boolean(GameLogic.currentProInvite(user) || GameLogic.activityScholarships(user).length) ||
        ((user.age || 0) >= 18 && user.age < 65 && !user.isStudent && !user.universityEnrolled && !user.gradSchoolEnrolled && !user.jobTitle && !user.hasBusiness && !user.isRetired && !isWorkingCreator(user)) ||
        (user.careerTrack === 'mafia_syndicate' && (user.mafiaCrimesThisYear || 0) < 3) ||
        (user.careerTrack === 'pro_athlete' && (user.athleteGamesThisYear || 0) < 3) ||
        (user.careerTrack === 'politician' && (Boolean(user.politicalCareer?.reelectionDue) || (user.politicalCareer?.scandalHeat || 0) >= 65))
    );
}

export function needsAssetsAttention(user) {
    if (!user || !GameLogic.isAlive(user) || user.inPrison) return false;
    return !!pendingCreatorEvent(user) || needsPhysicalAssetAttention(user);
}

function needsPhysicalAssetAttention(user) {
    if (!user || !Array.isArray(user.assets)) return false;
    return user.assets.some(a =>
        ((a.category === 'property' || a.type === 'Property') && (a.pendingOffer || a.hasBuyerOffer)) || ((a.condition ?? 100) < 25)
    );
}

// ─── PROMOTION STATUS (mirrors jobCareerManagerScreen.js wording) ────────────

/**
 * @param {Object} user
 * @returns {{state:'none'|'top'|'waiting'|'eligible'|'lowPerf', yearsRemaining:number, nextTitle:string|null, nextSalary:number, trackLabel:string|null, level:number, totalLevels:number}}
 */
export function getPromotionStatus(user) {
    const empty = { state: 'none', yearsRemaining: 0, nextTitle: null, nextSalary: 0, trackLabel: null, level: 0, totalLevels: 0 };
    if (!user || !user.careerTrack || user.careerTrack === 'politician') return empty;
    if (user.careerTrack === 'pro_athlete') {
        const league = PRO_SPORTS_LEAGUES[user.athleteSport] || PRO_SPORTS_LEAGUES.football;
        const lvlIdx = user.careerLevel || 0;
        const level = league.levels[lvlIdx];
        const next = league.levels[lvlIdx + 1];
        const base = {
            trackLabel: league.leagueName,
            level: lvlIdx + 1,
            totalLevels: league.levels.length,
            nextTitle: next ? next.title : null,
            nextSalary: next ? GameLogic.calculateScaledSalary(next.salary, user.city) : 0,
            yearsRemaining: 0
        };
        if (!next) return { ...base, state: 'top' };
        const yearsLeft = user.athleteContract?.yearsRemaining || 0;
        if (yearsLeft > 0) return { ...base, state: 'waiting', yearsRemaining: yearsLeft };
        return { ...base, state: (user.jobPerformance || 0) >= 75 ? 'eligible' : 'lowPerf' };
    }
    const track = CAREER_TRACKS.find(t => t.key === user.careerTrack) || SPECIAL_CAREER_TRACKS.find(t => t.key === user.careerTrack);
    if (!track) return empty;

    const lvlIdx = user.careerLevel || 0;
    const level = track.levels[lvlIdx];
    const next = track.levels[lvlIdx + 1];
    const base = {
        trackLabel: track.label,
        level: lvlIdx + 1,
        totalLevels: track.levels.length,
        nextTitle: next ? next.title : null,
        nextSalary: next ? GameLogic.calculateScaledSalary(next.salary, user.city) : 0,
        yearsRemaining: 0
    };
    if (!next) return { ...base, state: 'top' };
    const minYears = level?.minYears ?? null;
    const yearsInRole = user.yearsInRole || 0;
    if (minYears !== null && yearsInRole < minYears) {
        return { ...base, state: 'waiting', yearsRemaining: minYears - yearsInRole };
    }
    return { ...base, state: (user.jobPerformance || 0) >= 75 ? 'eligible' : 'lowPerf' };
}

// ─── RECOMMENDATION ENGINE ───────────────────────────────────────────────────

const fmt = (n) => Utils.formatMoney(Math.round(n || 0));

function careerRec(c, currentSalary = 0) {
    const raise = currentSalary > 0 ? c.salary - currentSalary : 0;
    return {
        id: `career-${c.key}`,
        kind: 'career',
        tone: 'info',
        icon: c.icon,
        title: c.label,
        subtitle: raise > 0
            ? `${c.title} · ${fmt(c.salary)}/yr (+${fmt(raise)})`
            : `${c.title} · ${fmt(c.salary)}/yr`,
        action: 'applyForCareerTrack',
        args: [c.key],
        actionLabel: 'Apply'
    };
}

function jobRec(j) {
    return {
        id: `job-${j.title}`,
        kind: 'job',
        tone: 'info',
        icon: j.icon,
        title: j.title,
        subtitle: `Part-time · ${fmt(j.hourly)}/hr (${fmt(j.salary)}/yr)`,
        action: 'applyForJob',
        args: [j.title, j.salary],
        actionLabel: 'Apply'
    };
}

function jobPerformanceRec(user) {
    const p = Math.max(0, Math.min(100, user.jobPerformance ?? 50));
    return {
        id: 'job-performance',
        kind: 'progress',
        tone: p > 75 ? 'good' : (p < 25 ? 'bad' : 'warn'),
        icon: 'fa-briefcase',
        title: user.jobTitle,
        subtitle: `${fmt(user.jobSalary)}/yr · Performance ${p}%`,
        progress: p,
        action: 'renderCareerManager',
        args: [],
        actionLabel: 'Manage'
    };
}

function schoolPerformanceRec(user, label) {
    const p = Math.max(0, Math.min(100, user.schoolPerformance ?? 50));
    return {
        id: 'school-performance',
        kind: 'progress',
        tone: p > 75 ? 'good' : (p < 25 ? 'bad' : 'warn'),
        icon: 'fa-graduation-cap',
        title: label,
        subtitle: `School performance ${p}%${p < 25 ? ' · At risk of failing!' : ''}`,
        progress: p,
        action: 'renderEducation',
        args: [],
        actionLabel: 'Study'
    };
}

function workHarderRec(user) {
    if (!user.jobTitle || user.careerActionTaken) return null;
    return {
        id: 'work-harder',
        kind: 'cta',
        tone: 'good',
        icon: 'fa-bolt',
        title: 'Work Harder',
        subtitle: 'Boost performance this year',
        action: 'workHarderJob',
        args: [],
        actionLabel: 'Go'
    };
}

function universityRec(user) {
    if (user.universityGraduated || user.universityEnrolled || user.gradSchoolEnrolled || GameLogic.activityScholarships(user).length) return null;
    if ((user.age || 0) < 18 && !user.highSchoolGraduated) return null;
    if (user.highSchoolRetained) return null;
    return {
        id: 'enroll-university',
        kind: 'cta',
        tone: 'info',
        icon: 'fa-university',
        title: 'Enroll in University',
        subtitle: `A degree unlocks ${countDegreeCareers()} more career tracks`,
        action: 'openUniversityModal',
        args: [],
        actionLabel: 'Enroll'
    };
}

/**
 * Builds contextual "Next Steps" suggestions for the player's current life stage.
 * Pure: reads `user`, never mutates it, returns plain objects.
 *
 * @param {Object} user
 * @returns {Array<{id:string, kind:'alert'|'progress'|'career'|'job'|'cta'|'info', tone:'good'|'bad'|'warn'|'info'|'neutral',
 *   icon:string, title:string, subtitle?:string, action?:string, args?:Array<string|number>, actionLabel?:string, progress?:number}>}
 */
export function buildRecommendations(user) {
    if (!user || !GameLogic.isAlive(user) || user.inPrison || user.lifeStatus === 'Deceased') return [];
    const recs = [];
    const push = (r) => { if (r) recs.push(r); };
    const age = user.age || 0;

    // Show expiring offers even when the student already has a job.
    const offer = GameLogic.currentProInvite(user);
    if (offer) {
        push({
            id: 'pro-offer', kind: 'cta', tone: 'good', icon: 'fa-trophy',
            title: offer.deal ? 'Review your pro contract' : 'Go pro in ' + PRO_SPORTS_LEAGUES[offer.id].name.replace(/^Pro /, ''),
            subtitle: 'Respond before your next birthday.',
            action: 'proRecruitment', args: [], actionLabel: 'Review'
        });
    }
    if (GameLogic.activityScholarships(user).length) {
        push({
            id: 'full-ride', kind: 'cta', tone: 'good', icon: 'fa-graduation-cap',
            title: 'Full university scholarship available',
            subtitle: 'Choose a major before your next birthday.',
            action: 'openUniversityModal', args: [], actionLabel: 'Review'
        });
    }

    // ── Global alerts ────────────────────────────────────────────────────────
    if ((user.money || 0) < 0) {
        push({
            id: 'alert-debt', kind: 'alert', tone: 'bad', icon: 'fa-exclamation-triangle',
            title: "You're in debt",
            subtitle: 'Your bank balance is negative. Review your cashflow.',
            action: 'openCashflowModal', args: [], actionLabel: 'Review'
        });
    }
    const channel = pendingCreatorEvent(user);
    if (channel) {
        push({
            id: 'creator-event', kind: 'cta', tone: 'warn', icon: 'fa-hashtag',
            title: `New ${platforms[channel].name} event`,
            subtitle: 'Choose a response before your next post.',
            action: 'renderSocialMedia', args: [channel], actionLabel: 'Respond'
        });
    }
    if (needsPhysicalAssetAttention(user)) {
        push({
            id: 'alert-assets', kind: 'alert', tone: 'warn', icon: 'fa-coins',
            title: 'Your assets need attention',
            subtitle: 'A buyer offer is waiting or an asset is in poor condition.',
            action: 'renderAssets', args: [], actionLabel: 'View'
        });
    }
    if (Array.isArray(user.diseases) && user.diseases.some(d => !d.treatedThisYear)) {
        const untreated = user.diseases.filter(d => !d.treatedThisYear);
        push({
            id: 'alert-illness', kind: 'alert', tone: 'bad', icon: 'fa-stethoscope',
            title: `Illness: ${untreated.map(d => d.name).join(', ')}`,
            subtitle: 'See a doctor for treatment or symptom care.',
            action: 'visitDoctor', args: [], actionLabel: 'Doctor'
        });
    }

    // ── Babies & toddlers ────────────────────────────────────────────────────
    if (age < 5) {
        push({
            id: 'too-young', kind: 'info', tone: 'neutral', icon: 'fa-baby',
            title: 'Too young to do much',
            subtitle: 'School starts at age 5. Keep aging up!',
            action: 'ageUp', args: [], actionLabel: 'Age Up'
        });
        return recs;
    }

    // ── Business owner ───────────────────────────────────────────────────────
    if (user.hasBusiness) {
        push({
            id: 'manage-business', kind: 'cta', tone: 'good', icon: 'fa-building',
            title: `Manage ${user.companyName || 'your company'}`,
            subtitle: `Company cash: ${fmt(user.compCash)}`,
            action: 'enterBusinessMode', args: [], actionLabel: 'Open'
        });
        return recs;
    }

    // ── Mafia syndicate ──────────────────────────────────────────────────────
    if (user.careerTrack === 'mafia_syndicate') {
        const crimes = user.mafiaCrimesThisYear || 0;
        push({
            id: 'mafia-quota', kind: 'progress', tone: crimes >= 3 ? 'good' : 'bad', icon: 'fa-user-ninja',
            title: user.jobTitle || 'Syndicate',
            subtitle: crimes >= 3 ? `Quota met (${crimes}/3). The boss is pleased.` : `Quota: ${crimes}/3 crimes. Fall short and you won't get paid.`,
            progress: Math.min(100, Math.round((crimes / 3) * 100)),
            action: 'renderCareerManager', args: [], actionLabel: 'Jobs'
        });
        return recs;
    }

    // ── Pro Athlete ──────────────────────────────────────────────────────────
    if (user.careerTrack === 'pro_athlete') {
        const games = user.athleteGamesThisYear || 0;
        const league = PRO_SPORTS_LEAGUES[user.athleteSport] || PRO_SPORTS_LEAGUES.football;
        push({
            id: 'athlete-quota', kind: 'progress', tone: games >= 3 ? 'good' : 'warn', icon: league.icon || 'fa-trophy',
            title: `${user.jobTitle || 'Pro Athlete'} (${league.leagueName})`,
            subtitle: games >= 3
                ? `Season quota met (${games}/3). Stay sharp for playoffs & MVP.`
                : `Season quota: ${games}/3 actions. Complete drills or matches to avoid a 50% fine.`,
            progress: Math.min(100, Math.round((games / 3) * 100)),
            action: 'renderAthleteManager', args: [], actionLabel: 'Locker Room'
        });
        return recs;
    }

    // ── Politician & Head of State ───────────────────────────────────────────
    if (user.careerTrack === 'politician') {
        const pol = user.politicalCareer || {};
        const agendaTotal = pol.weeklyAgenda && typeof pol.weeklyAgenda === 'object'
            ? Object.values(pol.weeklyAgenda).reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0)
            : 40;
        if (pol.reelectionDue) {
            push({
                id: 'politician-reelection', kind: 'alert', tone: 'warn', icon: 'fa-landmark',
                title: `Re-Election Due: ${pol.officeTitle || user.jobTitle}`,
                subtitle: 'Your term ended. Run again, climb higher, or step down cleanly.',
                action: 'openPoliticianHub', args: [], actionLabel: 'Campaign'
            });
        } else if ((pol.scandalHeat || 0) >= 65) {
            push({
                id: 'politician-scandal', kind: 'alert', tone: 'bad', icon: 'fa-exclamation-circle',
                title: `Impeachment Risk (${pol.scandalHeat}% Heat)`,
                subtitle: 'Cool scandal heat with Ethics bills or press conferences!',
                action: 'renderPoliticianManager', args: ['events'], actionLabel: 'Respond'
            });
        } else if (agendaTotal > 48 && (user.health ?? 100) < 65) {
            push({
                id: 'politician-burnout', kind: 'alert', tone: 'warn', icon: 'fa-heartbeat',
                title: `Overwork Health Strain (${agendaTotal} hrs/wk)`,
                subtitle: 'Heavy policy hours are draining your health. Dial back your Weekly Agenda!',
                action: 'renderPoliticianManager', args: ['hours'], actionLabel: 'Schedule'
            });
        } else {
            push({
                id: 'politician-office', kind: 'progress', tone: 'good', icon: 'fa-landmark',
                title: `${pol.officeTitle || user.jobTitle || 'Public Office'} · Year ${pol.termYear || 1}/${pol.termLength || 2}`,
                subtitle: `Approval: ${pol.approvalRating ?? 55}% · Agenda: ${agendaTotal}h/wk · Actions: ${pol.actionsThisYear || 0}/3`,
                progress: Math.min(100, Math.round(((pol.termYear || 1) / Math.max(1, pol.termLength || 2)) * 100)),
                action: 'renderCareerManager', args: [], actionLabel: 'Office'
            });
        }
        return recs;
    }

    // ── Former Head of State Speaking Tour & Tier 3+ Alumni Opportunities ──────
    if (user.politicalCareer?.retiredHeadOfState && (user.politicalCareer.speakingToursThisYear || 0) < 1) {
        push({
            id: 'politician-speaking-tour', kind: 'cta', tone: 'good', icon: 'fa-microphone',
            title: 'Book Former Head of State Speaking Tour',
            subtitle: 'Earn $150,000–$400,000 in annual keynote honorariums.',
            action: 'openPoliticianHub', args: [], actionLabel: 'Tour'
        });
    } else if (user.politicalCareer && !user.politicalCareer.officeKey && (user.politicalCareer.highestTierReached || 0) >= 3 && (user.politicalCareer.postOfficeGigsThisYear || 0) < 1) {
        push({
            id: 'politician-post-office', kind: 'cta', tone: 'good', icon: 'fa-book',
            title: 'Former Official Post-Office Perks',
            subtitle: 'Explore memoirs, media analyst commentary, or advisory board seats.',
            action: 'openPoliticianHub', args: [], actionLabel: 'Explore'
        });
    }

    // ── Retired ──────────────────────────────────────────────────────────────
    if (user.isRetired && !user.jobTitle) {
        push({
            id: 'retired', kind: 'info', tone: 'good', icon: 'fa-cocktail',
            title: 'Enjoying retirement',
            subtitle: user.retirementPension > 0 ? `Pension: ${fmt(user.retirementPension)}/yr` : 'No pension income',
            action: 'renderMoreDashboard', args: [], actionLabel: 'Activities'
        });
        return recs;
    }

    const inSchoolUnder18 = (age < 18 && !user.highSchoolGraduated) || user.highSchoolRetained;
    const hasJob = !!user.jobTitle;
    const isCareer = hasJob && !!user.careerTrack && !isPartTimeTitle(user.jobTitle);

    // ── Kids & teens in school ───────────────────────────────────────────────
    if (inSchoolUnder18) {
        push(schoolPerformanceRec(user, age < 12 ? 'Elementary School' : (age < 14 ? 'Middle School' : 'High School')));
        if (hasJob) {
            push(jobPerformanceRec(user));
            push(workHarderRec(user));
        } else if (age >= 15) {
            getEligiblePartTimeJobs(user, { limit: 2 }).forEach(j => push(jobRec(j)));
        } else {
            push({
                id: 'jobs-locked', kind: 'info', tone: 'neutral', icon: 'fa-clock',
                title: 'Part-time jobs unlock at 15',
                subtitle: `${15 - age} more year${15 - age === 1 ? '' : 's'} to go`
            });
        }
        return recs;
    }

    // ── Employed: full career track ──────────────────────────────────────────
    if (isCareer) {
        push(jobPerformanceRec(user));
        const promo = getPromotionStatus(user);
        if (promo.state === 'top') {
            push({ id: 'promo', kind: 'info', tone: 'good', icon: 'fa-crown', title: 'Top of your field', subtitle: `${promo.trackLabel} · Level ${promo.level} of ${promo.totalLevels}` });
        } else if (promo.state === 'eligible') {
            push({ id: 'promo', kind: 'info', tone: 'good', icon: 'fa-arrow-up', title: 'Eligible for promotion!', subtitle: `Next: ${promo.nextTitle} · ${fmt(promo.nextSalary)}/yr` });
        } else if (promo.state === 'waiting') {
            push({ id: 'promo', kind: 'info', tone: 'neutral', icon: 'fa-hourglass-half', title: `${promo.yearsRemaining} more year${promo.yearsRemaining === 1 ? '' : 's'} until promotion`, subtitle: `Next: ${promo.nextTitle} · ${fmt(promo.nextSalary)}/yr` });
        } else if (promo.state === 'lowPerf') {
            push({ id: 'promo', kind: 'info', tone: 'warn', icon: 'fa-chart-line', title: 'Performance too low to promote', subtitle: `Reach 75%+ for ${promo.nextTitle}` });
        }
        push(workHarderRec(user));
        getEligibleCareers(user, { limit: 2, minSalary: user.jobSalary || 0 }).forEach(c => push(careerRec(c, user.jobSalary || 0)));
        return recs;
    }

    // ── Employed: part-time (or legacy flat job) ─────────────────────────────
    if (hasJob) {
        push(jobPerformanceRec(user));
        push(workHarderRec(user));
        getEligibleCareers(user, { limit: 3, minSalary: user.jobSalary || 0 }).forEach(c => push(careerRec(c, user.jobSalary || 0)));
        push(universityRec(user));
        return recs;
    }

    // ── University / grad students without a job ─────────────────────────────
    if (user.universityEnrolled || user.gradSchoolEnrolled) {
        push(schoolPerformanceRec(user, user.gradSchoolEnrolled ? (user.gradSchoolType || 'Graduate School') : `University · ${user.major || 'Undeclared'}`));
        getEligiblePartTimeJobs(user, { limit: 2 }).forEach(j => push(jobRec(j)));
        if (user.universityEnrolled) {
            push({
                id: 'careers-at-graduation', kind: 'info', tone: 'neutral', icon: 'fa-unlock',
                title: `${countDegreeCareers()} careers unlock at graduation`,
                subtitle: 'Keep your grades up to graduate on time.'
            });
        }
        return recs;
    }

    if (isWorkingCreator(user)) {
        if (!channel) push({
            id: 'creator', kind: 'cta', tone: 'good', icon: 'fa-hashtag',
            title: 'Social Media Creator', subtitle: 'Check your audience, brand deals and ad earnings.',
            action: 'renderSocialMedia', args: [], actionLabel: 'Manage'
        });
        getEligibleCareers(user, { limit: 2 }).forEach(c => push(careerRec(c)));
        return recs;
    }

    // ── Unemployed adult ─────────────────────────────────────────────────────
    push({
        id: 'alert-unemployed', kind: 'alert', tone: 'warn', icon: 'fa-user-clock',
        title: "You're unemployed",
        subtitle: 'Your savings are shrinking every year.',
        action: 'renderActivities', args: [], actionLabel: 'Work'
    });
    getEligibleCareers(user, { limit: 3 }).forEach(c => push(careerRec(c)));
    getEligiblePartTimeJobs(user, { limit: 2 }).forEach(j => push(jobRec(j)));
    push(universityRec(user));
    return recs;
}
