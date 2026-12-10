import {
    formatModuleName,
    showModuleLoadError,
    hideModuleLoadError,
    handleModuleLoadFailure,
    attachVitePreloadErrorHandler,
    detachVitePreloadErrorHandler,
    _resetRecoveryForTesting
} from './moduleRecovery.js';

export { formatModuleName, showModuleLoadError, hideModuleLoadError };

/**
 * Module Loader & Background Preloading Engine
 * 
 * Implements a 3-tier hybrid code splitting architecture:
 * - Tier 1: Core / Immediate modules
 * - Tier 2: Background preloaded modules (paced during idle time)
 * - Tier 3: True on-demand lazy modules
 */

export const MODULE_REGISTRY = {
    // --- Tier 1: Core / Immediate ---
    charCreation: () => import('../features/player/charCreationScreen.js'),
    mainScreen: () => import('../features/player/mainScreen.js'),
    playerOverview: () => import('../features/player/playerOverviewScreen.js'),
    relationships: () => import('../features/relationships/relationshipScreen.js'),
    manageEducation: () => import('../features/education/manageEducationScreen.js'),
    instantDiploma: () => import('../features/education/instantDiploma.js'),
    careerJobs: () => import('../features/career/careerJobsScreen.js'),
    jobCareerManager: () => import('../features/career/jobCareerManagerScreen.js'),
    partTimeJobs: () => import('../features/career/partTimeJobsScreen.js'),
    occupation: () => import('../features/career/occupationScreen.js'),
    assets: () => import('../features/assets/assetsScreen.js'),
    goShopping: () => import('../features/assets/goShoppingScreen.js'),
    saveSlotManager: () => import('./saveSlotManager.js'),
    timeMachine: () => import('./timeMachine.js'),

    // --- Tier 2: Background Preload (Conservative) ---
    businessDashboard: () => import('../features/business/businessDashboard.js'),
    createBusiness: () => import('../features/business/createBusinessScreen.js'),
    investments: () => import('../features/assets/investmentsScreen.js'),
    romance: () => import('../features/relationships/romanceScreen.js'),
    funeral: () => import('../features/relationships/funeralScreen.js'),
    store: () => import('../features/store/storeScreen.js'),
    godModeAvatar: () => import('../features/store/godModeAvatarEditor.js'),
    vipLounge: () => import('../features/store/vipLounge.js'),
    more: () => import('../features/more/moreScreen.js'),
    skills: () => import('../features/more/skillsScreen.js'),
    settings: () => import('../features/more/settingsScreen.js'),
    achievements: () => import('../features/more/achievementsScreen.js'),
    graveyard: () => import('../features/player/graveyardScreen.js'),

    // --- Tier 3: True Lazy Load ---
    lifeEvents: () => import('../features/life/lifeEventModal.js'),
    casino: () => import('../features/more/casinoScreen.js'),
    horseRacing: () => import('../features/more/horseRacingScreen.js'),
    crime: () => import('../features/more/crimeScreen.js'),
    prison: () => import('../features/more/prisonScreen.js'),
    desktopPanels: () => import('../features/player/desktopPanels.js')
};

