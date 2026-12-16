import { SCHOOL_ACTIVITIES } from '../../core/schoolActivitiesData.js';
import { saveGame } from '../../core/main.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state, hasPurchasedPack } from '../../core/state.js';
import { renderLifeDashboard, renderDeathScreen, addLog, refreshClassmates } from '../player/mainScreen.js';
import { processNextFuneral, processNextTeacherReplacement } from '../relationships/funeralScreen.js';
import { Utils } from '../../ui/utils.js';
import { MAJORS, CAREER_TRACKS, SPECIAL_CAREER_TRACKS, PRO_SPORTS_LEAGUES, PART_TIME_JOBS, GRAD_SCHOOLS } from '../../core/constants.js';
import { UI } from '../../ui/ui.js';
import { hasInstantDiplomaPerk, grantInstantUniversityDegree, grantInstantGradDegree, renderInstantDiplomaHub } from '../education/instantDiploma.js';

const get = id => document.getElementById(id);

//OCCUPATION/EDUCATION/ENTREPRENUER MANAGER SCREEN
export { GRAD_SCHOOLS };

function formatMajorOptionLabel(major) {
    const unlocks = CAREER_TRACKS
        .filter(t => Array.isArray(t.reqMajors) && t.reqMajors.includes(major) && !t.reqGrad)
        .map(t => t.label);
    if (!unlocks.length) return major;
    const summary = unlocks.length > 2 ? `${unlocks.slice(0, 2).join(', ')} +${unlocks.length - 2}` : unlocks.join(', ');
    return `${major} (${summary})`;
}

