import { navigationIcon } from './navigationIcons.js';
import { Utils } from './utils.js';
import { state } from '../core/state.js';
import { SoundManager } from '../core/soundManager.js';
import { needsWorkAttention as checkWorkAttention, needsAssetsAttention as checkAssetsAttention } from '../core/recommendations.js';

export function showStatDeltaImpl(target, delta, customLabel = '', customEmoji = '', isMoney = false, { elements, desktopBodyClass, isDesktopViewport }) {
    if (!delta || isNaN(delta) || delta === 0) return;

    let container = null;
    let defaultLabel = '';
    let defaultEmoji = '';

    const useDesktopTarget = typeof document !== 'undefined'
        && document.body
        && document.body.classList.contains(desktopBodyClass)
        && isDesktopViewport();

    if (typeof target === 'string') {
        switch (target.toLowerCase()) {
            case 'health':
                container = (useDesktopTarget && document.getElementById('desktop-stat-health')) || elements.healthContainer;
                defaultLabel = 'Health';
                defaultEmoji = '❤️';
                break;
            case 'happiness':
                container = (useDesktopTarget && document.getElementById('desktop-stat-happiness')) || elements.happinessContainer;
                defaultLabel = 'Happiness';
                defaultEmoji = '😊';
                break;
            case 'smarts':
                container = (useDesktopTarget && document.getElementById('desktop-stat-smarts')) || elements.smartsContainer;
                defaultLabel = 'Smarts';
                defaultEmoji = '🧠';
                break;
            case 'looks':
                container = (useDesktopTarget && document.getElementById('desktop-stat-looks')) || elements.looksContainer;
                defaultLabel = 'Looks';
                defaultEmoji = '✨';
                break;
            case 'money':
            case 'bank':
                container = (useDesktopTarget && document.getElementById('desktop-profile-bank-wrap')) || elements.bankWrapper || elements.bank;
                defaultLabel = '';
                defaultEmoji = '💵';
                isMoney = true;
                break;
            default:
                container = document.getElementById(target);
        }
    } else if (target && target.nodeType) {
        container = target;
    }

    if (!container) return;

    const isPositive = delta > 0;
    const sign = isPositive ? '+' : '-';
    const label = customLabel || defaultLabel;
    const emoji = customEmoji || defaultEmoji;

    let text = '';
    if (isMoney) {
        const formattedAbs = Utils.formatMoney(Math.abs(delta));
        text = `${sign}${formattedAbs} ${emoji}`.trim();
        SoundManager.play(isPositive ? 'cashGain' : 'cashSpend');
    } else {
        const absVal = Math.abs(delta);
        const labelPart = label ? ` ${label}` : '';
        const emojiPart = emoji ? ` ${emoji}` : '';
        text = `${sign}${absVal}%${labelPart}${emojiPart}`.trim();
    }

    const badge = document.createElement('div');
    badge.className = `floating-stat-delta ${isPositive ? 'delta-positive' : 'delta-negative'}`;
    badge.textContent = text;

    const pulseClass = isPositive ? 'pill-pulse-pos' : 'pill-pulse-neg';
    container.classList.remove('pill-pulse-pos', 'pill-pulse-neg');
    if (container.offsetWidth !== undefined) {
        void container.offsetWidth;
    }
    container.classList.add(pulseClass);
    setTimeout(() => {
        if (container) container.classList.remove(pulseClass);
    }, 650);

    container.appendChild(badge);

    const removeBadge = () => {
        if (badge && badge.parentNode) {
            badge.parentNode.removeChild(badge);
        }
    };

    badge.addEventListener('animationend', removeBadge, { once: true });
    setTimeout(removeBadge, 1400);
}