// Map data-action and data-preload names to module keys for intent preloading
export const ACTION_TO_MODULE = {
    // Business
    processQuarter: 'businessDashboard',
    enterBusinessMode: 'businessDashboard',
    setBusinessTab: 'businessDashboard',
    hireEmployee: 'businessDashboard',
    layoffEmployee: 'businessDashboard',
    sellBusiness: 'businessDashboard',
    purchaseUpgrade: 'businessDashboard',
    acceptVCPitch: 'businessDashboard',
    launchIPO: 'businessDashboard',
    selectIndustry: 'createBusiness',
    selectSupplier: 'createBusiness',
    renderBusinessSetup: 'createBusiness',
    initBusiness: 'createBusiness',

    // Education & Career
    renderEducation: 'manageEducation',
    workHarder: 'manageEducation',
    skipSchool: 'manageEducation',
    renderClassmates: 'manageEducation',
    renderJobMarket: 'partTimeJobs',
    renderCareerMarket: 'careerJobs',
    applyForJob: 'careerJobs',
    applyForCareerTrack: 'careerJobs',
    joinSpecialCareer: 'careerJobs',
    confirmJoinSpecialCareer: 'careerJobs',
    renderCareerManager: 'jobCareerManager',
    workHarderJob: 'jobCareerManager',
    slackOffJob: 'jobCareerManager',
    requestJobRaise: 'jobCareerManager',
    confirmQuitCareer: 'jobCareerManager',
    quitCareer: 'jobCareerManager',
    confirmRetire: 'jobCareerManager',
    retire: 'jobCareerManager',
    renderActivities: 'occupation',
    openUniversityModal: 'occupation',
    attemptEnrollment: 'occupation',
    renderGradSchoolMarket: 'occupation',
    openGradEnrollmentModal: 'occupation',
    attemptGradEnrollment: 'occupation',

    // Assets & Shopping
    renderAssets: 'assets',
    renderVehicleManager: 'assets',
    repairVehicle: 'assets',
    sellVehicle: 'assets',
    renderPropertyManager: 'assets',
    payOffMortgage: 'assets',
    openSellPropertyModal: 'assets',
    submitPropertyListing: 'assets',
    acceptBuyerOffer: 'assets',
    doPropertyMaintenance: 'assets',
    doPropertyRenovation: 'assets',
    openBulkPropertyMaintenanceModal: 'assets',
    confirmBulkPropertyMaintenance: 'assets',
    openTenantScreening: 'assets',
    acceptTenantLease: 'assets',
    evictTenantAction: 'assets',
    demandTenantRentPayment: 'assets',
    forgiveTenantRent: 'assets',
    evictTenantFromEvent: 'assets',
    demandTenantRepairPayment: 'assets',
    forgiveTenantDamage: 'assets',
    renewLeaseSameRate: 'assets',
    renewLeaseWithIncrease: 'assets',
    declineLeaseRenewal: 'assets',
    openHirePropertyManagerModal: 'assets',
    confirmHirePropertyManager: 'assets',
    openFirePropertyManagerConfirm: 'assets',
    viewLastManagerReport: 'assets',
    approveManagerRepairAction: 'assets',
    declineManagerRepairAction: 'assets',
    approveAllManagerRepairsAction: 'assets',
    dismissManagerReportAction: 'assets',
    renderJewelryManager: 'assets',
    toggleWearJewelry: 'assets',
    toggleInsureJewelry: 'assets',
    sellJewelry: 'assets',
    openGiftJewelryModal: 'assets',
    confirmGiftJewelry: 'assets',
    setPrimaryVehicle: 'assets',
    toggleInsureVehicle: 'assets',
    takeJoyride: 'assets',
    openGiftVehicleModal: 'assets',
    confirmGiftVehicle: 'assets',
    renderShoppingHub: 'goShopping',
    renderVehicleDealer: 'goShopping',
    openVehicleDetailsModal: 'goShopping',
    buyVehicle: 'goShopping',
    buyVehicleCash: 'goShopping',
    buyVehicleLoan: 'goShopping',
    openTradeInModal: 'goShopping',
    executeTradeInPurchase: 'goShopping',
    renderRealEstateDealer: 'goShopping',
    buyPropertyCash: 'goShopping',
    buyPropertyMortgage: 'goShopping',
    renderJewelryDealer: 'goShopping',
    buyJewelry: 'goShopping',

    // Investments
    renderInvestmentsScreen: 'investments',
    switchInvestmentTab: 'investments',
    setStockFilter: 'investments',
    openStockDetailsModal: 'investments',
    openBuyStockModal: 'investments',
    confirmBuyStock: 'investments',
    openSellStockModal: 'investments',
    confirmSellStock: 'investments',
    openDepositSavingsModal: 'investments',
    confirmDepositSavings: 'investments',
    openWithdrawSavingsModal: 'investments',
    confirmWithdrawSavings: 'investments',
    setInvestmentInputPreset: 'investments',

    // Relationships & Romance
    renderRelationships: 'relationships',
    renderPersonInteraction: 'relationships',
    openRelationshipConfirm: 'relationships',
    spendTimeWithAll: 'relationships',
    goOutMeetSomeone: 'relationships',
    openMeetPeopleModal: 'relationships',
    setAttractionPreference: 'relationships',
    handleBlindDate: 'relationships',
    handleDatingApp: 'relationships',
    renderDatingAppModal: 'relationships',
    selectDatingAppMatch: 'relationships',
    handleMeetFriend: 'relationships',
    handleNightOut: 'relationships',
    renderLuxeMatchModal: 'relationships',
    selectLuxeAgePreset: 'relationships',
    selectLuxeWealthTier: 'relationships',
    confirmLuxeMatch: 'relationships',
    handleMakeAMove: 'relationships',
    confirmHookupChoice: 'relationships',
    handleEndAffair: 'relationships',
    handleCheatingConfrontationChoice: 'relationships',
    handleProposeAction: 'relationships',
    openRingSelectionModal: 'relationships',
    proposeWithRing: 'relationships',
    openWeddingPlanner: 'romance',
    confirmWeddingPlan: 'romance',
    openNameChangeChoice: 'romance',
    chooseNameChange: 'romance',
    chooseFuneralType: 'funeral',
    cancelFuneralPlan: 'funeral',
    confirmFuneralPlan: 'funeral',
    donateBody: 'funeral',
    lookTheOtherWay: 'funeral',
    goToFuneral: 'funeral',
    skipFuneral: 'funeral',
    respondNewTeacher: 'funeral',
    processNextTeacherReplacement: 'funeral',

    // Life Events
    selectLifeEventChoice: 'lifeEvents',
    finishLifeEvent: 'lifeEvents',
    processNextLifeEvent: 'lifeEvents',

    // More, Settings & Casino
    renderMoreDashboard: 'more',
    openGymModal: 'more',
    buyGymMembership: 'more',
    cancelGymMembership: 'more',
    visitGymOneTime: 'more',
    startBetterDiet: 'more',
    cancelBetterDiet: 'more',
    visitDoctor: 'more',
    treatDisease: 'more',
    generalCheckup: 'more',
    openTravelModal: 'more',
    bookTrip: 'more',
    openDietSelectionModal: 'more',
    selectDiet: 'more',
    openLotteryModal: 'more',
    buyLotteryTicket: 'more',
    openMoveCountryModal: 'more',
    updateRelocateCityDropdown: 'more',
    confirmMoveCountry: 'more',
    askPartnerToMove: 'more',
    confirmMoveAlone: 'more',
    renderSkillsHub: 'skills',
    setSkillsCategory: 'skills',
    openSkillDetail: 'skills',
    backToSkillsHub: 'skills',
    openSkillsModal: 'skills',
    toggleSkillExpand: 'skills',
    collapseSkills: 'skills',
    closeSkillsModal: 'more',
    practiceSkill: 'skills',
    enrollSkillCourse: 'skills',
    askParentInstrumentPermission: 'skills',
    takeInstrumentLesson: 'skills',
    renderCasinoHub: 'casino',
    openBlackjackBetting: 'casino',
    startBlackjackGame: 'casino',
    blackjackHit: 'casino',
    blackjackStand: 'casino',
    openRouletteModal: 'casino',
    confirmRouletteBet: 'casino',
    confirmRouletteSingleNumberBet: 'casino',
    openSlotsModal: 'casino',
    confirmSlotsSpin: 'casino',
    openHorseRacingModal: 'horseRacing',
    refreshHorseRaceLineup: 'horseRacing',
    selectRaceHorse: 'horseRacing',
    setHorseRaceBet: 'horseRacing',
    confirmHorseRaceBet: 'horseRacing',
    openSettingsModal: 'settings',
    openAchievementsModal: 'achievements',
    filterAchievementsCategory: 'achievements',
    dismissAchievementToast: 'achievements',
    triggerManualSave: 'settings',
    promptResetGame: 'settings',
    promptSignOut: 'settings',
    handleSignOut: 'settings',
    toggleSettingSFX: 'settings',
    toggleSettingCompact: 'settings',
    toggleSettingBottomNav: 'settings',
    toggleSettingTheme: 'settings',
    applyTheme: 'settings',
    openFeedbackModal: 'settings',
    selectFeedbackCategory: 'settings',
    submitFeedback: 'settings',

    // Crime & Prison
    renderCrimeDashboard: 'crime',
    openCrimeModal: 'crime',
    commitCrimeAction: 'crime',
    showArrestModal: 'crime',
    openBribeModal: 'crime',
    submitBribeAction: 'crime',
    handleArrestChoice: 'crime',
    showCourtArraignmentModal: 'crime',
    selectLegalCounsel: 'crime',
    finishCourtSentencing: 'crime',
    returnFromCrimeOrArrest: 'crime',
    attemptMafiaCrime: 'jobCareerManager',
    renderPrisonDashboard: 'prison',
    setPrisonTab: 'prison',
    handleCellmateAction: 'prison',
    handleYardWorkout: 'prison',
    handleInmateInteract: 'prison',
    handleSelectPrisonJob: 'prison',
    handleBuyCanteen: 'prison',
    handleStudyLaw: 'prison',
    handleFileAppeal: 'prison',
    handlePrisonVisit: 'prison',
    handleSendPrisonLetter: 'prison',
    handleConjugalVisit: 'prison',
    handleParoleHearing: 'prison',
    handlePrisonEscapeAction: 'prison',
    openContrabandPhoneModal: 'prison',
    submitContrabandPhoneAction: 'prison',
    openDealerBuyModal: 'prison',
    openDealerSellModal: 'prison',
    handleSellContrabandAction: 'prison',
    handleSolitaryActivity: 'prison',
    openInmateDetailModal: 'prison',
    openAttackPromptModal: 'prison',
    executeInmateAttack: 'prison',

    // Store & Customization
    renderStoreScreen: 'store',
    filterStoreCategory: 'store',
    previewPackDetails: 'store',
    buyPack: 'store',
    restorePurchases: 'store',
    renderGodModeModal: 'store',
    maxGodModeStats: 'store',
    applyGodModeStats: 'store',
    openGodModeHubModal: 'store',
    openSocialAvatarPicker: 'store',
    renderGodModeAvatarModal: 'godModeAvatar',
    updateGodModeAvatarTrait: 'godModeAvatar',
    cycleGodModeTrait: 'godModeAvatar',
    randomizeGodModeAvatarTraits: 'godModeAvatar',
    saveGodModeAvatar: 'godModeAvatar',
    renderInstantDiplomaHub: 'instantDiploma',
    grantInstantHighSchool: 'instantDiploma',
    grantInstantUniversityDegree: 'instantDiploma',
    grantInstantGradDegree: 'instantDiploma',
    claimInstantUniversityMajor: 'instantDiploma',
    renderVipLoungeModal: 'vipLounge',
    selectTheme: 'vipLounge',
    renderGraveyardModal: 'graveyard',
    showAncestorEulogy: 'graveyard',

    // Time Machine & Save Slots
    openTimeMachineModal: 'timeMachine',
    executeTimeRewind: 'timeMachine',
    openSaveSlotManager: 'saveSlotManager',
    loadSaveSlot: 'saveSlotManager',
    branchSaveSlot: 'saveSlotManager',
    startNewSlotLife: 'saveSlotManager',
    deleteSaveSlot: 'saveSlotManager',

    // Main Screen & Character Creation
    openPlayerOverviewModal: 'playerOverview',
    openCashflowModal: 'playerOverview',
    switchCashflowTab: 'playerOverview',
    renderCharCreation: 'charCreation',
    cycleTrait: 'charCreation',
    randomizeSection: 'charCreation',
    randomizeAllTraits: 'charCreation',
    selectGender: 'charCreation',
    submitCharacter: 'charCreation',
    setCharTab: 'charCreation',
    pickTraitOption: 'charCreation',
    randomizePlayerName: 'charCreation',
    maxCreationGodStats: 'charCreation',
    renderLifeDashboard: 'mainScreen',
    ageUp: 'mainScreen',
    showFullEulogy: 'mainScreen',
    showDeathScreen: 'mainScreen',
    renderDeathScreen: 'mainScreen'
};