//University Pop up
export function openUniversityModal() {
    renderUniversityModalContent(null, false);
}
function renderUniversityModalContent(selectedMajor = null, isUpdate = false) {
    const user = state.gameState.user;

    const instantBtn = hasInstantDiplomaPerk() 
        ? `<button type="button" data-action="attemptEnrollment" data-args="&apos;instant&apos;" class="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold py-2.5 rounded-xl mb-2.5 flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 text-xs"><i class="fas fa-graduation-cap"></i> Instant Graduation (Diploma Perk)</button>`
        : '';

    const cashDisabled = user.money < 40000;
    const cashBtn = `<button type="button" data-action="attemptEnrollment" data-args="&apos;cash&apos;" ${cashDisabled ? 'disabled' : ''} class="w-full bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:opacity-50 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Cash (${Utils.formatMoney(40000)})</button>`;
    const loanBtn = `<button type="button" data-action="attemptEnrollment" data-args="&apos;loan&apos;" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Student Loans</button>`;
    
    const scholarChance = Math.max(0, Math.min(0.70, ((user.schoolPerformance || 50) - 30) / 100));
    const scholarOdds = Math.round(scholarChance * 100);
    const scholarBtn = user.scholarshipTried
        ? `<button disabled class="w-full bg-slate-800 border border-red-500/30 text-red-400 font-bold py-2.5 px-2 rounded-xl text-xs cursor-not-allowed flex items-center justify-center gap-1"><i class="fas fa-times-circle"></i> Denied</button>`
        : `<button type="button" data-action="attemptEnrollment" data-args="&apos;scholarship&apos;" class="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Scholarship (${scholarOdds}%)</button>`;

    const livingParents = GameLogic.getLivingParents
        ? GameLogic.getLivingParents(user)
        : (user.relationships || []).filter(r => r && (r.type === 'Mother' || r.type === 'Father' || r.category === 'parent'));
    const parentBtn = user.parentsTried
        ? `<button disabled class="w-full bg-slate-800 border border-red-500/30 text-red-400 font-bold py-2.5 px-2 rounded-xl text-xs cursor-not-allowed flex items-center justify-center gap-1"><i class="fas fa-times-circle"></i> ${livingParents.length === 0 ? 'No Parents' : 'Refused'}</button>`
        : (livingParents.length === 0
            ? `<button disabled class="w-full bg-slate-800 border border-slate-700 text-slate-500 font-bold py-2.5 px-2 rounded-xl text-xs cursor-not-allowed">No Living Parents</button>`
            : `<button type="button" data-action="attemptEnrollment" data-args="&apos;parents&apos;" class="w-full bg-pink-600 hover:bg-pink-500 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Ask Parents</button>`);

    const contentHtml = `
        <div class="mb-3.5 text-left">
            <label class="block text-xs uppercase font-bold tracking-wider text-slate-400 mb-1.5">Select Major</label>
            <select id="major-select" class="custom-select w-full bg-slate-900 border border-slate-600 rounded-xl p-3 text-sm text-white focus:border-blue-500 outline-none">
                ${MAJORS.map(m => `<option value="${m}" ${m === selectedMajor ? 'selected' : ''}>${Utils.escapeHtml(formatMajorOptionLabel(m))}</option>`).join('')}
            </select>
        </div>
        <div class="bg-slate-900/80 border border-slate-700/70 rounded-xl p-3 mb-3.5 flex items-center justify-between">
            <span class="text-xs uppercase font-bold text-slate-400">4-Year Tuition</span>
            <span class="text-white font-extrabold text-sm">${Utils.formatMoney(40000)}</span>
        </div>
        ${GameLogic.activityScholarships(user).map(id => `
            <button type="button" data-action="attemptEnrollment" data-args="activity,${id}" class="w-full bg-emerald-700 hover:bg-emerald-600 text-white p-3 rounded-xl mb-2 text-left">
                <strong>Accept full ride · ${SCHOOL_ACTIVITIES[id].name}</strong>
                <span class="block text-xs">University of ${Utils.escapeHtml(user.city)} · All four years paid · Guaranteed spot</span>
                <span class="block text-xs">Choose one offer before your next birthday.</span>
            </button>`).join('')}
        ${instantBtn}
        <div class="grid grid-cols-2 gap-2">
            ${cashBtn}
            ${loanBtn}
            ${scholarBtn}
            ${parentBtn}
        </div>
    `;

    if (isUpdate) {
        UI.replaceModalContent("University Enrollment", contentHtml, { showCloseBtn: true });
    } else {
        UI.showCustomModal({
            title: "University Enrollment",
            content: contentHtml,
            showCloseBtn: true
        });
    }
}
export function attemptEnrollment(method, id) {
    const user = state.gameState.user;
    const major = get('major-select')?.value;
    if (!major || user.universityEnrolled || user.universityGraduated) return;
    
    if (method === 'activity') {
        if (GameLogic.recruitStudent(user, id)) enrollSuccess(major, 'earned a full ride for ' + SCHOOL_ACTIVITIES[id].name);
        return;
    }
    if (method === 'instant') {
        UI.hideModal();
        grantInstantUniversityDegree(major);
        renderActivities();
        return;
    }
    if (method === 'cash') {
        user.money -= 40000;
        enrollSuccess(major, "paid with cash");
    } 
    else if (method === 'loan') {
        user.studentLoans += 40000;
        enrollSuccess(major, "took out student loans");
    }
    else if (method === 'scholarship') {
        if (user.scholarshipTried) return;
        const perfScore = user.schoolPerformance || 50;
        const chance = Math.max(0, Math.min(0.70, (perfScore - 30) / 100));
        const roll = Math.random();
        if (roll < chance) {
            enrollSuccess(major, "received a full scholarship");
        } else {
            user.scholarshipTried = true;
            renderUniversityModalContent(major, true);
        }
    }
    else if (method === 'parents') {
        if (user.parentsTried) return;
        const livingParents = GameLogic.getLivingParents
            ? GameLogic.getLivingParents(user)
            : (user.relationships || []).filter(r => r && (r.type === 'Mother' || r.type === 'Father' || r.category === 'parent'));
        if (livingParents.length === 0) {
            user.parentsTried = true;
            renderUniversityModalContent(major, true);
            return;
        }
        const bestStatus = Math.max(...livingParents.map(p => p.status ?? 50));
        const parentChance = bestStatus >= 80 ? 0.45 : bestStatus >= 60 ? 0.30 : 0.10;
        if (Math.random() < parentChance) {
            enrollSuccess(major, "parents paid your tuition");
        } else {
            user.parentsTried = true;
            renderUniversityModalContent(major, true);
        }
    }
}
function enrollSuccess(major, methodMsg) {
    const user = state.gameState.user;
    if (user.schoolActivities) user.schoolActivities.scholarships = [];
    user.universitySchoolYear = 0;
    user.universityEnrolled = true;
    user.isStudent = true;
    user.major = major;
    user.schoolPerformance = 50;
    user.schoolActions = 0;
    
    UI.hideModal();
    GameLogic.adjustStat(user, 'happiness', 10);
    addLog(`Enrolled in University of ${user.city} for ${major}. You ${methodMsg}. (+10 Happiness)`, 'good');
    UI.updateHeader(user);
    refreshClassmates(user);
    saveGame();
    renderActivities();
}

