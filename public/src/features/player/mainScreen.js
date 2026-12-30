import { occupationLogType } from './ageUpLifeHandlers.js';
import { isSpouseRel } from '../../core/logic/familyEligibility.js';
import { queueDiscovery } from '../../core/logic/infidelityLogic.js';
import { checkNavigationLock } from '../../core/navigationLocks.js';
import { navigationIcon } from '../../ui/navigationIcons.js';
import { checkClubMembership, finishStaffYear } from '../../core/clubMembership.js';
import { closeSocialYear, socialSummary } from '../../core/logic/socialMediaLogic.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state, hasPurchasedPack, addLog } from '../../core/state.js';
export { addLog };
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { saveGame } from '../../core/main.js';
import { AvatarLogic } from '../../core/avatarLogic.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { captureAnnualSnapshot } from '../../core/timeMachine.js';
import { EulogyGenerator } from '../../core/eulogyGenerator.js';
import { loadModuleWithRecovery, preloadForContext } from '../../core/moduleLoader.js';
import { collectEligibleCareer } from '../../core/careerCollection.js';
import { checkPeriodicAchievements, getUnlockedAchievements } from '../../core/achievementManager.js';
import { EventManager } from '../../core/eventManager.js';
import { SoundManager } from '../../core/soundManager.js';
import {
    handleHealth,
    handleSmarts,
    handleLooks,
    handleStudentLoans,
    handleMortgagePayments,
    settleAnnualFinances,
    refreshClassmates,
    handleEducation,
    handleMarket,
    handleLifeEvents,
    handleRelationships,
    handlePregnancy,
    handleAppearanceAging
} from './ageUpHandlers.js';
import {
    capturePreAgeSnapshot,
    attachYearSummary,
    renderLifeLogSection,
    isCompactLogEnabled,
    renderOnboardingTipHtml,
    resetLifeLogView,
    setLifeLogFilter,
    setLifeLogSearch,
    expandEarlierLifeLogs
} from './lifeLogRenderer.js';
export {
    refreshClassmates,
    resetLifeLogView,
    setLifeLogFilter,
    setLifeLogSearch,
    expandEarlierLifeLogs
};
const get = id => document.getElementById(id);

function resetAnnualActions(user, prisonYear) {
    for (const key of [
        'schoolActions', 'skillActionsThisYear', 'instrumentPracticesThisYear', 'instrumentLessonsThisYear',
        'clubRetreats', 'gymVisitsThisYear', 'athleteSeasonActionsThisYear', 'athleteMatchesThisYear',
        'athleteGamesThisYear', 'mafiaCrimesThisYear', 'lotteryTicketsBoughtThisYear', 'socialOutingsCountThisYear'
    ]) {
        if (key in user) user[key] = 0;
    }
    for (const key of [
        'careerActionTaken', 'raiseRequestedThisYear', 'scholarshipTried', 'parentsTried',
        'athleteEndorsementThisYear', 'hasSpentTimeWithAll', 'hasMetSomeoneThisYear'
    ]) {
        if (key in user) user[key] = false;
    }
    // These systems normally expire their own actions, but skip simulation in prison.
    if (!prisonYear) return;
    user.hadUnfaithfulHookupThisYear = false;
    for (const rel of user.relationships || []) {
        if (rel) rel.interactedThisYear = false;
    }
    for (const asset of user.assets || []) {
        if (asset?.category === 'property') GameLogic.resetPropertyYear(asset);
    }
    if (user.politicalCareer) {
        user.politicalCareer.actionsThisYear = 0;
        user.politicalCareer.speakingToursThisYear = 0;
        user.politicalCareer.postOfficeGigsThisYear = 0;
    }
}

function finishYear(currentState, preSnap, prisonYear) {
    const user = currentState.user;
    checkClubMembership(currentState, { birthday: true });
    const currentAgeLog = currentState.lifeLog.find(l => l.age === user.age);
    if (!currentAgeLog || currentAgeLog.events.length === 0) {
        addLog("You didn't do much all year.", 'neutral');
    }
    attachYearSummary(currentState, user.age, preSnap, user);
    resetAnnualActions(user, prisonYear);
    checkPeriodicAchievements(user);
    captureAnnualSnapshot(currentState);
    // saveGame writes the local slot synchronously, before loading any follow-up UI.
    saveGame(true);
}

let _isAgingUp = false;

function setAgeUpButtonsDisabled(disabled) {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('[data-action="ageUp"]').forEach(btn => {
        btn.disabled = disabled;
    });
}

function getLethalHealthCause(user) {
    const activeDiseases = Array.isArray(user?.diseases) ? user.diseases : [];
    const severe = activeDiseases.find(d => d?.name);
    return severe ? `complications from ${severe.name}.` : 'health failure.';
}

