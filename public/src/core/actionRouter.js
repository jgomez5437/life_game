import { login, logout } from '../auth/auth.js';
import { startGuestMode, renderLoginScreen } from '../auth/loginScreen.js';
import { state } from './state.js';
import { UI } from '../ui/ui.js';
import { isNonBlockingModalOpen } from '../ui/modalA11y.js';
import { openQuickGuide, dismissOnboardingTip } from '../ui/quickGuideModal.js';
import { loadModuleWithRecovery } from './moduleLoader.js';
import { resetGame } from './cloudSync.js';
import {
    DEATH_ACTION_WHITELIST,
    FUNERAL_ACTION_WHITELIST,
    PENDING_TRIAL_ACTION_WHITELIST,
    PRISON_ACTION_WHITELIST,
    checkNavigationLock
} from './navigationLocks.js';
export {
    DEATH_ACTION_WHITELIST,
    FUNERAL_ACTION_WHITELIST,
    PENDING_TRIAL_ACTION_WHITELIST,
    PRISON_ACTION_WHITELIST
};
import {
    processQuarter, enterBusinessMode, hireEmployee, layoffEmployee, sellBusiness,
    purchaseUpgrade, setBusinessTab, selectSupplierDashboard, openHQUpgradeModal, upgradeHQTier, upgradeMarketingChannel,
    adjustRoleCount, acceptVCPitch, launchIPO, chooseEventChoice, selectIndustry,
    selectSupplier, renderBusinessSetup, initBusiness, renderCareerMarket, setCareerMarketFilter, openLockedCareerModal, applyForJob,
    applyForCareerTrack, joinSpecialCareer, confirmJoinSpecialCareer, openProSportsEntryModal, selectProSportTab,
    enterProSportsDraft, enterProSportsTryout, answerInterview, retryInterview, confirmQuitCareer,
    quitCareer, confirmRetire, retire, renderCareerManager, renderAthleteManager,
    attemptAthleteAction, workHarderJob, slackOffJob, requestJobRaise, attemptMafiaCrime,
    openPoliticianHub, renderPoliticianManager, selectPoliticalParty, startPoliticalRun,
    openCampaignModalAction, politicalFundraise, politicalCampaignAction, politicalOppoResearch,
    politicalAttackAd, politicalDebateAnswer, politicalResolveElection, politicalPassBill,
    politicalPublicEvent, politicalDiplomaticSummit, openPoliticalAgendaModal,
    politicalSetCategoryHours, politicalAdjustCategoryHours, politicalApplyAgendaPreset,
    politicalResignOffice, confirmPoliticalResign, politicalSpeakingTour, politicalPostOfficeGig,
    renderJobMarket,
    renderEducation, schoolActivity, proRecruitment, workHarder, skipSchool, renderClassmates, attemptEnrollment,
    openGradEnrollmentModal, attemptGradEnrollment, renderGradSchoolMarket, openUniversityModal, renderActivities,
    selectGender, submitCharacter, cycleTrait, randomizeSection, randomizeAllTraits, randomizeAllCharacter,
    updateCityDropdown, maxCreationGodStats, setCharTab, pickTraitOption, randomizePlayerName,
    cyclePreviewAge, updateLocationEconBadge, ageUp, continueAsChild, renderLifeDashboard,
    setLifeLogFilter, setLifeLogSearch, expandEarlierLifeLogs,
    renderDeathScreen, showFullEulogy, openPlayerOverviewModal, openCashflowModal, switchCashflowTab, renderAssets, setAssetFilter,
    renderVehicleManager, repairVehicle, confirmSellVehicle, sellVehicle, renderPropertyManager, payOffMortgage,
    openSellPropertyModal, submitPropertyListing, acceptBuyerOffer, rejectBuyerOffer, doPropertyMaintenance, openPropertyRenovationModal, doPropertyRenovation,
    openBulkPropertyMaintenanceModal, confirmBulkPropertyMaintenance,
    openTenantScreening, acceptTenantLease, confirmEvictTenant, evictTenantAction, demandTenantRentPayment, forgiveTenantRent,
    evictTenantFromEvent, demandTenantRepairPayment, forgiveTenantDamage, renewLeaseSameRate, renewLeaseWithIncrease,
    declineLeaseRenewal, openHirePropertyManagerModal, confirmHirePropertyManager, openFirePropertyManagerConfirm, viewLastManagerReport,
    approveManagerRepairAction, declineManagerRepairAction, approveAllManagerRepairsAction, dismissManagerReportAction, renderJewelryManager,
    toggleWearJewelry, toggleInsureJewelry, confirmSellJewelry, sellJewelry, openGiftJewelryModal, confirmGiftJewelry,
    setPrimaryVehicle, toggleInsureVehicle, takeJoyride, openGiftVehicleModal, confirmGiftVehicle,
    renderShoppingHub, renderVehicleDealer, openVehicleDetailsModal, buyVehicle, buyVehicleCash, buyVehicleLoan,
    openTradeInModal, executeTradeInPurchase, renderRealEstateDealer, openRealEstateDetailsModal, buyPropertyCash, buyPropertyMortgage,
    renderSocialMedia, socialAction, renderJewelryDealer, openJewelryDetailsModal, buyJewelry, renderInvestmentsScreen, switchInvestmentTab, setStockFilter,
    openStockDetailsModal, openBuyStockModal, confirmBuyStock, openSellStockModal, confirmSellStock,
    openDepositSavingsModal, confirmDepositSavings, openWithdrawSavingsModal, confirmWithdrawSavings, setInvestmentInputPreset, renderRelationships, setRelationshipFilter,
    renderPersonInteraction, openRelationshipConfirm, performRelationshipAction, spendTimeWithAll, goOutMeetSomeone, openMeetPeopleModal,
    setAttractionPreference, handleBlindDate, handleDatingApp, renderDatingAppModal, selectDatingAppMatch,
    handleMeetFriend, handleNightOut, renderLuxeMatchModal, selectLuxeAgePreset, selectLuxeWealthTier,
    confirmLuxeMatch, handleMakeAMove, confirmHookupChoice, handleEndAffair, handleCheatingConfrontationChoice,
    handleProposeAction, openRingSelectionModal, proposeWithRing, chooseFuneralType, cancelFuneralPlan,
    confirmFuneralPlan, donateBody, lookTheOtherWay, goToFuneral, skipFuneral,
    respondNewTeacher, processNextTeacherReplacement, selectLifeEventChoice, finishLifeEvent, processNextLifeEvent,
    openWeddingPlanner, confirmWeddingPlan, openNameChangeChoice, chooseNameChange, renderMoreDashboard,
    renderPrivateClub, openPrivateClub, chooseClubOffer, previewClubPaint, manageClubStaff, returnToClubStaff, openGymModal, buyGymMembership, cancelGymMembership, visitGymOneTime, startBetterDiet, cancelBetterDiet,
    visitDoctor, treatDisease, generalCheckup, openTravelModal, bookTrip,
    openDietSelectionModal, selectDiet, openLotteryModal, buyLotteryTicket, openMoveCountryModal,
    updateRelocateCityDropdown, confirmMoveCountry, askPartnerToMove, confirmMoveAlone, renderSkillsHub,
    setSkillsCategory, openSkillDetail, backToSkillsHub, openSkillsModal, toggleSkillExpand,
    collapseSkills, closeSkillsModal, practiceSkill, quickTrainLastSkill, enrollSkillCourse, askParentInstrumentPermission,
    takeInstrumentLesson, renderCrimeDashboard, openCrimeModal, commitCrimeAction, showArrestModal,
    openBribeModal, submitBribeAction, handleArrestChoice, showCourtArraignmentModal, selectLegalCounsel,
    finishCourtSentencing, returnFromCrimeOrArrest, setCrimeCategoryFilter, renderCasinoHub, setCasinoHubTab, setCasinoInputPreset, openBlackjackBetting, startBlackjackGame,
    blackjackHit, blackjackStand, openRouletteModal, confirmRouletteBet, confirmRouletteSingleNumberBet,
    openSlotsModal, confirmSlotsSpin, openHorseRacingModal, refreshHorseRaceLineup, selectRaceHorse,
    setHorseRaceBet, confirmHorseRaceBet, openSettingsModal, triggerManualSave, promptResetGame,
    promptSignOut, handleSignOut, toggleSettingSFX, setSfxVolume, exportSaveJson, triggerImportSaveJson, handleImportSaveFile, toggleSettingCompact, toggleSettingBottomNav,
    toggleSettingTheme, openFeedbackModal, selectFeedbackCategory, submitFeedback, openAchievementsModal, openCareerCollection,
    filterAchievementsCategory, dismissAchievementToast, renderStoreScreen, filterStoreCategory, previewPackDetails, buyPack,
    restorePurchases, renderGodModeModal, maxGodModeStats, applyGodModeStats, openGodModeHubModal, openSocialAvatarPicker,
    switchGodModeTab, godModeAddCash, godModeSetCustomCash, godModeAgeJump, godModeSetCustomAge, godModeCureAndClear,
    godModeMaxRelationships, godModeMaxSkills, godModeFilterEvents, godModeTriggerEvent,
    renderGodModeAvatarModal, updateGodModeAvatarTrait, cycleGodModeTrait, randomizeGodModeAvatarTraits, saveGodModeAvatar,
    grantInstantHighSchool, grantInstantUniversityDegree, grantInstantGradDegree, renderInstantDiplomaHub, claimInstantUniversityMajor,
    renderVipLoungeModal, selectTheme, renderGraveyardModal, showAncestorEulogy, renderPrisonDashboard,
    setPrisonTab, handleCellmateAction, handleYardWorkout, handleInmateInteract, handleSelectPrisonJob,
    handleBuyCanteen, handleStudyLaw, handleFileAppeal, handlePrisonVisit, handleSendPrisonLetter,
    handleConjugalVisit, handleParoleHearing, handlePrisonEscapeAction, openContrabandPhoneModal, submitContrabandPhoneAction,
    openDealerBuyModal, openDealerSellModal, handleSellContrabandAction, handleSolitaryActivity, openInmateDetailModal,
    openAttackPromptModal, executeInmateAttack, renderTimeMachineModal, rewindToAge, reincarnateFromAncestor, renderSaveSlotManagerModal,
    loadSlot, branchCurrentSave, deleteSlot, startNewLifeInNewSlot
} from './lazyActions.js';

