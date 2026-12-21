import { careerIcon } from '../../ui/careerIcons.js';
import { state, hasPurchasedPack } from '../../core/state.js';
import { renderActivities } from './occupationScreen.js';
import { addLog } from '../player/mainScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { saveGame } from '../../core/main.js';
import { CAREER_TRACKS, PART_TIME_JOBS, SPECIAL_CAREER_TRACKS, PRO_SPORTS_LEAGUES } from '../../core/constants.js';
import { GameLogic } from '../../core/gameLogic.js';
import { isTrackLocked, getTrackWarnings, isPartTimeJobLocked } from '../../core/recommendations.js';
import { SoundManager } from '../../core/soundManager.js';

const get = id => document.getElementById(id);

// ─── INTERVIEW QUESTIONS ──────────────────────────────────────────────────────

const INTERVIEW_QUESTIONS = [
    // General — for no-degree tracks and part-time jobs
    {
        category: 'general',
        question: 'A customer complains loudly that their order is wrong. What do you do first?',
        options: ['Argue that it was correct', 'Apologize and offer to fix it', 'Call your manager immediately', 'Ignore them until they calm down'],
        correct: 1
    },
    {
        category: 'general',
        question: 'You realize you made a mistake at work. What is the best response?',
        options: ['Hope no one notices', 'Blame a coworker', 'Tell your supervisor and work to fix it', 'Quit to avoid the situation'],
        correct: 2
    },
    {
        category: 'general',
        question: 'A coworker asks you to cover their shift on short notice. You have no plans. What do you do?',
        options: ['Refuse without explanation', 'Agree to help out', 'Demand they pay you', 'Tell HR about the request'],
        correct: 1
    },
    {
        category: 'general',
        question: 'Your manager gives you feedback you disagree with. How do you respond?',
        options: ['Argue loudly in front of coworkers', 'Listen, ask questions, then share your view calmly', 'Ignore the feedback entirely', 'Complain to other coworkers'],
        correct: 1
    },
    {
        category: 'general',
        question: 'It is a slow day and you have finished your tasks. What do you do?',
        options: ['Take a nap in the back room', 'Browse your phone all day', 'Find something productive or ask if you can help elsewhere', 'Leave early without telling anyone'],
        correct: 2
    },
    {
        category: 'general',
        question: 'You notice a safety hazard on the floor. What do you do?',
        options: ['Step around it and carry on', 'Wait for someone else to deal with it', 'Report it and block the area if possible', 'Ignore it — it probably will not cause a problem'],
        correct: 2
    },
    {
        category: 'general',
        question: 'A teammate is clearly struggling with their workload. You are ahead on your own tasks. What do you do?',
        options: ['Do nothing — it is their problem', 'Offer to help with some of their work', 'Report them to management for being slow', 'Tell them to work faster'],
        correct: 1
    },
    {
        category: 'general',
        question: 'You are running 10 minutes late to your shift. What is the right move?',
        options: ['Hope no one notices', 'Call or text your supervisor to let them know', 'Just show up and apologize when you arrive', 'Call in sick instead'],
        correct: 1
    },
    {
        category: 'general',
        question: 'You do not fully understand a task your supervisor assigned you. What do you do?',
        options: ['Guess and hope for the best', 'Ask your supervisor to clarify before starting', 'Ask a coworker to do it for you', 'Skip the task and say you forgot'],
        correct: 1
    },
    {
        category: 'general',
        question: 'You finish all your assigned work with an hour left in your shift. What do you do?',
        options: ['Pack up and head home', 'Sit and wait for the clock to run out', 'Let your manager know and ask what else needs doing', 'Start working on your personal projects'],
        correct: 2
    },
    // Professional — for degree-required and grad tracks
    {
        category: 'professional',
        question: 'You are given two urgent projects with the same deadline. What is the best approach?',
        options: ['Pick one and ignore the other', 'Inform your manager and ask for guidance on priorities', 'Do both halfway and submit them', 'Ask a colleague to handle one without telling anyone'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'A client is unhappy with your work and has sent a strongly worded email. How do you handle it?',
        options: ['Reply telling them they are wrong', 'Listen, understand their concerns, and propose a solution', 'Escalate to your manager without responding', 'Offer a full refund without any discussion'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'What does maintaining confidentiality in the workplace mean?',
        options: ['Only share information with friends you trust', 'Keep sensitive information private and only share with authorized people', 'Write everything down for your personal records', 'Post general updates on social media'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'You notice a colleague is not following the correct procedure for an important task. What do you do?',
        options: ['Ignore it — not your responsibility', 'Mention it to them privately, then escalate if it continues', 'Report them to management immediately', 'Start doing the same to fit in with the team'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'You do not know the answer to a question asked in a client meeting. What do you do?',
        options: ['Make something up confidently', 'Say you will find out and follow up promptly', 'Change the subject', 'Answer a different question instead'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'There is a conflict between you and a coworker affecting your work. How do you resolve it?',
        options: ['Avoid them permanently', 'Address it professionally and directly, or involve HR if necessary', 'Gossip with other coworkers about it', 'Quit and find a new job'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'You receive an email from an unknown sender with an unexpected attachment. What should you do?',
        options: ['Open the attachment right away', 'Forward it to IT or delete it without opening', 'Reply to ask who they are first', 'Open it on your personal phone instead'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'Which best describes professional conduct in the workplace?',
        options: ['Wearing a suit every day regardless of dress code', 'Acting responsibly, respectfully, and ethically at all times', 'Always agreeing with your boss to avoid conflict', 'Being available and responding to messages 24/7'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'You disagree with a decision made by your team. What is the appropriate response?',
        options: ['Refuse to participate in the project', 'Voice your concern respectfully, then support the team\'s decision', 'Complain to upper management about your teammates', 'Quietly undermine the decision as the project proceeds'],
        correct: 1
    },
    {
        category: 'professional',
        question: 'Your project is running behind schedule. What should you do?',
        options: ['Stay silent and hope to catch up in time', 'Flag it to your manager early with a revised timeline', 'Submit whatever is done by the deadline and apologize', 'Blame unexpected obstacles in a team meeting'],
        correct: 1
    }
];

// ─── INTERVIEW STATE ──────────────────────────────────────────────────────────

let _pendingInterview = null;
// Shape: { type: 'career'|'parttime', trackKey, title, salary, seenQuestions: [], correctAnswer }

// ─── HELPERS ─────────────────────────────────────────────────────────────────
// Career eligibility rules (HIGH_TRUST_TRACKS, hasFelonyRecord, isTrackLocked,
// getTrackWarnings) live in core/recommendations.js so the desktop "Next Steps"
// panel and this Career Market always agree.

function _pickQuestion(category) {
    const pool = INTERVIEW_QUESTIONS
        .map((q, i) => ({ ...q, idx: i }))
        .filter(q => q.category === category && !_pendingInterview.seenQuestions.includes(q.idx));
    if (!pool.length) {
        // All questions seen — reset and pick from full pool
        _pendingInterview.seenQuestions = [];
        return _pickQuestion(category);
    }
    return pool[Math.floor(Math.random() * pool.length)];
}

function _showInterviewModal(question, jobLabel, isRetry = false) {
    const letterLabels = ['A', 'B', 'C', 'D'];
    const answersHtml = question.options.map((opt, i) => `
        <button type="button" data-action="answerInterview" data-args="${i}"
            class="w-full text-left bg-slate-700 hover:bg-blue-700 text-white text-sm font-medium py-3 px-4 rounded-xl transition mb-2 flex items-start gap-3">
            <span class="text-blue-400 font-bold min-w-[1.25rem]">${letterLabels[i]}</span>
            <span>${opt}</span>
        </button>
    `).join('');

    const modalHtml = `
        <div>
            <div class="flex items-center gap-3 mb-4">
                ${careerIcon(_pendingInterview.trackKey ?? _pendingInterview.title)}
                <div class="min-w-0">
                    <p class="text-xs text-slate-400 uppercase font-bold mb-1 tracking-wider">Interviewing for</p>
                    <p class="text-blue-300 font-semibold">${Utils.escapeHtml(jobLabel)}</p>
                </div>
            </div>
            <div class="bg-slate-900 rounded-xl p-4 mb-4">
                <p class="text-white font-medium leading-snug">${question.question}</p>
            </div>
            ${answersHtml}
        </div>
    `;

    if (isRetry && UI.isModalOpen()) {
        UI.replaceModalContent('Job Interview', modalHtml, { showCloseBtn: true });
    } else {
        UI.showCustomModal({
            title: 'Job Interview',
            content: modalHtml,
            showCloseBtn: true
        });
    }
}

function _hireCareer(trackKey) {
    const user = state.gameState.user;
    const track = CAREER_TRACKS.find(t => t.key === trackKey);
    if (!user || !track) return;
    if (user.jobTitle && (user.yearsInCareer || 0) > 0) {
        user.totalYearsWorked = (user.totalYearsWorked || 0) + (user.yearsInCareer || 0);
    }
    if (user.careerTrack) {
        user.lastCareerTrack = user.careerTrack;
    }
    const bonuses = GameLogic.getCareerSkillBonuses
        ? GameLogic.getCareerSkillBonuses(user, trackKey)
        : { startingLevel: 0, salaryMultiplier: 1.0, fastTracked: false, matchedSkill: null };
    const startLevel = Math.min(bonuses.startingLevel || 0, track.levels.length - 1);
    const entry = track.levels[startLevel];
    const baseScaled = GameLogic.calculateScaledSalary(entry.salary, user.city);
    const scaledSalary = Math.floor(baseScaled * (bonuses.salaryMultiplier || 1.0));
    user.careerTrack          = trackKey;
    user.careerLevel          = startLevel;
    user.yearsInRole          = 0;
    user.yearsInCareer        = 0;
    user.consecutivePoorYears = 0;
    user.jobTitle             = entry.title;
    user.jobSalary            = scaledSalary;
    user.lastJobTitle         = entry.title;
    if (!user.peakJobTitle || scaledSalary >= (user.peakJobSalary || 0)) {
        user.peakJobTitle = entry.title;
        user.peakJobSalary = scaledSalary;
    }
    user.jobPerformance       = 50;
    user.careerActionTaken    = false;
    user.raiseRequestedThisYear = false;
    user.hasSeenJobSalary     = true;
    user.athleteContract      = null;
    user.athleteGamesThisYear = 0;
    user.athleteSeasonActionsThisYear = 0;
    user.athleteMatchesThisYear = 0;
    user.athleteEndorsementThisYear = false;
    user.athletePoorSeasons   = 0;
    user.mafiaCrimesThisYear  = 0;
    if (user.politicalCareer?.officeKey && typeof GameLogic.vacatePoliticalOffice === 'function') {
        GameLogic.vacatePoliticalOffice(user);
    }
    GameLogic.adjustStat(user, 'happiness', 15);
    const skillNote = bonuses.fastTracked
        ? ` Fast-tracked to Level 2 with +20% skill bonus!`
        : (bonuses.salaryMultiplier > 1.0 ? ` Includes +${Math.round((bonuses.salaryMultiplier - 1) * 100)}% skill salary bonus!` : '');
    addLog(`Hired as ${entry.title} in ${track.label}! Starting salary: ${Utils.formatMoney(scaledSalary)}/yr.${skillNote} (+15 Happiness)`, 'good');
    UI.updateHeader(user);
}

function _hirePartTime(title, salary) {
    const user = state.gameState.user;
    if (!user) return;
    if (user.jobTitle && (user.yearsInCareer || 0) > 0) {
        user.totalYearsWorked = (user.totalYearsWorked || 0) + (user.yearsInCareer || 0);
    }
    if (user.careerTrack) {
        user.lastCareerTrack = user.careerTrack;
    }
    user.careerTrack          = null;
    user.careerLevel          = 0;
    user.yearsInRole          = 0;
    user.consecutivePoorYears = 0;
    user.jobTitle             = title;
    user.jobSalary            = salary;
    user.lastJobTitle         = title;
    if (!user.peakJobTitle || salary >= (user.peakJobSalary || 0)) {
        user.peakJobTitle = title;
        user.peakJobSalary = salary;
    }
    user.jobPerformance       = 50;
    user.yearsInCareer        = 0;
    user.careerActionTaken    = false;
    user.raiseRequestedThisYear = false;
    user.hasSeenJobSalary     = true;
    user.athleteContract      = null;
    user.athleteGamesThisYear = 0;
    user.athleteSeasonActionsThisYear = 0;
    user.athleteMatchesThisYear = 0;
    user.athleteEndorsementThisYear = false;
    user.athletePoorSeasons   = 0;
    user.mafiaCrimesThisYear  = 0;
    if (user.politicalCareer?.officeKey && typeof GameLogic.vacatePoliticalOffice === 'function') GameLogic.vacatePoliticalOffice(user);
    GameLogic.adjustStat(user, 'happiness', 10);
    addLog(`Hired as ${title}! Annual pay: ${Utils.formatMoney(salary)}. (+10 Happiness)`, 'good');
    UI.updateHeader(user);
}

function startCareerInterview(trackKey, isRetry = false) {
    const track = CAREER_TRACKS.find(t => t.key === trackKey);
    const category = (!track.reqDegree && !track.reqGrad) ? 'general' : 'professional';
    const question = _pickQuestion(category);
    _pendingInterview.seenQuestions.push(question.idx);
    _pendingInterview.correctAnswer = question.correct;
    _showInterviewModal(question, track.label, isRetry);
}

function startPartTimeInterview(title, salary, isRetry = false) {
    const question = _pickQuestion('general');
    _pendingInterview.seenQuestions.push(question.idx);
    _pendingInterview.correctAnswer = question.correct;
    _showInterviewModal(question, title, isRetry);
}

// ─── CAREER MARKET ───────────────────────────────────────────────────────────

let _careerMarketFilter = 'eligible';

export function setCareerMarketFilter(filter) {
    _careerMarketFilter = filter === 'all' ? 'all' : 'eligible';
    renderCareerMarket();
}

export function openLockedCareerModal(trackKey) {
    const user = state.gameState?.user;
    const track = CAREER_TRACKS.find(t => t.key === trackKey);
    if (!user || !track) return;

    const warnings = getTrackWarnings(track, user);
    const unlockSkills = (!track.reqGrad && GameLogic.getCareerUnlockingSkills)
        ? GameLogic.getCareerUnlockingSkills(track.key)
        : [];
    const entry = track.levels[0];
    const scaledSalary = GameLogic.calculateScaledSalary(entry.salary, user.city);

    const content = `
        <div class="space-y-3 text-left">
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                    ${careerIcon(track.key)}
                    <div class="min-w-0">
                        <h4 class="font-bold text-white text-sm leading-tight">${track.label}</h4>
                        <div class="text-xs text-emerald-400">Entry: ${entry.title} · ${Utils.formatMoney(scaledSalary)}/yr</div>
                    </div>
                </div>
            </div>

            <div class="bg-red-950/30 border border-red-800/50 rounded-xl p-3 space-y-1.5">
                <div class="text-[11px] font-bold uppercase tracking-wider text-red-400">Missing Requirements</div>
                ${warnings.length
                    ? warnings.map(w => `<div class="text-xs text-slate-200 flex items-center gap-2"><i class="fas fa-lock text-red-400 text-[10px]"></i><span>${Utils.escapeHtml(w)}</span></div>`).join('')
                    : `<div class="text-xs text-slate-300">Higher education or clean record required.</div>`
                }
            </div>

            ${unlockSkills.length ? `
                <div class="bg-indigo-950/40 border border-indigo-700/40 rounded-xl p-3 text-xs text-indigo-200">
                    <i class="fas fa-certificate text-indigo-400 mr-1.5"></i>
                    Shortcut: Earn <strong>${Utils.escapeHtml(unlockSkills[0].certificateTitle)}</strong> in More &rarr; Skill Workshops to qualify without university.
                </div>
            ` : ''}
        </div>
    `;

    UI.showCustomModal({
        title: 'Career Requirements',
        content,
        showCloseBtn: true
    });
}

export function renderCareerMarket() {
    const user = state.gameState.user;

    const trackRows = CAREER_TRACKS.map(track => {
        const isCurrent = user.careerTrack === track.key;
        const locked = !isCurrent && isTrackLocked(track, user);
        return { track, isCurrent, locked };
    });

    const eligibleCount = trackRows.filter(r => !r.locked).length;

    const buildSection = (label, rows) => {
        if (!rows.length) return '';
        const cards = rows.map(({ track, isCurrent, locked }) => {
            const warnings = getTrackWarnings(track, user);
            const bonuses = GameLogic.getCareerSkillBonuses
                ? GameLogic.getCareerSkillBonuses(user, track.key)
                : { startingLevel: 0, salaryMultiplier: 1.0, fastTracked: false, unlockedByCert: null };
            const startLevel = Math.min(bonuses.startingLevel || 0, track.levels.length - 1);
            const entry = track.levels[startLevel];
            const baseScaled = GameLogic.calculateScaledSalary(entry.salary, user.city);
            const scaledSalary = Math.floor(baseScaled * (bonuses.salaryMultiplier || 1.0));

            const warningHtml = warnings.length
                ? `<div class="text-[10px] text-red-400 mt-1 truncate"><i class="fas fa-lock mr-1"></i>${Utils.escapeHtml(warnings[0])}${warnings.length > 1 ? ` +${warnings.length - 1}` : ''}</div>`
                : '';

            const certUnlockBadge = (!locked && bonuses.unlockedByCert && (!user.universityGraduated || (track.reqMajors && !track.reqMajors.includes(user.major))))
                ? `<div class="text-[10px] text-indigo-300 font-semibold mt-0.5"><i class="fas fa-certificate mr-1"></i>Unlocked via ${bonuses.unlockedByCert.certificateTitle}</div>`
                : '';

            const skillBonusBadge = (!locked && (bonuses.fastTracked || bonuses.salaryMultiplier > 1.0))
                ? `<div class="text-[10px] text-emerald-400 font-semibold mt-0.5"><i class="fas fa-bolt mr-1"></i>+${Math.round((bonuses.salaryMultiplier - 1) * 100)}% Skill Pay${bonuses.fastTracked ? ` · Lv 2 (${entry.title})` : ''}</div>`
                : '';

            if (locked) {
                return `
                    <button type="button" data-action="openLockedCareerModal" data-args="&apos;${track.key}&apos;" class="w-full text-left bg-slate-800/70 hover:bg-slate-800 p-3.5 rounded-xl border border-slate-700 opacity-75 hover:opacity-95 mb-2.5 flex items-center justify-between gap-2 transition">
                        <div class="flex items-center gap-3 min-w-0 flex-1">
                            ${careerIcon(track.key)}
                            <div class="min-w-0 flex-1">
                                <h3 class="font-bold text-slate-200 text-sm leading-tight">${track.label}</h3>
                                <div class="text-xs text-slate-400">${Utils.formatMoney(scaledSalary)}/yr · ${entry.title}</div>
                                ${warningHtml}
                            </div>
                        </div>
                        <span class="text-[10px] font-bold py-1.5 px-2.5 rounded-lg bg-slate-700 text-slate-300 shrink-0">Requirements</span>
                    </button>
                `;
            }

            const btn = isCurrent
                ? `<span class="text-xs font-bold py-1.5 px-3 rounded-lg bg-green-600/20 text-green-400 border border-green-600/50 shrink-0">Current</span>`
                : `<button type="button" data-action="applyForCareerTrack" data-args="&apos;${track.key}&apos;" class="text-xs font-bold py-1.5 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition shrink-0">Apply</button>`;

            return `
                <div class="bg-slate-800 p-3.5 rounded-xl border ${isCurrent ? 'border-green-500/30' : 'border-slate-700'} mb-2.5">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-3 min-w-0 flex-1">
                            ${careerIcon(track.key)}
                            <div class="min-w-0 flex-1">
                                <h3 class="font-bold text-white text-sm leading-tight">${track.label}</h3>
                                <div class="text-xs text-green-400">${Utils.formatMoney(scaledSalary)}/yr <span class="text-slate-400">· ${entry.title}</span></div>
                                ${certUnlockBadge}
                                ${skillBonusBadge}
                            </div>
                        </div>
                        ${btn}
                    </div>
                </div>`;
        }).join('');
        return `<h3 class="text-slate-400 font-bold text-[11px] uppercase tracking-wider mb-2 mt-4 pl-1 flex items-center gap-1.5"><i class="fas fa-layer-group"></i> ${label}</h3>${cards}`;
    };

    const visibleRows = _careerMarketFilter === 'eligible'
        ? trackRows.filter(r => !r.locked)
        : trackRows;

    const noDegree  = visibleRows.filter(r => !r.track.reqDegree && !r.track.reqGrad);
    const withMajor = visibleRows.filter(r => r.track.reqDegree && !r.track.reqGrad);
    const gradReq   = visibleRows.filter(r => !!r.track.reqGrad);

    const listContent = visibleRows.length > 0
        ? `
            ${buildSection('No Degree Required', noDegree)}
            ${buildSection('University Degree + Major', withMajor)}
            ${buildSection('Graduate School Required', gradReq)}
        `
        : `
            <div class="text-center py-8 bg-slate-800/50 rounded-xl border border-slate-700/60 mt-2 space-y-2.5">
                <p class="text-xs text-slate-300">No unlocked full-time tracks match your current credentials.</p>
                <button type="button" data-action="setCareerMarketFilter" data-args="'all'" class="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition">
                    Browse All ${CAREER_TRACKS.length} Tracks
                </button>
            </div>
        `;

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
            </div>
            <h2 class="text-xl font-extrabold text-white mb-1 px-1">Find a Career</h2>
            <p class="text-xs text-slate-400 px-1 mb-3">Perform well annually to climb your track ladder.</p>

            <div class="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-700/80 rounded-xl mb-3">
                <button type="button" data-action="setCareerMarketFilter" data-args="'eligible'" class="py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                    _careerMarketFilter === 'eligible' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }">
                    Eligible (${eligibleCount})
                </button>
                <button type="button" data-action="setCareerMarketFilter" data-args="'all'" class="py-1.5 px-2 rounded-lg text-xs font-bold transition ${
                    _careerMarketFilter === 'all' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }">
                    All (${CAREER_TRACKS.length})
                </button>
            </div>

            <div class="flex-1 overflow-y-auto pb-4">
                ${listContent}
            </div>
        </div>
    `;
}

// ─── APPLY FOR CAREER TRACK ──────────────────────────────────────────────────

export function applyForCareerTrack(trackKey) {
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user) || user.inPrison) return;
    const track = CAREER_TRACKS.find(t => t.key === trackKey);
    if (!track || user.careerTrack === trackKey) return;

    if ((user.age || 0) < 18) return UI.showModal('Not Eligible', 'Full-time careers unlock at age 18.');
    if (isTrackLocked(track, user)) {
        const warnings = getTrackWarnings(track, user);
        return UI.showModal('Qualifications Missing', Utils.escapeHtml(warnings.join(' · ')));
    }

    _pendingInterview = { type: 'career', trackKey, title: null, salary: null, seenQuestions: [], correctAnswer: null };
    startCareerInterview(trackKey);
}

// ─── APPLY FOR PART-TIME JOB ─────────────────────────────────────────────────

export function applyForJob(title) {
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user) || user.inPrison) return;
    const jobDef = PART_TIME_JOBS.find(j => j.title === title);
    if (!jobDef) return UI.showModal('Job Unavailable', 'Please select a job from the current listings.');
    const minAge = Math.max(15, jobDef.minAge || 0);
    if ((user.age || 0) < minAge) {
        return UI.showModal('Not Eligible', `This job requires you to be at least ${minAge} years old.`);
    }
    if (isPartTimeJobLocked(jobDef, user)) {
        return UI.showModal('Not Eligible', 'This job requires university enrollment or a degree.');
    }
    const salary = Math.round(jobDef.salary * GameLogic.getCityCostMultiplier(user.city));
    _pendingInterview = { type: 'parttime', trackKey: null, title, salary, seenQuestions: [], correctAnswer: null };
    startPartTimeInterview(title, salary);
}

// ─── INTERVIEW ANSWER HANDLER ─────────────────────────────────────────────────

export function answerInterview(answerIdx) {
    if (!_pendingInterview) return;
    const user = state.gameState.user;

    if (answerIdx === _pendingInterview.correctAnswer) {
        SoundManager.play('milestone');
        if (_pendingInterview.type === 'career') {
            _hireCareer(_pendingInterview.trackKey);
        } else {
            _hirePartTime(_pendingInterview.title, _pendingInterview.salary);
        }
        _pendingInterview = null;
        UI.hideModal();
        if (typeof saveGame === 'function') saveGame();
        renderActivities();
    } else {
        const courseCost = Math.min(200, Math.max(0, user.money));
        user.money -= courseCost;
        UI.updateHeader(user);
        if (typeof saveGame === 'function') saveGame();

        const costNote = courseCost > 0
            ? `You spent ${Utils.formatMoney(courseCost)} on an online course to sharpen your interview skills.`
            : 'You found a free online course to help prepare for your next attempt.';

        const notHiredHtml = `
            <div class="text-center">
                <div class="w-16 h-16 rounded-full bg-red-900/40 flex items-center justify-center mx-auto mb-4">
                    <i class="fas fa-times text-red-400 text-2xl"></i>
                </div>
                <p class="text-white font-semibold mb-2">You didn't get the job.</p>
                <p class="text-slate-400 text-sm mb-5">${costNote}</p>
                <div class="grid grid-cols-2 gap-3">
                    <button type="button" data-action="retryInterview"
                        class="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded-xl transition">
                        Try Again
                    </button>
                    <button type="button" data-action="hideModal"
                        class="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-xl transition">
                        Close
                    </button>
                </div>
            </div>
        `;

        if (UI.isModalOpen()) {
            UI.replaceModalContent('Not Hired', notHiredHtml, { showCloseBtn: true });
        } else {
            UI.showCustomModal({ title: 'Not Hired', content: notHiredHtml, showCloseBtn: true });
        }
    }
}

export function retryInterview() {
    if (!_pendingInterview) return;
    if (_pendingInterview.type === 'career') {
        startCareerInterview(_pendingInterview.trackKey, true);
    } else {
        startPartTimeInterview(_pendingInterview.title, _pendingInterview.salary, true);
    }
}

// ─── JOIN SPECIAL CAREER ─────────────────────────────────────────────────────

export function joinSpecialCareer(trackKey) {
    const user = state.gameState?.user;
    if (!user || !GameLogic.isAlive(user) || user.inPrison) return;
    if (user.careerTrack === trackKey) return;

    const track = SPECIAL_CAREER_TRACKS.find(t => t.key === trackKey);
    if (!track) return;

    if (track.premiumPack && !hasPurchasedPack(track.premiumPack)) {
        if (trackKey === 'pro_athlete') {
            UI.showModal("Athlete Pack Required", "You must unlock the Athlete & Pro Sports Expansion Pack in The Spot store to draft into professional sports leagues.");
        } else if (trackKey === 'politician') {
            UI.showModal("Politician Pack Required", "You must unlock the Politician & Head of State Expansion Pack in The Spot store to run for public office.");
        } else {
            UI.showModal("Syndicate Expansion Required", "You must unlock the Mafia Syndicate Expansion Pack in The Spot store to join organized crime.");
        }
        return;
    }

    if (trackKey === 'politician') {
        import('./politicianScreen.js').then(m => m.openPoliticianHub());
        return;
    }

    if (trackKey === 'pro_athlete') {
        if ((user.age || 0) < 18) {
            UI.showModal("Too Young for Pro Sports", "Professional sports leagues require you to be at least 18 years old. Focus on school and hone your skills in Workshops & Courses!");
            return;
        }
        import('./proSportsEntryModal.js').then(m => m.openProSportsEntryModal('football'));
        return;
    }

    if (trackKey === 'mafia_syndicate') {
        if ((user.age || 0) < 18) {
            UI.showModal("Too Young for the Syndicate", "You must be at least 18 years old to join La Cosa Nostra.");
            return;
        }
        const crimes = user.lifetimeCrimesCommitted || 0;
        if (crimes < 3) {
            UI.showModal(
                "Not Reputable Enough",
                `<div class="text-center space-y-3">
                    <div class="text-4xl">🧼</div>
                    <h4 class="text-base font-bold text-amber-400">You're too squeaky clean to join!</h4>
                    <p class="text-xs text-slate-300">Get your hands dirty first. You must commit at least <strong>3 crimes</strong> from the Crime section in <strong>More</strong> before La Cosa Nostra will even talk to you.</p>
                    <div class="text-xs font-bold text-slate-400">Crimes Committed: <span class="text-red-400">${crimes} / 3</span></div>
                </div>`
            );
            return;
        }
    }

    const level = track.levels[0];
    const scaledStart = GameLogic.calculateScaledSalary(level.salary, user.city);
    const modalHtml = `
        <div class="text-left space-y-4">
            <div class="bg-red-950/40 border border-red-800/60 p-3.5 rounded-xl flex items-center gap-3">
                ${careerIcon(track.key)}
                <div>
                    <h4 class="font-bold text-white text-sm">${track.label}</h4>
                    <div class="text-xs text-red-300 font-semibold">Starting Rank: ${level.title} (${Utils.formatMoney(scaledStart)}/yr)</div>
                </div>
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
                Are you sure you want to take this job and join <strong>${track.label}</strong>? Once initiated, you will be expected to complete <strong>3 syndicate crimes every year</strong> or face severe beatings and loss of pay.
            </p>
            <div class="flex gap-2 pt-2 border-t border-slate-700">
                <button type="button" data-action="confirmJoinSpecialCareer" data-args="&apos;${trackKey}&apos;" class="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-2.5 rounded-lg text-xs transition">
                    Accept Position & Swear Oath
                </button>
                <button type="button" data-action="hideModal" class="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2.5 rounded-lg text-xs transition">
                    Decline
                </button>
            </div>
        </div>
    `;

    UI.showCustomModal(`Confirm Job: ${track.label}`, modalHtml);
}

export function confirmJoinSpecialCareer(trackKey) {
    // Drafts and elections have separate entry requirements and outcomes.
    if (trackKey !== 'mafia_syndicate') return;
    const user = state.gameState?.user;
    UI.hideModal();
    if (!user || !GameLogic.isAlive(user) || user.inPrison || user.careerTrack === trackKey) return;

    const track = SPECIAL_CAREER_TRACKS.find(t => t.key === trackKey);
    if (!track) return;

    if (track.premiumPack && !hasPurchasedPack(track.premiumPack)) {
        UI.showModal("Syndicate Expansion Required", "You must unlock the Mafia Syndicate Expansion Pack in The Spot store to join organized crime.");
        return;
    }
    if ((user.age || 0) < 18 || (user.lifetimeCrimesCommitted || 0) < 3) return;

    if (user.jobTitle && (user.yearsInCareer || 0) > 0) {
        user.totalYearsWorked = (user.totalYearsWorked || 0) + (user.yearsInCareer || 0);
    }
    if (user.careerTrack && user.careerTrack !== trackKey) {
        user.lastCareerTrack = user.careerTrack;
    }

    user.careerTrack = trackKey;
    user.careerLevel = 0;
    user.yearsInRole = 0;
    user.yearsInCareer = 0;
    user.consecutivePoorYears = 0;
    user.careerActionTaken = false;
    user.raiseRequestedThisYear = false;
    user.jobPerformance = 100;
    const level = track.levels[0];
    user.jobTitle = level.title;
    user.jobSalary = GameLogic.calculateScaledSalary(level.salary, user.city);
    user.lastJobTitle = level.title;
    if (!user.peakJobTitle || user.jobSalary >= (user.peakJobSalary || 0)) {
        user.peakJobTitle = level.title;
        user.peakJobSalary = user.jobSalary;
    }
    user.hasSeenJobSalary = false;
    user.mafiaCrimesThisYear = 0;
    user.athleteContract = null;
    user.athleteGamesThisYear = 0;
    user.athleteSeasonActionsThisYear = 0;
    user.athleteMatchesThisYear = 0;
    user.athleteEndorsementThisYear = false;
    user.athletePoorSeasons = 0;
    if (user.politicalCareer?.officeKey && typeof GameLogic.vacatePoliticalOffice === 'function') GameLogic.vacatePoliticalOffice(user);

    addLog(`You swore the oath and were initiated into ${track.label} as a ${level.title}.`, 'major');
    if (typeof saveGame === 'function') saveGame();
    renderActivities();
}

export {
    openProSportsEntryModal,
    selectProSportTab,
    enterProSportsDraft,
    enterProSportsTryout
} from './proSportsEntryModal.js';

