import { Utils } from './utils.js';
import { renderAvatar } from './avatarRenderer.js';
import { state } from '../core/state.js';
import {
    captureFocusBeforeModal,
    focusModalDialog,
    restoreFocusAfterModal,
    setModalBlockingState,
    bindModalBackdropDismiss
} from './modalA11y.js';
import {
    showStatDeltaImpl,
    resetHeaderImpl,
    updateBottomNavImpl,
    renderLoadingScreenImpl,
    scrollTabIntoViewImpl,
    preserveTabScrollImpl,
    hideBottomNavBarImpl
} from './uiHelpers.js';
import { showToast, hideToast } from './toast.js';

const _elements = {
    get name() { return document.getElementById('header-name'); },
    get age() { return document.getElementById('header-age'); },
    get bank() { return document.getElementById('header-bank'); },
    get healthText() { return document.getElementById('ui-health'); },
    get healthContainer() { return document.getElementById('health-container'); },
    get healthBarFill() { return document.getElementById('health-bar-fill'); },
    get happinessText() { return document.getElementById('ui-happiness'); },
    get happinessContainer() { return document.getElementById('happiness-container'); },
    get happinessBarFill() { return document.getElementById('happiness-bar-fill'); },
    get smartsText() { return document.getElementById('ui-smarts'); },
    get smartsContainer() { return document.getElementById('smarts-container'); },
    get smartsBarFill() { return document.getElementById('smarts-bar-fill'); },
    get looksText() { return document.getElementById('ui-looks'); },
    get looksContainer() { return document.getElementById('looks-container'); },
    get looksBarFill() { return document.getElementById('looks-bar-fill'); },
    get headerMainRow() { return document.getElementById('header-main-row'); },
    get statsRibbon() { return document.getElementById('header-stats-ribbon'); },
    get headerBrand() { return document.getElementById('header-brand'); },
    get userInfo() { return document.getElementById('header-user-info'); },
    get bankWrapper() { return document.getElementById('header-bank-wrapper'); },
    get bankSublabel() { return document.getElementById('header-bank-sublabel'); },
    get storeBtn() { return document.getElementById('header-store-btn'); },
    get settingsBtn() { return document.getElementById('header-settings-btn'); },
    get gameContainer() { return document.getElementById('game-container'); },
    get bottomNav() { return document.getElementById('bottom-nav'); },
    get bottomNavContainer() { return document.getElementById('bottom-nav-container'); },
    get navBtnAssets() { return document.getElementById('nav-btn-assets'); },
    get navBtnWork() { return document.getElementById('nav-btn-work'); },
    get navBtnCenter() { return document.getElementById('nav-btn-center'); },
    get navBtnSocial() { return document.getElementById('nav-btn-social'); },
    get navBtnMore() { return document.getElementById('nav-btn-more'); },
    get modalOverlay() { return document.getElementById('modal-overlay'); },
    get modalHeader() { return document.getElementById('modal-header'); },
    get modalTitle() { return document.getElementById('modal-title'); },
    get modalCloseBtn() { return document.getElementById('modal-close-btn'); },
    get modalContent() { return document.getElementById('modal-content'); },
    get modalBtn() { return document.getElementById('modal-btn'); },
    get modalActions() { return document.getElementById('modal-actions'); }
};

//Global UI object

// Modal stack to prevent callback loss when modals overlap
const _modalStack = [];
let _currentModalConfig = null;

export const DESKTOP_MEDIA_QUERY = '(min-width: 1024px)';
const DESKTOP_BODY_CLASS = 'desktop-panels-active';
let _desktopPanelsEnabled = false;
let _desktopActiveTab = 'home';
let _desktopPanelsModule = null;
let _desktopPanelsLoading = null;
let _desktopRefreshScheduled = false;
let _desktopMediaListenerBound = false;

function _isDesktopViewport() {
    try {
        return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && !!window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
    } catch { return false; }
}

