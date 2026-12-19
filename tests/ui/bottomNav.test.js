import { jest } from '@jest/globals';
import { navigationIcon } from '../../public/src/ui/navigationIcons.js';
import { UI } from '../../public/src/ui/ui.js';
import { state } from '../../public/src/core/state.js';
import { renderLifeDashboard, renderDeathScreen } from '../../public/src/features/player/mainScreen.js';
import { renderAssets } from '../../public/src/features/assets/assetsScreen.js';
import { renderActivities } from '../../public/src/features/career/occupationScreen.js';
import { renderRelationships } from '../../public/src/features/relationships/relationshipScreen.js';
import { renderMoreDashboard } from '../../public/src/features/more/moreScreen.js';
import { renderLoginScreen } from '../../public/src/auth/loginScreen.js';
import { renderPrisonDashboard } from '../../public/src/features/more/prisonScreen.js';

test('solid navigation artwork fits the controls and leaves focus and clicks to the button', () => {
    const drawings = new Set();
    for (const key of ['assets', 'work', 'age', 'social', 'more', 'home']) {
        const svg = new DOMParser().parseFromString(navigationIcon(key), 'image/svg+xml').documentElement;
        const size = key === 'age' ? '30' : '26';
        expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
        expect(svg.getAttribute('width')).toBe(size);
        expect(svg.getAttribute('height')).toBe(size);
        expect(svg.getAttribute('aria-hidden')).toBe('true');
        expect(svg.getAttribute('focusable')).toBe('false');
        expect(svg.classList.contains('pointer-events-none')).toBe(true);
        drawings.add(svg.innerHTML);
    }
    expect(drawings.size).toBe(6);
    expect(navigationIcon('constructor')).toBe('');
});

