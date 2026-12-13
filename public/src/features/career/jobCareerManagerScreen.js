import { state } from '../../core/state.js';
import { renderActivities } from './occupationScreen.js';
import { addLog } from '../player/mainScreen.js';
import { Utils } from '../../ui/utils.js';
import { CAREER_TRACKS, SPECIAL_CAREER_TRACKS, PRO_SPORTS_LEAGUES } from '../../core/constants.js';
import { saveGame } from '../../core/main.js';
import { GameLogic } from '../../core/gameLogic.js';
import { loadModuleWithRecovery } from '../../core/moduleLoader.js';
import { UI } from '../../ui/ui.js';

const get = id => document.getElementById(id);

let _pendingCareerBanner = null;

function consumeCareerBannerHtml() {
    if (!_pendingCareerBanner) return '';
    const { tone, text } = _pendingCareerBanner;
    _pendingCareerBanner = null;
    const isGood = tone === 'good';
    return `
        <div id="career-action-banner" class="mb-3 rounded-xl px-3.5 py-2.5 border text-xs font-semibold flex items-center gap-2 ${
            isGood
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                : 'bg-red-950/50 border-red-500/40 text-red-200'
        }">
            <i class="fas ${isGood ? 'fa-check-circle text-emerald-400' : 'fa-exclamation-circle text-red-400'} shrink-0"></i>
            <span>${Utils.escapeHtml(text)}</span>
        </div>
    `;
}

//MANAGE CAREER/PART TIME JOB PAGE