const closeModal = () => {
    UI.hideModal();
};

export const routeHandlers = {
  resetGame,
  cycleTrait,
  randomizeSection,
  randomizeAllTraits,
  randomizeAllCharacter,
  updateCityDropdown,
  maxCreationGodStats,
  setCharTab,
  pickTraitOption,
  randomizePlayerName,
  cyclePreviewAge,
  updateLocationEconBadge,
  setLifeLogFilter,
  setLifeLogSearch,
  expandEarlierLifeLogs,
  openQuickGuide,
  dismissOnboardingTip,
  applyForJob,
  applyForCareerTrack,
  joinSpecialCareer,
  confirmJoinSpecialCareer,
  openProSportsEntryModal,
  selectProSportTab,
  enterProSportsDraft,
  enterProSportsTryout,
  renderAthleteManager,
  attemptAthleteAction,
  attemptMafiaCrime,
  answerInterview,
  retryInterview,
  closeModal,
  schoolActivity,
  proRecruitment,
  workHarder,
  skipSchool,
  workHarderJob,
  slackOffJob,
  requestJobRaise,
  login,
  logout,
  startGuestMode,
  renderLoginScreen,
  renderVehicleManager,
  renderLifeDashboard,
  renderShoppingHub,
  renderAssets,
  setAssetFilter,
  renderSocialMedia, socialAction,
  renderInvestmentsScreen,
  switchInvestmentTab,
  setStockFilter,
  openStockDetailsModal,
  openBuyStockModal,
  confirmBuyStock,
  openSellStockModal,
  confirmSellStock,
  openDepositSavingsModal,
  confirmDepositSavings,
  openWithdrawSavingsModal,
  confirmWithdrawSavings,
  setInvestmentInputPreset,
  repairVehicle,
  confirmSellVehicle,
  sellVehicle,
  renderVehicleDealer,
  buyVehicle,
  renderRealEstateDealer,
  openRealEstateDetailsModal,
  buyPropertyCash,
  buyPropertyMortgage,
  renderPropertyManager,
  payOffMortgage,
  openSellPropertyModal,
  submitPropertyListing,
  acceptBuyerOffer,
  rejectBuyerOffer,
  doPropertyMaintenance,
  openPropertyRenovationModal,
  doPropertyRenovation,
  openBulkPropertyMaintenanceModal,
  confirmBulkPropertyMaintenance,
  openTenantScreening,
  acceptTenantLease,
  confirmEvictTenant,
  evictTenantAction,
  demandTenantRentPayment,
  forgiveTenantRent,
  evictTenantFromEvent,
  demandTenantRepairPayment,
  forgiveTenantDamage,
  renewLeaseSameRate,
  renewLeaseWithIncrease,
  declineLeaseRenewal,
  openHirePropertyManagerModal,
  confirmHirePropertyManager,
  openFirePropertyManagerConfirm,
  viewLastManagerReport,
  approveManagerRepairAction,
  declineManagerRepairAction,
  approveAllManagerRepairsAction,
  dismissManagerReportAction,
  get renderActivities() { return renderActivities; },
  processQuarter,
  setBusinessTab,
  selectSupplierDashboard,
  openHQUpgradeModal,
  upgradeHQTier,
  upgradeMarketingChannel,
  adjustRoleCount,
  acceptVCPitch,
  launchIPO,
  chooseEventChoice,
  selectIndustry,
  selectSupplier,
  initBusiness,
  hireEmployee,
  layoffEmployee,
  sellBusiness,
  purchaseUpgrade,
  confirmQuitCareer,
  quitCareer,
  confirmRetire,
  retire,
  attemptEnrollment,
  openGradEnrollmentModal,
  attemptGradEnrollment,
  enterBusinessMode,
  renderEducation,
  renderClassmates,
  renderGradSchoolMarket,
  openUniversityModal,
  renderCareerManager,
  openPoliticianHub,
  renderPoliticianManager,
  selectPoliticalParty,
  startPoliticalRun,
  openCampaignModalAction,
  politicalFundraise,
  politicalCampaignAction,
  politicalOppoResearch,
  politicalAttackAd,
  politicalDebateAnswer,
  politicalResolveElection,
  politicalPassBill,
  politicalPublicEvent,
  politicalDiplomaticSummit,
  openPoliticalAgendaModal,
  politicalSetCategoryHours,
  politicalAdjustCategoryHours,
  politicalApplyAgendaPreset,
  politicalResignOffice,
  confirmPoliticalResign,
  politicalSpeakingTour,
  politicalPostOfficeGig,
  renderJobMarket,
  renderCareerMarket,
  setCareerMarketFilter,
  openLockedCareerModal,
  renderBusinessSetup,
  selectGender,
  submitCharacter,
  get continueAsChild() { return continueAsChild; },
  get ageUp() { return ageUp; },
  get renderDeathScreen() { return renderDeathScreen; },
  get showFullEulogy() { return showFullEulogy; },
  renderRelationships,
  setRelationshipFilter,
  renderPersonInteraction,
  openRelationshipConfirm,
  performRelationshipAction,
  spendTimeWithAll,
  goOutMeetSomeone,
  openMeetPeopleModal,
  setAttractionPreference,
  handleBlindDate,
  handleDatingApp,
  renderDatingAppModal,
  selectDatingAppMatch,
  handleMeetFriend,
  handleNightOut,
  renderLuxeMatchModal,
  selectLuxeAgePreset,
  selectLuxeWealthTier,
  confirmLuxeMatch,
  handleMakeAMove,
  confirmHookupChoice,
  handleEndAffair,
  handleCheatingConfrontationChoice,
  openWeddingPlanner,
  confirmWeddingPlan,
  openNameChangeChoice,
  chooseNameChange,
  get chooseFuneralType() { return chooseFuneralType; },
  get cancelFuneralPlan() { return cancelFuneralPlan; },
  get confirmFuneralPlan() { return confirmFuneralPlan; },
  get donateBody() { return donateBody; },
  get lookTheOtherWay() { return lookTheOtherWay; },
  get goToFuneral() { return goToFuneral; },
  get skipFuneral() { return skipFuneral; },
  get respondNewTeacher() { return respondNewTeacher; },
  get processNextTeacherReplacement() { return processNextTeacherReplacement; },
  get selectLifeEventChoice() { return selectLifeEventChoice; },
  get finishLifeEvent() { return finishLifeEvent; },
  get processNextLifeEvent() { return processNextLifeEvent; },
  renderMoreDashboard,
  renderCasinoHub,
  setCasinoHubTab,
  setCasinoInputPreset,
  setCrimeCategoryFilter,
  openRouletteModal,
  confirmRouletteBet,
  confirmRouletteSingleNumberBet,
  openSlotsModal,
  confirmSlotsSpin,
  openHorseRacingModal,
  refreshHorseRaceLineup,
  selectRaceHorse,
  setHorseRaceBet,
  confirmHorseRaceBet,
  renderPrivateClub, openPrivateClub,
  chooseClubOffer, previewClubPaint, manageClubStaff, returnToClubStaff,
  openGymModal,
  buyGymMembership,
  cancelGymMembership,
  visitGymOneTime,
  startBetterDiet,
  cancelBetterDiet,
  visitDoctor,
  treatDisease,
  generalCheckup,
  openBlackjackBetting,
  startBlackjackGame,
  blackjackHit,
  blackjackStand,
  openTravelModal,
  bookTrip,
  renderJewelryDealer,
  openJewelryDetailsModal,
  buyJewelry,
  renderJewelryManager,
  toggleWearJewelry,
  toggleInsureJewelry,
  confirmSellJewelry,
  sellJewelry,
  openGiftJewelryModal,
  confirmGiftJewelry,
  handleProposeAction,
  openRingSelectionModal,
  proposeWithRing,
  openVehicleDetailsModal,
  buyVehicleCash,
  buyVehicleLoan,
  openTradeInModal,
  executeTradeInPurchase,
  setPrimaryVehicle,
  toggleInsureVehicle,
  takeJoyride,
  openGiftVehicleModal,
  confirmGiftVehicle,
  openDietSelectionModal,
  selectDiet,
  renderSkillsHub,
  setSkillsCategory,
  openSkillDetail,
  backToSkillsHub,
  openSkillsModal,
  toggleSkillExpand,
  collapseSkills,
  closeSkillsModal,
  practiceSkill,
  quickTrainLastSkill,
  enrollSkillCourse,
  askParentInstrumentPermission,
  takeInstrumentLesson,
  openLotteryModal,
  buyLotteryTicket,
  openMoveCountryModal,
  updateRelocateCityDropdown,
  renderPrisonDashboard,
  setPrisonTab,
  handleCellmateAction,
  handleYardWorkout,
  handleInmateInteract,
  handleSelectPrisonJob,
  handleBuyCanteen,
  handleStudyLaw,
  handleFileAppeal,
  handlePrisonVisit,
  handleSendPrisonLetter,
  handleConjugalVisit,
  handleParoleHearing,
  handlePrisonEscapeAction,
  openContrabandPhoneModal,
  submitContrabandPhoneAction,
  openDealerBuyModal,
  openDealerSellModal,
  handleSellContrabandAction,
  handleSolitaryActivity,
  openInmateDetailModal,
  openAttackPromptModal,
  executeInmateAttack,
  confirmMoveCountry,
  askPartnerToMove,
  confirmMoveAlone,
  openSettingsModal,
  openAchievementsModal,
  openCareerCollection,
  filterAchievementsCategory,
  dismissAchievementToast,
  triggerManualSave,
  setSfxVolume,
  exportSaveJson,
  triggerImportSaveJson,
  promptResetGame,
  promptSignOut,
  handleSignOut,
  toggleSettingSFX,
  toggleSettingCompact,
  toggleSettingBottomNav,
  toggleSettingTheme,
  openFeedbackModal,
  selectFeedbackCategory,
  submitFeedback,
  openPlayerOverviewModal,
  openCashflowModal,
  switchCashflowTab,
  renderStoreScreen,
  filterStoreCategory,
  previewPackDetails,
  buyPack,
  restorePurchases,
  renderGodModeModal,
  maxGodModeStats,
  applyGodModeStats,
  renderGodModeAvatarModal,
  updateGodModeAvatarTrait,
  cycleGodModeTrait,
  randomizeGodModeAvatarTraits,
  saveGodModeAvatar,
  grantInstantHighSchool,
  grantInstantUniversityDegree,
  grantInstantGradDegree,
  renderInstantDiplomaHub,
  claimInstantUniversityMajor,
  renderVipLoungeModal,
  selectTheme,
  renderGraveyardModal,
  showAncestorEulogy,
  renderCrimeDashboard,
  openCrimeModal,
  commitCrimeAction,
  showArrestModal,
  openBribeModal,
  submitBribeAction,
  handleArrestChoice,
  showCourtArraignmentModal,
  selectLegalCounsel,
  finishCourtSentencing,
  returnFromCrimeOrArrest,
  openGodModeHubModal,
  openSocialAvatarPicker,
  switchGodModeTab,
  godModeAddCash,
  godModeSetCustomCash,
  godModeAgeJump,
  godModeSetCustomAge,
  godModeCureAndClear,
  godModeMaxRelationships,
  godModeMaxSkills,
  godModeFilterEvents,
  godModeTriggerEvent,
  openTimeMachineModal: renderTimeMachineModal,
  executeTimeRewind: rewindToAge,
  reincarnateAncestor: reincarnateFromAncestor,
  openSaveSlotManager: renderSaveSlotManagerModal,
  loadSaveSlot: loadSlot,
  branchSaveSlot: branchCurrentSave,
  startNewSlotLife: startNewLifeInNewSlot,
  deleteSaveSlot: deleteSlot,
  hideModal: () => UI.hideModal(),
  closeAllModals: () => UI.closeAllModals()
};

