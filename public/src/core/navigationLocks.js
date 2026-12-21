export const DEATH_ACTION_WHITELIST = new Set([
    'continueAsChild',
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

export const FUNERAL_ACTION_WHITELIST = new Set([
    'chooseFuneralType',
    'cancelFuneralPlan',
    'confirmFuneralPlan',
    'donateBody',
    'lookTheOtherWay',
    'goToFuneral',
    'skipFuneral',
    'respondNewTeacher',
    'processNextTeacherReplacement',
    'selectLifeEventChoice',
    'finishLifeEvent',
    'processNextLifeEvent',
    // Property manager annual report actions
    'dismissManagerReportAction',
    'approveManagerRepairAction',
    'declineManagerRepairAction',
    'approveAllManagerRepairsAction',
    // Tenant event popups (lease renewal, damage, overdue rent)
    'renewLeaseSameRate',
    'renewLeaseWithIncrease',
    'declineLeaseRenewal',
    'demandTenantRepairPayment',
    'forgiveTenantDamage',
    'demandTenantRentPayment',
    'forgiveTenantRent',
    'evictTenantFromEvent',
    'dismissAchievementToast',
    'hideModal',
    'closeAllModals',
    'closeModal'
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
    const hasPendingTenantEvents = Boolean(gameState?.pendingTenantEvents?.length);
    const hasPendingFunerals = Boolean(gameState?.pendingFunerals?.length);
    const hasPendingTeachers = Boolean(gameState?.pendingTeacherReplacements?.length);
    const hasPendingLifeEvents = Boolean(gameState?.pendingEvents?.length);
    if (hasPendingTenantEvents || hasPendingFunerals || hasPendingTeachers || hasPendingLifeEvents) {
        if (!FUNERAL_ACTION_WHITELIST.has(action)) {
            return {
                allowed: false,
                reason: hasPendingTenantEvents
                    ? 'pendingTenantEvent'
                    : (hasPendingFunerals
                        ? 'pendingFuneral'
                        : (hasPendingTeachers ? 'pendingTeacher' : 'pendingLifeEvent'))
            };
        }
        return { allowed: true };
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