export async function ageUp() {
    if (_isAgingUp) return;
    const currentState = state.gameState;
    const user = currentState?.user;
    if (!user || GameLogic.hasDeathRecord(user) || !checkNavigationLock(currentState, 'ageUp').allowed) return;
    _isAgingUp = true;
    setAgeUpButtonsDisabled(true);
    try {
        // The release birthday still closes a prison year. Load any required
        // business code before changing age, rolling mortality or moving money.
        const prisonYear = Boolean(user.inPrison);
        let businessModule = null;
        if (!prisonYear && user.hasBusiness) {
            businessModule = await loadModuleWithRecovery('businessDashboard');
            if (typeof businessModule?.autoProcessBusinessQuarter !== 'function') return;
            if (state.gameState !== currentState || currentState.user !== user ||
                user.inPrison || GameLogic.hasDeathRecord(user) || !checkNavigationLock(currentState, 'ageUp').allowed) return;
        }
        const currentHealth = user.health ?? user.stats?.health ?? 100;
        const deathCheck = GameLogic.checkMortality(user.age, currentHealth, user.diseases);
        if (deathCheck.isDead) {
            handleDeath(user, deathCheck.cause);
            return;
        }
        const preSnap = capturePreAgeSnapshot(user);
        user.lastAnnualTaxPaid = 0;
        user.age++;
        SoundManager.play('ageUp');
        if (prisonYear) {
            const { incomeTax } = GameLogic.calculateAnnualTaxBreakdown(user);
            if (incomeTax > 0) {
                user.money -= incomeTax;
                user.lastAnnualTaxPaid = incomeTax;
                addLog(`Paid ${Utils.formatMoney(incomeTax)} in tax on social media income earned before prison.`, 'neutral');
            }
            delete user._ceoWagesPaidThisYear;
            delete user._taxableSalaryEarnedThisYear;
            closeSocialYear(user);
            const decay = typeof GameLogic.calculateHealthDecay === 'function' ? GameLogic.calculateHealthDecay(user.age) : 0;
            if (decay > 0) GameLogic.adjustStat(user, 'health', -decay);
            if (typeof GameLogic.processAnnualDiseases === 'function') {
                const diseaseRes = GameLogic.processAnnualDiseases(user);
                if (Array.isArray(diseaseRes?.events)) diseaseRes.events.forEach(ev => { if (ev?.msg) addLog(ev.msg, ev.type || 'bad'); });
            }
            if ((user.health ?? user.stats?.health ?? 100) <= 0) {
                handleDeath(user, getLethalHealthCause(user));
                return;
            }
            handleAppearanceAging(user);
            const prisonRes = GameLogic.processPrisonAgeUp(user);
            if (prisonRes.events && prisonRes.events.length > 0) {
                prisonRes.events.forEach(eMsg => addLog(eMsg, 'neutral'));
            }
            if ((user.health ?? user.stats?.health ?? 100) <= 0) {
                handleDeath(user, getLethalHealthCause(user));
                return;
            }
            handlePregnancy(user);
            if (user.age >= 14 && typeof GameLogic.processInvestmentsAgeUp === 'function') {
                GameLogic.processInvestmentsAgeUp(user, { prisonYear: true });
            }
            handleStudentLoans(user);
            handleMortgagePayments(user);
            GameLogic.processAutoLoanPayments(user);
            addLog(prisonRes.message, prisonRes.released ? 'good' : 'neutral');
            finishYear(currentState, preSnap, prisonYear);
            if (prisonRes.released) {
                UI.showModal("Released from Prison", prisonRes.message);
                renderLifeDashboard();
            } else {
                await loadModuleWithRecovery('prison', m => {
                    if (state.gameState !== currentState || currentState.user !== user) return;
                    if (prisonRes.newCellmate) m.renderNewCellmateModal(prisonRes.newCellmate);
                    else m.renderPrisonDashboard();
                });
            }
            return;
        }
        handleHealth(user);
        if ((user.health ?? user.stats?.health ?? 100) <= 0) {
            handleDeath(user, getLethalHealthCause(user));
            return;
        }
        handleSmarts(user);
        handleLooks(user);
        settleAnnualFinances(user, businessModule);
        if ((user.health ?? user.stats?.health ?? 100) <= 0) {
            handleDeath(user, getLethalHealthCause(user));
            return;
        }
        handleEducation(user);
        handleMarket(user);
        handleLifeEvents(user);
        handleRelationships(user);
        finishStaffYear(currentState);
        handlePregnancy(user);
        handleAppearanceAging(user);
        const discovery = GameLogic.checkAgeUpInfidelityDiscovery(user);
        EventManager.evaluateAgeUpEvents(user, currentState, { infidelityDiscovered: Boolean(discovery) });
        const pendingMajorNpcIds = new Set(
            (currentState.pendingEvents || [])
                .filter(p => p.eventId === 'child_major_approval' && p.npcId != null)
                .map(p => String(p.npcId))
        );
        (user.relationships || []).forEach(rel => {
            if (rel && !GameLogic.hasDeathRecord(rel) && rel.age === 18 && rel.occupation === 'High School Graduate' && !pendingMajorNpcIds.has(String(rel.id))) {
                const msg = GameLogic.progressNPCOccupation(rel, user.age, user.city || null);
                if (msg) addLog(msg, occupationLogType(rel));
            }
        });
        if (discovery) queueDiscovery(currentState, discovery);
        finishYear(currentState, preSnap, prisonYear);
        await renderLifeDashboard(currentState);
    } finally {
        _isAgingUp = false;
        setAgeUpButtonsDisabled(false);
    }
}