function _loadDesktopPanelsModule() {
    if (_desktopPanelsModule) return Promise.resolve(_desktopPanelsModule);
    if (!_desktopPanelsLoading) {
        _desktopPanelsLoading = import('../features/player/desktopPanels.js')
            .then(m => { _desktopPanelsModule = m; return m; })
            .catch(err => {
                console.error('[UI] Failed to load desktop panels:', err);
                _desktopPanelsLoading = null;
                return null;
            });
    }
    return _desktopPanelsLoading;
}

function _bindDesktopMediaListener() {
    if (_desktopMediaListenerBound) return;
    try {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
        const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
        if (!mql) return;
        const onChange = () => {
            if (!_desktopPanelsEnabled) return;
            if (_isDesktopViewport()) {
                UI.refreshDesktopPanels();
            } else if (_desktopPanelsModule) {
                _desktopPanelsModule.clearDesktopPanels();
            }
        };
        if (typeof mql.addEventListener === 'function') mql.addEventListener('change', onChange);
        else if (typeof mql.addListener === 'function') mql.addListener(onChange);
        _desktopMediaListenerBound = true;
    } catch (e) {
        // Non-fatal: panels simply won't auto-refresh on resize.
    }
}

function _hideBottomNavBar() {
    hideBottomNavBarImpl(_elements);
}

function _pushCurrentModal() {
    hideToast({ immediate: true });
    captureFocusBeforeModal();
    if (_elements.modalOverlay && !_elements.modalOverlay.classList.contains('hidden') && _currentModalConfig) {
        _modalStack.push({ ..._currentModalConfig });
    }
}

function setModalBody(html, resetScroll = true) {
    const body = _elements.modalContent;
    if (!body) return;
    body.innerHTML = html;
    if (!resetScroll) return;
    body.scrollTop = 0;
    // Short viewports scroll the entire dialog instead of just its content.
    const dialog = body.closest('[role="dialog"]');
    if (dialog) dialog.scrollTop = 0;
}

function _renderInfoModal(title, message, onClose = null) {
    if (_elements.modalTitle) {
        _elements.modalTitle.innerText = title;
        _elements.modalTitle.textContent = title;
        _elements.modalTitle.classList.remove('hidden');
    }
    if (_elements.modalCloseBtn) {
        _elements.modalCloseBtn.classList.add('hidden');
    }
    setModalBody(message);
    
    if (_elements.modalActions) {
        _elements.modalActions.innerHTML = `
            <button id="modal-btn" class="w-full btn-primary text-white font-bold py-3 rounded-lg">Dismiss</button>
        `;
        _elements.modalActions.classList.remove('hidden');
    }

    const newDismissBtn = document.getElementById('modal-btn');
    if (newDismissBtn) {
        newDismissBtn.onclick = () => {
            UI.hideModal();
            if (onClose) onClose();
        };
    }

    setModalBlockingState(false);
    if (_elements.modalOverlay) {
        _elements.modalOverlay.classList.remove('hidden');
        _elements.modalOverlay.classList.add('flex');
        bindModalBackdropDismiss(_elements.modalOverlay, () => UI.dismissCurrentModal());
        focusModalDialog(_elements.modalOverlay);
    }
}

function _renderConfirmModal(title, message, confirmText, onConfirm, cancelText = 'Cancel', onCancel = null) {
    if (_elements.modalTitle) {
        _elements.modalTitle.innerText = title;
        _elements.modalTitle.textContent = title;
        _elements.modalTitle.classList.remove('hidden');
    }
    if (_elements.modalCloseBtn) {
        _elements.modalCloseBtn.classList.add('hidden');
    }
    setModalBody(message);

    if (_elements.modalActions) {
        _elements.modalActions.innerHTML = `
            <div class="w-full grid grid-cols-1 gap-2">
                <button id="modal-confirm" class="w-full btn-primary text-white font-bold py-3 rounded-lg">${Utils.escapeHtml(confirmText)}</button>
                <button id="modal-cancel" class="w-full border border-slate-700 text-slate-300 font-bold py-3 rounded-lg bg-slate-800">${Utils.escapeHtml(cancelText)}</button>
            </div>
        `;
        _elements.modalActions.classList.remove('hidden');
    }

    const confirmBtn = document.getElementById('modal-confirm');
    const cancelBtn = document.getElementById('modal-cancel');

    if (confirmBtn) {
        confirmBtn.onclick = () => {
            UI.hideModal();
            if (onConfirm) onConfirm();
        };
    }

    if (cancelBtn) {
        cancelBtn.onclick = () => {
            UI.hideModal();
            if (onCancel) onCancel();
        };
    }

    setModalBlockingState(false);
    if (_elements.modalOverlay) {
        _elements.modalOverlay.classList.remove('hidden');
        _elements.modalOverlay.classList.add('flex');
        bindModalBackdropDismiss(_elements.modalOverlay, () => UI.dismissCurrentModal());
        focusModalDialog(_elements.modalOverlay);
    }
}