//Grad school pop up
export function renderGradSchoolMarket() {
    const listHtml = GRAD_SCHOOLS.map(school => `
        <button type="button" data-action="openGradEnrollmentModal" data-args="&apos;${school.name}&apos;" class="w-full text-left bg-slate-800 p-4 rounded-xl border border-slate-700 mb-3 cursor-pointer hover:bg-slate-700/70 hover:border-blue-500/50 transition flex items-center justify-between">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-full bg-purple-900/30 flex items-center justify-center text-purple-400">
                    <i class="fas ${school.icon}"></i>
                </div>
                <div>
                    <h3 class="font-bold text-white text-sm">${school.name}</h3>
                    <div class="text-xs text-slate-400">${school.years} Years • Cost: ${Utils.formatMoney(100000)}</div>
                </div>
            </div>
            <i class="fas fa-chevron-right text-slate-500"></i>
        </button>
    `).join('');

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
            </div>
            
            <h2 class="text-xl font-extrabold text-white mb-1 px-1">Graduate Schools</h2>
            <p class="text-xs text-slate-400 mb-4 px-1">Advance into elite medical, legal, psychiatry, or executive tracks.</p>
            
            <div class="flex-1 overflow-y-auto pb-4">
                ${listHtml}
            </div>
        </div>
    `;
}
export function openGradEnrollmentModal(schoolType) {
    renderGradModalContent(schoolType, false);
}
function renderGradModalContent(schoolType, isUpdate = false) {
    const user = state.gameState.user;

    const instantBtn = hasInstantDiplomaPerk() 
        ? `<button type="button" data-action="attemptGradEnrollment" data-args="&apos;${schoolType}&apos;, &apos;instant&apos;" class="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold py-2.5 rounded-xl mb-2.5 flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 text-xs"><i class="fas fa-graduation-cap"></i> Instant Graduation (Diploma Perk)</button>`
        : '';

    const cashDisabled = user.money < 100000;
    const cashBtn = `<button type="button" data-action="attemptGradEnrollment" data-args="&apos;${schoolType}&apos;, &apos;cash&apos;" ${cashDisabled ? 'disabled' : ''} class="w-full bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:opacity-50 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Cash (${Utils.formatMoney(100000)})</button>`;
    const loanBtn = `<button type="button" data-action="attemptGradEnrollment" data-args="&apos;${schoolType}&apos;, &apos;loan&apos;" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Student Loans</button>`;
    
    const scholarBtn = user.scholarshipTried
        ? `<button disabled class="w-full bg-slate-800 border border-red-500/30 text-red-400 font-bold py-2.5 px-2 rounded-xl text-xs cursor-not-allowed flex items-center justify-center gap-1"><i class="fas fa-times-circle"></i> Denied</button>`
        : `<button type="button" data-action="attemptGradEnrollment" data-args="&apos;${schoolType}&apos;, &apos;scholarship&apos;" class="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Scholarship (30%)</button>`;

    const livingParents = GameLogic.getLivingParents
        ? GameLogic.getLivingParents(user)
        : (user.relationships || []).filter(r => r && (r.type === 'Mother' || r.type === 'Father' || r.category === 'parent'));
    const parentBtn = user.parentsTried
        ? `<button disabled class="w-full bg-slate-800 border border-red-500/30 text-red-400 font-bold py-2.5 px-2 rounded-xl text-xs cursor-not-allowed flex items-center justify-center gap-1"><i class="fas fa-times-circle"></i> ${livingParents.length === 0 ? 'No Parents' : 'Refused'}</button>`
        : (livingParents.length === 0
            ? `<button disabled class="w-full bg-slate-800 border border-slate-700 text-slate-500 font-bold py-2.5 px-2 rounded-xl text-xs cursor-not-allowed">No Living Parents</button>`
            : `<button type="button" data-action="attemptGradEnrollment" data-args="&apos;${schoolType}&apos;, &apos;parents&apos;" class="w-full bg-pink-600 hover:bg-pink-500 text-white font-bold py-2.5 px-2 rounded-xl text-xs transition">Ask Parents</button>`);

    const contentHtml = `
        <div class="bg-slate-900/80 border border-slate-700/70 rounded-xl p-3 mb-2 flex items-center justify-between">
            <span class="text-xs uppercase font-bold text-slate-400">Total Tuition</span>
            <span class="text-white font-extrabold text-sm">${Utils.formatMoney(100000)}</span>
        </div>
        <div class="text-xs text-slate-400 mb-3.5 text-left">Student loan payments are deferred while enrolled.</div>
        ${instantBtn}
        <div class="grid grid-cols-2 gap-2">
            ${cashBtn}
            ${loanBtn}
            ${scholarBtn}
            ${parentBtn}
        </div>
    `;

    if (isUpdate) {
        UI.replaceModalContent("Enroll in " + schoolType, contentHtml, { showCloseBtn: true });
    } else {
        UI.showCustomModal({
            title: "Enroll in " + schoolType,
            content: contentHtml,
            showCloseBtn: true
        });
    }
}
export function attemptGradEnrollment(schoolType, method) {
    const user = state.gameState.user;
    if (method === 'instant') {
        UI.hideModal();
        grantInstantGradDegree(schoolType);
        renderActivities();
        return;
    }
    if (method === 'cash') {
        user.money -= 100000;
        gradEnrollSuccess(schoolType, "paid with cash");
    } 
    else if (method === 'loan') {
        user.studentLoans += 100000;
        gradEnrollSuccess(schoolType, "took out student loans");
    }
    else if (method === 'scholarship') {
        if (user.scholarshipTried) return;
        const roll = Math.random();
        if (roll < 0.3) {
            gradEnrollSuccess(schoolType, "received a full scholarship");
        } else {
            user.scholarshipTried = true;
            renderGradModalContent(schoolType, true); 
        }
    }
    else if (method === 'parents') {
        if (user.parentsTried) return;
        const livingParents = GameLogic.getLivingParents
            ? GameLogic.getLivingParents(user)
            : (user.relationships || []).filter(r => r && (r.type === 'Mother' || r.type === 'Father' || r.category === 'parent'));
        if (livingParents.length === 0) {
            user.parentsTried = true;
            renderGradModalContent(schoolType, true);
            return;
        }
        const bestStatus = Math.max(...livingParents.map(p => p.status ?? 50));
        const parentChance = bestStatus >= 80 ? 0.45 : bestStatus >= 60 ? 0.30 : 0.10;
        if (Math.random() < parentChance) {
            gradEnrollSuccess(schoolType, "parents paid your tuition");
        } else {
            user.parentsTried = true;
            renderGradModalContent(schoolType, true); 
        }
    }
}
function gradEnrollSuccess(schoolType, methodMsg) {
    const user = state.gameState.user;
    user.gradSchoolEnrolled = true;
    user.isStudent = true;
    user.gradSchoolType = schoolType;
    user.gradSchoolYear = 0;
    user.schoolPerformance = 50;
    
    UI.hideModal();
    GameLogic.adjustStat(user, 'happiness', 10);
    addLog(`Enrolled in ${schoolType}. You ${methodMsg}. (+10 Happiness)`, 'good');
    UI.updateHeader(user);
    refreshClassmates(user);
    renderActivities();
};