export function triggerPlayerDeath(user, cause) {
    handleDeath(user, cause);
}

function handleDeath(user, cause) {
    SoundManager.play('death');
    user.lifeStatus = "Deceased";
    user.isDead = true;
    user.isAlive = false;
    user.deathCause = cause;
    user.deathAge = user.age;
    addLog(`You died at age ${user.age} from ${cause}`, 'bad');
    saveGame(true);
    renderDeathScreen(user, cause);
}
// Bind each button to the exact NPC even in legacy saves without unique IDs.
// A delayed click cannot select a different child after a slot or list change.
const heirKeys = new WeakMap();
let nextHeirKey = 0;

export function renderDeathScreen(user, cause) {
    if (!user || user !== state.gameState?.user) return;
    const { totalEstate, spouseShare, childShares, children, spouse, isInsolvent } =
        GameLogic.calculateEstateDistribution(user);
    const moneyColorClass = isInsolvent ? 'text-red-500' : 'text-green-400';
    let estateMessage;
    if (isInsolvent) {
        estateMessage = 'Your debts exceeded your assets. Your family inherits no debt.';
    } else if (totalEstate === 0) {
        estateMessage = 'There was no money left to distribute.';
    } else if (!spouse && !children.length) {
        estateMessage = 'Having no heirs, your estate was surrendered to the government.';
    } else {
        const shares = [];
        if (spouse) shares.push(`${Utils.formatMoney(spouseShare)} to your spouse, ${Utils.escapeHtml(spouse.name)}`);
        if (children.length) {
            const recipient = children.length === 1 ? 'your child' : `your ${children.length} children`;
            shares.push(`${Utils.formatMoney(totalEstate - spouseShare)} to ${recipient}`);
        }
        estateMessage = `Your estate went ${shares.join(' and ')}.`;
    }

    const childrenOptionsHtml = children.map((child, index) => {
        const key = `heir-${++nextHeirKey}`;
        heirKeys.set(child, key);
        return `
            <button data-action="continueAsChild" data-args="${key}" class="w-full btn-nav text-white font-bold py-3 rounded-xl mb-2 shadow hover:bg-slate-700 transition">
                Play as ${Utils.escapeHtml(child.name)} (Age ${Number(child.age) || 0})
                <span class="block text-sm text-green-400">Inheritance ${Utils.formatMoney(childShares[index])}</span>
            </button>
        `;
    }).join('');

    // 4. Generate the Eulogy procedurally (instant & zero API cost)
    const eulogy = EulogyGenerator.generate(user, state.gameState?.lifeLog, cause);
    state.gameState.currentEulogy = eulogy;

    // 5. Render Terminal Screen with Instant Eulogy
    const deathHTML = `
        <div class="fade-in max-w-md mx-auto min-h-full py-8 flex flex-col justify-center items-center text-center px-4">
            <i class="fas fa-skull text-6xl text-slate-500 mb-6"></i>
            <h1 class="text-4xl font-bold text-red-500 mb-2">You Died</h1>
            <p class="text-slate-300 text-lg mb-6">Age ${user.age} • Cause: ${Utils.escapeHtml(cause)}</p>
            
            <div id="eulogy-container" class="bg-slate-800 p-6 rounded-xl border border-slate-700 w-full mb-6 shadow-2xl">
                <h3 class="text-sm font-bold text-slate-400 mb-2 uppercase tracking-wider text-left">Life Summary</h3>
                <div class="relative w-full">
                    <p id="eulogy-text" class="text-slate-300 italic text-sm text-left leading-relaxed">"${Utils.escapeHtml(eulogy)}"</p>
                </div>
            </div>
            
            <div class="bg-slate-800 p-6 rounded-xl border border-slate-700 w-full mb-6 shadow-2xl">
                <h3 class="text-xl font-bold text-slate-400 mb-2 uppercase tracking-wider text-sm">Final Estate Value</h3>
                <p class="${moneyColorClass} text-3xl font-bold mb-4">${Utils ? Utils.formatMoney(totalEstate) : '$' + totalEstate.toLocaleString()}</p>
                <p class="text-slate-300 text-sm mb-4">${estateMessage}</p>
            </div>
            <div class="w-full space-y-3">
                ${childrenOptionsHtml}
                <button data-action="openTimeMachineModal" class="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center justify-center gap-2 border border-cyan-400/30">
                    <i class="fas fa-hourglass-half text-amber-300"></i> Time Machine: Undo Death
                </button>
                <button data-action="openSaveSlotManager" class="w-full btn-nav text-white font-bold py-3 rounded-xl">
                    Load Another Life
                </button>
                <button data-action="resetGame" class="w-full btn-primary text-white font-bold py-4 rounded-xl text-lg mt-4 shadow-lg">
                    Start New Life
                </button>
            </div>
        </div>
    `;
    
    UI.resetHeader();
    UI.hideBottomNav();
    UI.renderScreen(deathHTML);
}