export function resetHeaderImpl(elements, UI) {
    if (elements.headerBrand) elements.headerBrand.classList.remove('hidden');
    if (elements.headerMainRow) elements.headerMainRow.classList.add('hidden');
    if (elements.statsRibbon) elements.statsRibbon.classList.add('hidden');
    if (elements.userInfo) elements.userInfo.classList.add('hidden');
    if (elements.bankWrapper) elements.bankWrapper.classList.add('hidden');
    if (elements.storeBtn) elements.storeBtn.classList.add('hidden');
    if (elements.settingsBtn) elements.settingsBtn.classList.add('hidden');

    if (elements.name) {
        elements.name.innerHTML = '—';
        elements.name.textContent = '—';
    }
    if (elements.age) {
        elements.age.innerText = '—';
        elements.age.textContent = '—';
    }
    if (elements.healthText) {
        elements.healthText.innerText = '100%';
        elements.healthText.textContent = '100%';
    }
    if (elements.healthBarFill) elements.healthBarFill.style.width = '100%';
    if (elements.healthContainer) {
        elements.healthContainer.classList.remove('text-yellow-400', 'text-red-500');
        elements.healthContainer.classList.add('text-green-400');
    }
    if (elements.happinessText) {
        elements.happinessText.innerText = '100%';
        elements.happinessText.textContent = '100%';
    }
    if (elements.happinessBarFill) elements.happinessBarFill.style.width = '100%';
    if (elements.happinessContainer) {
        elements.happinessContainer.classList.remove('text-yellow-400', 'text-red-500');
        elements.happinessContainer.classList.add('text-amber-400');
    }
    if (elements.smartsText) {
        elements.smartsText.innerText = '50%';
        elements.smartsText.textContent = '50%';
    }
    if (elements.smartsBarFill) elements.smartsBarFill.style.width = '50%';
    if (elements.smartsContainer) {
        elements.smartsContainer.classList.remove('text-indigo-300', 'text-slate-400');
        elements.smartsContainer.classList.add('text-blue-400');
    }
    if (elements.looksText) {
        elements.looksText.innerText = '50%';
        elements.looksText.textContent = '50%';
    }
    if (elements.looksBarFill) elements.looksBarFill.style.width = '50%';
    if (elements.looksContainer) {
        elements.looksContainer.classList.remove('text-purple-300', 'text-slate-400');
        elements.looksContainer.classList.add('text-pink-400');
    }
    if (elements.bank) {
        const zeroMoney = Utils.formatMoney(0);
        elements.bank.innerText = zeroMoney;
        elements.bank.textContent = zeroMoney;
        elements.bank.classList.remove('text-red-400');
        elements.bank.classList.add('text-green-400');
    }
    if (elements.bankSublabel) {
        elements.bankSublabel.innerText = 'Bank';
        elements.bankSublabel.textContent = 'Bank';
        elements.bankSublabel.className = 'text-[10px] text-slate-400 uppercase tracking-wider font-semibold';
    }
    const avatarContainer = document.getElementById('avatar-container');
    if (avatarContainer) {
        avatarContainer.innerHTML = '<i class="fas fa-user text-slate-400 text-base"></i>';
    }
    UI.hideBottomNav();
}