const _moduleCache = new Map();
let _intentPreloadersAttached = false;
let _intentHandler = null;
let _activePreloadQueue = [];
let _isPreloadingActive = false;
let _activeLoadingCount = 0;

/**
 * Checks if running under a low-bandwidth or data-saver connection.
 * On slow connections, idle preloading is completely avoided.
 */
export function shouldSkipPreloading() {
    if (typeof navigator === 'undefined') return false;
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) return false;
    if (conn.saveData) return true;
    if (['slow-2g', '2g'].includes(conn.effectiveType)) return true;
    return false;
}

/**
 * Clears the internal module cache and active queues (useful for tests and reset).
 */
export function clearModuleCache() {
    _moduleCache.clear();
    _activePreloadQueue = [];
    _isPreloadingActive = false;
    _activeLoadingCount = 0;
    hideSubtleLoading();
}

/**
 * Checks synchronously if a module is already loaded in memory.
 * @param {string} moduleKey 
 * @returns {boolean}
 */
export function isModuleLoaded(moduleKey) {
    const entry = _moduleCache.get(moduleKey);
    return entry ? entry.status === 'loaded' : false;
}

/**
 * Executes an import factory with exponential backoff retries.
 * @param {Function} importFactory 
 * @param {number} maxRetries 
 * @param {number} baseDelayMs 
 * @returns {Promise<any>}
 */