export function showFullEulogy() {
    if (state.gameState.currentEulogy) {
        UI.showModal("Life Summary", `<p class="text-slate-300 italic text-sm leading-relaxed">"${Utils.escapeHtml(state.gameState.currentEulogy)}"</p>`);
    }
}
export const continueAsChild = (choice) => {
    const parentState = state.gameState?.user;
    if (!parentState || !GameLogic.hasDeathRecord(parentState)) return;
    const estate = GameLogic.calculateEstateDistribution(parentState);
    const { children, childShares, totalEstate: parentTotalEstate } = estate;
    // Older callers pass the index. Never take a payout amount from the UI.
    if (!Number.isInteger(choice) && typeof choice !== 'string') return;
    const index = Number.isInteger(choice) ? choice : children.findIndex(child => heirKeys.get(child) === choice);
    const selectedChild = children[index];
    if (!selectedChild) return;

    const safeInheritedMoney = childShares[index];
    const inheritedRelationships = GameLogic.inheritFamilyRelationships(parentState.relationships, selectedChild, estate);

    // Create ancestor entry for graveyard
    const existingPastLives = parentState.pastLives?.length ? parentState.pastLives : state.gameState.pastLives || [];
    const parentGen = Number(parentState.generation) || existingPastLives.length + 1;
    const ancestor = {
        id: `ancestor_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        name: parentState.username || parentState.name || 'Ancestor',
        gender: parentState.gender || 'male',
        ageAtDeath: parentState.age || 0,
        causeOfDeath: parentState.deathCause || 'Natural Causes',
        occupation: parentState.jobTitle
            || (parentState.hasBusiness && parentState.companyName ? `Founder of ${parentState.companyName}` : null)
            || (parentState.retiredFromJobTitle ? `${parentState.retiredFromJobTitle} (Retired)` : null)
            || (parentState.isRetired && (parentState.peakJobTitle || parentState.lastJobTitle) ? `${parentState.peakJobTitle || parentState.lastJobTitle} (Retired)` : null)
            || parentState.peakJobTitle
            || parentState.lastJobTitle
            || (socialSummary(parentState).lifetime > 0 ? 'Social Media Creator' : null)
            || (parentState.isRetired ? 'Retired' : 'Unemployed'),
        finalNetWorth: parentTotalEstate,
        inheritedMoney: safeInheritedMoney,
        appearance: parentState.appearance || null,
        eulogy: state.gameState.currentEulogy || null,
        generation: parentGen,
        city: parentState.city || null,
        country: parentState.country || null
    };

    const updatedPastLives = [ancestor, ...existingPastLives];
    const newGeneration = parentGen + 1;

    const childStats = GameLogic.generateRandomStats ? GameLogic.generateRandomStats() : {
        health: 100,
        happiness: 100,
        smarts: Math.floor(Math.random() * 56) + 40,
        looks: Math.floor(Math.random() * 56) + 40
    };
    if (parentState.smarts) childStats.smarts = Math.min(100, Math.max(10, Math.floor(parentState.smarts * 0.7 + Math.random() * 30)));
    if (parentState.looks) childStats.looks = Math.min(100, Math.max(10, Math.floor(parentState.looks * 0.7 + Math.random() * 30)));

    const inheritedSpouse = inheritedRelationships.find(r => r.category === 'spouse');
    const inheritedMarriedAtAge = inheritedSpouse && typeof selectedChild.marriedAtAge === 'number'
        ? selectedChild.marriedAtAge
        : (typeof inheritedSpouse?.marriedAtAge === 'number' ? inheritedSpouse.marriedAtAge : undefined);

    // 1. Deep wipe and reconstruct user state
    const inheritedCountry = parentState.country || 'United States';
    const newUserState = {
        username: selectedChild.name || 'Child',
        gender: selectedChild.gender || (selectedChild.type === 'Son' ? 'male' : 'female'),
        country: inheritedCountry,
        city: parentState.city, // Inherits physical location
        age: Number(selectedChild.age) || 0,
        money: safeInheritedMoney,
        health: selectedChild.health ?? selectedChild.stats?.health ?? 100,
        happiness: 100,
        smarts: childStats.smarts,
        looks: childStats.looks,
        generation: newGeneration,
        pastLives: updatedPastLives,
        purchases: parentState.purchases || [],
        diet: 'junk',
        hasBetterDiet: false,
        junkFoodStreak: 0,
        everChangedFromJunkDiet: false,
        relocationsCount: 0,
        visitedCountries: [inheritedCountry],
        ...(typeof inheritedMarriedAtAge === 'number' ? { marriedAtAge: inheritedMarriedAtAge } : {}),
        
        // Preserve heir's education, major, career, and retirement status from NPC state
        ...(typeof GameLogic.mapNpcOccupationAndEducationToUser === 'function'
            ? GameLogic.mapNpcOccupationAndEducationToUser(selectedChild)
            : {
                isStudent: selectedChild.age >= 5 && selectedChild.age <= 18,
                universityEnrolled: false,
                universitySchoolYear: 0,
                universityGraduated: false,
                major: '',
                jobTitle: '',
                jobSalary: 0,
                jobPerformance: 50
            }),
        hasBusiness: false,
        corporateDebt: { principal: 0, interestRate: 0.08, monthlyPayment: 0 },
        studentLoans: 0,
        monthlyLivingExpense: 0,
        monthlyOutflow: 0,
        hasSeenExpenseMsg: false,
        skills: {},
        lifeEventFlags: {},
        assets: [],
        socialMedia: { accounts: {} },
        diseases: [],
        isSick: false,
        hasFlu: false,
        relationships: inheritedRelationships,
        appearance: AvatarLogic.ensureAppearance(selectedChild),
        avatarVersion: selectedChild.avatarVersion || 0,
        isDead: false,
        isAlive: true
    };

    // Calculate initial life status and monthly cashflow snapshot
    newUserState.careerStreakYears = 0;
    newUserState.lifeStatus = GameLogic.checkLifeStatus(newUserState);
    if (typeof GameLogic.calculateUserMonthlyIncome === 'function') {
        newUserState.monthlyIncome = GameLogic.calculateUserMonthlyIncome(newUserState);
    }
    if (typeof GameLogic.calculateUserMonthlyOutflow === 'function') {
        newUserState.monthlyOutflow = GameLogic.calculateUserMonthlyOutflow(newUserState);
    }

    const inheritanceLogMsg = safeInheritedMoney > 0
        ? `Inherited ${Utils.formatMoney(safeInheritedMoney)} from the estate.`
        : `Started your new life with a clean financial slate ($0 debt).`;
    const inheritanceLogColor = safeInheritedMoney > 0 ? "text-green-400" : "text-slate-300";
    const initialLogEvents = [
        { msg: `You took over the life of ${newUserState.username} following your parent's death.`, color: "text-blue-400 font-bold" },
        { msg: inheritanceLogMsg, color: inheritanceLogColor }
    ];
    if (newUserState.jobTitle) {
        const eduNote = newUserState.universityGraduated && newUserState.major ? ` (Degree in ${newUserState.major})` : '';
        initialLogEvents.push({
            msg: `Currently working as a ${newUserState.jobTitle} earning ${Utils.formatMoney(newUserState.jobSalary)}/yr${eduNote}.`,
            color: "text-slate-300"
        });
    } else if (newUserState.universityEnrolled) {
        initialLogEvents.push({ msg: `Currently enrolled in University studying ${newUserState.major || 'General Studies'}.`, color: "text-slate-300" });
    } else if (newUserState.isRetired) {
        initialLogEvents.push({ msg: `Currently retired with a ${Utils.formatMoney(newUserState.retirementPension)}/yr pension.`, color: "text-slate-300" });
    }
    // Start a fresh timeline in the same slot. No parent assets or prompts
    // should remain on the root state or in the child's first snapshot.
    state.gameState = {
        _slotId: state.gameState._slotId,
        user: newUserState,
        assets: newUserState.assets,
        pastLives: updatedPastLives,
        lifeLog: [{ age: newUserState.age, events: initialLogEvents }],
        achievements: state.userAuthId ? getUnlockedAchievements() : {},
        snapshots: [], pendingEvents: [], completedEventsHistory: [],
        pendingFunerals: [], pendingTeacherReplacements: [], pendingTenantEvents: [],
        currentEulogy: null
    };
    checkPeriodicAchievements(newUserState);
    resetLifeLogView();
    captureAnnualSnapshot(state.gameState);
    saveGame(true);
    renderLifeDashboard(state.gameState);
};