export function updateBottomNavImpl(activeTab = 'home', { elements, hideBottomNavBar, UI }) {
    if (state?.gameState?.user?.lifeStatus === 'Deceased' || state?.gameState?.user?.inPrison) {
        UI.hideBottomNav();
        return;
    }

    if ((state?.gameState?.pendingFunerals && state.gameState.pendingFunerals.length > 0) ||
        (state?.gameState?.pendingTeacherReplacements && state.gameState.pendingTeacherReplacements.length > 0)) {
        UI.hideBottomNav();
        return;
    }

    UI.updateDesktopPanels(activeTab);

    const bottomNav = elements.bottomNav || document.getElementById('bottom-nav');
    if (!bottomNav) return;

    if (!UI.isBottomNavEnabled()) {
        hideBottomNavBar();
        return;
    }

    if (bottomNav._lastActiveTab && bottomNav._lastActiveTab !== activeTab) {
        SoundManager.play('uiClick');
    }
    bottomNav._lastActiveTab = activeTab;

    bottomNav.classList.remove('hidden');

    const centerBtn = elements.navBtnCenter || document.getElementById('nav-btn-center');
    const centerIcon = activeTab === 'home' ? 'age' : 'home';
    if (centerBtn && centerBtn.querySelector('[data-nav-icon]')?.dataset.navIcon !== centerIcon) {
        if (activeTab === 'home') {
            centerBtn.dataset.action = 'ageUp';
            centerBtn.className = 'btn-age-up btn-primary text-white font-bold rounded-xl shadow-lg flex flex-col items-center justify-center transition hover:brightness-110';
            centerBtn.innerHTML = '<span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Age Up +</span>';
            centerBtn.title = 'Age Up (+1 Year)';
        } else {
            centerBtn.dataset.action = 'renderLifeDashboard';
            centerBtn.className = 'btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition';
            centerBtn.innerHTML = '<span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Home</span>';
            centerBtn.title = 'Return to Dashboard & Life History';
        }
    }

    const assetsBtn = elements.navBtnAssets || document.getElementById('nav-btn-assets');
    const workBtn = elements.navBtnWork || document.getElementById('nav-btn-work');
    const socialBtn = elements.navBtnSocial || document.getElementById('nav-btn-social');
    const moreBtn = elements.navBtnMore || document.getElementById('nav-btn-more');

    const user = state?.gameState?.user;
    const setBadge = (btn, show) => {
        if (!btn) return;
        const existing = btn.querySelector('.nav-badge-dot');
        if (show && !existing) {
            const dot = document.createElement('span');
            dot.className = 'nav-badge-dot';
            btn.appendChild(dot);
        } else if (!show && existing) {
            existing.remove();
        }
    };

    const needsWorkAttention = !!(user && activeTab !== 'work' && checkWorkAttention(user));
    const needsAssetsAttention = !!(user && activeTab !== 'assets' && checkAssetsAttention(user));

    setBadge(workBtn, needsWorkAttention);
    setBadge(assetsBtn, needsAssetsAttention);

    const tabs = [
        { key: 'assets', btn: assetsBtn, tabClass: 'nav-tab-assets' },
        { key: 'work', btn: workBtn, tabClass: 'nav-tab-work' },
        { key: 'home', btn: centerBtn, tabClass: 'nav-tab-home' },
        { key: 'social', btn: socialBtn, tabClass: 'nav-tab-social' },
        { key: 'more', btn: moreBtn, tabClass: 'nav-tab-more' }
    ];

    tabs.forEach(t => {
        if (!t.btn) return;
        t.btn.classList.remove('nav-tab-active', 'nav-tab-assets', 'nav-tab-work', 'nav-tab-home', 'nav-tab-social', 'nav-tab-more');
        let icon = t.btn.querySelector('[data-nav-icon]');
        if (!icon) {
            t.btn.insertAdjacentHTML('afterbegin', navigationIcon(t.key === 'home' ? centerIcon : t.key));
            icon = t.btn.firstElementChild;
        }
        icon.classList.toggle('nav-icon-bounce', t.key === activeTab);
        t.btn.removeAttribute('aria-current');

        if (t.key === activeTab) {
            t.btn.classList.add('nav-tab-active', t.tabClass);
            if (t.key !== 'home') t.btn.setAttribute('aria-current', 'page');
        }
    });
}

export function renderLoadingScreenImpl(UI, title = "Loading...", subtitle = "Please wait a moment...") {
    UI.resetHeader();
    const html = `
    <div class="h-full flex flex-col items-center justify-center fade-in text-center p-6 select-none">
        <div class="mb-6 relative">
            <div class="absolute inset-0 bg-blue-500 blur-2xl opacity-25 rounded-full"></div>
            <i class="fas fa-globe-americas text-7xl text-blue-400 relative z-10 animate-pulse"></i>
        </div>
        <i class="fas fa-circle-notch fa-spin text-4xl text-blue-400 mb-4"></i>
        <h2 class="text-xl font-bold text-white mb-1 tracking-wide">${Utils.escapeHtml(title)}</h2>
        <p class="text-slate-400 text-sm max-w-xs leading-relaxed">${Utils.escapeHtml(subtitle)}</p>
    </div>
    `;
    UI.renderScreen(html);
}