function enforceNavigationLock(action) {
    const lock = checkNavigationLock(state.gameState, action);
    if (lock.allowed) return true;

    if (lock.reason === 'deceased') {
        console.warn(`[Navigation Lock] Blocked action "${action}" for deceased character. Locking to death screen.`);
        if (typeof renderDeathScreen === 'function') {
            renderDeathScreen(state.gameState.user, state.gameState.user.deathCause || 'natural causes');
        }
        return false;
    }

    if (lock.reason === 'pendingFuneral' || lock.reason === 'pendingTeacher') {
        console.warn(`[Navigation Lock] Blocked action "${action}" while prompt is pending.`);
        loadModuleWithRecovery('funeral', m => {
            if (lock.reason === 'pendingFuneral' && m && typeof m.processNextFuneral === 'function') {
                m.processNextFuneral();
            } else if (lock.reason === 'pendingTeacher' && m && typeof m.processNextTeacherReplacement === 'function') {
                m.processNextTeacherReplacement();
            }
        });
        return false;
    }

    if (lock.reason === 'pendingTenantEvent') {
        console.warn(`[Navigation Lock] Blocked action "${action}" while tenant event is pending.`);
        loadModuleWithRecovery('assets', m => {
            if (m && typeof m.processNextTenantDefaultEvent === 'function') {
                m.processNextTenantDefaultEvent();
            }
        });
        return false;
    }

    if (lock.reason === 'pendingLifeEvent') {
        console.warn(`[Navigation Lock] Blocked action "${action}" while life event is pending.`);
        loadModuleWithRecovery('lifeEvents', m => {
            if (m && typeof m.processNextLifeEvent === 'function') {
                m.processNextLifeEvent();
            }
        });
        return false;
    }

    if (lock.reason === 'pendingTrial') {
        console.warn(`[Navigation Lock] Blocked action "${action}" while arrest/trial is pending.`);
        const pending = state.gameState?.user?.pendingTrial;
        loadModuleWithRecovery('crime', m => {
            if (!m) return;
            if ((pending?.stage === 'arraignment' || pending?.stage === 'court') && typeof m.showCourtArraignmentModal === 'function') {
                m.showCourtArraignmentModal();
            } else if (typeof m.showArrestModal === 'function') {
                m.showArrestModal(pending?.crime);
            }
        });
        return false;
    }

    if (lock.reason === 'inPrison') {
        console.warn(`[Navigation Lock] Blocked action "${action}" while incarcerated.`);
        if (typeof UI !== 'undefined' && typeof UI.isModalOpen === 'function' && UI.isModalOpen()) {
            showActionErrorToast('That action is not available while in prison.');
            return false;
        }
        loadModuleWithRecovery('prison', m => {
            if (m && typeof m.renderPrisonDashboard === 'function') {
                m.renderPrisonDashboard();
            }
        });
        return false;
    }

    return false;
}