function _renderCustomModal(opts) {
    const { title, content, confirmText, cancelText, onConfirm, onCancel, onClose, showCloseBtn = false } = opts;

    if (_elements.modalTitle) {
        _elements.modalTitle.innerText = title;
        _elements.modalTitle.textContent = title;
        if (!title) {
            _elements.modalTitle.classList.add('hidden');
        } else {
            _elements.modalTitle.classList.remove('hidden');
        }
    }
    if (_elements.modalCloseBtn) {
        if (showCloseBtn === true) {
            _elements.modalCloseBtn.onclick = () => { UI.dismissCurrentModal(); };
            _elements.modalCloseBtn.classList.remove('hidden');
        } else {
            _elements.modalCloseBtn.classList.add('hidden');
        }
    }
    setModalBody(content);

    if (_elements.modalActions) {
        if (confirmText || onConfirm) {
            _elements.modalActions.innerHTML = `
                <div class="w-full grid ${cancelText ? 'grid-cols-2' : 'grid-cols-1'} gap-2">
                    ${cancelText ? `<button id="custom-modal-cancel" class="w-full border border-slate-700 text-slate-300 font-bold py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 transition text-sm">${Utils.escapeHtml(cancelText)}</button>` : ''}
                    <button id="custom-modal-confirm" class="w-full btn-primary text-white font-bold py-2.5 rounded-xl text-sm">${Utils.escapeHtml(confirmText || 'Confirm')}</button>
                </div>
            `;
            _elements.modalActions.classList.remove('hidden');
            const confirmBtn = document.getElementById('custom-modal-confirm');
            const cancelBtn = document.getElementById('custom-modal-cancel');
            if (confirmBtn) {
                confirmBtn.onclick = () => {
                    UI.hideModal();
                    if (onConfirm) onConfirm();
                };
            }
            if (cancelBtn) {
                cancelBtn.onclick = () => { UI.dismissCurrentModal(); };
            }
        } else {
            _elements.modalActions.innerHTML = '';
            _elements.modalActions.classList.add('hidden');
        }
    }

    setModalBlockingState(showCloseBtn === false);
    if (_elements.modalOverlay) {
        _elements.modalOverlay.classList.remove('hidden');
        _elements.modalOverlay.classList.add('flex');
        bindModalBackdropDismiss(_elements.modalOverlay, () => UI.dismissCurrentModal());
        focusModalDialog(_elements.modalOverlay);
    }
}

function _restorePreviousModal() {
    if (_modalStack.length === 0) {
        _currentModalConfig = null;
        if (_elements.modalOverlay) {
            _elements.modalOverlay.classList.add('hidden');
            _elements.modalOverlay.classList.remove('flex');
        }
        restoreFocusAfterModal();
        return;
    }
    const prev = _modalStack.pop();
    _currentModalConfig = prev;
    if (prev.type === 'custom' && prev.options) {
        _renderCustomModal(prev.options);
    } else if (prev.type === 'confirm') {
        _renderConfirmModal(prev.title, prev.message, prev.confirmText, prev.onConfirm, prev.cancelText, prev.onCancel);
    } else if (prev.type === 'info') {
        _renderInfoModal(prev.title, prev.message, prev.onClose);
    }
}