export function scrollTabIntoViewImpl(container, activeElement, options = {}) {
    const containerEl = typeof container === 'string' ? document.getElementById(container) : container;
    if (!containerEl) return;

    const el = typeof activeElement === 'string' ? containerEl.querySelector(activeElement) : activeElement;
    if (!el) return;

    const behavior = options.behavior || 'smooth';
    const align = options.align || 'center';

    if (typeof el.getBoundingClientRect === 'function' && typeof containerEl.getBoundingClientRect === 'function') {
        const containerRect = containerEl.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();

        if (containerRect.width > 0 && elRect.width > 0) {
            if (align === 'center') {
                const targetScrollLeft = (el.offsetLeft - containerEl.offsetLeft) - (containerEl.clientWidth / 2) + (el.clientWidth / 2);
                if (typeof containerEl.scrollTo === 'function') {
                    containerEl.scrollTo({ left: Math.max(0, targetScrollLeft), behavior });
                } else {
                    containerEl.scrollLeft = Math.max(0, targetScrollLeft);
                }
                return;
            } else if (align === 'nearest') {
                if (elRect.left < containerRect.left) {
                    containerEl.scrollLeft = Math.max(0, containerEl.scrollLeft - (containerRect.left - elRect.left));
                } else if (elRect.right > containerRect.right) {
                    containerEl.scrollLeft = containerEl.scrollLeft + (elRect.right - containerRect.right);
                }
                return;
            }
        }
    }

    if (el.offsetLeft !== undefined && containerEl.clientWidth > 0) {
        const targetOffset = el.offsetLeft - (containerEl.clientWidth / 2) + ((el.offsetWidth || 0) / 2);
        containerEl.scrollLeft = Math.max(0, targetOffset);
        return;
    }

    if (typeof el.scrollIntoView === 'function') {
        try {
            el.scrollIntoView({ behavior, block: 'nearest', inline: 'center' });
        } catch (e) {}
    }
}

export function preserveTabScrollImpl(container, activeElement = null, savedScrollLeft = null, scrollFn = scrollTabIntoViewImpl) {
    const containerEl = typeof container === 'string' ? document.getElementById(container) : container;
    if (!containerEl) return;

    if (typeof savedScrollLeft === 'number' && savedScrollLeft > 0) {
        containerEl.scrollLeft = savedScrollLeft;
    }

    if (activeElement && typeof scrollFn === 'function') {
        scrollFn(containerEl, activeElement, { behavior: 'auto', align: 'center' });
    }
}

export function hideBottomNavBarImpl(elements) {
    const bottomNav = elements.bottomNav || document.getElementById('bottom-nav');
    if (bottomNav) {
        bottomNav.classList.add('hidden');
    }
    const tabs = [
        elements.navBtnAssets || document.getElementById('nav-btn-assets'),
        elements.navBtnWork || document.getElementById('nav-btn-work'),
        elements.navBtnCenter || document.getElementById('nav-btn-center'),
        elements.navBtnSocial || document.getElementById('nav-btn-social'),
        elements.navBtnMore || document.getElementById('nav-btn-more')
    ];
    tabs.forEach(btn => {
        if (!btn) return;
        btn.classList.remove('nav-tab-active', 'nav-tab-assets', 'nav-tab-work', 'nav-tab-home', 'nav-tab-social', 'nav-tab-more');
        btn.removeAttribute('aria-current');
        const icon = btn.querySelector('[data-nav-icon]');
        if (icon) icon.classList.remove('nav-icon-bounce');
        const dot = btn.querySelector('.nav-badge-dot');
        if (dot) dot.remove();
    });
}