export function showActionErrorToast(message = 'Something went wrong while performing that action.') {
    if (typeof document === 'undefined' || !document.body) return;
    let toast = document.getElementById('action-error-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'action-error-toast';
        toast.setAttribute('role', 'status');
        toast.className = 'fixed bottom-20 left-1/2 -translate-x-1/2 z-[70] bg-rose-950/95 border border-rose-500/60 text-rose-100 text-xs font-semibold px-4 py-2 rounded-xl shadow-lg pointer-events-none transition-opacity';
        document.body.appendChild(toast);
    }
    toast.textContent = String(message);
    toast.classList.remove('hidden');
    clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => {
        if (toast && toast.parentNode) {
            toast.remove();
        }
    }, 3500);
}

export function parseActionArgs(argsStr) {
    if (argsStr === undefined || argsStr === null || argsStr.trim() === '') {
        return [];
    }
    return argsStr.split(',').map(s => {
        let t = s.trim();
        if (t.startsWith("'") && t.endsWith("'")) t = t.slice(1, -1);
        else if (t.startsWith('"') && t.endsWith('"')) t = t.slice(1, -1);

        if (t === 'true') return true;
        if (t === 'false') return false;
        if (t === 'null') return null;
        if (t === 'undefined') return undefined;

        return isNaN(t) || t === '' ? t : Number(t);
    });
}