export function renderCareerManager() {
    const user = state.gameState.user;
    if (user.careerTrack === 'mafia_syndicate') {
        return renderMafiaManager();
    }
    if (user.careerTrack === 'pro_athlete') {
        return renderAthleteManager();
    }
    if (user.careerTrack === 'politician') {
        import('./politicianScreen.js').then(m => m.renderPoliticianManager());
        return;
    }

    const p = user.jobPerformance;
    const actionTaken = user.careerActionTaken;
    const isPartTime = GameLogic.isPartTimeJob ? GameLogic.isPartTimeJob(user) : !user.careerTrack;

    const minRetireYears = GameLogic.getMinRetireYears ? GameLogic.getMinRetireYears(user) : (user.careerTrack === 'military' ? 20 : (user.careerTrack === 'law_enforcement' ? 25 : 30));
    const currentYears = user.yearsInCareer || 0;
    const canRetire = !isPartTime && currentYears >= minRetireYears;

    let barColor = 'bg-red-500';
    if (p > 75) barColor = 'bg-green-500';
    else if (p > 25) barColor = 'bg-yellow-500';

    let track = (!isPartTime && user.careerTrack) ? CAREER_TRACKS.find(t => t.key === user.careerTrack) : null;
    if (!isPartTime && !track && user.careerTrack) track = SPECIAL_CAREER_TRACKS.find(t => t.key === user.careerTrack);
    const lvlIdx = user.careerLevel || 0;
    const level  = track?.levels[lvlIdx];
    const totalLevels = track?.levels.length || 1;
    const yearsInRole = user.yearsInRole || 0;
    const minYears    = level?.minYears ?? null;
    const hasNextLevel = track && lvlIdx < track.levels.length - 1;

    let statusSectionHtml = '';
    if (track) {
        let promoStatus;
        if (!hasNextLevel) {
            promoStatus = `<span class="text-yellow-400 font-bold"><i class="fas fa-crown mr-1"></i>Top Level</span>`;
        } else if (minYears !== null && yearsInRole < minYears) {
            const remaining = minYears - yearsInRole;
            promoStatus = `<span class="text-slate-400">${remaining} more yr${remaining !== 1 ? 's' : ''} before promotion check</span>`;
        } else if (p >= 75) {
            promoStatus = `<span class="text-green-400 font-bold"><i class="fas fa-arrow-up mr-1"></i>Promotion Eligible!</span>`;
        } else {
            promoStatus = `<span class="text-yellow-400">Need 75%+ Performance for promotion</span>`;
        }

        const dots = track.levels.map((_, i) => {
            const filled = i <= lvlIdx;
            return `<div class="w-3 h-3 rounded-full ${filled ? 'bg-blue-400' : 'bg-slate-700'} border ${filled ? 'border-blue-300' : 'border-slate-600'}"></div>`;
        }).join('');

        statusSectionHtml = `
            <div class="pb-3 mb-3 border-b border-slate-700/70">
                <div class="flex justify-between items-center mb-2">
                    <span class="text-xs font-bold text-slate-300 uppercase tracking-wider">${track.label}</span>
                    <span class="text-xs text-slate-400 font-semibold">Level ${lvlIdx + 1} of ${totalLevels}</span>
                </div>
                <div class="flex gap-2 mb-2">${dots}</div>
                <div class="flex items-center justify-between text-xs text-slate-400 gap-2">
                    <span>${promoStatus}</span>
                    ${minYears !== null && hasNextLevel ? `<span class="text-slate-500 font-mono shrink-0">${yearsInRole}/${minYears} yrs</span>` : ''}
                </div>
            </div>`;
    } else if (isPartTime) {
        let raiseTierStatus;
        if (p >= 90) {
            raiseTierStatus = `<span class="text-green-400 font-bold"><i class="fas fa-arrow-up mr-1"></i>Top Performer (+4%/yr raise)</span>`;
        } else if (p >= 75) {
            raiseTierStatus = `<span class="text-green-400 font-bold"><i class="fas fa-arrow-up mr-1"></i>Strong (+3%/yr raise)</span>`;
        } else if (p > 20) {
            raiseTierStatus = `<span class="text-slate-300">Steady (+1% COLA · 75%+ for +3%)</span>`;
        } else {
            raiseTierStatus = `<span class="text-red-400 font-bold"><i class="fas fa-exclamation-triangle mr-1"></i>At Risk (no raise &amp; dismissal risk)</span>`;
        }

        statusSectionHtml = `
            <div class="pb-3 mb-3 border-b border-slate-700/70">
                <div class="flex justify-between items-center mb-1">
                    <span class="text-xs font-bold text-orange-400 uppercase tracking-wider"><i class="fas fa-clock mr-1"></i>Part-Time Role</span>
                    <span class="text-xs text-slate-400">${currentYears} ${currentYears === 1 ? 'Year' : 'Years'} Worked</span>
                </div>
                <div class="text-xs">${raiseTierStatus}</div>
            </div>`;
    }

    const hourlyStr = GameLogic.formatHourlyWage
        ? GameLogic.formatHourlyWage(user.jobSalary)
        : `$${((Number(user.jobSalary) || 0) / 1040).toFixed(2)}`;
    const salaryDisplayHtml = isPartTime
        ? `${hourlyStr}/hr <span class="text-slate-400 font-normal">· ${Utils.formatMoney(user.jobSalary)} / year</span>`
        : `${Utils.formatMoney(user.jobSalary)} / year`;

    const raiseTerms = GameLogic.getRaiseRequestTerms
        ? GameLogic.getRaiseRequestTerms(user)
        : { eligible: !user.raiseRequestedThisYear, isPartTime, chance: 0.5, raisePct: isPartTime ? 2 : 5, raiseAmount: 0 };
    const raiseTaken = Boolean(user.raiseRequestedThisYear) || !raiseTerms.eligible;
    const raiseOddsPct = Math.round((raiseTerms.chance || 0) * 100);

    const actionClass = actionTaken
        ? "bg-slate-700 p-4 rounded-xl border border-slate-600 flex items-center justify-between opacity-55 cursor-not-allowed"
        : "bg-blue-600 p-4 rounded-xl border border-blue-500 flex items-center justify-between hover:bg-blue-500 transition shadow-lg shadow-blue-900/50 cursor-pointer";
    const slackClass = actionTaken
        ? "bg-slate-700 p-4 rounded-xl border border-slate-600 flex items-center justify-between opacity-55 cursor-not-allowed"
        : "bg-slate-800 p-4 rounded-xl border border-slate-700 flex items-center justify-between hover:bg-red-900/20 hover:border-red-500/50 transition group cursor-pointer";
    const raiseClass = raiseTaken
        ? "bg-slate-700 p-4 rounded-xl border border-slate-600 flex items-center justify-between opacity-55 cursor-not-allowed"
        : "bg-emerald-600 p-4 rounded-xl border border-emerald-500 flex items-center justify-between hover:bg-emerald-500 transition shadow-lg shadow-emerald-900/30 cursor-pointer";

    const perfTip = isPartTime
        ? '75%+ unlocks +3% annual raises. Below 21% skips raises.'
        : '75%+ unlocks promotions & raises. Below 20% risks demotion.';

    const retirePct = Math.min(100, Math.round((currentYears / Math.max(1, minRetireYears)) * 100));
    const retireHtml = !isPartTime ? (canRetire ? `
                <button type="button" data-action="confirmRetire" class="bg-amber-900/40 p-4 rounded-xl border border-amber-600/50 flex items-center justify-between hover:bg-amber-900/60 transition group mt-1">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-amber-900/50 flex items-center justify-center text-amber-400">
                            <i class="fas fa-cocktail"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-amber-400 group-hover:text-amber-300">Retire with Pension</h3>
                            <div class="text-xs text-amber-500/80">Claim 66% pension &amp; stop working</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-amber-500"></i>
                </button>` : `
                <div class="bg-slate-800/70 p-3.5 rounded-xl border border-slate-700/70 mt-1">
                    <div class="flex items-center justify-between text-xs mb-1.5">
                        <span class="text-slate-300 font-bold flex items-center gap-1.5"><i class="fas fa-cocktail text-amber-400"></i> Pension Progress</span>
                        <span class="text-amber-300 font-mono font-bold">${currentYears} / ${minRetireYears} yrs</span>
                    </div>
                    <div class="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                        <div class="h-full bg-amber-500/80" style="width: ${retirePct}%"></div>
                    </div>
                    <div class="text-[10px] text-slate-400 mt-1">${minRetireYears - currentYears} more career years to retire with 66% pension.</div>
                </div>`) : '';

    const quitLabel = isPartTime ? 'Quit Job' : 'Quit Career';
    const quitSubLabel = isPartTime ? 'Resign from part-time position' : 'Resign from position';
    const bannerHtml = consumeCareerBannerHtml();

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
            </div>
            ${bannerHtml}
            <div class="text-center mb-4">
                <div class="w-14 h-14 rounded-full ${isPartTime ? 'bg-orange-900/50 text-orange-400' : 'bg-blue-900/50 text-blue-400'} flex items-center justify-center mx-auto mb-2.5 text-2xl">
                    <i class="fas ${isPartTime ? 'fa-clock' : 'fa-briefcase'}"></i>
                </div>
                <h2 class="text-2xl font-bold text-white">${Utils.escapeHtml(user.jobTitle)}</h2>
                <p class="text-green-400 text-sm font-bold">${salaryDisplayHtml}</p>
                <p class="text-slate-400 text-xs mt-1">${actionTaken ? "Annual Action Taken" : "Annual Actions Available"}</p>
            </div>
            <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-4">
                ${statusSectionHtml}
                <div class="flex justify-between text-sm mb-1.5">
                    <span class="text-slate-300 font-bold">Performance</span>
                    <span class="${p > 75 ? 'text-green-400' : p < 25 ? 'text-red-400' : 'text-yellow-400'} font-bold">${p}%</span>
                </div>
                <div class="w-full bg-slate-900 h-3 rounded-full overflow-hidden">
                    <div class="h-full ${barColor} transition-all duration-500" style="width: ${p}%"></div>
                </div>
                <div class="text-[11px] text-slate-400 mt-2">${perfTip}</div>
            </div>
            <div class="grid grid-cols-1 gap-2.5 pb-6">
                <button type="button" ${actionTaken ? 'disabled' : 'data-action="workHarderJob"'} class="${actionClass}">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
                            <i class="fas fa-briefcase"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white">Work Harder</h3>
                            <div class="text-xs text-blue-100 font-medium">${actionTaken ? 'Completed for this year' : 'Boost Performance (+15%)'}</div>
                        </div>
                    </div>
                    <i class="fas fa-arrow-right text-white"></i>
                </button>
                <button type="button" ${actionTaken ? 'disabled' : 'data-action="slackOffJob"'} class="${slackClass}">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-red-900/30 flex items-center justify-center text-red-400 group-hover:text-red-300">
                            <i class="fas fa-couch"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white group-hover:text-red-300">Slack Off</h3>
                            <div class="text-xs text-slate-400">${actionTaken ? 'Completed for this year' : 'Reduce Stress (-15% Perf, +5 Happ)'}</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-500"></i>
                </button>
                <button type="button" ${raiseTaken ? 'disabled' : 'data-action="requestJobRaise"'} class="${raiseClass}">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full ${raiseTaken ? 'bg-slate-800 text-slate-400' : 'bg-white/20 text-white'} flex items-center justify-center">
                            <i class="fas fa-hand-holding-usd"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold ${raiseTaken ? 'text-slate-300' : 'text-white'}">Request Raise</h3>
                            <div class="text-xs ${raiseTaken ? 'text-slate-400' : 'text-emerald-100 font-medium'}">${raiseTaken ? 'Already requested this year' : `Ask for +${raiseTerms.raisePct}% pay (${raiseOddsPct}% chance)`}</div>
                        </div>
                    </div>
                    ${raiseTaken ? '' : '<i class="fas fa-arrow-right text-white"></i>'}
                </button>
                ${retireHtml}
                <button type="button" data-action="confirmQuitCareer" class="bg-red-900/50 p-4 rounded-xl border border-red-700 flex items-center justify-between hover:bg-red-900 transition group mt-2">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-red-900/30 flex items-center justify-center text-red-400">
                            <i class="fas fa-door-open"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white group-hover:text-red-300">${quitLabel}</h3>
                            <div class="text-xs text-red-300">${quitSubLabel}</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-red-500"></i>
                </button>
            </div>
        </div>
    `;
}

export function workHarderJob() {
    const user = state.gameState.user;
    if (user.careerActionTaken) return;
    
    const userSmarts = user.smarts ?? user.stats?.smarts ?? 50;
    const baseBoost = userSmarts >= 75 ? 20 : userSmarts >= 50 ? 15 : 10;
    const skillBonuses = (user.careerTrack && GameLogic.getCareerSkillBonuses)
        ? GameLogic.getCareerSkillBonuses(user, user.careerTrack)
        : { workHarderBonus: 0 };
    const skillExtra = skillBonuses.workHarderBonus || 0;
    const boost = baseBoost + skillExtra;
    user.jobPerformance = Math.min(100, user.jobPerformance + boost);
    user.careerActionTaken = true;
    GameLogic.adjustStat(user, 'happiness', -2);
    const skillText = skillExtra > 0 ? ` (+${skillExtra}% Skills)` : '';
    addLog(`Worked hard at your job (+${boost}% performance${skillText}, -2 Happiness). Boss is impressed.`, 'good');
    _pendingCareerBanner = { tone: 'good', text: `Worked hard! Performance +${boost}%${skillText} (Happiness -2).` };
    UI.updateHeader(user);
    renderCareerManager();
}
export function slackOffJob() {
    const user = state.gameState.user;
    if (user.careerActionTaken) return;
    user.jobPerformance = Math.max(0, user.jobPerformance - 15);
    user.careerActionTaken = true;
    GameLogic.adjustStat(user, 'happiness', 5);
    addLog("Slacked off at work (+5 Happiness). Performance suffered (-15%).", 'bad');
    _pendingCareerBanner = { tone: 'bad', text: `Took it easy (+5 Happiness, -15% Performance).` };
    UI.updateHeader(user);
    renderCareerManager();
}

export function requestJobRaise() {
    const user = state.gameState?.user;
    if (!user || !user.jobTitle) return;

    const res = GameLogic.processRaiseRequest(user);
    if (!res.success) {
        UI.showModal('Raise Unavailable', res.message || 'You cannot request a raise right now.');
        return;
    }

    const logTone = res.approved ? 'good' : (res.perfDelta < 0 ? 'bad' : 'neutral');
    addLog(res.logMessage, logTone);
    UI.updateHeader(user);
    renderCareerManager();
    if (typeof saveGame === 'function') saveGame();

    UI.showModal(
        res.approved ? 'Raise Approved!' : 'Raise Request Denied',
        `<div class="text-center space-y-2">
            <div class="text-3xl">${res.approved ? '💵' : '📉'}</div>
            <p class="text-white text-sm leading-relaxed">${Utils.escapeHtml(res.message)}</p>
        </div>`
    );
}

export function confirmRetire() {
    const user = state.gameState.user;
    const pension = Math.floor(user.jobSalary * 0.66);
    UI.showCustomModal("Retire?", `
        <div class="text-center">
            <p class="text-white mb-4">Are you sure you want to retire from your position as <strong>${Utils.escapeHtml(user.jobTitle)}</strong>?</p>
            <p class="text-amber-400 font-bold mb-6">You will receive a pension of ${Utils.formatMoney(pension)}/yr.</p>
            <div class="grid grid-cols-2 gap-3">
                <button type="button" data-action="retire" class="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-3 rounded-lg">Yes, Retire</button>
                <button type="button" data-action="hideModal" class="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-lg">Cancel</button>
            </div>
        </div>
    `);
}

export function retire() {
    const user = state.gameState.user;
    const oldJob = user.jobTitle;
    const oldTrack = user.careerTrack;
    const oldLevel = user.careerLevel || 0;
    const oldYears = user.yearsInCareer || 0;
    const pension = Math.floor(user.jobSalary * 0.66);
    
    user.isRetired = true;
    user.retirementPension = (user.retirementPension || 0) + pension;
    if (oldJob) {
        user.retiredFromJobTitle = oldJob;
        user.peakJobTitle = oldJob;
        user.lastJobTitle = oldJob;
    }
    if (oldTrack) {
        user.retiredCareerTrack = oldTrack;
        user.lastCareerTrack = oldTrack;
    }
    user.retiredCareerLevel = oldLevel;
    user.retiredYearsInCareer = oldYears;
    user.totalYearsWorked = (user.totalYearsWorked || 0) + oldYears;
    
    user.jobTitle = null;
    user.jobSalary = 0;
    user.jobPerformance = 50;
    user.careerActionTaken = false;
    user.raiseRequestedThisYear = false;
    user.careerTrack = null;
    user.careerLevel = 0;
    user.yearsInRole = 0;
    user.yearsInCareer = 0;
    user.consecutivePoorYears = 0;
    user.hasSeenJobSalary = false;
    user.athleteContract = null;
    user.athleteGamesThisYear = 0;
    user.athleteEndorsementThisYear = false;
    user.athletePoorSeasons = 0;
    user.mafiaCrimesThisYear = 0;
    if (user.politicalCareer?.officeKey && typeof GameLogic.vacatePoliticalOffice === 'function') {
        GameLogic.vacatePoliticalOffice(user);
    }

    UI.hideModal();
    addLog(`Retired from your position as ${oldJob}. You will now receive a pension of ${Utils.formatMoney(pension)}/yr.`, 'major');
    UI.updateHeader(user);
    renderActivities();
}

export function confirmQuitCareer() {
    const user = state.gameState?.user;
    if (!user || !user.jobTitle) return;

    const isPartTime = GameLogic.isPartTimeJob ? GameLogic.isPartTimeJob(user) : !user.careerTrack;
    const isMafia = user.careerTrack === 'mafia_syndicate';
    const isAthlete = user.careerTrack === 'pro_athlete';

    const modalTitle = isPartTime
        ? 'Quit Job?'
        : (isMafia ? 'Leave Syndicate?' : (isAthlete ? 'Leave Pro Contract?' : 'Quit Career?'));
    const incomeNote = isMafia
        ? 'Walking away from the family ends your syndicate cut.'
        : (isAthlete ? 'You will forfeit the remainder of your active pro contract.' : 'You will lose your steady income.');

    UI.showCustomModal({
        title: modalTitle,
        showCloseBtn: true,
        content: `
            <div class="text-center">
                <p class="text-white mb-5">Are you sure you want to resign from your position as <strong>${Utils.escapeHtml(user.jobTitle)}</strong>? ${incomeNote}</p>
                <div class="grid grid-cols-2 gap-3">
                    <button type="button" data-action="quitCareer" class="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg transition cursor-pointer">Yes, Quit</button>
                    <button type="button" data-action="hideModal" class="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-lg transition cursor-pointer">Cancel</button>
                </div>
            </div>
        `
    });
}

export function quitCareer() {
    const user = state.gameState.user;
    const oldJob = user.jobTitle;
    const oldTrack = user.careerTrack;
    const oldYears = user.yearsInCareer || 0;
    if (oldJob) {
        user.lastJobTitle = oldJob;
        user.peakJobTitle = user.peakJobTitle || oldJob;
    }
    if (oldTrack) {
        user.lastCareerTrack = oldTrack;
    }
    user.totalYearsWorked = (user.totalYearsWorked || 0) + oldYears;
    user.jobTitle = null;
    user.jobSalary = 0;
    user.jobPerformance = 50;
    user.careerActionTaken = false;
    user.raiseRequestedThisYear = false;
    user.careerTrack = null;
    user.careerLevel = 0;
    user.yearsInRole = 0;
    user.yearsInCareer = 0;
    user.consecutivePoorYears = 0;
    user.hasSeenJobSalary = false;
    user.athleteContract = null;
    user.athleteGamesThisYear = 0;
    user.athleteEndorsementThisYear = false;
    user.athletePoorSeasons = 0;
    user.mafiaCrimesThisYear = 0;
    if (user.politicalCareer?.officeKey && typeof GameLogic.vacatePoliticalOffice === 'function') GameLogic.vacatePoliticalOffice(user);

    UI.hideModal();

    GameLogic.adjustStat(user, 'happiness', -5);
    addLog(`Resigned from position as ${oldJob}. (-5 Happiness)`, 'major');
    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();

    renderActivities();
}

export function checkActionTaken() {
    const user = state.gameState.user;
    if (user.careerActionTaken) {
        user.careerActionTaken = false;
    }
    if (user.raiseRequestedThisYear) {
        user.raiseRequestedThisYear = false;
    }
}

// --- MAFIA CRIME SYNDICATE SPECIFIC UI ---

function renderMafiaManager() {
    const user = state.gameState.user;
    const track = SPECIAL_CAREER_TRACKS.find(t => t.key === 'mafia_syndicate');
    const lvlIdx = user.careerLevel || 0;
    const totalLevels = track.levels.length;
    const crimesCommitted = user.mafiaCrimesThisYear || 0;
    const quotaMet = crimesCommitted >= 3;
    const quotaClass = quotaMet ? 'text-green-400' : 'text-red-400';

    const dots = track.levels.map((_, i) => {
        const filled = i <= lvlIdx;
        return `<div class="w-3 h-3 rounded-full ${filled ? 'bg-red-500' : 'bg-slate-700'} border ${filled ? 'border-red-400' : 'border-slate-600'}"></div>`;
    }).join('');

    const bannerHtml = consumeCareerBannerHtml();

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
            </div>
            ${bannerHtml}
            <div class="text-center mb-4">
                <div class="w-14 h-14 rounded-full bg-red-900/50 flex items-center justify-center text-red-500 mx-auto mb-2.5 text-2xl border border-red-500/30">
                    <i class="fas fa-user-ninja"></i>
                </div>
                <h2 class="text-2xl font-bold text-white uppercase tracking-widest">${Utils.escapeHtml(user.jobTitle)}</h2>
                <p class="text-red-400 text-sm font-bold">${Utils.formatMoney(user.jobSalary)} / year cut</p>
            </div>
            
            <div class="bg-slate-800 p-4 rounded-xl border border-red-900/70 mb-4 shadow-lg">
                <div class="flex justify-between items-center mb-2">
                    <span class="text-xs font-bold text-slate-300 uppercase tracking-widest">La Cosa Nostra</span>
                    <span class="text-xs text-slate-400 font-semibold">Rank ${lvlIdx + 1} of ${totalLevels}</span>
                </div>
                <div class="flex gap-2 mb-3">${dots}</div>
                
                <div class="bg-slate-900 rounded-lg p-3 text-center border border-slate-700">
                    <div class="text-[10px] text-slate-400 uppercase tracking-widest mb-0.5">Yearly Quota</div>
                    <div class="text-xl font-black ${quotaClass}">${crimesCommitted} / 3</div>
                    <div class="text-[11px] text-slate-400 mt-0.5">Complete 3 syndicate jobs annually or face penalties &amp; no pay.</div>
                </div>
            </div>

            <h3 class="text-slate-400 text-xs font-bold uppercase tracking-widest mb-2 px-1">Syndicate Actions</h3>
            <div class="grid grid-cols-1 gap-2.5 mb-8">
                ${createMafiaActionBtn('Shakedown', 'Extort a local business.', 'fa-hand-holding-usd', 'shakedown', 'Low Risk', 'text-emerald-300 bg-emerald-950/50 border-emerald-700/50')}
                ${createMafiaActionBtn('Smuggle', 'Move contraband across borders.', 'fa-truck-loading', 'smuggle', 'Med Risk', 'text-amber-300 bg-amber-950/50 border-amber-700/50')}
                ${createMafiaActionBtn('Hijack', 'Steal high-value cargo.', 'fa-truck-moving', 'hijack', 'Med Risk', 'text-amber-300 bg-amber-950/50 border-amber-700/50')}
                ${createMafiaActionBtn('Bribe', 'Buy off a local official.', 'fa-handshake', 'bribe', 'Low Risk', 'text-emerald-300 bg-emerald-950/50 border-emerald-700/50')}
                ${createMafiaActionBtn('Whack', 'Eliminate a rival target.', 'fa-crosshairs', 'whack', 'High Risk', 'text-red-300 bg-red-950/60 border-red-700/60')}
                
                <button type="button" data-action="confirmQuitCareer" class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between hover:bg-slate-700/70 transition group mt-2">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-slate-400">
                            <i class="fas fa-door-open"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white text-sm">Leave Syndicate</h3>
                            <div class="text-xs text-slate-400">Walk away from the family</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-500"></i>
                </button>
            </div>
        </div>
    `;
}

