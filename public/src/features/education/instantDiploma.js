import { state, hasPurchasedPack } from '../../core/state.js';
import { addLog, refreshClassmates } from '../player/mainScreen.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { MAJORS } from '../../core/constants.js';
import { GRAD_SCHOOLS } from '../career/occupationScreen.js';
import { checkPeriodicAchievements } from '../../core/achievementManager.js';

function endSchoolActivities(user) {
    if (user.schoolActivities) {
        user.schoolActivities.active = {};
        user.schoolActivities.scholarships = [];
        delete user.schoolActivities.stage;
    }
}

/**
 * Checks if the user owns the Instant Diplomas store perk.
 */
export function hasInstantDiplomaPerk() {
    return hasPurchasedPack('instant_diplomas');
}

/**
 * Grants High School Diploma instantly.
 */
export function grantInstantHighSchool() {
    const user = state.gameState?.user;
    if (!user) return;

    if (!hasInstantDiplomaPerk()) {
        UI.showModal("Locked Perk", "You must purchase Instant Diplomas from The Spot store to use this fast-track feature.");
        return;
    }

    endSchoolActivities(user);
    user.highSchoolRetained = false;
    user.highSchoolGraduated = true;
    user.universityEnrolled = false;
    user.gradSchoolEnrolled = false;
    user.isStudent = false;

    // Clear classmate ties
    if (Array.isArray(user.relationships)) {
        user.relationships.forEach(r => { if (r.isCurrentClassmate) r.isCurrentClassmate = false; });
        user.relationships = user.relationships.filter(r => r.category !== 'classmate');
    }

    addLog("Granted Instant High School Diploma! You are now fully eligible for University and full-time careers.", 'good');
    if (typeof saveGame === "function") saveGame();
    if (typeof UI.refreshDesktopPanels === "function") UI.refreshDesktopPanels();

    if (document.getElementById('instant-diploma-hub')) {
        UI.replaceModalContent("Instant Diploma Hub", buildInstantDiplomaHubHtml(user, "High School Diploma claimed!"), { showCloseBtn: true });
    } else {
        UI.showModal("High School Diploma Claimed", "Congratulations! You have been awarded your High School Diploma instantly with no academic requirements.");
    }
}

/**
 * Grants a Bachelor's Degree in the selected major instantly.
 */
export function grantInstantUniversityDegree(major) {
    const user = state.gameState?.user;
    if (!user) return;

    if (!hasInstantDiplomaPerk()) {
        UI.showModal("Locked Perk", "You must purchase Instant Diplomas from The Spot store to use this fast-track feature.");
        return;
    }

    const chosenMajor = major || (user.major ? user.major : (MAJORS[0] || "Computer Science"));

    endSchoolActivities(user);
    user.highSchoolRetained = false;
    user.highSchoolGraduated = true;
    user.universityEnrolled = false;
    user.universityGraduated = true;
    user.gradSchoolEnrolled = false;
    user.major = chosenMajor;
    user.universitySchoolYear = 4;
    user.schoolPerformance = 100;
    user.isStudent = false;

    if (Array.isArray(user.relationships)) {
        user.relationships.forEach(r => { if (r.isCurrentClassmate) r.isCurrentClassmate = false; });
        user.relationships = user.relationships.filter(r => r.category !== 'classmate');
    }

    checkPeriodicAchievements(user);
    addLog(`Granted Instant Bachelor's Degree in ${chosenMajor}! Zero tuition debt incurred.`, 'good');
    if (typeof saveGame === "function") saveGame();
    if (typeof UI.refreshDesktopPanels === "function") UI.refreshDesktopPanels();

    if (document.getElementById('instant-diploma-hub')) {
        UI.replaceModalContent("Instant Diploma Hub", buildInstantDiplomaHubHtml(user, `Bachelor's Degree in ${Utils.escapeHtml(chosenMajor)} granted!`), { showCloseBtn: true });
    } else {
        UI.showModal(
            "University Degree Earned!",
            `You have been awarded an instant Bachelor's Degree in <strong>${Utils.escapeHtml(chosenMajor)}</strong>! All career prerequisites for this degree are now unlocked.`
        );
    }
}

/**
 * Grants a Graduate Degree (Law, Med, Business, Psychiatry) instantly.
 */
export function grantInstantGradDegree(schoolType) {
    const user = state.gameState?.user;
    if (!user) return;

    if (!hasInstantDiplomaPerk()) {
        UI.showModal("Locked Perk", "You must purchase Instant Diplomas from The Spot store to use this fast-track feature.");
        return;
    }

    endSchoolActivities(user);
    user.highSchoolRetained = false;
    user.highSchoolGraduated = true;
    user.universityEnrolled = false;
    user.universityGraduated = true;
    user.gradSchoolEnrolled = false;
    user.gradSchoolDegree = schoolType;
    user.gradSchoolType = schoolType;
    if (!Array.isArray(user.gradSchoolDegrees)) user.gradSchoolDegrees = [];
    if (!user.gradSchoolDegrees.includes(schoolType)) user.gradSchoolDegrees.push(schoolType);
    user.gradSchoolYear = 4;
    user.schoolPerformance = 100;
    user.isStudent = false;

    if (Array.isArray(user.relationships)) {
        user.relationships.forEach(r => { if (r.isCurrentClassmate) r.isCurrentClassmate = false; });
        user.relationships = user.relationships.filter(r => r.category !== 'classmate');
    }

    checkPeriodicAchievements(user);
    addLog(`Granted Instant Graduate Degree from ${schoolType}! You are fully qualified for elite career tracks.`, 'good');
    if (typeof saveGame === "function") saveGame();
    if (typeof UI.refreshDesktopPanels === "function") UI.refreshDesktopPanels();

    if (document.getElementById('instant-diploma-hub')) {
        UI.replaceModalContent("Instant Diploma Hub", buildInstantDiplomaHubHtml(user, `${Utils.escapeHtml(schoolType)} degree granted!`), { showCloseBtn: true });
    } else {
        UI.showModal(
            "Graduate Degree Earned!",
            `You have been awarded an instant diploma from <strong>${Utils.escapeHtml(schoolType)}</strong>! Zero tuition debt incurred.`
        );
    }
}