document.addEventListener('click', (e) => {
    const actionElement = e.target.closest('[data-action]');
    if (actionElement) {
        if (actionElement.tagName === 'SELECT' || actionElement.tagName === 'INPUT' || actionElement.tagName === 'TEXTAREA') {
            return;
        }
        if (actionElement.disabled || actionElement.hasAttribute('disabled') || actionElement.getAttribute('aria-disabled') === 'true' || actionElement.classList.contains('disabled')) {
            return;
        }

        const action = actionElement.dataset.action;

        // 1. Universal Modal Lock: If a modal is open, block any clicks originating outside the modal (except floating achievement toasts)
        if (typeof UI !== 'undefined' && typeof UI.isModalOpen === 'function' && UI.isModalOpen()) {
            const isInsideModal = !!actionElement.closest('#modal-overlay');
            const isInsideToast = !!actionElement.closest('#achievement-toast-container');
            if (!isInsideModal && !isInsideToast) {
                // Drop click to prevent background screen switching
                return;
            }
        }

        // 2-5. Deceased, Pending Prompts, Pending Trial & Prison Navigation Locks
        if (!enforceNavigationLock(action)) {
            return;
        }

        const args = parseActionArgs(actionElement.dataset.args);
        if (routeHandlers[action]) {
            try {
                if (actionElement.hasAttribute('data-dismiss-modal') && actionElement.closest('#modal-overlay')) {
                    UI.hideModal();
                }
                const result = routeHandlers[action](...args);
                if (result && typeof result.catch === 'function') {
                    result.catch(err => {
                        console.error(`[Router] Error executing action "${action}":`, err);
                        showActionErrorToast(`Action failed (${action}). Please try again.`);
                    });
                }
            } catch (err) {
                console.error(`[Router] Error executing action "${action}":`, err);
                showActionErrorToast(`Action failed (${action}). Please try again.`);
            }
        } else {
            console.warn('Unhandled action:', action);
        }
    }
});