function createMafiaActionBtn(title, desc, icon, actionType, riskLabel, riskCls) {
    return `
        <button type="button" data-action="attemptMafiaCrime" data-args="&apos;${actionType}&apos;" class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between hover:border-red-500/50 hover:bg-red-900/10 transition group cursor-pointer gap-2">
            <div class="flex items-center gap-3 min-w-0">
                <div class="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-red-500 shrink-0">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="text-left min-w-0">
                    <div class="flex items-center gap-2">
                        <h3 class="font-bold text-white text-sm group-hover:text-red-400 transition">${title}</h3>
                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded border ${riskCls} shrink-0">${riskLabel}</span>
                    </div>
                    <div class="text-xs text-slate-400 truncate">${desc}</div>
                </div>
            </div>
            <i class="fas fa-chevron-right text-slate-500 group-hover:text-red-500 transition shrink-0"></i>
        </button>
    `;
}

export function attemptMafiaCrime(type) {
    const user = state.gameState.user;
    const result = GameLogic.processMafiaCrime(type);
    
    if (typeof saveGame === 'function') saveGame();
    UI.updateHeader(user);

    if (result.success) {
        addLog(result.message, 'good');
        _pendingCareerBanner = { tone: 'good', text: result.message };
        renderCareerManager();
    } else if (result.arrested) {
        addLog(result.message, 'bad');
        loadModuleWithRecovery('crime', m => {
            if (m && typeof m.showArrestModal === 'function') {
                m.showArrestModal(user.pendingTrial.crime);
            }
        });
    } else if (result.message) {
        _pendingCareerBanner = { tone: 'bad', text: result.message };
        renderCareerManager();
    }
}