export function renderLifeDashboard(maybeGameState) {
    // Lazy rendering can finish after a rewind, sign-out or slot switch.
    if (maybeGameState && maybeGameState !== state.gameState) return;
    const currentState = state.gameState;
    if (!state || !currentState || !currentState.user) {
        console.warn("renderLifeDashboard called before game state existed.");
        return;
    }
    const user = currentState.user;
    if (user && user.lifeStatus === "Deceased") {
        renderDeathScreen(user, user.deathCause || "natural causes");
        return;
    }
    if (collectEligibleCareer(user)) saveGame(true);
    // Resume exactly the same queue after a birthday, recovery or reload.
    for (const [queueKey, moduleName, action] of [
        ['pendingTenantEvents', 'assets', 'processNextTenantDefaultEvent'],
        ['pendingFunerals', 'funeral', 'processNextFuneral'],
        ['pendingTeacherReplacements', 'funeral', 'processNextTeacherReplacement'],
        ['pendingEvents', 'lifeEvents', 'processNextLifeEvent']
    ]) {
        const item = currentState[queueKey]?.[0];
        if (!item) continue;
        return loadModuleWithRecovery(moduleName, m => {
            if (state.gameState !== currentState || currentState.user !== user || currentState[queueKey]?.[0] !== item) return;
            return m[action]();
        });
    }
    if (user && user.pendingTrial) {
        const pending = user.pendingTrial;
        loadModuleWithRecovery('crime', m => {
            if (!m) return;
            if ((pending?.stage === 'arraignment' || pending?.stage === 'court') && typeof m.showCourtArraignmentModal === 'function') {
                m.showCourtArraignmentModal();
            } else if (typeof m.showArrestModal === 'function') {
                m.showArrestModal(pending?.crime);
            }
        });
        return;
    }
    if (user && user.inPrison) {
        loadModuleWithRecovery('prison', m => { if (m && typeof m.renderPrisonDashboard === 'function') m.renderPrisonDashboard(); });
        return;
    }
    //Update the Header Bar using the UI Manager
    if (typeof GameLogic.calculateUserMonthlyIncome === 'function') {
        user.monthlyIncome = GameLogic.calculateUserMonthlyIncome(user);
    }
    if (typeof GameLogic.calculateUserMonthlyOutflow === 'function') {
        user.monthlyOutflow = GameLogic.calculateUserMonthlyOutflow(user);
    }
    UI.updateHeader(user);
    const avatarElem = get('avatar-container');
    if ((user.name || user.username) && avatarElem) avatarElem.innerHTML = renderAvatar(user);
    const isCompact = isCompactLogEnabled();

    // Current Life Snapshot Strip Data
    const statusLabel = typeof GameLogic.checkLifeStatus === 'function' ? GameLogic.checkLifeStatus(user) : (user.lifeStatus || 'Citizen');
    const creatorRole = statusLabel === 'Social Media Creator';
    const statusIcon = creatorRole ? 'fa-hashtag text-indigo-400' : (user.isStudent || user.universityEnrolled || user.gradSchoolEnrolled)
        ? 'fa-graduation-cap text-blue-400'
        : ((user.jobTitle || user.hasBusiness) ? 'fa-briefcase text-emerald-400' : (user.age < 5 ? 'fa-baby text-pink-400' : 'fa-user-clock text-amber-400'));

    const netMonthly = (user.monthlyIncome || 0) - (user.monthlyOutflow || 0);
    const cashflowText = netMonthly === 0
        ? `${Utils.formatMoney(0, user.city)}/mo`
        : `${netMonthly > 0 ? '+' : ''}${Utils.formatCompactMoney(netMonthly, user.city)}/mo`;
    const cashflowColor = netMonthly > 0 ? 'text-emerald-400' : (netMonthly < 0 ? 'text-rose-400' : 'text-slate-400');

    const rels = (user.relationships || []).filter(GameLogic.isAlive);
    const partner = GameLogic.getPartner(user);
    const spouse = isSpouseRel(partner);
    const socialLabel = partner?.name?.split(' ')[0] || `${rels.length} ${rels.length === 1 ? 'Tie' : 'Ties'}`;
    const socialIcon = spouse ? 'fa-ring text-amber-400' : (partner ? 'fa-heart text-pink-400' : 'fa-users text-pink-400');

    const snapshotStripHtml = `
        <div id="dashboard-snapshot-strip" class="bg-slate-800/80 border border-slate-700/70 rounded-xl p-2 mb-2.5 grid grid-cols-3 gap-1.5 shrink-0 shadow-sm">
            <button type="button" data-action="${creatorRole ? 'renderSocialMedia' : 'renderActivities'}" class="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/60 hover:bg-slate-700/70 border border-slate-700/50 transition text-left min-w-0" title="${creatorRole ? 'View Social Media' : 'View Occupation & Education'}">
                <i class="fas ${statusIcon} text-xs shrink-0"></i>
                <div class="min-w-0 flex-1">
                    <div class="text-[9px] uppercase tracking-wider text-slate-400 font-bold leading-none">Role</div>
                    <div class="text-[11px] font-bold text-slate-200 truncate mt-0.5">${Utils.escapeHtml(statusLabel)}</div>
                </div>
            </button>
            <button type="button" data-action="renderAssets" class="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/60 hover:bg-slate-700/70 border border-slate-700/50 transition text-left min-w-0" title="View Assets & Cashflow">
                <i class="fas fa-chart-line ${cashflowColor} text-xs shrink-0"></i>
                <div class="min-w-0 flex-1">
                    <div class="text-[9px] uppercase tracking-wider text-slate-400 font-bold leading-none">Cashflow</div>
                    <div class="text-[11px] font-bold ${cashflowColor} truncate mt-0.5 font-mono">${Utils.escapeHtml(cashflowText)}</div>
                </div>
            </button>
            <button type="button" data-action="renderRelationships" class="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900/60 hover:bg-slate-700/70 border border-slate-700/50 transition text-left min-w-0" title="View Relationships">
                <i class="fas ${socialIcon} text-xs shrink-0"></i>
                <div class="min-w-0 flex-1">
                    <div class="text-[9px] uppercase tracking-wider text-slate-400 font-bold leading-none">Circle</div>
                    <div class="text-[11px] font-bold text-slate-200 truncate mt-0.5">${Utils.escapeHtml(socialLabel)}</div>
                </div>
            </button>
        </div>
    `;

    // Define VIP Pill & Inline Bottom Nav
    const isVip = hasPurchasedPack('vip_supporter');
    const vipPillHtml = isVip ? `
        <button type="button" data-action="renderVipLoungeModal" title="Open VIP Lounge" class="ml-auto inline-flex items-center gap-1 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-black text-[10px] uppercase px-2 py-0.5 rounded-full border border-amber-300 shadow-sm hover:brightness-105 transition shrink-0">
            <i class="fas fa-crown text-[9px]"></i> VIP Supporter
        </button>
    ` : '';

    const isBottomNav = UI.isBottomNavEnabled ? UI.isBottomNavEnabled() : localStorage.getItem('life_game_bottom_nav') !== 'false';
    const inlineNavHtml = !isBottomNav ? `
        <div class="mobile-inline-nav grid grid-cols-5 gap-1.5 sm:gap-2 pt-2 h-16 sm:h-18 shrink-0">
            <button data-action="renderAssets" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="Assets">
                ${navigationIcon('assets')}
                <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Assets</span>
            </button>
            <button data-action="renderActivities" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="Work & Education">
                ${navigationIcon('work')}
                <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Work</span>
            </button>
            <button data-action="ageUp" class="btn-age-up btn-primary text-white font-bold rounded-xl shadow-lg flex flex-col items-center justify-center transition hover:brightness-110" title="Age Up (+1 Year)">
                ${navigationIcon('age')}
                <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Age Up +</span>
            </button>
            <button data-action="renderRelationships" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="Relationships & Social">
                ${navigationIcon('social')}
                <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Social</span>
            </button>
            <button data-action="renderMoreDashboard" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="More Options & Activities">
                ${navigationIcon('more')}
                <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">More</span>
            </button>
        </div>
    ` : '';

    const activeDiseases = Array.isArray(user.diseases) ? user.diseases : [];
    const medicalBannerHtml = activeDiseases.length > 0 ? `
        <div id="dashboard-medical-banner" class="bg-rose-950/40 border border-rose-500/40 rounded-xl px-3 py-2 mb-2.5 flex items-center justify-between gap-2 shrink-0 shadow-sm">
            <div class="flex items-center gap-2 min-w-0">
                <i class="fas fa-notes-medical text-rose-400 text-xs shrink-0"></i>
                <div class="text-xs text-rose-200 truncate">
                    <span class="font-bold">Medical:</span> ${activeDiseases.map(d => Utils.escapeHtml(d.name)).join(', ')}
                </div>
            </div>
            <button type="button" data-action="visitDoctor" class="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold uppercase tracking-wider shrink-0 transition">
                Doctor
            </button>
        </div>
    ` : '';

    const onboardingTipHtml = renderOnboardingTipHtml(user);
    const lifeLogCardHtml = renderLifeLogSection(currentState, user, isVip, isCompact, vipPillHtml, !isBottomNav ? 'mb-2' : '');

    const dashboardHTML = `
        <div class="flex flex-col h-full max-w-lg mx-auto">
            ${snapshotStripHtml}
            ${onboardingTipHtml}
            ${medicalBannerHtml}
            ${lifeLogCardHtml}
            ${inlineNavHtml}
        </div>
    `;
    
    //Use the UI Manager to inject the HTML into the game container and update navigation
    UI.renderScreen(dashboardHTML);
    UI.updateBottomNav('home');

    // Scroll directly to the player's current age entry (newest-first index 0 -> scrollTop = 0)
    const scrollEl = get('life-history-scroll');
    if (scrollEl) {
        const logs = currentState.lifeLog || [];
        const currentIdx = logs.findIndex(l => l.age === user.age);
        const activeCard = scrollEl.querySelector('.current-age-log-card');
        if (currentIdx <= 0) {
            scrollEl.scrollTop = 0;
        } else if (currentIdx === logs.length - 1) {
            scrollEl.scrollTop = scrollEl.scrollHeight;
        } else if (activeCard) {
            scrollEl.scrollTop = Math.max(0, activeCard.offsetTop - scrollEl.offsetTop - 36);
        } else {
            scrollEl.scrollTop = 0;
        }
    }
    const gameContainer = get('game-container');
    if (gameContainer) {
        gameContainer.scrollTop = 0;
    }

    // Show popup notification if the player contracted a new illness or condition this year
    if (user._pendingDiseaseNotification) {
        const contracted = user._pendingDiseaseNotification;
        delete user._pendingDiseaseNotification;
        const def = typeof GameLogic.getDiseaseDefinition === 'function'
            ? GameLogic.getDiseaseDefinition(contracted.id)
            : null;
        const isChronic = contracted.category === 'chronic';
        const badgeLabel = isChronic ? 'Chronic Condition' : (contracted.category === 'std' ? 'Medical Condition' : 'Illness / Sickness');
        const clinicVisitCost = typeof GameLogic.calculateMedicalVisit === 'function'
            ? GameLogic.calculateMedicalVisit(user).cost
            : 1000;
        const visitFeeText = (user.age || 0) < 18 ? 'Free (Under 18)' : Utils.formatMoney(def?.doctorCost || clinicVisitCost, user.city);
        const healthHit = def?.initialHealthHit ?? contracted.healthPenalty ?? 0;
        const hapHit = def?.initialHappinessHit ?? contracted.happinessPenalty ?? 0;
        const description = contracted.description || def?.note || 'You are experiencing symptoms and should consider seeing a doctor.';

        UI.showCustomModal({
            title: isChronic ? '🩺 Medical Diagnosis' : '🤒 Feeling Sick',
            content: `
                <div class="text-center py-2 space-y-3">
                    <div class="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center">
                        <i class="fas ${Utils.escapeHtml(contracted.icon || 'fa-virus')} text-2xl text-rose-400"></i>
                    </div>
                    <div>
                        <span class="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-950/80 text-rose-300 border border-rose-500/30 mb-1">${badgeLabel}</span>
                        <h4 class="text-lg font-extrabold text-white">${Utils.escapeHtml(contracted.name)}</h4>
                        <p class="text-xs text-slate-300 mt-1">${Utils.escapeHtml(description)}</p>
                    </div>
                    <div class="bg-slate-900/70 border border-slate-700/60 rounded-xl p-2.5 text-xs text-rose-300 font-semibold">
                        Impact: -${healthHit} Health${hapHit > 0 ? `, -${hapHit} Happiness` : ''}
                    </div>
                </div>
            `,
            confirmText: `Visit Doctor (${visitFeeText})`,
            cancelText: 'Dismiss',
            showCloseBtn: true,
            onConfirm: () => {
                loadModuleWithRecovery('more', m => {
                    if (m && typeof m.visitDoctor === 'function') {
                        m.visitDoctor();
                    }
                });
            }
        });
    }

    // Conservative context-aware preloading during idle gameplay
    if (state.gameState) {
        preloadForContext(state.gameState);
    }
}

