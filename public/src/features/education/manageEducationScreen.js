import { state } from '../../core/state.js';
import { renderActivities, getSchoolName } from '../career/occupationScreen.js';
import { addLog, refreshClassmates } from '../player/mainScreen.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { hasInstantDiplomaPerk, renderInstantDiplomaHub } from './instantDiploma.js';
import { isDeadNPC } from '../relationships/relationshipScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { GameLogic } from '../../core/gameLogic.js';
import { saveGame } from '../../core/main.js';

export { schoolActivity, proRecruitment } from './schoolActivitiesScreen.js';

const get = id => document.getElementById(id);

export function renderEducation() {
    const user = state.gameState.user;
    const p = user.schoolPerformance;
    
    // 1. DEFINE THE LIMIT
    // Job Manager uses 'user.careerActionTaken' (1 per year)
    // School uses 'user.schoolActions' (2 per year)
    const actionDisabled = user.schoolActions >= 2;
    const remainingActions = 2 - user.schoolActions;
    
    // 2. DEFINE THE COLORS (Bar)
    let barColor = 'bg-red-500';
    if(p > 75) barColor = 'bg-green-500';
    else if(p > 25) barColor = 'bg-yellow-500';

    // 3. DEFINE BUTTON STYLES (The "Gray out" Logic)
    // We toggle between a "Disabled Gray" string and an "Active Color" string
    
    // Style for "Work Harder" (Blue)
    const workClass = actionDisabled 
        ? "bg-slate-700 p-4 rounded-xl border border-slate-600 flex items-center justify-between opacity-50 cursor-not-allowed"
        : "bg-blue-600 p-4 rounded-xl border border-blue-500 flex items-center justify-between hover:bg-blue-500 transition shadow-lg shadow-blue-900/50 cursor-pointer";

    // Style for "Skip School" (Red/Dark)
    const skipClass = actionDisabled 
        ? "bg-slate-700 p-4 rounded-xl border border-slate-600 flex items-center justify-between opacity-50 cursor-not-allowed"
        : "bg-slate-800 p-4 rounded-xl border border-slate-700 flex items-center justify-between hover:bg-red-900/20 hover:border-red-500/50 transition group cursor-pointer";

    const schoolName = getSchoolName();
    let majorDisplay = "";
    let heroIcon = 'fa-school';
    let yearProgressText = 'Full-Time';
    if (user.gradSchoolEnrolled) {
        heroIcon = 'fa-university';
        majorDisplay = `<div class="text-sm text-purple-300 mt-1">${Utils.escapeHtml(user.gradSchoolType)}</div>`;
        yearProgressText = `Year ${(user.gradSchoolYear || 0) + 1}`;
    } else if (user.universityEnrolled) {
        heroIcon = 'fa-graduation-cap';
        majorDisplay = `<div class="text-sm text-blue-300 mt-1">Major: ${Utils.escapeHtml(user.major)}</div>`;
        yearProgressText = `Year ${(user.universitySchoolYear || 0) + 1} of 4`;
    } else if ((user.age || 0) < 12) {
        heroIcon = 'fa-child';
    } else if ((user.age || 0) < 14) {
        heroIcon = 'fa-book-reader';
    }

    const classmateCount = Array.isArray(user.relationships)
        ? user.relationships.filter(r => r.isCurrentClassmate && !isDeadNPC(r)).length
        : 0;
    const perkActive = hasInstantDiplomaPerk();

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-4 flex items-center justify-between">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
                ${perkActive ? `
                    <button type="button" data-action="renderInstantDiplomaHub" class="text-xs font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 shadow">
                        <i class="fas fa-graduation-cap"></i> Instant Diploma Hub
                    </button>
                ` : ''}
            </div>
            <div class="text-center mb-5">
                <div class="w-16 h-16 rounded-full bg-green-900/50 flex items-center justify-center text-green-400 mx-auto mb-3 text-2xl">
                    <i class="fas ${heroIcon}"></i>
                </div>
                <h2 class="text-2xl font-bold text-white">${Utils.escapeHtml(schoolName)}</h2>
                ${majorDisplay}
                <p class="text-slate-400 text-xs mt-1">${yearProgressText} • Actions Remaining: ${remainingActions}/2</p>
            </div>

            <div class="bg-slate-800 p-5 rounded-xl border border-slate-700 mb-5">
                <div class="flex justify-between text-sm mb-2">
                    <span class="text-slate-300 font-bold">Grades &amp; Performance</span>
                    <span class="${p > 75 ? 'text-green-400' : p < 25 ? 'text-red-400' : 'text-yellow-400'} font-bold">${p}%</span>
                </div>
                <div class="w-full bg-slate-900 h-3.5 rounded-full overflow-hidden">
                    <div class="h-full ${barColor} transition-all duration-500" style="width: ${p}%"></div>
                </div>
            </div>

            <div class="grid grid-cols-1 gap-3">
                <button type="button" ${actionDisabled ? 'disabled' : `data-action="workHarder"`} class="${workClass}">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
                            <i class="fas fa-book-open"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white">Work Harder</h3>
                            <div class="text-xs text-blue-100 font-medium">${actionDisabled ? 'No actions remaining this year' : 'Improve grades (+20%)'}</div>
                        </div>
                    </div>
                    <i class="fas fa-arrow-right text-white"></i>
                </button>

                <button type="button" ${actionDisabled ? 'disabled' : `data-action="skipSchool"`} class="${skipClass}">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-red-900/30 flex items-center justify-center text-red-400 group-hover:text-red-300">
                            <i class="fas fa-running"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white group-hover:text-red-300">Skip School</h3>
                            <div class="text-xs text-slate-500">${actionDisabled ? 'No actions remaining this year' : 'Take a break (-10% Grades, +5 Happ)'}</div>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-600"></i>
                </button>

                ${GameLogic.activityStage(user) ? `
                <button type="button" data-action="schoolActivity" class="bg-slate-800 p-4 rounded-xl border border-slate-700 hover:border-blue-500 flex items-center gap-3 text-left">
                    <i class="fas fa-trophy text-amber-400"></i>
                    <div class="flex-1"><h3 class="font-bold text-white">Extracurricular Activities</h3>
                    <p class="text-xs text-slate-400">${user.schoolActivities?.active?.sport ? 'On a team' : 'Sports tryouts'} · ${user.schoolActivities?.active?.club ? 'Club member' : 'Join a club'} · ${user.universityEnrolled ? 'Go pro' : 'Full rides'}</p></div>
                    <i class="fas fa-chevron-right text-slate-500"></i>
                </button>` : ''}
                <button type="button" data-action="renderClassmates" class="bg-indigo-600 p-4 rounded-xl border border-indigo-500 flex items-center justify-between hover:bg-indigo-500 transition shadow-lg shadow-indigo-900/50 cursor-pointer">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
                            <i class="fas fa-users"></i>
                        </div>
                        <div class="text-left">
                            <h3 class="font-bold text-white">Classmates (${classmateCount})</h3>
                            <div class="text-xs text-indigo-100 font-medium">Socialize at school</div>
                        </div>
                    </div>
                    <i class="fas fa-arrow-right text-white"></i>
                </button>
            </div>
        </div>
    `;
}
export function checkSchoolActionTaken(user) {
    if(user.schoolActions > 0) {
        user.schoolActions = 0
    }
}

export function workHarder() {
    const user = state.gameState.user;
    if(user.schoolActions >= 2) return;
    user.schoolActions++;
    user.schoolPerformance = Math.min(100, (user.schoolPerformance || 50) + 20);
    const smartsGain = Math.floor(Math.random() * 3) + 2;
    GameLogic.adjustStat(user, 'smarts', smartsGain);
    addLog(`Studied hard! Improved grades (+20%) and gained +${smartsGain} Smarts.`, 'good');
    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();
    renderEducation();
}
export function skipSchool() {
    const user = state.gameState.user;
    if(user.schoolActions >= 2) return;
    user.schoolActions++;
    user.schoolPerformance = Math.max(0, (user.schoolPerformance || 50) - 10);
    GameLogic.adjustStat(user, 'happiness', 5);
    GameLogic.adjustStat(user, 'smarts', -2);
    addLog("Skipped school to hang out (+5 Happiness, -2 Smarts). Grades suffered.", 'bad');
    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();
    renderEducation(); 
}

export function renderClassmates() {
    const user = state.gameState.user;
    if (!user.relationships) user.relationships = [];
    
    let classmates = user.relationships.filter(r => r.isCurrentClassmate && !isDeadNPC(r));
    
    if (classmates.length === 0) {
        refreshClassmates(user);
        classmates = user.relationships.filter(r => r.isCurrentClassmate && !isDeadNPC(r));
    }
    
    let content = '';
    if (classmates.length > 0) {
        content = classmates.map(person => {
            const pct = Math.max(0, Math.min(100, Math.round(person.status || 0)));
            let barColor = 'bg-green-500';
            if (pct < 30) barColor = 'bg-red-500';
            else if (pct < 60) barColor = 'bg-yellow-500';

            const showCustomBadge = person.type && person.type.toLowerCase() !== 'classmate';

            return `
                <button type="button" data-action="renderPersonInteraction" data-args="&apos;${person.id}&apos;, &apos;renderClassmates&apos;" class="w-full text-left bg-slate-800 p-3 rounded-xl border border-slate-700 mb-2.5 cursor-pointer hover:bg-slate-700/70 hover:border-blue-500/50 transition flex items-center justify-between group">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-full bg-slate-700 overflow-hidden flex items-center justify-center text-slate-400 border border-slate-600 shrink-0">
                            ${renderAvatar(person)}
                        </div>
                        <div class="min-w-0">
                            <div class="flex items-center gap-2 mb-0.5">
                                <h4 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(person.name)}</h4>
                                ${showCustomBadge ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider bg-slate-700 text-slate-200 border-slate-600 shrink-0">${Utils.escapeHtml(person.type)}</span>` : ''}
                            </div>
                            <div class="text-xs text-slate-400 font-medium">Age: ${person.age}</div>
                        </div>
                    </div>
                    <div class="text-right w-24 shrink-0 ml-2">
                        <div class="text-[10px] font-mono text-slate-300 font-bold mb-1">${pct}%</div>
                        <div class="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-700/50">
                            <div class="h-full ${barColor} transition-all duration-500" style="width: ${pct}%"></div>
                        </div>
                    </div>
                </button>
            `;
        }).join('');
    } else {
        content = `<div class="text-slate-500 italic text-sm text-center py-4 border border-dashed border-slate-800 rounded-xl mb-4">No classmates found. Are you enrolled in school?</div>`;
    }

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderEducation" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Education
                </button>
            </div>
            <div class="mb-4 px-1 flex justify-between items-center">
                <h2 class="text-xl font-extrabold text-white">Classmates (${classmates.length})</h2>
            </div>
            <div class="flex-1 overflow-y-auto pb-4 custom-scrollbar">
                ${content}
            </div>
        </div>
    `;
}