export function renderAthleteManager() {
    const user = state.gameState.user;
    const league = PRO_SPORTS_LEAGUES[user.athleteSport] || PRO_SPORTS_LEAGUES.football;
    const lvlIdx = user.careerLevel || 0;
    const level = league.levels[lvlIdx] || league.levels[0];
    const totalLevels = league.levels.length;

    const contract = user.athleteContract || {
        contractType: 'Rookie Deal',
        totalYears: 2,
        yearsRemaining: 1,
        annualSalary: user.jobSalary || level.salary,
        totalValue: (user.jobSalary || level.salary) * 2
    };

    const quotaActions = user.athleteGamesThisYear || 0;
    const seasonActionsUsed = user.athleteSeasonActionsThisYear || 0;
    const matchesUsed = user.athleteMatchesThisYear || 0;
    const seasonActionsLeft = Math.max(0, 5 - seasonActionsUsed);
    const matchesLeft = Math.max(0, 3 - matchesUsed);
    const quotaMet = quotaActions >= 3;
    const quotaClass = quotaMet ? 'text-emerald-400' : 'text-amber-400';

    const dots = league.levels.map((lvl, i) => {
        const filled = i <= lvlIdx;
        return `<div class="w-3 h-3 rounded-full ${filled ? 'bg-emerald-500' : 'bg-slate-700'} border ${filled ? 'border-emerald-400' : 'border-slate-600'}" title="${lvl.title}"></div>`;
    }).join('');

    const bannerHtml = consumeCareerBannerHtml();

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
            </div>
            ${bannerHtml}

            <!-- Header Badge -->
            <div class="text-center mb-3.5">
                <div class="w-14 h-14 rounded-2xl bg-emerald-950/60 flex items-center justify-center text-emerald-400 mx-auto mb-2 text-2xl border border-emerald-500/30 shadow-lg">
                    <i class="fas ${league.icon}"></i>
                </div>
                <div class="text-[11px] font-extrabold uppercase tracking-widest text-emerald-400 mb-0.5">${league.leagueName}</div>
                <h2 class="text-2xl font-black text-white tracking-wide">${Utils.escapeHtml(user.jobTitle || level.title)}</h2>
                <p class="text-slate-300 text-xs font-semibold mt-0.5">${Utils.formatMoney(user.jobSalary)} / year salary</p>
            </div>

            <!-- Active Multi-Year Contract Card -->
            <div class="bg-slate-900/90 p-3.5 rounded-xl border border-emerald-500/30 mb-3 text-left">
                <div class="flex items-center justify-between mb-1.5">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                        <i class="fas fa-file-contract text-emerald-400"></i> ${contract.team ? `${contract.team} · ` : ''}${contract.contractType || 'Active Contract'}
                    </span>
                    <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-lg ${
                        contract.yearsRemaining <= 1
                            ? 'bg-amber-950/80 text-amber-300 border border-amber-700/60'
                            : 'bg-slate-800 text-slate-300 border border-slate-700'
                    }">
                        ${contract.yearsRemaining <= 1 ? 'Final Contract Year' : `${contract.yearsRemaining} of ${contract.totalYears} Yrs Left`}
                    </span>
                </div>
                <div class="flex items-center justify-between text-xs text-slate-300">
                    <span>Total Deal: <strong class="text-white">${contract.totalYears}-Yr / ${Utils.formatMoney(contract.totalValue)}</strong></span>
                    <span>Annual: <strong class="text-emerald-400">${Utils.formatMoney(user.jobSalary)}/yr</strong></span>
                </div>
            </div>

            <!-- Rank & Trophy Case Card -->
            <div class="bg-slate-800/90 p-3.5 rounded-xl border border-slate-700 mb-3 shadow">
                <div class="flex justify-between items-center mb-2">
                    <span class="text-xs font-bold text-slate-300 uppercase tracking-wider">${league.name} Stature</span>
                    <span class="text-xs text-slate-400 font-semibold">Tier ${lvlIdx + 1} of ${totalLevels}</span>
                </div>
                <div class="flex gap-2 mb-3">${dots}</div>

                <div class="grid grid-cols-3 gap-2 bg-slate-900/80 p-2 rounded-lg border border-slate-700/60 text-center text-xs">
                    <div>
                        <div class="text-[10px] text-slate-400 uppercase font-bold">Rings</div>
                        <div class="text-sm font-black text-amber-400 flex items-center justify-center gap-1 mt-0.5">
                            <i class="fas fa-ring text-[11px]"></i> ${user.athleteRings || 0}
                        </div>
                    </div>
                    <div>
                        <div class="text-[10px] text-slate-400 uppercase font-bold">MVPs</div>
                        <div class="text-sm font-black text-amber-300 flex items-center justify-center gap-1 mt-0.5">
                            <i class="fas fa-trophy text-[11px]"></i> ${user.athleteMvps || 0}
                        </div>
                    </div>
                    <div>
                        <div class="text-[10px] text-slate-400 uppercase font-bold">Career Cut</div>
                        <div class="text-sm font-black text-emerald-400 mt-0.5 truncate">
                            ${Utils.formatMoney(user.athleteCareerEarnings || user.jobSalary)}
                        </div>
                    </div>
                </div>

                <div class="mt-2.5 bg-slate-900 rounded-lg p-2.5 text-center border border-slate-700/70">
                    <div class="text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-0.5">Season Readiness Quota</div>
                    <div class="text-lg font-black ${quotaClass}">${quotaActions} / 3 Completed</div>
                    <div class="text-[11px] text-cyan-300 font-semibold mt-0.5">${seasonActionsLeft} / 5 Actions Left · ${matchesLeft} / 3 Matches Left</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">Complete 3 actions annually to stay game-ready and collect full pay.</div>
                </div>
            </div>

            <!-- Pro Actions Section -->
            <h3 class="text-slate-400 text-xs font-bold uppercase tracking-wider mb-2 px-1">Pro Sports Operations</h3>
            <div class="space-y-2 mb-6">
                ${createAthleteActionBtn('Position Drills', 'Playbook & scrimmage (+5 Sport XP, +1 Health)', 'fa-clipboard-list', 'drills', 'text-emerald-400', 'Low Risk', 'text-emerald-300 bg-emerald-950/50 border-emerald-700/50', seasonActionsLeft <= 0)}
                ${createAthleteActionBtn('Weight Room & Conditioning', 'Strength & agility training (+5 Cond XP, +3 Health)', 'fa-dumbbell', 'conditioning', 'text-orange-400', 'Low Risk', 'text-emerald-300 bg-emerald-950/50 border-emerald-700/50', seasonActionsLeft <= 0)}
                ${createAthleteActionBtn('Film Study & Playbook', 'Study opponent schemes (+2 Smarts)', 'fa-video', 'film_study', 'text-indigo-400', '0% Injury', 'text-indigo-300 bg-indigo-950/50 border-indigo-700/50', seasonActionsLeft <= 0)}
                ${createAthleteActionBtn('Headline Rivalry Match', matchesLeft <= 0 ? '3/3 matches played this season' : 'Lead team on game day for cash bonuses', 'fa-star', 'play_match', 'text-amber-400', `${matchesLeft}/3 Left`, 'text-amber-300 bg-amber-950/50 border-amber-700/50', seasonActionsLeft <= 0 || matchesLeft <= 0)}
                ${createAthleteActionBtn('Brand Endorsement Deal', lvlIdx < 1 ? 'Unlocks at Rank 2' : (user.athleteEndorsementThisYear ? 'Signed for this season' : 'Sign sponsor campaigns for cash'), 'fa-handshake', 'endorsement', 'text-cyan-400', 'Annual Deal', 'text-cyan-300 bg-cyan-950/50 border-cyan-700/50', user.athleteEndorsementThisYear || lvlIdx < 1)}

                <button type="button" data-action="confirmQuitCareer" class="w-full bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between hover:bg-slate-700/70 transition group mt-2">
                    <div class="flex items-center gap-3">
                        <div class="w-9 h-9 rounded-lg bg-slate-700 flex items-center justify-center text-slate-400">
                            <i class="fas fa-sign-out-alt"></i>
                        </div>
                        <div class="text-left">
                            <h4 class="font-bold text-white text-xs">Request Release / Retire</h4>
                            <div class="text-[10px] text-slate-400">Walk away from your pro contract</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
                </button>
            </div>
        </div>
    `;
}

function createAthleteActionBtn(title, desc, icon, actionType, iconColor = 'text-emerald-400', badgeText = '', badgeCls = '', isDisabled = false) {
    const disabledAttr = isDisabled ? 'disabled' : '';
    const cursorClass = isDisabled ? 'opacity-50 cursor-not-allowed bg-slate-800/60' : 'cursor-pointer hover:border-emerald-500/50 hover:bg-slate-700/60';

    return `
        <button type="button" data-action="attemptAthleteAction" data-args="&apos;${actionType}&apos;" ${disabledAttr} class="w-full bg-slate-800 p-3 rounded-xl border border-slate-700 flex items-center justify-between transition gap-2 ${cursorClass}">
            <div class="flex items-center gap-3 min-w-0 flex-1">
                <div class="w-9 h-9 rounded-lg bg-slate-900 flex items-center justify-center ${iconColor} shrink-0 text-sm">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="text-left min-w-0 flex-1">
                    <div class="flex items-center gap-2">
                        <span class="font-bold text-white text-xs truncate">${title}</span>
                        ${badgeText ? `<span class="text-[9px] font-bold px-1.5 py-0.5 rounded border ${badgeCls} shrink-0">${badgeText}</span>` : ''}
                    </div>
                    <div class="text-[10px] text-slate-400 truncate">${desc}</div>
                </div>
            </div>
            <i class="fas fa-chevron-right text-slate-500 text-xs shrink-0"></i>
        </button>
    `;
}

export function attemptAthleteAction(type) {
    const user = state.gameState.user;
    const result = GameLogic.processAthleteAction(type);

    if (typeof saveGame === 'function') saveGame();
    UI.updateHeader(user);

    if (result.success) {
        addLog(result.message, 'good');
        _pendingCareerBanner = { tone: 'good', text: result.message };
    } else {
        addLog(result.message, 'bad');
        _pendingCareerBanner = { tone: 'bad', text: result.message };
    }
    renderAthleteManager();
}