document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'import-save-file-input' && e.target.files?.[0]) {
        const isInsideModal = Boolean(e.target.closest?.('#modal-overlay'));
        if (isInsideModal || checkNavigationLock(state.gameState, 'handleImportSaveFile').allowed) {
            handleImportSaveFile(e.target.files[0]);
        }
        return;
    }

    const actionElement = e.target.closest('[data-action]');
    if (actionElement) {
        // Universal Modal Lock check for input changes
        if (typeof UI !== 'undefined' && typeof UI.isModalOpen === 'function' && UI.isModalOpen()) {
            const isInsideModal = !!actionElement.closest('#modal-overlay');
            if (!isInsideModal) {
                return;
            }
        }

        const action = actionElement.dataset.action;
        if (!enforceNavigationLock(action)) {
            return;
        }

        const args = parseActionArgs(actionElement.dataset.args);
        if (routeHandlers[action]) {
            try {
                const callArgs = args.length > 0 ? [...args, e.target.value] : [e.target.value];
                const result = routeHandlers[action](...callArgs);
                if (result && typeof result.catch === 'function') {
                    result.catch(err => {
                        console.error(`[Router] Error executing action "${action}":`, err);
                        showActionErrorToast(`Action failed (${action}).`);
                    });
                }
            } catch (err) {
                console.error(`[Router] Error executing action "${action}":`, err);
                showActionErrorToast(`Action failed (${action}).`);
            }
        }
    }
});