function buildInstantDiplomaHubHtml(user, feedbackMessage = '') {
    const hasHighSchool = Boolean(user.highSchoolGraduated || (user.universityGraduated && !user.highSchoolRetained));
    const universityStatus = user.universityGraduated ? `Bachelor's in ${Utils.escapeHtml(user.major)}` : 'Not Earned';
    const gradStatus = user.gradSchoolDegree ? `${Utils.escapeHtml(user.gradSchoolDegree)}` : 'Not Earned';
    const earnedGradSet = new Set([
        ...(Array.isArray(user.gradSchoolDegrees) ? user.gradSchoolDegrees : []),
        ...(user.gradSchoolDegree ? [user.gradSchoolDegree] : [])
    ]);

    const feedbackHtml = feedbackMessage ? `
        <div class="text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-xl px-3 py-2 flex items-center gap-2 text-left">
            <i class="fas fa-check-circle text-emerald-400 shrink-0"></i>
            <span>${feedbackMessage}</span>
        </div>
    ` : '';

    return `
        <div id="instant-diploma-hub" class="space-y-3 text-left">
            ${feedbackHtml}

            <!-- 1. High School Section -->
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <div class="flex items-center justify-between mb-1.5">
                    <div class="flex items-center gap-2">
                        <i class="fas fa-school text-green-400 text-sm"></i>
                        <span class="font-bold text-white text-sm">High School Diploma</span>
                    </div>
                    <span class="text-xs font-bold ${hasHighSchool ? 'text-emerald-400' : 'text-slate-400'}">
                        ${hasHighSchool ? '<i class="fas fa-check mr-1"></i>Completed' : 'Pending'}
                    </span>
                </div>
                ${!hasHighSchool ? `
                    <button type="button" data-action="grantInstantHighSchool" class="w-full mt-1 bg-green-600 hover:bg-green-500 text-white font-bold py-2 rounded-lg text-xs transition">
                        Claim High School Diploma
                    </button>
                ` : ''}
            </div>

            <!-- 2. University Bachelor's Section -->
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                        <i class="fas fa-university text-blue-400 text-sm"></i>
                        <span class="font-bold text-white text-sm">University Degree</span>
                    </div>
                    <span class="text-xs font-bold ${user.universityGraduated ? 'text-blue-400' : 'text-slate-400'}">
                        ${universityStatus}
                    </span>
                </div>
                <div class="mb-2">
                    <select id="instant-major-select" class="custom-select w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-xs text-white outline-none">
                        ${MAJORS.map(m => `<option value="${m}" ${m === user.major ? 'selected' : ''}>${m}</option>`).join('')}
                    </select>
                </div>
                <button type="button" data-action="claimInstantUniversityMajor" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-lg text-xs transition">
                    ${user.universityGraduated ? 'Change Bachelor\'s Major' : 'Grant Bachelor\'s Degree'}
                </button>
            </div>

            <!-- 3. Graduate School Section -->
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                        <i class="fas fa-user-graduate text-purple-400 text-sm"></i>
                        <span class="font-bold text-white text-sm">Graduate Degrees</span>
                    </div>
                    <span class="text-xs font-bold ${user.gradSchoolDegree ? 'text-purple-400' : 'text-slate-400'}">
                        ${gradStatus}
                    </span>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    ${GRAD_SCHOOLS.map(school => {
                        const isEarned = earnedGradSet.has(school.name);
                        return `
                            <button type="button" data-action="grantInstantGradDegree" data-args="'${school.name}'" class="${isEarned ? 'bg-purple-950/50 border-emerald-500/50' : 'bg-slate-800 hover:bg-purple-900/40 border-slate-700 hover:border-purple-500'} border text-white text-xs font-semibold py-2 px-2 rounded-lg transition flex items-center gap-1.5 justify-between">
                                <span class="flex items-center gap-1.5 min-w-0">
                                    <i class="fas ${school.icon} text-purple-400 text-xs shrink-0"></i>
                                    <span class="truncate">${school.name}</span>
                                </span>
                                ${isEarned ? '<i class="fas fa-check-circle text-emerald-400 text-xs shrink-0"></i>' : ''}
                            </button>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>
    `;
}

/**
 * Opens the Instant Diploma Perk Hub modal allowing degree management.
 */
export function renderInstantDiplomaHub() {
    const user = state.gameState?.user;
    if (!user) return;

    if (!hasInstantDiplomaPerk()) {
        UI.showModal("Store Perk Required", "Unlock Instant Diplomas in The Spot store to access instant academic fast-tracking.");
        return;
    }

    UI.showCustomModal({
        title: "Instant Diploma Hub",
        content: buildInstantDiplomaHubHtml(user),
        confirmText: null,
        cancelText: null,
        showCloseBtn: true
    });
}

/**
 * Handler for claiming university major from the hub dropdown
 */
export function claimInstantUniversityMajor() {
    const select = document.getElementById('instant-major-select');
    const major = select ? select.value : "Computer Science";
    grantInstantUniversityDegree(major);
}
