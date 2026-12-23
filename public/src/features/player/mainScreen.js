import { occupationLogType } from './ageUpLifeHandlers.js';
import { navigationIcon } from '../../ui/navigationIcons.js';
import { checkClubMembership, finishStaffYear } from '../../core/clubMembership.js';
import { closeSocialYear, socialSummary } from '../../core/logic/socialMediaLogic.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state, hasPurchasedPack, addLog } from '../../core/state.js';
export { addLog };
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { saveGame, resetGame } from '../../core/main.js';
import { AvatarLogic } from '../../core/avatarLogic.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { captureAnnualSnapshot } from '../../core/timeMachine.js';
import { saveToSlot } from '../../core/saveSlotManager.js';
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
    handleFinances,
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

function checkSchoolActionTaken(user) {
    if (user && user.schoolActions > 0) {
        user.schoolActions = 0;
    }
}

function checkActionTaken(user) {
    if (!user) return;
    if (user.careerActionTaken) user.careerActionTaken = false;
    if (user.raiseRequestedThisYear) user.raiseRequestedThisYear = false;
    if (user.skillActionsThisYear) user.skillActionsThisYear = 0;
    if (user.instrumentPracticesThisYear) user.instrumentPracticesThisYear = 0;
    if (user.instrumentLessonsThisYear) user.instrumentLessonsThisYear = 0;
    if (user.clubRetreats) user.clubRetreats = 0;
    if (user.gymVisitsThisYear) user.gymVisitsThisYear = 0;
    if (user.scholarshipTried) user.scholarshipTried = false;
    if (user.parentsTried) user.parentsTried = false;
    if (user.athleteSeasonActionsThisYear) user.athleteSeasonActionsThisYear = 0;
    if (user.athleteMatchesThisYear) user.athleteMatchesThisYear = 0;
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
    if (!user) return;
    _isAgingUp = true;
    setAgeUpButtonsDisabled(true);
    try {
        if (user.inPrison) {
            const prisonHealth = user.health ?? user.stats?.health ?? 100;
            const prisonDeathCheck = GameLogic.checkMortality(user.age, prisonHealth, user.diseases);
            if (prisonDeathCheck.isDead) {
                handleDeath(user, prisonDeathCheck.cause);
                return;
            }
            const preSnap = capturePreAgeSnapshot(user);
            user.lastAnnualTaxPaid = 0;
            user.age++;
            const { incomeTax } = GameLogic.calculateAnnualTaxBreakdown(user);
            if (incomeTax > 0) {
                user.money -= incomeTax;
                user.lastAnnualTaxPaid = incomeTax;
                addLog(`Paid ${Utils.formatMoney(incomeTax)} in tax on social media income earned before prison.`, 'neutral');
            }
            delete user._ceoWagesPaidThisYear;
            delete user._taxableSalaryEarnedThisYear;
            closeSocialYear(user);
            SoundManager.play('ageUp');
            const decay = typeof GameLogic.calculateHealthDecay === 'function' ? GameLogic.calculateHealthDecay(user.age) : 0;
            if (decay > 0) GameLogic.adjustStat(user, 'health', -decay);
            if (typeof GameLogic.processAnnualDiseases === 'function') {
                const diseaseRes = GameLogic.processAnnualDiseases(user);
                if (Array.isArray(diseaseRes?.events)) diseaseRes.events.forEach(ev => { if (ev?.msg) addLog(ev.msg, ev.type || 'bad'); });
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
            if (typeof GameLogic.processMortgagePayments === 'function') {
                GameLogic.processMortgagePayments(user);
            }
            checkClubMembership(currentState, { birthday: true });
            checkActionTaken(user);
            if (prisonRes.released) {
                addLog(prisonRes.message, 'good');
                attachYearSummary(currentState, user.age, preSnap, user);
                UI.showModal("Released from Prison", prisonRes.message);
                renderLifeDashboard();
            } else {
                addLog(prisonRes.message, 'neutral');
                attachYearSummary(currentState, user.age, preSnap, user);
                await loadModuleWithRecovery('prison', m => {
                    if (prisonRes.newCellmate) m.renderNewCellmateModal(prisonRes.newCellmate);
                    else m.renderPrisonDashboard();
                });
            }
            checkPeriodicAchievements(user);
            captureAnnualSnapshot(currentState);
            saveToSlot();
            if (typeof saveGame === "function") saveGame(true);
            return;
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
        handleHealth(user);
        if ((user.health ?? user.stats?.health ?? 100) <= 0) {
            handleDeath(user, getLethalHealthCause(user));
            return;
        }
        handleSmarts(user);
        handleLooks(user);
        await handleFinances(user);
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
        EventManager.evaluateAgeUpEvents(user, currentState);
        const pendingMajorNpcIds = new Set(
            (currentState.pendingEvents || [])
                .filter(p => p.eventId === 'child_major_approval' && p.npcId)
                .map(p => p.npcId)
        );
        (user.relationships || []).forEach(rel => {
            if (rel && rel.age === 18 && rel.occupation === 'High School Graduate' && !pendingMajorNpcIds.has(rel.id)) {
                const msg = GameLogic.progressNPCOccupation(rel, user.age, user.city || null);
                if (msg) addLog(msg, occupationLogType(rel));
            }
        });
        const infidelityDiscovery = GameLogic.checkAgeUpInfidelityDiscovery(user);
        checkClubMembership(currentState, { birthday: true });
        const currentAgeLog = currentState.lifeLog.find(l => l.age === user.age);
        if (!currentAgeLog || currentAgeLog.events.length === 0) {
            addLog("You didn't do much all year.", 'neutral');
        }
        attachYearSummary(currentState, user.age, preSnap, user);
        checkSchoolActionTaken(user);
        checkActionTaken(user);
        checkPeriodicAchievements(user);
        const hasBlockingQueue = Boolean(
            currentState.pendingTenantEvents?.length || currentState.pendingFunerals?.length ||
            currentState.pendingTeacherReplacements?.length || currentState.pendingEvents?.length
        );
        if (infidelityDiscovery && !hasBlockingQueue) {
            renderLifeDashboard(currentState);
            await loadModuleWithRecovery('relationships', m => {
                if (m && typeof m.renderAgeUpCheatingDiscoveredModal === 'function') {
                    m.renderAgeUpCheatingDiscoveredModal(infidelityDiscovery);
                }
            });
        } else {
            await loadModuleWithRecovery('assets', m => {
                if (m && typeof m.processNextTenantDefaultEvent === 'function') {
                    m.processNextTenantDefaultEvent();
                }
            });
        }
        captureAnnualSnapshot(currentState);
        saveToSlot();
        if (typeof saveGame === "function") saveGame(true);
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
    saveToSlot();
    if (typeof saveGame === "function") saveGame(true);
    renderDeathScreen(user, cause);
}
//renders death screen
export function renderDeathScreen(user, cause) {
    // 1. Calculate Estate Distribution using pure engine
    const distribution = GameLogic.calculateEstateDistribution(user);
    const { totalEstate, spouseShare, inheritancePerChild, children, spouse, isInsolvent } = distribution;
    const hasChildren = children.length > 0;

    // 2. Build Estate Messaging
    let estateMessage = '';
    const moneyColorClass = totalEstate >= 0 ? 'text-green-400' : 'text-red-500';

    if (isInsolvent || totalEstate < 0) {
        if (hasChildren) {
            estateMessage = `<p class="text-slate-300 text-sm mb-4">You died in debt. Creditors absorbed the loss and seized estate assets, leaving your ${children.length} children debt-free with $0.</p>`;
        } else {
            estateMessage = `<p class="text-slate-400 text-sm mb-4 italic">You died in debt. Your creditors absorbed the loss.</p>`;
        }
    } else {
        const shares = [];
        if (spouseShare > 0 && spouse) shares.push(`<span class="text-green-400 font-bold">+${Utils.formatMoney(spouseShare)}</span> to your spouse, ${Utils.escapeHtml(spouse.name)}`);
        if (inheritancePerChild > 0) shares.push(`<span class="text-green-400 font-bold">+${Utils.formatMoney(inheritancePerChild)} each</span> to your ${children.length} children`);

        if (shares.length > 0) {
            estateMessage = `<p class="text-slate-300 text-sm mb-4">Your estate went ${shares.join(' and ')}.</p>`;
        } else {
            estateMessage = `<p class="text-slate-400 text-sm mb-4 italic">Having no heirs, your estate was surrendered to the government.</p>`;
        }
    }

    // 3. Build Child Selection UI
    let childrenOptionsHtml = '';
    if (hasChildren) {
        childrenOptionsHtml = children.map((child, index) => `
            <button data-action="continueAsChild" data-args="${index}, ${inheritancePerChild}" class="w-full btn-nav text-white font-bold py-3 rounded-xl mb-2 shadow hover:bg-slate-700 transition">
                Play as ${Utils.escapeHtml(child.name)} (Age ${child.age})
            </button>
        `).join('');
    }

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
                ${estateMessage}
            </div>
            <div class="w-full space-y-3">
                ${childrenOptionsHtml}
                <button data-action="openTimeMachineModal" class="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-extrabold rounded-xl shadow-lg transition flex items-center justify-center gap-2 border border-cyan-400/30">
                    <i class="fas fa-hourglass-half text-amber-300"></i> Time Machine: Undo Death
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
//allows user to continue as their child, implements
export const continueAsChild = (childIndex, inheritedMoney) => {
    const parentState = state.gameState?.user;
    if (!parentState || !Array.isArray(parentState.relationships)) return;
    const children = parentState.relationships.filter(r => (r.type === 'Son' || r.type === 'Daughter') && !r.isDead && !r.deathCause);
    const selectedChild = children[childIndex];
    if (!selectedChild) return;

    const safeInheritedMoney = Math.max(0, Number(inheritedMoney) || 0);
    const inheritedRelationships = GameLogic.inheritFamilyRelationships(parentState.relationships, selectedChild.id);

    // Calculate parent net estate value (includes investments & deducts debts)
    const estateSummary = typeof GameLogic.calculateEstateDistribution === 'function'
        ? GameLogic.calculateEstateDistribution(parentState)
        : null;
    const parentAssetVal = parentState.assets ? parentState.assets.reduce((sum, a) => sum + (a.value || 0), 0) : 0;
    const parentCompanyCash = (parentState.hasBusiness && parentState.compCash > 0) ? parentState.compCash : 0;
    const parentTotalEstate = estateSummary ? estateSummary.totalEstate : ((parentState.money || 0) + parentAssetVal + parentCompanyCash);

    // Create ancestor entry for graveyard
    const parentGen = parentState.generation || 1;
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

    const existingPastLives = state.gameState.pastLives || parentState.pastLives || [];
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
    const inheritedMarriedAtAge = typeof selectedChild.marriedAtAge === 'number'
        ? selectedChild.marriedAtAge
        : (typeof inheritedSpouse?.marriedAtAge === 'number' ? inheritedSpouse.marriedAtAge : undefined);

    // 1. Deep wipe and reconstruct user state
    const inheritedCountry = parentState.country || 'United States';
    const newUserState = {
        username: selectedChild.name,
        gender: selectedChild.gender || (selectedChild.type === 'Son' ? 'male' : 'female'),
        country: inheritedCountry,
        city: parentState.city, // Inherits physical location
        age: selectedChild.age,
        money: safeInheritedMoney,
        health: 100,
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

    // 2. Overwrite Single Source of Truth
    state.gameState.user = newUserState;
    state.gameState.pastLives = updatedPastLives;
    state.gameState.snapshots = [];
    state.gameState.pendingEvents = [];
    state.gameState.completedEventsHistory = [];
    state.gameState.pendingFunerals = [];
    state.gameState.pendingTeacherReplacements = [];
    state.gameState.pendingTenantEvents = [];
    state.gameState.currentEulogy = null;
    state.gameState.achievements = state.userAuthId ? getUnlockedAchievements() : {};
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
    state.gameState.lifeLog = [{ age: newUserState.age, events: initialLogEvents }];
    checkPeriodicAchievements(newUserState);
    resetLifeLogView();
    captureAnnualSnapshot(state.gameState);
    saveToSlot();
    if (typeof saveGame === "function") saveGame(true);
    renderLifeDashboard(state.gameState);
};

export function renderLifeDashboard(maybeGameState) {
    // A lazy navigation request can finish after a rewind or slot switch.
    if (maybeGameState && maybeGameState !== state.gameState) return;
    const currentState = maybeGameState || state.gameState;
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
    if (currentState.pendingTenantEvents && currentState.pendingTenantEvents.length > 0) {
        loadModuleWithRecovery('assets', m => { if (m && typeof m.processNextTenantDefaultEvent === 'function') m.processNextTenantDefaultEvent(); });
        return;
    }
    if (currentState.pendingFunerals && currentState.pendingFunerals.length > 0) {
        loadModuleWithRecovery('funeral', m => { if (m && typeof m.processNextFuneral === 'function') m.processNextFuneral(); });
        return;
    }
    if (currentState.pendingTeacherReplacements && currentState.pendingTeacherReplacements.length > 0) {
        loadModuleWithRecovery('funeral', m => { if (m && typeof m.processNextTeacherReplacement === 'function') m.processNextTeacherReplacement(); });
        return;
    }
    if (currentState.pendingEvents && currentState.pendingEvents.length > 0) {
        loadModuleWithRecovery('lifeEvents', m => { if (m && typeof m.processNextLifeEvent === 'function') m.processNextLifeEvent(); });
        return;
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

    const rels = Array.isArray(user.relationships) ? user.relationships : [];
    const spouse = rels.find(r => r.category === 'spouse' || r.type === 'Husband' || r.type === 'Wife');
    const partner = rels.find(r => r.category === 'partner');
    const socialLabel = spouse
        ? spouse.name.split(' ')[0]
        : (partner ? partner.name.split(' ')[0] : `${rels.length} ${rels.length === 1 ? 'Tie' : 'Ties'}`);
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