function updateLifeStatus() {
    const user = state.gameState.user;
    const status = GameLogic.checkLifeStatus(user);
    user.lifeStatus = status;
    return status;
};
export function getSchoolName() {
    const user = state.gameState.user;
    if (user.gradSchoolEnrolled) {
        const school = GRAD_SCHOOLS.find(s => s.name === user.gradSchoolType);
        return `${user.gradSchoolType} (Year ${user.gradSchoolYear + 1}/${school.years})`;
    }
    if (user.universityEnrolled) return `University of ${user.city}`;
    if (user.age < 12) return `${user.city} Elementary School`;
    if (user.age < 14) return `${user.city} Middle School`;
    return `${user.city} High School`;
};

export const renderActivities = () => {
    const user = state.gameState?.user;
    if (!user) return;

    if (user.lifeStatus === 'Deceased') {
        renderDeathScreen(user, user.deathCause || 'natural causes');
        return;
    }

    if (state.gameState?.pendingFunerals && state.gameState.pendingFunerals.length > 0) {
        processNextFuneral();
        return;
    }

    if (state.gameState?.pendingTeacherReplacements && state.gameState.pendingTeacherReplacements.length > 0) {
        processNextTeacherReplacement();
        return;
    }

    const isAdult = user.age >= 18;
    const currentStatusText = updateLifeStatus();
    const currentJobIsPartTime = PART_TIME_JOBS.some(j => j.title === user.jobTitle);
    const hasCareer = Boolean(user.jobTitle && !currentJobIsPartTime);
    const hasPartTime = Boolean(user.jobTitle && currentJobIsPartTime);

    let activeCards = '';
    let opportunityCards = '';
    const lockedItems = [];

    const invite = user.schoolActivities?.invite;
    if (invite?.age === user.age && user.careerTrack !== 'pro_athlete') {
        activeCards += `<button data-action="proRecruitment" class="w-full rounded-xl p-3 bg-emerald-700 text-left text-white">
            <strong>${invite.deal ? 'Review contract' : 'Go Pro'} · ${SCHOOL_ACTIVITIES[invite.id].name}</strong>
            <span class="block text-xs">Respond before your next birthday</span></button>`;
    }
    if (GameLogic.activityScholarships(user).length) {
        activeCards += `<button data-action="openUniversityModal" class="w-full rounded-xl p-3 bg-emerald-700 text-left text-white">
            <strong>Full ride available</strong><span class="block text-xs">Choose a major and accept before your next birthday</span></button>`;
    }

    // Active Company
    if (user.hasBusiness) {
        activeCards += `
            <button type="button" data-action="enterBusinessMode" class="w-full text-left bg-slate-800 hover:bg-slate-700/80 border border-indigo-500/40 p-3.5 rounded-xl flex items-center justify-between gap-3 transition">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-indigo-900/50 flex items-center justify-center text-indigo-400 shrink-0">
                        <i class="fas fa-building"></i>
                    </div>
                    <div class="min-w-0">
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-indigo-400">My Company · CEO</div>
                        <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(user.companyName)}</h3>
                    </div>
                </div>
                <i class="fas fa-chevron-right text-slate-400 text-xs shrink-0"></i>
            </button>
        `;
    }

    // Active vs Opportunity: Education
    if (user.gradSchoolEnrolled) {
        const perf = user.schoolPerformance || 50;
        activeCards += `
            <button type="button" data-action="renderEducation" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-purple-900/50 flex items-center justify-center text-purple-400 shrink-0">
                            <i class="fas fa-university"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="text-[10px] uppercase font-extrabold tracking-wider text-purple-400">Graduate School · Year ${user.gradSchoolYear + 1}</div>
                            <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(user.gradSchoolType)}</h3>
                        </div>
                    </div>
                    <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700/60 text-xs font-bold ${perf > 75 ? 'text-green-400' : 'text-yellow-400'} shrink-0">${perf}%</span>
                </div>
            </button>
        `;
    } else if (user.universityEnrolled) {
        const perf = user.schoolPerformance || 50;
        activeCards += `
            <button type="button" data-action="renderEducation" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-blue-900/50 flex items-center justify-center text-blue-400 shrink-0">
                            <i class="fas fa-graduation-cap"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="text-[10px] uppercase font-extrabold tracking-wider text-blue-400">University · Year ${(user.universitySchoolYear || 0) + 1} of 4</div>
                            <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(user.major)}</h3>
                        </div>
                    </div>
                    <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700/60 text-xs font-bold ${perf > 75 ? 'text-green-400' : 'text-yellow-400'} shrink-0">${perf}%</span>
                </div>
            </button>
        `;
    } else if (user.age >= 5 && ((user.age < 18 && !user.highSchoolGraduated) || user.highSchoolRetained)) {
        const perf = user.schoolPerformance || 50;
        activeCards += `
            <button type="button" data-action="renderEducation" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-xl bg-green-900/50 flex items-center justify-center text-green-400 shrink-0">
                            <i class="fas fa-school"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="text-[10px] uppercase font-extrabold tracking-wider text-green-400">Education · Enrolled</div>
                            <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(getSchoolName())}</h3>
                        </div>
                    </div>
                    <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700/60 text-xs font-bold ${perf > 75 ? 'text-green-400' : 'text-yellow-400'} shrink-0">${perf}%</span>
                </div>
            </button>
        `;
    } else if (user.gradSchoolDegree) {
        activeCards += `
            <div class="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60 flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-emerald-950/60 flex items-center justify-center text-emerald-400 shrink-0">
                        <i class="fas fa-user-graduate"></i>
                    </div>
                    <div>
                        <div class="text-[10px] uppercase font-bold text-emerald-400">Degree Earned</div>
                        <div class="text-xs font-bold text-white">${Utils.escapeHtml(user.gradSchoolDegree)}</div>
                    </div>
                </div>
                <i class="fas fa-check-circle text-emerald-400"></i>
            </div>
        `;
    } else if (user.universityGraduated) {
        opportunityCards += `
            <button type="button" data-action="renderGradSchoolMarket" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-purple-900/40 flex items-center justify-center text-purple-400 shrink-0">
                        <i class="fas fa-graduation-cap"></i>
                    </div>
                    <div>
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-purple-400">Graduate School</div>
                        <h3 class="font-bold text-white text-sm">Enroll in Program</h3>
                    </div>
                </div>
                <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
            </button>
        `;
    } else if (user.age < 5) {
        lockedItems.push({ label: 'School', unlock: 'Age 5+', icon: 'fa-school' });
    } else if (isAdult || user.highSchoolGraduated) {
        opportunityCards += `
            <button type="button" data-action="openUniversityModal" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-blue-900/40 flex items-center justify-center text-blue-400 shrink-0">
                        <i class="fas fa-graduation-cap"></i>
                    </div>
                    <div>
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-blue-400">Higher Education</div>
                        <h3 class="font-bold text-white text-sm">Enroll in University</h3>
                    </div>
                </div>
                <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
            </button>
        `;
    }

    // Active Part-Time Job or Career
    if (hasPartTime) {
        const hourly = GameLogic.formatHourlyWage ? GameLogic.formatHourlyWage(user.jobSalary) : `$${((Number(user.jobSalary) || 0) / 1040).toFixed(2)}`;
        activeCards += `
            <div class="bg-slate-800 p-3.5 rounded-xl border border-slate-700 flex items-center justify-between gap-2">
                <button type="button" data-action="renderCareerManager" class="flex items-center gap-3 min-w-0 flex-1 text-left hover:opacity-90">
                    <div class="w-10 h-10 rounded-xl bg-orange-900/50 flex items-center justify-center text-orange-400 shrink-0">
                        <i class="fas fa-clock"></i>
                    </div>
                    <div class="min-w-0">
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-orange-400">Part-Time Job</div>
                        <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(user.jobTitle)}</h3>
                        <div class="text-xs text-green-400 font-semibold">${hourly}/hr <span class="text-slate-400 font-normal">(${Utils.formatMoney(user.jobSalary)}/yr)</span></div>
                    </div>
                </button>
                <button type="button" data-action="renderJobMarket" class="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold text-slate-200 transition shrink-0">
                    Browse
                </button>
            </div>
        `;
    } else if (hasCareer) {
        const isSpecial = SPECIAL_CAREER_TRACKS.some(t => t.key === user.careerTrack);
        const specialTrack = isSpecial ? SPECIAL_CAREER_TRACKS.find(t => t.key === user.careerTrack) : null;
        const icon = user.careerTrack === 'pro_athlete' && user.athleteSport && PRO_SPORTS_LEAGUES[user.athleteSport]
            ? PRO_SPORTS_LEAGUES[user.athleteSport].icon
            : (specialTrack?.icon || 'fa-briefcase');
        const isPolReelection = user.careerTrack === 'politician' && Boolean(user.politicalCareer?.reelectionDue);
        const label = user.careerTrack === 'pro_athlete' && user.athleteContract?.team
            ? user.athleteContract.team : specialTrack?.label || 'Career';

        activeCards += `
            <div class="bg-slate-800 p-3.5 rounded-xl border ${isPolReelection ? 'border-amber-500/60' : 'border-slate-700'} flex items-center justify-between gap-2">
                <button type="button" data-action="renderCareerManager" class="flex items-center gap-3 min-w-0 flex-1 text-left hover:opacity-90">
                    <div class="w-10 h-10 rounded-xl bg-blue-900/50 flex items-center justify-center text-blue-400 shrink-0">
                        <i class="fas ${icon}"></i>
                    </div>
                    <div class="min-w-0">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <span class="text-[10px] uppercase font-extrabold tracking-wider text-blue-400">${Utils.escapeHtml(label)}</span>
                            ${isPolReelection ? '<span class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">Re-Election Due</span>' : ''}
                        </div>
                        <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(user.jobTitle)}</h3>
                        <div class="text-xs text-green-400 font-semibold">${Utils.formatMoney(user.jobSalary)}/yr</div>
                    </div>
                </button>
                <button type="button" data-action="renderCareerMarket" class="px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-bold text-slate-200 transition shrink-0">
                    Browse
                </button>
            </div>
        `;
    }

    if (user.politicalCareer?.activeCampaign && user.careerTrack !== 'politician') {
        const camp = user.politicalCareer.activeCampaign;
        activeCards += `
            <button type="button" data-action="openCampaignModalAction" class="w-full text-left bg-indigo-950/35 p-3.5 rounded-xl border border-indigo-500/50 hover:border-indigo-400 transition flex items-center justify-between gap-2">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-300 shrink-0">
                        <i class="fas fa-poll"></i>
                    </div>
                    <div class="min-w-0">
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-indigo-400">Active Political Campaign</div>
                        <h3 class="font-bold text-white text-sm truncate">${Utils.escapeHtml(camp.officeTitle || 'Public Office')} (${camp.pollSupport ?? 40}% Polls)</h3>
                    </div>
                </div>
                <i class="fas fa-chevron-right text-indigo-400 text-xs shrink-0"></i>
            </button>
        `;
    }

    if (user.isRetired && user.retirementPension > 0) {
        activeCards += `
            <div class="bg-slate-800 p-3 rounded-xl border border-amber-500/40 flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-xl bg-amber-900/50 flex items-center justify-center text-amber-400 shrink-0">
                        <i class="fas fa-cocktail"></i>
                    </div>
                    <div>
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-amber-400">Retired · Pension Active</div>
                        <div class="text-xs font-bold text-white">${Utils.formatMoney(user.retirementPension)}/yr</div>
                    </div>
                </div>
                <span class="text-xs font-semibold px-2 py-0.5 bg-amber-500/20 text-amber-300 rounded border border-amber-500/30">
                    +${Utils.formatMoney(Math.floor(user.retirementPension / 12))}/mo
                </span>
            </div>
        `;
    }

    // Opportunities: Part-Time Jobs, Full-Time Careers, Incorporate Business
    if (user.age < 15) {
        lockedItems.push({ label: 'Part-Time Jobs', unlock: 'Age 15+', icon: 'fa-clock' });
    } else if (!hasPartTime) {
        opportunityCards += `
            <button type="button" data-action="renderJobMarket" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition flex items-center justify-between">
                <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                        <i class="fas fa-clock"></i>
                    </div>
                    <div>
                        <div class="text-[10px] uppercase font-extrabold tracking-wider text-slate-400">Part-Time Jobs</div>
                        <h3 class="font-bold text-white text-sm">Find a Part-Time Job</h3>
                    </div>
                </div>
                <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
            </button>
        `;
    }

    if (!isAdult) {
        lockedItems.push({ label: 'Full-Time Careers', unlock: 'Age 18+', icon: 'fa-briefcase' });
        if (!user.hasBusiness) {
            lockedItems.push({ label: 'Entrepreneurship', unlock: 'Age 18+', icon: 'fa-rocket' });
        }
    } else {
        if (!hasCareer) {
            opportunityCards += `
                <button type="button" data-action="renderCareerMarket" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                            <i class="fas fa-briefcase"></i>
                        </div>
                        <div>
                            <div class="text-[10px] uppercase font-extrabold tracking-wider text-slate-400">Careers</div>
                            <h3 class="font-bold text-white text-sm">Find a Full-Time Career</h3>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
                </button>
            `;
        }
        if (!user.hasBusiness) {
            opportunityCards += `
                <button type="button" data-action="renderBusinessSetup" class="w-full text-left bg-slate-800 p-3.5 rounded-xl border border-slate-700 hover:border-blue-500/50 transition flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-blue-900/40 flex items-center justify-center text-blue-400 shrink-0">
                            <i class="fas fa-rocket"></i>
                        </div>
                        <div>
                            <div class="text-[10px] uppercase font-extrabold tracking-wider text-blue-400">Entrepreneurship</div>
                            <h3 class="font-bold text-white text-sm">Incorporate Business</h3>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
                </button>
            `;
        }
        if ((user.politicalCareer?.retiredHeadOfState || (user.politicalCareer?.highestTierReached || 0) >= 3) && user.careerTrack !== 'politician') {
            const isHeadAlumni = Boolean(user.politicalCareer?.retiredHeadOfState);
            opportunityCards += `
                <button type="button" data-action="openPoliticianHub" class="w-full text-left bg-amber-950/25 p-3.5 rounded-xl border border-amber-500/40 hover:border-amber-400 transition flex items-center justify-between">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                            <i class="fas ${isHeadAlumni ? 'fa-microphone' : 'fa-book'}"></i>
                        </div>
                        <div>
                            <div class="text-[10px] uppercase font-extrabold tracking-wider text-amber-400">${isHeadAlumni ? 'Statesperson Emeritus' : 'Political Alumni'}</div>
                            <h3 class="font-bold text-white text-sm">${isHeadAlumni ? 'Former Head of State Hub & Tours' : 'Former Official Hub & Memoirs'}</h3>
                        </div>
                    </div>
                    <i class="fas fa-chevron-right text-amber-400 text-xs"></i>
                </button>
            `;
        }
    }

    const lockedDisclosureHtml = lockedItems.length > 0 ? `
        <details class="bg-slate-900/50 border border-slate-700/60 rounded-xl p-3">
            <summary class="cursor-pointer select-none text-xs font-bold text-slate-400 hover:text-slate-200 flex items-center justify-between">
                <span><i class="fas fa-lock mr-1.5 text-slate-500"></i>Upcoming Milestones (${lockedItems.length})</span>
                <span class="text-[10px] uppercase tracking-wider">Ages 5–18</span>
            </summary>
            <div class="mt-2.5 space-y-1.5">
                ${lockedItems.map(item => `
                    <div class="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-slate-800/70 text-slate-400">
                        <span class="flex items-center gap-2"><i class="fas ${item.icon} w-4 text-center text-slate-500"></i>${item.label}</span>
                        <span class="text-[10px] font-bold text-amber-400">${item.unlock}</span>
                    </div>
                `).join('')}
            </div>
        </details>
    ` : '';

    // Special Careers (deduplicate active track)
    const availableSpecials = SPECIAL_CAREER_TRACKS.filter(t => user.careerTrack !== t.key);
    const specialCardsHtml = availableSpecials.map(t => {
        const isUnownedPremium = t.premiumPack && !hasPurchasedPack(t.premiumPack);
        const level0 = t.levels[0];
        const actionAttrs = isUnownedPremium
            ? `data-action="previewPackDetails" data-args="&apos;${t.premiumPack}&apos;"`
            : `data-action="joinSpecialCareer" data-args="&apos;${t.key}&apos;"`;
        const trailingIcon = isUnownedPremium
            ? `<i class="fas fa-lock text-amber-400 text-sm"></i>`
            : `<i class="fas fa-chevron-right text-slate-500 text-xs"></i>`;
        const subtitle = isUnownedPremium
            ? 'Unlock in Store'
            : t.key === 'pro_athlete'
                ? 'Draft Combine & Tryouts ($650K–$58M/yr)'
                : t.key === 'politician' && GameLogic.getLocalizedOfficeTitle
                    ? `${GameLogic.getLocalizedOfficeTitle('school_board', user.country)} → ${GameLogic.getLocalizedOfficeTitle('head_of_state', user.country)}`
                    : `${level0.title} · ${Utils.formatMoney(GameLogic.calculateScaledSalary(level0.salary, user.city))}/yr`;

        return `
            <button type="button" ${actionAttrs} class="w-full text-left p-3.5 rounded-xl border border-slate-700 bg-slate-800 hover:border-blue-500/50 transition flex items-center justify-between gap-2">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-slate-700 flex items-center justify-center text-slate-300 shrink-0">
                        <i class="fas ${t.icon} text-base"></i>
                    </div>
                    <div class="min-w-0">
                        <h3 class="font-bold text-white text-sm truncate">${t.label}</h3>
                        <div class="text-xs ${isUnownedPremium ? 'text-amber-400' : 'text-slate-400'} truncate">${Utils.escapeHtml(subtitle)}</div>
                    </div>
                </div>
                ${trailingIcon}
            </button>
        `;
    }).join('');

    UI.updateBottomNav('work');
    const backBtnHtml = !UI.isBottomNavEnabled() ? `
        <button type="button" data-action="renderLifeDashboard" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
            <i class="fas fa-arrow-left"></i> Back
        </button>
    ` : '<div></div>';

    const instantHeaderPill = hasInstantDiplomaPerk() ? `
        <button type="button" data-action="renderInstantDiplomaHub" class="text-[11px] font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 px-2.5 py-1 rounded-full transition flex items-center gap-1.5">
            <i class="fas fa-graduation-cap"></i> Instant Diplomas
        </button>
    ` : '';

    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            ${(!UI.isBottomNavEnabled() || instantHeaderPill) ? `
                <div class="mb-2.5 flex items-center justify-between gap-2">
                    ${backBtnHtml}
                    ${instantHeaderPill}
                </div>
            ` : ''}

            <div class="mb-3 px-1">
                <h2 class="text-xl font-extrabold text-white">Work &amp; Education</h2>
                <p class="text-xs text-slate-400 mt-0.5">${Utils.escapeHtml(currentStatusText)} • ${Utils.escapeHtml(user.city)}</p>
            </div>
            
            <div class="flex-1 overflow-y-auto pb-6 space-y-4">
                ${activeCards ? `
                    <div class="space-y-2">
                        <div class="text-[11px] font-extrabold uppercase tracking-wider text-blue-400 px-1">Active Commitments</div>
                        ${activeCards}
                    </div>
                ` : ''}

                ${(opportunityCards || lockedDisclosureHtml) ? `
                    <div class="space-y-2">
                        <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-1">Opportunities</div>
                        ${opportunityCards}
                        ${lockedDisclosureHtml}
                    </div>
                ` : ''}

                ${specialCardsHtml ? `
                    <div class="space-y-2">
                        <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 px-1 flex items-center gap-1.5">
                            <i class="fas fa-star"></i> Special Careers
                        </div>
                        <div class="grid grid-cols-1 gap-2">
                            ${specialCardsHtml}
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

