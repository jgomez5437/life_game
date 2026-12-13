import { login, logout } from '../auth/auth.js';
import { startGuestMode, renderLoginScreen } from '../auth/loginScreen.js';
import { state } from './state.js';
import { UI } from '../ui/ui.js';
import { loadModuleWithRecovery } from './moduleLoader.js';
import { resetGame } from './cloudSync.js';
import {
    processQuarter, enterBusinessMode, hireEmployee, layoffEmployee, sellBusiness,
    purchaseUpgrade, setBusinessTab, selectSupplierDashboard, openHQUpgradeModal, upgradeHQTier, upgradeMarketingChannel,
    adjustRoleCount, acceptVCPitch, launchIPO, chooseEventChoice, selectIndustry,
    selectSupplier, renderBusinessSetup, initBusiness, renderCareerMarket, setCareerMarketFilter, openLockedCareerModal, applyForJob,
    applyForCareerTrack, joinSpecialCareer, confirmJoinSpecialCareer, openProSportsEntryModal, selectProSportTab,
    enterProSportsDraft, enterProSportsTryout, answerInterview, retryInterview, confirmQuitCareer,
    quitCareer, confirmRetire, retire, renderCareerManager, renderAthleteManager,
    attemptAthleteAction, workHarderJob, slackOffJob, requestJobRaise, attemptMafiaCrime, renderJobMarket,
    renderEducation, workHarder, skipSchool, renderClassmates, attemptEnrollment,
    openGradEnrollmentModal, attemptGradEnrollment, renderGradSchoolMarket, openUniversityModal, renderActivities,
    selectGender, submitCharacter, cycleTrait, randomizeSection, randomizeAllTraits,
    updateCityDropdown, maxCreationGodStats, setCharTab, pickTraitOption, randomizePlayerName,
    cyclePreviewAge, updateLocationEconBadge, ageUp, continueAsChild, renderLifeDashboard,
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
    renderJewelryDealer, openJewelryDetailsModal, buyJewelry, renderInvestmentsScreen, switchInvestmentTab, setStockFilter,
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
    openGymModal, buyGymMembership, cancelGymMembership, visitGymOneTime, startBetterDiet, cancelBetterDiet,
    visitDoctor, treatDisease, generalCheckup, openTravelModal, bookTrip,
    openDietSelectionModal, selectDiet, openLotteryModal, buyLotteryTicket, openMoveCountryModal,
    updateRelocateCityDropdown, confirmMoveCountry, askPartnerToMove, confirmMoveAlone, renderSkillsHub,
    setSkillsCategory, openSkillDetail, backToSkillsHub, openSkillsModal, toggleSkillExpand,
    collapseSkills, closeSkillsModal, practiceSkill, enrollSkillCourse, askParentInstrumentPermission,
    takeInstrumentLesson, renderCrimeDashboard, openCrimeModal, commitCrimeAction, showArrestModal,
    openBribeModal, submitBribeAction, handleArrestChoice, showCourtArraignmentModal, selectLegalCounsel,
    finishCourtSentencing, returnFromCrimeOrArrest, setCrimeCategoryFilter, renderCasinoHub, setCasinoHubTab, setCasinoInputPreset, openBlackjackBetting, startBlackjackGame,
    blackjackHit, blackjackStand, openRouletteModal, confirmRouletteBet, confirmRouletteSingleNumberBet,
    openSlotsModal, confirmSlotsSpin, openHorseRacingModal, refreshHorseRaceLineup, selectRaceHorse,
    setHorseRaceBet, confirmHorseRaceBet, openSettingsModal, triggerManualSave, promptResetGame,
    promptSignOut, handleSignOut, toggleSettingSFX, toggleSettingCompact, toggleSettingBottomNav,
    toggleSettingTheme, openFeedbackModal, selectFeedbackCategory, submitFeedback, openAchievementsModal,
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

const showComingSoon = () => {
    UI.showModal('Coming Soon', 'This section is under construction.');
};

export const routeHandlers = {
  resetGame,
  cycleTrait,
  randomizeSection,
  randomizeAllTraits,
  updateCityDropdown,
  maxCreationGodStats,
  setCharTab,
  pickTraitOption,
  randomizePlayerName,
  cyclePreviewAge,
  updateLocationEconBadge,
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
  showFullEulogy,
  closeModal,
  showComingSoon,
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
  hideModal: UI.hideModal,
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
  filterAchievementsCategory,
  dismissAchievementToast,
  triggerManualSave,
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
  maxCreationGodStats,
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

export const DEATH_ACTION_WHITELIST = new Set([
    'continueAsChild',
    'resetGame',
    'openTimeMachineModal',
    'executeTimeRewind',
    'reincarnateAncestor',
    'renderGraveyardModal',
    'showFullEulogy',
    'dismissAchievementToast',
    'hideModal',
    'closeAllModals'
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
    'closeAllModals'
]);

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
        if (actionElement.tagName === 'SELECT') {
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

        // 2. Deceased Character Lock: If deceased, restrict actions to death screen whitelist only
        if (state.gameState?.user?.lifeStatus === 'Deceased') {
            if (!DEATH_ACTION_WHITELIST.has(action)) {
                console.warn(`[Navigation Lock] Blocked action "${action}" for deceased character. Locking to death screen.`);
                if (typeof renderDeathScreen === 'function') {
                    renderDeathScreen(state.gameState.user, state.gameState.user.deathCause || 'natural causes');
                }
                return;
            }
        }

        // 3. Pending Funerals, Teachers & Life Events Lock: Require choice before switching screens
        const hasPendingFunerals = state.gameState?.pendingFunerals && state.gameState.pendingFunerals.length > 0;
        const hasPendingTeachers = state.gameState?.pendingTeacherReplacements && state.gameState.pendingTeacherReplacements.length > 0;
        const hasPendingLifeEvents = state.gameState?.pendingEvents && state.gameState.pendingEvents.length > 0;
        if (hasPendingFunerals || hasPendingTeachers || hasPendingLifeEvents) {
            if (!FUNERAL_ACTION_WHITELIST.has(action)) {
                console.warn(`[Navigation Lock] Blocked action "${action}" while prompt is pending.`);
                if (hasPendingFunerals || hasPendingTeachers) {
                    loadModuleWithRecovery('funeral', m => {
                        if (hasPendingFunerals && m && typeof m.processNextFuneral === 'function') {
                            m.processNextFuneral();
                        } else if (hasPendingTeachers && m && typeof m.processNextTeacherReplacement === 'function') {
                            m.processNextTeacherReplacement();
                        }
                    });
                } else if (hasPendingLifeEvents) {
                    loadModuleWithRecovery('lifeEvents', m => {
                        if (m && typeof m.processNextLifeEvent === 'function') {
                            m.processNextLifeEvent();
                        }
                    });
                }
                return;
            }
        }

        const args = parseActionArgs(actionElement.dataset.args);
        if (routeHandlers[action]) {
            try {
                const result = routeHandlers[action](...args);
                if (result && typeof result.catch === 'function') {
                    result.catch(err => console.error(`[Router] Error executing action "${action}":`, err));
                }
            } catch (err) {
                console.error(`[Router] Error executing action "${action}":`, err);
            }
        } else {
            console.warn('Unhandled action:', action);
        }
    }
});

document.addEventListener('change', (e) => {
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
        const args = parseActionArgs(actionElement.dataset.args);
        if (routeHandlers[action]) {
            try {
                const callArgs = args.length > 0 ? [...args, e.target.value] : [e.target.value];
                const result = routeHandlers[action](...callArgs);
                if (result && typeof result.catch === 'function') {
                    result.catch(err => console.error(`[Router] Error executing action "${action}":`, err));
                }
            } catch (err) {
                console.error(`[Router] Error executing action "${action}":`, err);
            }
        }
    }
});

document.addEventListener('input', (e) => {
    const liveEl = e.target.closest('[data-live-target]');
    if (!liveEl) return;
    const target = document.getElementById(liveEl.dataset.liveTarget);
    if (target) {
        target.textContent = `${liveEl.value}${liveEl.dataset.liveSuffix || ''}`;
    }
});

