import { discoveryIsNext } from './logic/infidelityLogic.js';

export const DEATH_ACTION_WHITELIST = new Set([
    'continueAsChild',
    'openSaveSlotManager',
    'exportSaveJson',
    'triggerManualSave',
    'loadSaveSlot',
    'startNewSlotLife',
    'deleteSaveSlot',
    'branchSaveSlot',
    'resetGame',
    'openTimeMachineModal',
    'executeTimeRewind',
    'reincarnateAncestor',
    'renderGraveyardModal',
    'showFullEulogy',
    'buyPack',
    'restorePurchases',
    'dismissAchievementToast',
    'hideModal',
    'closeAllModals',
    'closeModal'
]);

const funeralActions = new Set([
    'chooseFuneralType', 'cancelFuneralPlan', 'confirmFuneralPlan', 'donateBody',
    'lookTheOtherWay', 'goToFuneral', 'skipFuneral'
]);
const teacherActions = new Set(['respondNewTeacher', 'processNextTeacherReplacement']);
const lifeActions = new Set(['selectLifeEventChoice', 'finishLifeEvent', 'processNextLifeEvent']);
const tenantActions = new Set([
    'dismissManagerReportAction', 'approveManagerRepairAction', 'declineManagerRepairAction',
    'approveAllManagerRepairsAction', 'renewLeaseSameRate', 'renewLeaseWithIncrease',
    'declineLeaseRenewal', 'demandTenantRepairPayment', 'forgiveTenantDamage',
    'demandTenantRentPayment', 'forgiveTenantRent', 'evictTenantFromEvent'
]);
const commonActions = new Set(['dismissAchievementToast', 'hideModal', 'closeAllModals', 'closeModal']);
// Kept for callers that list all decision actions. Only the active queue can act.
export const FUNERAL_ACTION_WHITELIST = new Set([
    ...funeralActions, ...teacherActions, ...lifeActions, ...tenantActions, ...commonActions,
    'handleCheatingConfrontationChoice'
]);

export const PENDING_TRIAL_ACTION_WHITELIST = new Set([
    'showArrestModal',
    'openBribeModal',
    'submitBribeAction',
    'handleArrestChoice',
    'showCourtArraignmentModal',
    'selectLegalCounsel',
    'finishCourtSentencing',
    'returnFromCrimeOrArrest',
    'dismissAchievementToast',
    'hideModal',
    'closeAllModals',
    'closeModal'
]);

export const PRISON_ACTION_WHITELIST = new Set([
    // Sentencing sets inPrison before the verdict modal is dismissed.
    'finishCourtSentencing',
    // Prison core & tabs
    'renderPrisonDashboard',
    'setPrisonTab',
    'handleCellmateAction',
    'handleYardWorkout',
    'handleInmateInteract',
    'handleSelectPrisonJob',
    'handleBuyCanteen',
    'handleStudyLaw',
    'handleFileAppeal',
    'handlePrisonVisit',
    'handleSendPrisonLetter',
    'handleConjugalVisit',
    'handleParoleHearing',
    'handlePrisonEscapeAction',
    'openContrabandPhoneModal',
    'submitContrabandPhoneAction',
    'openDealerBuyModal',
    'openDealerSellModal',
    'handleSellContrabandAction',
    'handleSolitaryActivity',
    'openInmateDetailModal',
    'openAttackPromptModal',
    'executeInmateAttack',
    'ageUp',
    // Safe read-only, settings, account, save & modal actions
    'openPlayerOverviewModal',
    'openCashflowModal',
    'switchCashflowTab',
    'openSettingsModal',
    'triggerManualSave',
    'promptResetGame',
    'resetGame',
    'promptSignOut',
    'handleSignOut',
    'logout',
    'login',
    'toggleSettingSFX',
    'setSfxVolume',
    'exportSaveJson',
    'triggerImportSaveJson',
    'handleImportSaveFile',
    'toggleSettingCompact',
    'toggleSettingBottomNav',
    'toggleSettingTheme',
    'selectTheme',
    'openFeedbackModal',
    'selectFeedbackCategory',
    'submitFeedback',
    'openQuickGuide',
    'dismissOnboardingTip',
    'openAchievementsModal',
    'filterAchievementsCategory',
    'openCareerCollection',
    'renderGraveyardModal',
    'showAncestorEulogy',
    'dismissAchievementToast',
    'hideModal',
    'closeAllModals',
    'closeModal',
    // Time Machine & Save Slots
    'openTimeMachineModal',
    'renderTimeMachineModal',
    'executeTimeRewind',
    'openSaveSlotManager',
    'renderSaveSlotManagerModal',
    'loadSaveSlot',
    'branchSaveSlot',
    'startNewSlotLife',
    'deleteSaveSlot',
    // Store, VIP Lounge & God Mode
    'renderStoreScreen',
    'filterStoreCategory',
    'previewPackDetails',
    'buyPack',
    'restorePurchases',
    'renderVipLoungeModal',
    'renderGodModeModal',
    'openGodModeHubModal',
    'switchGodModeTab',
    'maxGodModeStats',
    'applyGodModeStats',
    'godModeAddCash',
    'godModeSetCustomCash',
    'godModeAgeJump',
    'godModeSetCustomAge',
    'godModeCureAndClear',
    'godModeMaxRelationships',
    'godModeMaxSkills',
    'godModeFilterEvents',
    'godModeTriggerEvent',
    'renderGodModeAvatarModal',
    'updateGodModeAvatarTrait',
    'cycleGodModeTrait',
    'randomizeGodModeAvatarTraits',
    'saveGodModeAvatar'
]);

/**
 * Evaluates active navigation locks for an action against gameState.
 * Returns { allowed: true } or { allowed: false, reason, recover }.
 */
export function checkNavigationLock(gameState, action) {
    const user = gameState?.user;

    // 1. Deceased Character Lock
    if (user?.lifeStatus === 'Deceased') {
        if (!DEATH_ACTION_WHITELIST.has(action)) {
            return { allowed: false, reason: 'deceased' };
        }
        return { allowed: true };
    }

    // 2. Pending Funerals, Teachers & Life Events Lock
    for (const [queue, reason, actions] of [
        [gameState?.pendingTenantEvents, 'pendingTenantEvent', tenantActions],
        [gameState?.pendingFunerals, 'pendingFuneral', funeralActions],
        [gameState?.pendingTeacherReplacements, 'pendingTeacher', teacherActions],
        [gameState?.pendingEvents, 'pendingLifeEvent', lifeActions]
    ]) {
        if (!queue?.length) continue;
        const allowed = commonActions.has(action) || (discoveryIsNext(gameState)
            ? action === 'handleCheatingConfrontationChoice'
            : actions.has(action));
        return allowed ? { allowed: true } : { allowed: false, reason };
    }

    // 3. Pending Arrest / Trial Lock
    if (user?.pendingTrial) {
        if (!PENDING_TRIAL_ACTION_WHITELIST.has(action)) {
            return { allowed: false, reason: 'pendingTrial' };
        }
        return { allowed: true };
    }

    // 4. Incarcerated / Prison Lock
    if (user?.inPrison === true) {
        if (!PRISON_ACTION_WHITELIST.has(action)) {
            return { allowed: false, reason: 'inPrison' };
        }
        return { allowed: true };
    }

    return { allowed: true };
}