describe('Persistent Global Bottom Navigation & Active Tab States', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <header>
                <div id="header-brand"></div>
                <div id="header-main-row" class="hidden">
                    <div id="header-user-info" class="hidden">
                        <div id="avatar-container"></div>
                        <h1 id="header-name">Player</h1>
                        <span id="header-age">0</span>
                    </div>
                    <div id="header-bank-wrapper" class="hidden">
                        <div id="header-bank">$0</div>
                    </div>
                    <button id="header-settings-btn" class="hidden"></button>
                </div>
                <div id="header-stats-ribbon" class="hidden">
                    <div id="health-container"><span id="ui-health">100%</span></div>
                    <div id="happiness-container"><span id="ui-happiness">100%</span></div>
                    <div id="smarts-container"><span id="ui-smarts">50%</span></div>
                    <div id="looks-container"><span id="ui-looks">50%</span></div>
                </div>
            </header>

            <main id="game-container" class="flex-1 overflow-y-auto p-4 relative bg-slate-900"></main>

            <nav id="bottom-nav" class="bg-slate-800 border-t border-slate-700 px-3 py-2 shadow-lg z-10 shrink-0 hidden select-none" aria-label="Main Navigation">
                <div id="bottom-nav-container" class="w-full max-w-lg mx-auto grid grid-cols-5 gap-1.5 sm:gap-2 h-16 sm:h-18">
                    <button id="nav-btn-assets" data-action="renderAssets" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="Assets">
                        <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Assets</span>
                    </button>
                    <button id="nav-btn-work" data-action="renderActivities" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="Work & Education">
                        <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Work</span>
                    </button>
                    <button id="nav-btn-center" data-action="ageUp" class="btn-age-up btn-primary text-white font-bold rounded-xl shadow-lg flex flex-col items-center justify-center transition" title="Age Up (+1 Year)">
                        <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Age Up +</span>
                    </button>
                    <button id="nav-btn-social" data-action="renderRelationships" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="Relationships & Social">
                        <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">Social</span>
                    </button>
                    <button id="nav-btn-more" data-action="renderMoreDashboard" class="btn-nav text-slate-200 font-bold rounded-xl shadow-lg flex flex-col items-center justify-center hover:bg-slate-700 transition" title="More Options & Activities">
                        <span class="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold">More</span>
                    </button>
                </div>
            </nav>

            <div id="modal-overlay" class="fixed inset-0 bg-black/80 hidden items-center justify-center z-50">
                <div>
                    <h2 id="modal-title"></h2>
                    <div id="modal-content"></div>
                    <div id="modal-actions"></div>
                    <button id="modal-close-btn"></button>
                </div>
            </div>
        `;

        state.gameState = {
            user: {
                username: 'Jordan Chase',
                name: 'Jordan Chase',
                age: 22,
                money: 25000,
                city: 'New York',
                country: 'United States',
                health: 90,
                happiness: 85,
                smarts: 80,
                looks: 75,
                jobTitle: 'Software Engineer',
                jobSalary: 85000,
                jobPerformance: 70,
                assets: [],
                relationships: [],
                purchases: []
            },
            lifeLog: [
                { age: 22, events: [{ msg: 'Started working as Software Engineer', color: 'text-blue-400 font-bold' }] }
            ]
        };
    });

    test('UI.updateBottomNav("home") renders Age Up button and activates home center tab', () => {
        UI.updateBottomNav('home');

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');
        const assetsBtn = document.getElementById('nav-btn-assets');
        const workBtn = document.getElementById('nav-btn-work');
        const socialBtn = document.getElementById('nav-btn-social');
        const moreBtn = document.getElementById('nav-btn-more');

        expect(bottomNav.classList.contains('hidden')).toBe(false);
        expect(centerBtn.dataset.action).toBe('ageUp');
        expect(centerBtn.textContent).toContain('Age Up +');
        expect(centerBtn.classList.contains('btn-age-up')).toBe(true);
        expect(centerBtn.classList.contains('btn-primary')).toBe(true);
        expect(centerBtn.classList.contains('nav-tab-active')).toBe(true);
        expect(centerBtn.classList.contains('nav-tab-home')).toBe(true);

        const centerIcon = centerBtn.querySelector('[data-nav-icon]');
        expect([...bottomNav.querySelectorAll('[data-nav-icon]')].map(svg => svg.dataset.navIcon))
            .toEqual(['assets', 'work', 'age', 'social', 'more']);
        expect(centerIcon.dataset.navIcon).toBe('age');
        expect(centerIcon.classList.contains('nav-icon-bounce')).toBe(true);

        // Other buttons should not have active tab state
        expect(assetsBtn.classList.contains('nav-tab-active')).toBe(false);
        expect(workBtn.classList.contains('nav-tab-active')).toBe(false);
        expect(socialBtn.classList.contains('nav-tab-active')).toBe(false);
        expect(moreBtn.classList.contains('nav-tab-active')).toBe(false);
    });

    test('UI.updateBottomNav("assets") transforms Center button into Home and highlights Assets tab', () => {
        UI.updateBottomNav('assets');

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');
        const assetsBtn = document.getElementById('nav-btn-assets');
        const workBtn = document.getElementById('nav-btn-work');

        expect(bottomNav.classList.contains('hidden')).toBe(false);

        // Center button becomes "Home" on non-homepage views
        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(centerBtn.textContent).toContain('Home');
        expect(centerBtn.classList.contains('btn-nav')).toBe(true);
        expect(centerBtn.classList.contains('btn-age-up')).toBe(false);
        expect(centerBtn.querySelector('[data-nav-icon]').dataset.navIcon).toBe('home');

        // Assets button is highlighted with active glow & bounce
        expect(assetsBtn.getAttribute('aria-current')).toBe('page');
        expect(bottomNav.querySelectorAll('[data-nav-icon]')).toHaveLength(5);
        expect(assetsBtn.classList.contains('nav-tab-active')).toBe(true);
        expect(assetsBtn.classList.contains('nav-tab-assets')).toBe(true);
        expect(assetsBtn.querySelector('[data-nav-icon]').classList.contains('nav-icon-bounce')).toBe(true);

        // Other tabs inactive
        expect(centerBtn.classList.contains('nav-tab-active')).toBe(false);
        expect(workBtn.classList.contains('nav-tab-active')).toBe(false);
    });

    test('UI.updateBottomNav("work") highlights Work tab and maintains Home Center button', () => {
        UI.updateBottomNav('work');

        const centerBtn = document.getElementById('nav-btn-center');
        const workBtn = document.getElementById('nav-btn-work');
        const assetsBtn = document.getElementById('nav-btn-assets');

        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(centerBtn.textContent).toContain('Home');

        expect(workBtn.classList.contains('nav-tab-active')).toBe(true);
        expect(workBtn.classList.contains('nav-tab-work')).toBe(true);
        expect(workBtn.querySelector('[data-nav-icon]').classList.contains('nav-icon-bounce')).toBe(true);

        expect(assetsBtn.classList.contains('nav-tab-active')).toBe(false);
    });

    test('UI.updateBottomNav("social") highlights Social tab and maintains Home Center button', () => {
        UI.updateBottomNav('social');

        const centerBtn = document.getElementById('nav-btn-center');
        const socialBtn = document.getElementById('nav-btn-social');

        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(centerBtn.textContent).toContain('Home');

        expect(socialBtn.classList.contains('nav-tab-active')).toBe(true);
        expect(socialBtn.classList.contains('nav-tab-social')).toBe(true);
        expect(socialBtn.querySelector('[data-nav-icon]').classList.contains('nav-icon-bounce')).toBe(true);
    });

    test('UI.updateBottomNav("more") highlights More tab and maintains Home Center button', () => {
        UI.updateBottomNav('more');

        const centerBtn = document.getElementById('nav-btn-center');
        const moreBtn = document.getElementById('nav-btn-more');

        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(centerBtn.textContent).toContain('Home');

        expect(moreBtn.classList.contains('nav-tab-active')).toBe(true);
        expect(moreBtn.classList.contains('nav-tab-more')).toBe(true);
        expect(moreBtn.querySelector('[data-nav-icon]').classList.contains('nav-icon-bounce')).toBe(true);
    });

    test('refreshing a tab preserves focus, artwork and badges while the center switches actions', () => {
        state.gameState.user.jobTitle = null;
        const nav = document.getElementById('bottom-nav');
        const assets = document.getElementById('nav-btn-assets');
        const center = document.getElementById('nav-btn-center');
        UI.updateBottomNav('assets');
        assets.focus();
        const icons = [...nav.querySelectorAll('[data-nav-icon]')];
        UI.updateBottomNav('assets');
        expect(document.activeElement).toBe(assets);
        expect(nav.querySelectorAll('[data-nav-icon]')).toHaveLength(5);
        icons.forEach(icon => expect(nav.contains(icon)).toBe(true));
        expect(nav.querySelectorAll('#nav-btn-work .nav-badge-dot')).toHaveLength(1);
        expect(center.dataset.action).toBe('renderLifeDashboard');
        UI.updateBottomNav('work');
        expect(nav.querySelector('#nav-btn-work .nav-badge-dot')).toBeNull();
        expect(nav.querySelectorAll('[aria-current]')).toHaveLength(1);
        expect(assets.hasAttribute('aria-current')).toBe(false);
        UI.hideBottomNav();
        expect(nav.querySelector('[aria-current], .nav-icon-bounce, .nav-badge-dot')).toBeNull();
        UI.updateBottomNav('home');
        expect(center.dataset.action).toBe('ageUp');
        expect(center.querySelector('[data-nav-icon="age"]')).not.toBeNull();
    });

    test('UI.hideBottomNav hides the bottom navigation bar and clears tab states', () => {
        UI.updateBottomNav('work');
        expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(false);

        UI.hideBottomNav();

        const bottomNav = document.getElementById('bottom-nav');
        expect(bottomNav.classList.contains('hidden')).toBe(true);
        expect(document.getElementById('nav-btn-work').classList.contains('nav-tab-active')).toBe(false);
    });

    test('renderLifeDashboard activates home tab and renders dashboard cleanly', () => {
        renderLifeDashboard(state.gameState);

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');

        expect(bottomNav.classList.contains('hidden')).toBe(false);
        expect(centerBtn.dataset.action).toBe('ageUp');
        expect(centerBtn.textContent).toContain('Age Up +');
        expect(centerBtn.classList.contains('nav-tab-active')).toBe(true);
    });

    test('renderDeathScreen hides the persistent bottom navigation bar', () => {
        UI.updateBottomNav('home');
        renderDeathScreen(state.gameState.user, 'Old Age');

        const bottomNav = document.getElementById('bottom-nav');
        expect(bottomNav.classList.contains('hidden')).toBe(true);
    });

    test('renderAssets activates the assets tab with Home center button', () => {
        renderAssets();

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');
        const assetsBtn = document.getElementById('nav-btn-assets');

        expect(bottomNav.classList.contains('hidden')).toBe(false);
        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(assetsBtn.classList.contains('nav-tab-active')).toBe(true);
    });

    test('renderActivities activates the work tab with Home center button', () => {
        renderActivities();

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');
        const workBtn = document.getElementById('nav-btn-work');

        expect(bottomNav.classList.contains('hidden')).toBe(false);
        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(workBtn.classList.contains('nav-tab-active')).toBe(true);
    });

    test('renderRelationships activates the social tab with Home center button', () => {
        renderRelationships();

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');
        const socialBtn = document.getElementById('nav-btn-social');

        expect(bottomNav.classList.contains('hidden')).toBe(false);
        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(socialBtn.classList.contains('nav-tab-active')).toBe(true);
    });

    test('renderMoreDashboard activates the more tab with Home center button', () => {
        renderMoreDashboard();

        const bottomNav = document.getElementById('bottom-nav');
        const centerBtn = document.getElementById('nav-btn-center');
        const moreBtn = document.getElementById('nav-btn-more');

        expect(bottomNav.classList.contains('hidden')).toBe(false);
        expect(centerBtn.dataset.action).toBe('renderLifeDashboard');
        expect(moreBtn.classList.contains('nav-tab-active')).toBe(true);
    });

    test('renderLoginScreen and renderPrisonDashboard hide the bottom navigation bar', () => {
        UI.updateBottomNav('home');
        renderLoginScreen();
        expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);

        state.gameState.user.inPrison = true;
        UI.updateBottomNav('home');
        renderPrisonDashboard();
        expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
    });

    describe('Optional Bottom Navigation Preference', () => {
        beforeEach(() => {
            localStorage.clear();
        });

        test('UI.isBottomNavEnabled returns true by default and false when toggled off', () => {
            expect(UI.isBottomNavEnabled()).toBe(true);

            localStorage.setItem('life_game_bottom_nav', 'false');
            expect(UI.isBottomNavEnabled()).toBe(false);

            localStorage.setItem('life_game_bottom_nav', 'true');
            expect(UI.isBottomNavEnabled()).toBe(true);
        });

        test('UI.updateBottomNav keeps bottom-nav hidden when disabled in preferences', () => {
            localStorage.setItem('life_game_bottom_nav', 'false');

            UI.updateBottomNav('home');
            const bottomNav = document.getElementById('bottom-nav');
            expect(bottomNav.classList.contains('hidden')).toBe(true);

            UI.updateBottomNav('assets');
            expect(bottomNav.classList.contains('hidden')).toBe(true);
        });

        test('renderLifeDashboard renders inline 5-button action bar when bottom nav is disabled in settings', () => {
            localStorage.setItem('life_game_bottom_nav', 'false');

            renderLifeDashboard(state.gameState);

            const bottomNav = document.getElementById('bottom-nav');
            expect(bottomNav.classList.contains('hidden')).toBe(true);

            const gameContainer = document.getElementById('game-container');
            expect(gameContainer.innerHTML).toContain('data-action="renderAssets"');
            expect(gameContainer.innerHTML).toContain('data-action="renderActivities"');
            expect([...gameContainer.querySelectorAll('.mobile-inline-nav [data-nav-icon]')].map(svg => svg.dataset.navIcon))
                .toEqual(['assets', 'work', 'age', 'social', 'more']);
            expect(gameContainer.innerHTML).toContain('data-action="ageUp"');
            expect(gameContainer.innerHTML).toContain('data-action="renderRelationships"');
            expect(gameContainer.innerHTML).toContain('data-action="renderMoreDashboard"');
        });

        test('renderLifeDashboard does not render inline 5-button action bar when bottom nav is enabled (default)', () => {
            localStorage.setItem('life_game_bottom_nav', 'true');

            renderLifeDashboard(state.gameState);

            const bottomNav = document.getElementById('bottom-nav');
            expect(bottomNav.classList.contains('hidden')).toBe(false);

            const gameContainer = document.getElementById('game-container');
            // The container shouldn't have inline action buttons
            const inlineAgeUp = gameContainer.querySelector('[data-action="ageUp"]');
            expect(inlineAgeUp).toBeNull();
        });
    });

    describe('Modal, Deceased & Funeral Screen Navigation Locks', () => {
        test('UI.isModalOpen accurately reports modal overlay open/closed lifecycle', () => {
            expect(UI.isModalOpen()).toBe(false);

            UI.showModal('Test Title', 'Test Content');
            expect(UI.isModalOpen()).toBe(true);

            UI.hideModal();
            expect(UI.isModalOpen()).toBe(false);

            UI.showCustomModal({ title: 'Custom Title', content: 'Custom Content' });
            expect(UI.isModalOpen()).toBe(true);

            UI.closeAllModals();
            expect(UI.isModalOpen()).toBe(false);
        });

        test('UI.updateBottomNav suppresses bottom-nav when character is deceased', () => {
            state.gameState.user.lifeStatus = 'Deceased';

            UI.updateBottomNav('home');
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);

            UI.updateBottomNav('assets');
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);

            UI.updateBottomNav('work');
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
        });

        test('UI.updateBottomNav suppresses bottom-nav when funerals or teacher replacements are pending', () => {
            state.gameState.pendingFunerals = [{ id: 'rel_1', name: 'Grandmother', type: 'Grandmother' }];

            UI.updateBottomNav('home');
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);

            state.gameState.pendingFunerals = [];
            state.gameState.pendingTeacherReplacements = [{ deceasedTeacherName: 'Mr. White' }];

            UI.updateBottomNav('work');
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
        });

        test('Feature screens lock to Death Screen when character is deceased', () => {
            state.gameState.user.lifeStatus = 'Deceased';
            state.gameState.user.deathCause = 'Heart Attack';

            renderAssets();
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
            expect(document.getElementById('game-container').innerHTML).toContain('You Died');

            renderActivities();
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
            expect(document.getElementById('game-container').innerHTML).toContain('You Died');

            renderRelationships();
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
            expect(document.getElementById('game-container').innerHTML).toContain('You Died');

            renderMoreDashboard();
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
            expect(document.getElementById('game-container').innerHTML).toContain('You Died');

            renderLifeDashboard();
            expect(document.getElementById('bottom-nav').classList.contains('hidden')).toBe(true);
            expect(document.getElementById('game-container').innerHTML).toContain('You Died');
        });
    });

    describe('UI Polish: Snapshot Strip, Contextual Nav Badges & Conditional Back Buttons', () => {
        test('renderLifeDashboard renders #dashboard-snapshot-strip, .current-age-log-card, and .timeline-dot', () => {
            renderLifeDashboard(state.gameState);

            const snapshotStrip = document.getElementById('dashboard-snapshot-strip');
            expect(snapshotStrip).not.toBeNull();
            expect(snapshotStrip.textContent).toContain('Software Engineer');

            const currentAgeCard = document.querySelector('.current-age-log-card');
            expect(currentAgeCard).not.toBeNull();
            expect(currentAgeCard.textContent).toMatch(/Age 22\s*• Now/);

            const timelineDot = document.querySelector('.timeline-dot');
            expect(timelineDot).not.toBeNull();
        });

        test('UI.updateBottomNav renders contextual .nav-badge-dot on Work and Assets tabs when attention needed', () => {
            // Unemployed adult -> Work badge dot
            state.gameState.user.jobTitle = null;
            state.gameState.user.age = 24;
            state.gameState.user.isStudent = false;
            state.gameState.user.hasBusiness = false;

            // Property with buyer offer -> Assets badge dot
            state.gameState.user.assets = [
                { name: 'Condo', type: 'Property', condition: 80, hasBuyerOffer: true }
            ];

            UI.updateBottomNav('home');

            const workBtn = document.getElementById('nav-btn-work');
            const assetsBtn = document.getElementById('nav-btn-assets');
            expect(workBtn.querySelector('.nav-badge-dot')).not.toBeNull();
            expect(assetsBtn.querySelector('.nav-badge-dot')).not.toBeNull();

            // Clear conditions -> dots removed
            state.gameState.user.jobTitle = 'Accountant';
            state.gameState.user.assets = [{ name: 'Condo', type: 'Property', condition: 90, hasBuyerOffer: false }];
            UI.updateBottomNav('home');
            expect(workBtn.querySelector('.nav-badge-dot')).toBeNull();
            expect(assetsBtn.querySelector('.nav-badge-dot')).toBeNull();
        });

        test('Root tab screens omit redundant Back to Dashboard button when bottom nav is enabled, and show it when disabled', () => {
            localStorage.setItem('life_game_bottom_nav', 'true');
            renderAssets();
            expect(document.getElementById('game-container').innerHTML).not.toContain('Back to Dashboard');

            renderActivities();
            expect(document.getElementById('game-container').innerHTML).not.toContain('Back to Dashboard');

            renderRelationships();
            expect(document.getElementById('game-container').innerHTML).not.toContain('Back to Dashboard');

            renderMoreDashboard();
            expect(document.getElementById('game-container').innerHTML).not.toContain('Back to Dashboard');

            // When disabled -> Back to Dashboard is shown
            localStorage.setItem('life_game_bottom_nav', 'false');
            renderAssets();
            expect(document.getElementById('game-container').innerHTML).toContain('Back to Dashboard');
        });

        test('renderLifeDashboard scrolls #life-history-scroll to the user current age (top of newest-first lifeLog) instead of Age 0', () => {
            state.gameState.user.age = 22;
            state.gameState.lifeLog = [
                { age: 22, events: [{ msg: 'Promoted at work', color: 'text-green-400' }] },
                { age: 21, events: [{ msg: 'Graduated university', color: 'text-blue-400' }] },
                { age: 0, events: [{ msg: 'Born in New York', color: 'text-slate-400' }] }
            ];

            renderLifeDashboard(state.gameState);

            const scrollEl = document.getElementById('life-history-scroll');
            expect(scrollEl).not.toBeNull();
            // Simulate a tall scrollable container where scrollHeight > 0
            Object.defineProperty(scrollEl, 'scrollHeight', { value: 900, configurable: true });
            scrollEl.scrollTop = 900;

            // Re-render dashboard (as happens on ageUp) and verify scrollTop resets to 0 (Age 22)
            renderLifeDashboard(state.gameState);
            const updatedScrollEl = document.getElementById('life-history-scroll');
            expect(updatedScrollEl.scrollTop).toBe(0);
            const firstLogCard = updatedScrollEl.querySelector('[data-log-age]');
            expect(firstLogCard.getAttribute('data-log-age')).toBe('22');
            expect(firstLogCard.classList.contains('current-age-log-card')).toBe(true);
        });

        test('renderLifeDashboard isolates #life-history-header from #life-history-scroll inside #life-history-card so age sections scroll below the header without overlap', () => {
            state.gameState.user.age = 29;
            state.gameState.lifeLog = [
                { age: 29, events: [{ msg: 'Promoted to Corporal! New salary: $62,500/yr.', color: 'text-amber-400' }] },
                { age: 28, events: [{ msg: 'Served honorably.', color: 'text-emerald-400' }] }
            ];

            renderLifeDashboard(state.gameState);

            const card = document.getElementById('life-history-card');
            expect(card).not.toBeNull();

            const header = document.getElementById('life-history-header');
            expect(header).not.toBeNull();
            expect(header.textContent.trim()).toBe('Life History');

            const scrollEl = document.getElementById('life-history-scroll');
            expect(scrollEl).not.toBeNull();

            // Header is outside and above the scroll container
            const search = document.getElementById('life-log-search-input');
            expect(header.nextElementSibling).toBe(search);
            expect(header.parentElement.parentElement).toBe(card);
            expect(header.parentElement.nextElementSibling.id).toBe('life-log-toolbar');
            expect(document.getElementById('mobile-next-steps-bar')).toBeNull();
            expect(scrollEl.parentElement).toBe(card);
            expect(scrollEl.contains(header)).toBe(false);

            // Scroll container only holds the age sections below the header
            const ageCards = scrollEl.querySelectorAll('[data-log-age]');
            expect(ageCards.length).toBe(2);
            expect(ageCards[0].getAttribute('data-log-age')).toBe('29');
        });
    });
});