document.addEventListener('input', (e) => {
    const liveEl = e.target.closest('[data-live-target]');
    if (liveEl) {
        const target = document.getElementById(liveEl.dataset.liveTarget);
        if (target) {
            target.textContent = `${liveEl.value}${liveEl.dataset.liveSuffix || ''}`;
        }
    }
    const inputActionEl = e.target.closest('[data-action]');
    if (inputActionEl) {
        if (typeof UI !== 'undefined' && typeof UI.isModalOpen === 'function' && UI.isModalOpen()) {
            if (!inputActionEl.closest('#modal-overlay')) {
                return;
            }
        }
        const act = inputActionEl.dataset.action;
        if ((act === 'setLifeLogSearch' || act === 'setSfxVolume' || act === 'godModeFilterEvents') && routeHandlers[act]) {
            if (!checkNavigationLock(state.gameState, act).allowed) {
                return;
            }
            try {
                routeHandlers[act](e.target.value);
            } catch (err) {
                console.error(`[Router] Input error executing "${act}":`, err);
            }
        }
    }
});

const TAB_SHORTCUTS = {
    '1': 'renderAssets',
    '2': 'renderActivities',
    '3': 'renderLifeDashboard',
    '4': 'renderRelationships',
    '5': 'renderMoreDashboard'
};