export async function loadWithRetry(importFactory, maxRetries = 3, baseDelayMs = 300) {
    let lastError = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await importFactory();
        } catch (err) {
            lastError = err;
            if (attempt < maxRetries) {
                const delay = baseDelayMs * Math.pow(2, attempt);
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    throw lastError;
}

/**
 * Loads a module dynamically with automated retries and exponential backoff.
 * Caches both the promise and the resolved module.
 * @param {string} moduleKey 
 * @param {Object} [options]
 * @param {number} [options.maxRetries=3]
 * @param {number} [options.baseDelayMs=300]
 * @returns {Promise<any>}
 */
export function loadModule(moduleKey, options = {}) {
    const { maxRetries = 3, baseDelayMs = 300 } = options;
    const entry = _moduleCache.get(moduleKey);
    if (entry) {
        if (entry.status === 'loaded') {
            return Promise.resolve(entry.module);
        }
        if (entry.status === 'loading') {
            return entry.promise;
        }
    }

    const importFactory = MODULE_REGISTRY[moduleKey];
    if (!importFactory) {
        return Promise.reject(new Error(`[ModuleLoader] Unknown module: "${moduleKey}"`));
    }

    const promise = loadWithRetry(importFactory, maxRetries, baseDelayMs)
        .then(mod => {
            _moduleCache.set(moduleKey, {
                module: mod,
                promise: Promise.resolve(mod),
                status: 'loaded'
            });
            return mod;
        })
        .catch(err => {
            _moduleCache.set(moduleKey, {
                module: null,
                promise: null,
                status: 'error',
                error: err
            });
            console.error(`[ModuleLoader] Failed to load module "${moduleKey}" after ${maxRetries} retries:`, err);
            throw err;
        });

    _moduleCache.set(moduleKey, {
        module: null,
        promise,
        status: 'loading'
    });

    return promise;
}

/**
 * Preloads a module quietly in the background without blocking.
 * @param {string} moduleKey 
 */
export function preloadModule(moduleKey) {
    if (shouldSkipPreloading()) return Promise.resolve(null);
    if (isModuleLoaded(moduleKey)) return Promise.resolve(_moduleCache.get(moduleKey).module);

    return loadModule(moduleKey).catch(() => {
        // Silently catch background preload errors
        return null;
    });
}

/**
 * Subtle non-blocking loading indicator for requests taking ~300ms+.
 */
function showSubtleLoading() {
    if (typeof document === 'undefined') return;
    if (document.getElementById('module-loading-indicator')) return;

    const el = document.createElement('div');
    el.id = 'module-loading-indicator';
    el.className = 'fixed top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 via-indigo-400 to-cyan-400 z-50 opacity-90 animate-pulse pointer-events-none transition-opacity duration-200';
    document.body.appendChild(el);
}

function hideSubtleLoading() {
    if (typeof document === 'undefined') return;
    if (_activeLoadingCount <= 0) {
        _activeLoadingCount = 0;
        const el = document.getElementById('module-loading-indicator');
        if (el) {
            el.remove();
        }
    }
}

/**
 * Creates a lazy function proxy that resolves the module on invocation.
 * Shows a subtle loading bar only if the chunk fetch takes longer than 300ms.
 * Routes failures through smart diagnosis (auto-refresh once on stale deploy, or tailored modal).
 * @param {string} moduleKey 
 * @param {string} exportName 
 * @returns {Function}
 */
export function lazy(moduleKey, exportName) {
    const invokeLazy = async function(retryCount, ...args) {
        if (isModuleLoaded(moduleKey)) {
            const entry = _moduleCache.get(moduleKey);
            const fn = entry.module[exportName];
            if (typeof fn !== 'function') {
                console.error(`[ModuleLoader] "${exportName}" is not a function in module "${moduleKey}"`);
                return undefined;
            }
            return fn(...args);
        }

        let didShowLoading = false;
        const timeoutId = setTimeout(() => {
            didShowLoading = true;
            _activeLoadingCount++;
            showSubtleLoading();
        }, 300);

        const loadOpts = retryCount > 0 ? { maxRetries: 1, baseDelayMs: 200 } : {};

        let mod;
        try {
            mod = await loadModule(moduleKey, loadOpts);
        } catch (err) {
            clearTimeout(timeoutId);
            if (didShowLoading) {
                _activeLoadingCount = Math.max(0, _activeLoadingCount - 1);
            }
            hideSubtleLoading();
            await handleModuleLoadFailure({
                moduleKey,
                onRetry: () => invokeLazy(retryCount + 1, ...args),
                error: err,
                retryCount
            });
            throw err;
        }

        clearTimeout(timeoutId);
        if (didShowLoading) {
            _activeLoadingCount = Math.max(0, _activeLoadingCount - 1);
        }
        hideSubtleLoading();

        const fn = mod[exportName];
        if (typeof fn !== 'function') {
            console.error(`[ModuleLoader] "${exportName}" is not a function in module "${moduleKey}"`);
            return undefined;
        }
        return fn(...args);
    };
    return function(...args) {
        return invokeLazy(0, ...args);
    };
}

/**
 * Loads a module dynamically and routes any chunk/network failure through smart recovery
 * (auto-refresh once on stale deployments, or tailored recovery modal with retry).
 * @param {string} moduleKey
 * @param {Function} [onLoaded]
 * @param {Object} [options]
 * @returns {Promise<any>}
 */
export function loadModuleWithRecovery(moduleKey, onLoaded, options = {}) {
    const attempt = async (retryCount = 0) => {
        const loadOpts = retryCount > 0 ? { maxRetries: 1, baseDelayMs: 200, ...options } : options;
        let mod;
        try {
            mod = await loadModule(moduleKey, loadOpts);
        } catch (err) {
            await handleModuleLoadFailure({
                moduleKey,
                onRetry: () => attempt(retryCount + 1),
                error: err,
                retryCount
            });
            return null;
        }
        if (typeof onLoaded === 'function') {
            return await onLoaded(mod);
        }
        return mod;
    };
    return attempt(0);
}

/**
 * Paced background queue that preloads modules one at a time during idle intervals.
 * @param {string[]} moduleKeys 
 * @param {number} delayBetweenMs 
 */
export function preloadModulesPaced(moduleKeys, delayBetweenMs = 800) {
    if (shouldSkipPreloading()) return;
    if (!Array.isArray(moduleKeys) || moduleKeys.length === 0) return;

    // Filter out already loaded or currently queued modules
    const toQueue = moduleKeys.filter(k => MODULE_REGISTRY[k] && !isModuleLoaded(k) && !_activePreloadQueue.includes(k));
    if (toQueue.length === 0) return;

    _activePreloadQueue.push(...toQueue);

    if (!_isPreloadingActive) {
        _isPreloadingActive = true;
        processNextPreload(delayBetweenMs);
    }
}

function processNextPreload(delayBetweenMs) {
    if (_activePreloadQueue.length === 0) {
        _isPreloadingActive = false;
        return;
    }

    const nextModule = _activePreloadQueue.shift();

    const doPreload = async () => {
        if (!isModuleLoaded(nextModule)) {
            try {
                await preloadModule(nextModule);
            } catch (e) {}
        }
        setTimeout(() => {
            processNextPreload(delayBetweenMs);
        }, delayBetweenMs);
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        window.requestIdleCallback(() => doPreload(), { timeout: 2000 });
    } else {
        setTimeout(doPreload, 200);
    }
}

/**
 * Context-aware preloader: inspects current player status and preloads
 * high-probability context modules plus core bottom-nav tabs in paced background intervals.
 * @param {object} gameState 
 */
export function preloadForContext(gameState) {
    if (!gameState || !gameState.user) return;
    if (shouldSkipPreloading()) return;

    const user = gameState.user;
    const prioritizedModules = [];

    if (user.inPrison) {
        prioritizedModules.push('prison');
    } else if (user.age < 18) {
        prioritizedModules.push('manageEducation');
    } else {
        if (user.hasBusiness) {
            prioritizedModules.push('businessDashboard');
        }
        if ((user.money || 0) >= 100000) {
            prioritizedModules.push('investments');
        }
    }

    // Core bottom-nav tabs so mobile players returning after idle sessions
    // already have primary navigation screens cached in memory
    const coreNavModules = ['more', 'assets', 'relationships', 'occupation'];
    for (const key of coreNavModules) {
        if (!prioritizedModules.includes(key)) {
            prioritizedModules.push(key);
        }
    }

    if (prioritizedModules.length > 0) {
        preloadModulesPaced(prioritizedModules, 800);
    }
}

/**
 * Attaches hover / intent preloading listeners on desktop devices and Vite preload error recovery.
 * Gives a 100-300ms preloading head start before user clicks a button.
 */
export function attachIntentPreloaders() {
    attachVitePreloadErrorHandler();
    if (_intentPreloadersAttached || typeof document === 'undefined') return;
    _intentPreloadersAttached = true;

    _intentHandler = (e) => {
        const target = e.target?.closest?.('[data-action], [data-preload]');
        if (!target) return;

        const preloadKey = target.dataset.preload;
        if (preloadKey && MODULE_REGISTRY[preloadKey]) {
            preloadModule(preloadKey);
            return;
        }

        const action = target.dataset.action;
        if (action && ACTION_TO_MODULE[action]) {
            preloadModule(ACTION_TO_MODULE[action]);
        }
    };

    // Use pointerenter/mouseover for intent detection without interfering with touch devices
    document.addEventListener('mouseover', _intentHandler, { passive: true });
}

/**
 * Detaches hover intent and Vite preload error listeners.
 */
export function detachIntentPreloaders() {
    if (typeof document !== 'undefined' && _intentHandler) {
        document.removeEventListener('mouseover', _intentHandler);
        _intentHandler = null;
    }
    _intentPreloadersAttached = false;
    detachVitePreloadErrorHandler();
}

/**
 * Testing helper: resets internal cache, queues, and recovery state.
 */
export function _resetLoaderForTesting() {
    clearModuleCache();
    detachIntentPreloaders();
    _resetRecoveryForTesting();
}

export const ModuleLoader = {
    MODULE_REGISTRY,
    ACTION_TO_MODULE,
    isModuleLoaded,
    loadModule,
    loadModuleWithRecovery,
    loadWithRetry,
    preloadModule,
    lazy,
    preloadModulesPaced,
    preloadForContext,
    attachIntentPreloaders,
    detachIntentPreloaders,
    formatModuleName,
    showModuleLoadError,
    hideModuleLoadError,
    _resetLoaderForTesting
};