let _lastHeaderStats = null;

export const UI = {
    showStatDelta: (target, delta, customLabel = '', customEmoji = '', isMoney = false) => {
        showStatDeltaImpl(target, delta, customLabel, customEmoji, isMoney, {
            elements: _elements,
            desktopBodyClass: DESKTOP_BODY_CLASS,
            isDesktopViewport: _isDesktopViewport
        });
    },

    /**
     * Returns current cached header stats for testing or debugging.
     */
    getLastHeaderStats: () => _lastHeaderStats,

    /**
     * Sets cached header stats baseline.
     */
    setLastHeaderStats: (stats) => {
        _lastHeaderStats = stats ? { ...stats } : null;
    },

    /** * @param {Object} stats - { username, name, age, money, city, health, happiness, smarts, looks }
     */
    updateHeader: (stats) => {
        if (!stats) return;
        // Toggle header element visibility for in-game stats view
        if (_elements.headerBrand) _elements.headerBrand.classList.add('hidden');
        if (_elements.headerMainRow) _elements.headerMainRow.classList.remove('hidden');
        if (_elements.statsRibbon) _elements.statsRibbon.classList.remove('hidden');
        if (_elements.userInfo) _elements.userInfo.classList.remove('hidden');
        if (_elements.bankWrapper) _elements.bankWrapper.classList.remove('hidden');
        if (_elements.settingsBtn) _elements.settingsBtn.classList.remove('hidden');

        // 1. NAME & FLAG UPDATE
        const displayNameRaw = stats.username || stats.name || "Player";
        const displayName = Utils.escapeHtml(displayNameRaw);

        const countryCode = Utils.getCountryCode(stats.city);
        
        let flagHtml = "";
        
        if (countryCode) {
            flagHtml = `<img src="https://flagcdn.com/w20/${countryCode}.png" 
                             srcset="https://flagcdn.com/w40/${countryCode}.png 2x" 
                             width="20" 
                             alt="${Utils.escapeHtml(stats.city || '')}" 
                             class="ml-1.5 inline-block shadow-sm rounded-sm" 
                             style="vertical-align: text-bottom;">`;
        }

        if (_elements.name) _elements.name.innerHTML = `${displayName} ${flagHtml}`;

        // 2. AGE UPDATE
        if (stats.age !== undefined && _elements.age) {
            _elements.age.innerText = stats.age;
            _elements.age.textContent = String(stats.age);
        }

        // 3. HEALTH UPDATE
        const healthVal = stats.health !== undefined ? stats.health : (stats.stats?.health !== undefined ? stats.stats.health : 100);
        if (_elements.healthText) {
            _elements.healthText.innerText = `${healthVal}%`;
            _elements.healthText.textContent = `${healthVal}%`;
        }
        if (_elements.healthBarFill) {
            _elements.healthBarFill.style.width = `${Math.min(100, Math.max(0, healthVal))}%`;
        }
        if (_elements.healthContainer) {
            _elements.healthContainer.classList.remove('text-green-400', 'text-yellow-400', 'text-red-500');
            if (healthVal > 70) {
                _elements.healthContainer.classList.add('text-green-400');
            } else if (healthVal > 30) {
                _elements.healthContainer.classList.add('text-yellow-400');
            } else {
                _elements.healthContainer.classList.add('text-red-500');
            }
        }

        // 4. HAPPINESS UPDATE
        const happinessVal = stats.happiness !== undefined ? stats.happiness : (stats.stats?.happiness !== undefined ? stats.stats.happiness : 100);
        if (_elements.happinessText) {
            _elements.happinessText.innerText = `${happinessVal}%`;
            _elements.happinessText.textContent = `${happinessVal}%`;
        }
        if (_elements.happinessBarFill) {
            _elements.happinessBarFill.style.width = `${Math.min(100, Math.max(0, happinessVal))}%`;
        }
        if (_elements.happinessContainer) {
            _elements.happinessContainer.classList.remove('text-amber-400', 'text-yellow-400', 'text-red-500');
            if (happinessVal > 70) {
                _elements.happinessContainer.classList.add('text-amber-400');
            } else if (happinessVal > 30) {
                _elements.happinessContainer.classList.add('text-yellow-400');
            } else {
                _elements.happinessContainer.classList.add('text-red-500');
            }
        }

        // 5. SMARTS UPDATE
        const smartsVal = stats.smarts !== undefined ? stats.smarts : (stats.stats?.smarts !== undefined ? stats.stats.smarts : 50);
        if (_elements.smartsText) {
            _elements.smartsText.innerText = `${smartsVal}%`;
            _elements.smartsText.textContent = `${smartsVal}%`;
        }
        if (_elements.smartsBarFill) {
            _elements.smartsBarFill.style.width = `${Math.min(100, Math.max(0, smartsVal))}%`;
        }
        if (_elements.smartsContainer) {
            _elements.smartsContainer.classList.remove('text-blue-400', 'text-indigo-300', 'text-slate-400');
            if (smartsVal > 70) {
                _elements.smartsContainer.classList.add('text-blue-400');
            } else if (smartsVal > 30) {
                _elements.smartsContainer.classList.add('text-indigo-300');
            } else {
                _elements.smartsContainer.classList.add('text-slate-400');
            }
        }

        // 6. LOOKS UPDATE
        const looksVal = stats.looks !== undefined ? stats.looks : (stats.stats?.looks !== undefined ? stats.stats.looks : 50);
        if (_elements.looksText) {
            _elements.looksText.innerText = `${looksVal}%`;
            _elements.looksText.textContent = `${looksVal}%`;
        }
        if (_elements.looksBarFill) {
            _elements.looksBarFill.style.width = `${Math.min(100, Math.max(0, looksVal))}%`;
        }
        if (_elements.looksContainer) {
            _elements.looksContainer.classList.remove('text-pink-400', 'text-purple-300', 'text-slate-400');
            if (looksVal > 70) {
                _elements.looksContainer.classList.add('text-pink-400');
            } else if (looksVal > 30) {
                _elements.looksContainer.classList.add('text-purple-300');
            } else {
                _elements.looksContainer.classList.add('text-slate-400');
            }
        }

        // 7. BANK UPDATE
        const moneyVal = stats.money !== undefined ? stats.money : 0;
        if (stats.money !== undefined && _elements.bank) {
            const formattedMoney = Utils.formatMoney(stats.money);
            _elements.bank.innerText = formattedMoney;
            _elements.bank.textContent = formattedMoney;
            
            _elements.bank.classList.remove('text-green-400', 'text-red-400');
            if (stats.money < 0) {
                _elements.bank.classList.add('text-red-400');
            } else {
                _elements.bank.classList.add('text-green-400');
            }
        }
        if (stats.money !== undefined) {
            const casinoBankroll = document.getElementById('casino-hub-bankroll');
            if (casinoBankroll) casinoBankroll.textContent = Utils.formatMoney(stats.money);
        }

        if (_elements.bankSublabel) {
            _elements.bankSublabel.innerText = 'Bank';
            _elements.bankSublabel.textContent = 'Bank';
            _elements.bankSublabel.className = 'text-[10px] text-slate-400 uppercase tracking-wider font-semibold';
        }

        // 8. STAT DELTA BADGES (Transient Indicators)
        if (_lastHeaderStats !== null) {
            const deltaHealth = healthVal - _lastHeaderStats.health;
            const deltaHappiness = happinessVal - _lastHeaderStats.happiness;
            const deltaSmarts = smartsVal - _lastHeaderStats.smarts;
            const deltaLooks = looksVal - _lastHeaderStats.looks;
            const deltaMoney = (stats.money !== undefined && _lastHeaderStats.money !== undefined)
                ? (moneyVal - _lastHeaderStats.money)
                : 0;

            if (deltaHealth !== 0) UI.showStatDelta('health', deltaHealth, 'Health', '❤️');
            if (deltaHappiness !== 0) UI.showStatDelta('happiness', deltaHappiness, 'Happiness', '😊');
            if (deltaSmarts !== 0) UI.showStatDelta('smarts', deltaSmarts, 'Smarts', '🧠');
            if (deltaLooks !== 0) UI.showStatDelta('looks', deltaLooks, 'Looks', '✨');
            if (deltaMoney !== 0) UI.showStatDelta('money', deltaMoney, '', '💵', true);
        }

        // Cache current stats
        _lastHeaderStats = {
            health: healthVal,
            happiness: happinessVal,
            smarts: smartsVal,
            looks: looksVal,
            money: stats.money !== undefined ? moneyVal : (_lastHeaderStats?.money ?? 0)
        };

        // 9. AVATAR UPDATE
        const avatarContainer = document.getElementById('avatar-container');
        if (avatarContainer) {
            avatarContainer.innerHTML = renderAvatar(stats);
        }

        // 10. DESKTOP SIDE COLUMNS (coalesced refresh)
        if (_desktopPanelsEnabled) {
            UI.scheduleDesktopPanelsRefresh();
        }
    },

    /**
     * Resets header to clean login branding for login screen and character creation.
     */
    resetHeader: () => {
        hideToast({ immediate: true });
        _lastHeaderStats = null;
        resetHeaderImpl(_elements, UI);
    },

    /**
     * Checks if a modal dialog is currently open.
     * @returns {boolean}
     */
    isModalOpen: () => {
        const overlay = _elements.modalOverlay || document.getElementById('modal-overlay');
        return !!(overlay && !overlay.classList.contains('hidden'));
    },

    /**
     * Checks if bottom navigation bar is enabled in user preferences (default: true).
     * @returns {boolean}
     */
    isBottomNavEnabled: () => {
        try {
            return localStorage.getItem('life_game_bottom_nav') !== 'false';
        } catch (e) {
            return true;
        }
    },

    /**
     * Updates the persistent global bottom navigation bar state and active tab.
     * @param {'home'|'assets'|'work'|'social'|'more'} activeTab
     */
    updateBottomNav: (activeTab = 'home') => {
        updateBottomNavImpl(activeTab, {
            elements: _elements,
            hideBottomNavBar: _hideBottomNavBar,
            UI
        });
    },

    /**
     * Hides the bottom navigation bar and deactivates desktop side columns
     * (used for login, character creation, death screen, funerals, and prison).
     */
    hideBottomNav: () => {
        hideToast({ immediate: true });
        _hideBottomNavBar();
        UI.setDesktopPanelsActive(false);
    },

    /**
     * Toggles the desktop three-column shell class on <body> and clears the side
     * panels when deactivated.
     * @param {boolean} active
     */
    setDesktopPanelsActive: (active) => {
        _desktopPanelsEnabled = !!active;
        if (typeof document !== 'undefined' && document.body) {
            document.body.classList.toggle(DESKTOP_BODY_CLASS, _desktopPanelsEnabled);
        }
        if (!_desktopPanelsEnabled && _desktopPanelsModule) {
            _desktopPanelsModule.clearDesktopPanels();
        }
    },

    /**
     * Activates and renders the desktop side columns for the given active tab.
     * Shares the death/funeral/teacher-replacement guards with updateBottomNav,
     * and also hides panels while in prison. Ignores the bottom-nav preference.
     * Only mounts DOM when viewport matches (min-width: 1024px).
     * @param {'home'|'assets'|'work'|'social'|'more'} [activeTab='home']
     * @returns {Promise<void>}
     */
    updateDesktopPanels: (activeTab = 'home') => {
        const user = state?.gameState?.user;
        if (!user ||
            user.lifeStatus === 'Deceased' ||
            user.inPrison ||
            (state?.gameState?.pendingFunerals && state.gameState.pendingFunerals.length > 0) ||
            (state?.gameState?.pendingTeacherReplacements && state.gameState.pendingTeacherReplacements.length > 0)) {
            UI.setDesktopPanelsActive(false);
            return Promise.resolve();
        }

        _desktopActiveTab = activeTab || 'home';
        _bindDesktopMediaListener();
        UI.setDesktopPanelsActive(true);

        if (!_isDesktopViewport()) {
            if (_desktopPanelsModule) _desktopPanelsModule.clearDesktopPanels();
            return Promise.resolve();
        }

        if (_desktopPanelsModule) {
            _desktopPanelsModule.renderDesktopPanels(user, _desktopActiveTab);
            return Promise.resolve();
        }

        return _loadDesktopPanelsModule().then(m => {
            if (m && _desktopPanelsEnabled && _isDesktopViewport() && state?.gameState?.user) {
                m.renderDesktopPanels(state.gameState.user, _desktopActiveTab);
            }
        });
    },

    /**
     * Re-renders the desktop panels using the last active tab.
     * @returns {Promise<void>}
     */
    refreshDesktopPanels: () => {
        if (!_desktopPanelsEnabled) return Promise.resolve();
        return UI.updateDesktopPanels(_desktopActiveTab);
    },

    /**
     * Coalesces desktop panel refreshes triggered by UI.updateHeader(user).
     * When the panel module is already loaded, updates synchronously on the next
     * microtask / animation frame so rapid stat changes only render once.
     */
    scheduleDesktopPanelsRefresh: () => {
        if (!_desktopPanelsEnabled || !_isDesktopViewport()) return;
        if (_desktopPanelsModule && state?.gameState?.user) {
            _desktopPanelsModule.renderDesktopPanels(state.gameState.user, _desktopActiveTab);
            return;
        }
        if (_desktopRefreshScheduled) return;
        _desktopRefreshScheduled = true;
        Promise.resolve().then(() => {
            _desktopRefreshScheduled = false;
            if (_desktopPanelsEnabled && _isDesktopViewport()) {
                UI.refreshDesktopPanels();
            }
        });
    },

    /**
     * @param {string} htmlContent
     */
    renderScreen: (htmlContent) => {
        const container = _elements.gameContainer || document.getElementById('game-container');
        if (container) container.innerHTML = htmlContent;
    },

    /**
     * @param {string} title
     * @param {string} message
     * @param {function} onClose
     */
    showModal: (title, message, onClose = null) => {
        _pushCurrentModal();
        _currentModalConfig = { type: 'info', title, message, onClose };
        _renderInfoModal(title, message, onClose);
    },

    /**
     * @param {string} title
     * @param {string} message 
     * @param {string} confirmText
     * @param {function} onConfirm
     * @param {string} [cancelText='Cancel']
     * @param {function} [onCancel=null]
     */
    showConfirm: (title, message, confirmText, onConfirm, cancelText = 'Cancel', onCancel = null) => {
        _pushCurrentModal();
        _currentModalConfig = { type: 'confirm', title, message, confirmText, onConfirm, cancelText, onCancel };
        _renderConfirmModal(title, message, confirmText, onConfirm, cancelText, onCancel);
    },

    /**
     * @param {string|Object} titleOrOptions
     * @param {string} [htmlContent]
     * @param {Object} [extraOptions]
     */
    showCustomModal: (titleOrOptions, htmlContent, extraOptions = {}) => {
        _pushCurrentModal();
        let title, content, confirmText, cancelText, onConfirm, onCancel, onClose, showCloseBtn;

        if (typeof titleOrOptions === 'object' && titleOrOptions !== null) {
            title = titleOrOptions.title || '';
            content = titleOrOptions.content || titleOrOptions.htmlContent || '';
            confirmText = titleOrOptions.confirmText;
            cancelText = titleOrOptions.cancelText;
            onConfirm = titleOrOptions.onConfirm;
            onCancel = titleOrOptions.onCancel;
            onClose = titleOrOptions.onClose;
            showCloseBtn = titleOrOptions.showCloseBtn !== undefined ? titleOrOptions.showCloseBtn : true;
        } else if (typeof titleOrOptions === 'string' && titleOrOptions.trim().startsWith('<') && !htmlContent) {
            title = '';
            content = titleOrOptions;
            showCloseBtn = extraOptions?.showCloseBtn !== undefined ? extraOptions.showCloseBtn : true;
        } else {
            title = titleOrOptions || '';
            content = htmlContent || '';
            showCloseBtn = extraOptions?.showCloseBtn !== undefined ? extraOptions.showCloseBtn : true;
        }

        const opts = { title, content, confirmText, cancelText, onConfirm, onCancel, onClose, showCloseBtn };
        _currentModalConfig = { type: 'custom', options: opts };
        _renderCustomModal(opts);
    },

    /**
     * Replaces the current modal's content without pushing to the modal stack.
     * Used for transitions within the same flow (e.g., spin animation -> result).
     * @param {string} title
     * @param {string} htmlContent
     * @param {Object} [extraOptions={}]
     */
    replaceModalContent: (title, htmlContent, extraOptions = {}) => {
        let resolvedShowCloseBtn = extraOptions?.showCloseBtn;
        if (_currentModalConfig) {
            if (_currentModalConfig.type === 'custom' && _currentModalConfig.options) {
                _currentModalConfig.options.title = title;
                _currentModalConfig.options.content = htmlContent;
                _currentModalConfig.options.confirmText = null;
                _currentModalConfig.options.cancelText = null;
                _currentModalConfig.options.onConfirm = null;
                _currentModalConfig.options.onCancel = null;
                if (resolvedShowCloseBtn !== undefined) {
                    _currentModalConfig.options.showCloseBtn = resolvedShowCloseBtn;
                } else {
                    resolvedShowCloseBtn = _currentModalConfig.options.showCloseBtn;
                }
            } else {
                _currentModalConfig.title = title;
                _currentModalConfig.message = htmlContent;
            }
        }
        if (resolvedShowCloseBtn === undefined) resolvedShowCloseBtn = true;
        setModalBlockingState(resolvedShowCloseBtn === false);

        if (_elements.modalTitle) {
            _elements.modalTitle.innerText = title;
            _elements.modalTitle.textContent = title;
            if (!title) {
                _elements.modalTitle.classList.add('hidden');
            } else {
                _elements.modalTitle.classList.remove('hidden');
            }
        }
        setModalBody(htmlContent, extraOptions?.resetScroll === true);
        // Clear any existing action buttons since this is a content-only replacement
        if (_elements.modalActions) {
            _elements.modalActions.innerHTML = '';
            _elements.modalActions.classList.add('hidden');
        }
        if (_elements.modalCloseBtn) {
            if (resolvedShowCloseBtn) {
                _elements.modalCloseBtn.classList.remove('hidden');
                _elements.modalCloseBtn.onclick = () => { UI.dismissCurrentModal(); };
            } else {
                _elements.modalCloseBtn.classList.add('hidden');
            }
        }
    },

    dismissCurrentModal: () => {
        const cb = _currentModalConfig?.onCancel || _currentModalConfig?.onClose || _currentModalConfig?.options?.onCancel || _currentModalConfig?.options?.onClose;
        UI.hideModal();
        if (cb) cb();
    },
    hideModal: () => {
        _restorePreviousModal();
    },
    closeAllModals: () => {
        _modalStack.length = 0;
        _currentModalConfig = null;
        if (_elements.modalOverlay) {
            _elements.modalOverlay.classList.add('hidden');
            _elements.modalOverlay.classList.remove('flex');
        }
        restoreFocusAfterModal();
    },
    renderLoadingScreen: (title = "Loading...", subtitle = "Please wait a moment...") => {
        renderLoadingScreenImpl(UI, title, subtitle);
    },
    scrollTabIntoView: (container, activeElement, options = {}) => {
        scrollTabIntoViewImpl(container, activeElement, options);
    },
    preserveTabScroll: (container, activeElement = null, savedScrollLeft = null) => {
        preserveTabScrollImpl(container, activeElement, savedScrollLeft, UI.scrollTabIntoView);
    },
    showToast, hideToast
};