document.addEventListener('keydown', (e) => {
    const target = e.target;
    if (e.repeat && (e.key === 'Enter' || e.key === ' ') && target?.closest?.('[data-action="ageUp"]')) {
        e.preventDefault();
        return;
    }
    const roleBtn = target && typeof target.closest === 'function' ? target.closest('[role="button"][data-action]') : null;
    if (roleBtn && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        roleBtn.click();
        return;
    }

    if (e.key === 'Escape') {
        if (typeof UI !== 'undefined' && UI.isModalOpen?.() && isNonBlockingModalOpen()) {
            e.preventDefault();
            if (typeof UI.dismissCurrentModal === 'function') UI.dismissCurrentModal();
            else UI.hideModal();
        } else if (typeof UI !== 'undefined' && typeof UI.hideToast === 'function') {
            UI.hideToast({ immediate: true });
        }
        return;
    }

    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
    if (typeof UI !== 'undefined' && UI.isModalOpen?.()) return;

    const user = state.gameState?.user;
    if (!user || user.isAlive === false || user.lifeStatus === 'Deceased' || user.inPrison || user.pendingTrial) return;
    if ((state.gameState?.pendingTenantEvents?.length || 0) > 0 || (state.gameState?.pendingFunerals?.length || 0) > 0 || (state.gameState?.pendingTeacherReplacements?.length || 0) > 0 || (state.gameState?.pendingEvents?.length || 0) > 0) return;

    if (e.key === ' ') {
        if (!target?.closest?.('button, a, [role="button"]') && document.getElementById('life-history-card')) {
            e.preventDefault();
            if (!e.repeat) routeHandlers.ageUp();
        }
        return;
    }

    if (TAB_SHORTCUTS[e.key]) {
        const actionName = TAB_SHORTCUTS[e.key];
        if (typeof routeHandlers[actionName] === 'function') {
            e.preventDefault();
            if (typeof UI !== 'undefined' && typeof UI.hideToast === 'function') {
                UI.hideToast({ immediate: true });
            }
            routeHandlers[actionName]();
        }
    }
});

