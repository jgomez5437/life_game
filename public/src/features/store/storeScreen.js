import { state, hasPurchasedPack, setVerifiedPurchases } from '../../core/state.js';
export { hasPurchasedPack };
import { saveGame } from '../../core/main.js';
import { getAuthToken, login } from '../../auth/auth.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { onVipPurchased, resolveAdState } from '../../core/adManager.js';
export {
    renderGodModeModal,
    maxGodModeStats,
    applyGodModeStats,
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
    godModeTriggerEvent
} from './godModeModal.js';

const get = id => document.getElementById(id);

export const STORE_PACKS = [
    {
        id: 'god_mode',
        title: 'God Mode & Stat Editor',
        category: 'perk',
        price: '$2.99',
        badge: 'Popular',
        badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        icon: 'fa-bolt text-amber-400',
        desc: 'Take complete control of your life. Edit stats, avatar appearances for yourself & social circle, and stats on demand.',
        features: [
            'Instant Stat Maxing & Tuning (Health, Happiness, Smarts, Looks)',
            'Full Avatar Appearance Editor for Yourself & Social Circle',
            'Edit Hair, Skin, Eyes, Face & Accessories for Family & Partners',
            'Unlocked Cheats & Custom Life Events Menu'
        ],
        status: 'available'
    },
    {
        id: 'instant_diplomas',
        title: 'Instant Diplomas',
        category: 'perk',
        price: '$1.99',
        badge: 'New',
        badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
        icon: 'fa-graduation-cap text-blue-400',
        desc: 'Bypass years of study and instantly obtain High School, University, and Graduate degrees.',
        features: [
            'Instant University Major Enrollment & Graduation',
            'Graduate Law, Medical & Business School Degrees',
            'Skip Academic Requirements & Entrance Exams',
            'Zero Tuition Debt & Instant Fast-Track'
        ],
        status: 'available'
    },
    {
        id: 'time_machine',
        title: 'Time Machine & Multi-Save Slots',
        category: 'perk',
        price: '$1.99',
        badge: 'Best Value',
        badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
        icon: 'fa-hourglass-half text-cyan-400',
        desc: 'Never lose a great life to an accidental mistake. Rewind years or branch save files anytime.',
        features: [
            'Rewind Life up to 5 Years',
            'Up to 10 Multi-Save Branch Slots',
            'Undo Catastrophic Life Events & Deaths',
            'Infinite Legacy Reincarnation Vault'
        ],
        status: 'available'
    },
    {
        id: 'mafia_syndicate',
        title: 'Mafia Crime Syndicate Career',
        category: 'career',
        price: '$2.99',
        badge: 'New',
        badgeColor: 'bg-red-500/20 text-red-300 border-red-500/40',
        icon: 'fa-user-ninja text-red-400',
        desc: 'Join La Cosa Nostra and rise from street Muscle to the Don. A high-risk, high-reward life of crime.',
        features: [
            'Exclusive Premium Career Track',
            'Commit 5 unique crimes (Shakedowns, Smuggling, Assassinations)',
            'Earn millions as a Mafia Boss',
            'Retain your underworld status even if you go to prison'
        ],
        status: 'available'
    },
    {
        id: 'athlete_pack',
        title: 'Athlete & Pro Sports',
        category: 'career',
        price: '$3.99',
        badge: 'New',
        badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        icon: 'fa-football-ball text-emerald-400',
        desc: 'Draft into professional sports leagues. Win championship rings, sign multi-million dollar contracts, and enter the Hall of Fame.',
        features: [
            'Pro Football, Basketball, Soccer & Baseball Leagues',
            'Sign pro contracts earned through university sports',
            'Draft Combine & Mega Contract Negotiations',
            'Championship Rings & MVP Trophies',
            'Endorsement Deals & Sports Hall of Fame'
        ],
        status: 'available'
    },
    {
        id: 'vip_supporter',
        title: 'VIP Supporter & Unique Theme',
        category: 'cosmetic',
        price: '$4.99',
        badge: 'VIP',
        badgeColor: 'bg-amber-400/20 text-amber-200 border-amber-400/40',
        icon: 'fa-gem text-amber-300',
        desc: 'Support ongoing game development and unlock exclusive UI themes and VIP perks.',
        features: [
            '100% Ad-Free Experience',
            'Golden VIP Supporter Profile Badge',
            'Exclusive Onyx & Gold Luxury UI Themes',
            'Priority Access to New Expansion Betas'
        ],
        status: 'available'
    },
    {
        id: 'artist_pack',
        title: 'Artist & Creative Industry',
        category: 'career',
        price: '$3.99',
        badge: 'Career Pack',
        badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
        icon: 'fa-paint-brush text-purple-400',
        desc: 'Become a world-renowned painter, sculptor, or digital artist. Showcase masterpieces in galleries and host auctions.',
        features: [
            'Paint & Sculpt Famous Masterpieces',
            'Host Art Gallery Exhibitions & Auctions',
            'Sell Prints & Collect Lifelong Royalties',
            'Build Creative Fame & Art Critic Reputation'
        ],
        status: 'coming_soon'
    },
    {
        id: 'politician_pack',
        title: 'Politician & Head of State',
        category: 'career',
        price: '$3.99',
        badge: 'Career Pack',
        badgeColor: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
        icon: 'fa-landmark text-yellow-400',
        desc: 'Climb 6 country-localized offices from School Board Director to Head of State. Debate rivals, pass real laws, and lead your nation.',
        features: [
            '6 Electable Tiers: School Board, Council, Mayor, Senator/MP, Governor & Head of State',
            'Country-Localized Office Titles Across All 21 Nations',
            'Campaigns, PAC vs Grassroots Fundraising & 3-Question Live Debates',
            'Enact Real Tax, Healthcare & Business Laws + Diplomatic Summits'
        ],
        status: 'available'
    }
];

let currentActiveTab = 'all';

/**
 * Renders the primary Store Hub screen.
 */
export function renderStoreScreen(activeCategory = null) {
    if (activeCategory) {
        currentActiveTab = activeCategory === 'perk' || activeCategory === 'cosmetic' ? 'perks_vip' : activeCategory;
    }

    const user = state.gameState?.user;
    if (user && !user.purchases) {
        user.purchases = [];
    }

    const availablePacks = STORE_PACKS.filter(p => p.status !== 'coming_soon');
    const comingSoonPacks = STORE_PACKS.filter(p => p.status === 'coming_soon');

    const filteredPacks = availablePacks.filter(pack => {
        if (currentActiveTab === 'perks_vip') return pack.category === 'perk' || pack.category === 'cosmetic';
        if (currentActiveTab === 'career') return pack.category === 'career';
        return true;
    });

    const comingSoonHtml = comingSoonPacks.length > 0 && currentActiveTab === 'all' ? `
        <details class="bg-slate-900/60 border border-slate-700/70 rounded-2xl p-3">
            <summary class="cursor-pointer select-none flex items-center justify-between text-xs font-bold text-slate-300 hover:text-white">
                <span class="flex items-center gap-2"><i class="fas fa-clock text-amber-400"></i> Coming Soon (${comingSoonPacks.length} Expansions)</span>
                <span class="text-[10px] text-amber-400 uppercase font-extrabold">Preview</span>
            </summary>
            <div class="space-y-2.5 mt-3">
                ${comingSoonPacks.map(pack => renderPackCard(pack)).join('')}
            </div>
        </details>
    ` : '';

    const storeHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <!-- Top Navigation Header -->
            <div class="mb-3 flex items-center justify-between">
                <button type="button" data-action="renderMoreDashboard" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to More
                </button>
                <button type="button" data-action="restorePurchases" class="text-xs text-amber-400 hover:text-amber-300 font-semibold px-2.5 py-1.5 rounded-lg border border-amber-500/30 hover:bg-amber-500/10 transition">
                    <i class="fas fa-sync-alt mr-1"></i> Restore Purchases
                </button>
            </div>

            <!-- Banner Header -->
            <div class="bg-gradient-to-r from-amber-900/40 via-purple-900/40 to-slate-800 border border-amber-500/30 rounded-2xl p-3.5 mb-3 shadow-xl relative overflow-hidden">
                <div class="flex items-center justify-between gap-3">
                    <div>
                        <div class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 mb-0.5">
                            <i class="fas fa-store"></i> Expansion Marketplace
                        </div>
                        <h2 class="text-xl font-extrabold text-white leading-tight">The Spot</h2>
                    </div>
                    <i class="fas fa-gem text-3xl text-amber-300/30 shrink-0"></i>
                </div>
            </div>

            <!-- 3-Tab Filter Switcher -->
            <div id="store-tab-nav" class="grid grid-cols-3 gap-1.5 p-1 bg-slate-900 border border-slate-700/80 rounded-xl mb-3">
                ${renderTabButton('all', 'All')}
                ${renderTabButton('perks_vip', 'Perks &amp; VIP')}
                ${renderTabButton('career', 'Career Packs')}
            </div>

            <!-- Store Cards List -->
            <div class="flex-1 overflow-y-auto pr-1 space-y-2.5 pb-6">
                ${filteredPacks.length > 0 ? filteredPacks.map(pack => renderPackCard(pack)).join('') : `
                    <div class="text-center py-10 bg-slate-800/50 rounded-xl border border-slate-700/50">
                        <i class="fas fa-box-open text-3xl text-slate-600 mb-2"></i>
                        <p class="text-slate-400 text-sm">No items found in this category.</p>
                    </div>
                `}
                ${comingSoonHtml}
            </div>
        </div>
    `;

    const prevScrollLeft = document.getElementById('store-tab-nav')?.scrollLeft;

    UI.renderScreen(storeHTML);
    UI.updateBottomNav('more');
    UI.preserveTabScroll('store-tab-nav', `[data-action="filterStoreCategory"][data-args*="${currentActiveTab}"]`, prevScrollLeft);
}

function renderTabButton(tabId, label) {
    const isActive = currentActiveTab === tabId;
    return `
        <button type="button" data-action="filterStoreCategory" data-args="'${tabId}'"
            class="py-2 px-2 rounded-lg text-xs font-bold whitespace-nowrap transition flex items-center justify-center ${
                isActive 
                ? 'bg-amber-500 text-slate-950 shadow-sm' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }">
            ${label}
        </button>
    `;
}

function getOwnedCtaHtml(packId) {
    if (packId === 'instant_diplomas') {
        return `<button type="button" data-action="renderInstantDiplomaHub" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition flex items-center gap-1 shrink-0"><i class="fas fa-graduation-cap"></i> Use Perk</button>`;
    }
    if (packId === 'god_mode') {
        return `<button type="button" data-action="openGodModeHubModal" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition flex items-center gap-1 shrink-0"><i class="fas fa-bolt"></i> Use Perk</button>`;
    }
    if (packId === 'vip_supporter') {
        return `<button type="button" data-action="renderVipLoungeModal" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition flex items-center gap-1 shrink-0"><i class="fas fa-gem"></i> VIP Lounge</button>`;
    }
    if (packId === 'time_machine') {
        return `<button type="button" data-action="openTimeMachineModal" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 transition flex items-center gap-1 shrink-0"><i class="fas fa-hourglass-half"></i> Use Perk</button>`;
    }
    if (packId === 'politician_pack') {
        return `<button type="button" data-action="openPoliticianHub" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30 transition flex items-center justify-center gap-1 shrink-0"><i class="fas fa-landmark"></i> Open Politics</button>`;
    }
    return `<button type="button" data-action="renderActivities" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 transition flex items-center gap-1 shrink-0"><i class="fas fa-briefcase"></i> Open Work</button>`;
}

function renderPackCard(pack) {
    const isOwned = hasPurchasedPack(pack.id);
    const isComingSoon = pack.status === 'coming_soon';

    const ctaHtml = isOwned
        ? getOwnedCtaHtml(pack.id)
        : isComingSoon
            ? `<button type="button" data-action="previewPackDetails" data-args="'${pack.id}'" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition shrink-0">View Details</button>`
            : `<button type="button" data-action="buyPack" data-args="'${pack.id}'" class="px-3.5 py-1.5 rounded-xl text-xs font-extrabold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-sm transition shrink-0">${pack.price}</button>`;

    const statusBadge = isOwned
        ? `<span class="text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">Owned</span>`
        : `<span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border ${pack.badgeColor}">${pack.badge}</span>`;

    return `
        <div class="bg-slate-800/90 border ${isOwned ? 'border-emerald-500/40' : 'border-slate-700'} rounded-2xl p-3.5 shadow hover:border-slate-500 transition flex items-center justify-between gap-3">
            <button type="button" data-action="previewPackDetails" data-args="'${pack.id}'" class="flex items-center gap-3 min-w-0 flex-1 text-left">
                <div class="w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center text-lg shrink-0">
                    <i class="fas ${pack.icon}"></i>
                </div>
                <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <h3 class="font-bold text-white text-sm leading-tight truncate">${pack.title}</h3>
                        ${statusBadge}
                    </div>
                    <p class="text-[11px] text-slate-400 mt-0.5 truncate">${pack.desc}</p>
                </div>
            </button>
            ${ctaHtml}
        </div>
    `;
}

/**
 * Switch store category tab
 */
export function filterStoreCategory(category) {
    renderStoreScreen(category);
    UI.scrollTabIntoView('store-tab-nav', `[data-action="filterStoreCategory"][data-args*="${currentActiveTab}"]`, { behavior: 'smooth', align: 'center' });
}

/**
 * Opens detailed modal for a specific pack
 */
export function previewPackDetails(packId) {
    const pack = STORE_PACKS.find(p => p.id === packId);
    if (!pack) return;

    const isOwned = hasPurchasedPack(packId);
    const isComingSoon = pack.status === 'coming_soon';

    const modalContent = `
        <div class="space-y-4">
            <div class="flex items-center gap-3.5 bg-slate-900 p-3.5 rounded-xl border border-slate-700">
                <div class="w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-2xl">
                    <i class="fas ${pack.icon}"></i>
                </div>
                <div>
                    <h3 class="font-bold text-white text-base">${pack.title}</h3>
                    <div class="text-xs font-bold text-amber-400 mt-0.5">${pack.price} • ${pack.category.toUpperCase()} ${isComingSoon ? '• VIP BETA PREVIEW' : ''}</div>
                </div>
            </div>

            <p class="text-xs text-slate-300 leading-relaxed">${pack.desc}</p>

            <div>
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">What's Included:</h4>
                <ul class="space-y-2 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    ${pack.features.map(f => `
                        <li class="text-xs text-slate-200 flex items-start gap-2">
                            <i class="fas fa-check-circle text-amber-400 mt-0.5 shrink-0"></i>
                            <span>${f}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        </div>
    `;

    const ownedActionLabel = {
        instant_diplomas: 'Open Instant Diploma Hub',
        god_mode: 'Open God Mode Studio',
        vip_supporter: 'Open VIP Lounge',
        time_machine: 'Open Time Machine',
        mafia_syndicate: 'Open Work Hub',
        athlete_pack: 'Open Work Hub',
        politician_pack: 'Open Politics Hub'
    };

    const confirmText = isOwned
        ? (ownedActionLabel[pack.id] || null)
        : isComingSoon
            ? null
            : `Unlock for ${pack.price}`;

    UI.showCustomModal({
        title: pack.title,
        content: modalContent,
        confirmText,
        cancelText: null,
        showCloseBtn: true,
        onConfirm: confirmText ? () => {
            if (!isOwned && !isComingSoon) {
                buyPack(packId);
            } else if (pack.id === 'instant_diplomas') {
                import('../education/instantDiploma.js').then(m => m.renderInstantDiplomaHub());
            } else if (pack.id === 'god_mode') {
                import('./godModeModal.js').then(m => m.openGodModeHubModal());
            } else if (pack.id === 'vip_supporter') {
                import('./vipLounge.js').then(m => m.renderVipLoungeModal());
            } else if (pack.id === 'time_machine') {
                import('../../core/timeMachine.js').then(m => m.renderTimeMachineModal());
            } else if (pack.id === 'mafia_syndicate' || pack.id === 'athlete_pack') {
                import('../career/occupationScreen.js').then(m => m.renderActivities());
            } else if (pack.id === 'politician_pack') {
                import('../career/politicianScreen.js').then(m => m.openPoliticianHub());
            }
        } : null
    });
}

// A store action can start from a card, a preview or a locked feature.
// Serialize them before the first async auth call, even across re-renders.
let pendingAction = null;

async function runStoreAction(action) {
    if (pendingAction?.isCurrent()) return;
    const owner = state.userAuthId;
    const session = state.saveSession;
    const isCurrent = () => owner === state.userAuthId && session === state.saveSession;
    const request = { isCurrent };
    pendingAction = request;
    const controls = document.querySelectorAll('[data-action="buyPack"]:enabled, [data-action="restorePurchases"]:enabled');
    controls.forEach(button => { button.disabled = true; });
    try {
        await action(isCurrent);
    } finally {
        if (pendingAction === request) pendingAction = null;
        controls.forEach(button => { button.disabled = false; });
    }
}

function refreshVisibleStore() {
    if (document.getElementById('store-tab-nav')) renderStoreScreen();
}

export function buyPack(packId) {
    return runStoreAction(isCurrent => startCheckout(packId, isCurrent));
}

async function startCheckout(packId, isCurrent) {
    const pack = STORE_PACKS.find(p => p.id === packId);
    if (!pack) return;

    if (hasPurchasedPack(packId)) {
        UI.showModal("Already Unlocked", `You already own ${pack.title}!`);
        return;
    }

    if (pack.status === 'coming_soon') {
        const isVip = hasPurchasedPack('vip_supporter');
        if (!isVip) {
            UI.showCustomModal({
                title: "VIP Beta Preview Required",
                content: `
                    <div class="space-y-3 text-left">
                        <div class="bg-slate-900 p-3.5 rounded-xl border border-amber-500/40 flex items-center gap-3">
                            <div class="w-10 h-10 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
                                <i class="fas fa-crown"></i>
                            </div>
                            <div>
                                <div class="text-sm font-bold text-white">${pack.title} Early Beta</div>
                                <div class="text-xs text-amber-400 font-semibold">VIP Supporter Feature</div>
                            </div>
                        </div>
                        <p class="text-xs text-slate-300 leading-relaxed">
                            Early beta previews and feature roadmaps for <strong>${pack.title}</strong> are exclusively available to <strong>VIP Supporters</strong> in the VIP Lounge.
                        </p>
                    </div>
                `,
                confirmText: "Unlock VIP Supporter ($4.99)",
                cancelText: "Cancel",
                onConfirm: () => buyPack('vip_supporter')
            });
            return;
        } else {
            previewPackDetails(packId);
            return;
        }
    }

    // Enforce login requirement before purchasing
    const authToken = await getAuthToken();
    if (!isCurrent()) return;
    if (!state.userAuthId || !authToken) {
        UI.showCustomModal({
            title: "Sign In Required to Purchase",
            content: `
                <div class="space-y-3 text-left">
                    <div class="bg-slate-900 p-3.5 rounded-xl border border-amber-500/40 flex items-center gap-3">
                        <div class="w-10 h-10 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
                            <i class="fas fa-lock"></i>
                        </div>
                        <div>
                            <div class="text-sm font-bold text-white">${pack.title}</div>
                            <div class="text-xs text-amber-400 font-semibold">${pack.price} Expansion Pack</div>
                        </div>
                    </div>
                    <p class="text-xs text-slate-300 leading-relaxed">
                        Please sign in or create an account to unlock packs so your purchases are permanently saved to your account and accessible across all devices.
                    </p>
                </div>
            `,
            confirmText: "Sign In / Create Account",
            cancelText: "Continue Playing as Guest",
            onConfirm: () => {
                if (typeof login === 'function') {
                    login();
                }
            }
        });
        return;
    }

    // Attempt Stripe Checkout backend session initiation
    try {
        const response = await fetch('/api/create-checkout-session', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
            },
            body: JSON.stringify({
                packId: pack.id
            })
        });

        if (response.ok) {
            const data = await response.json();
            if (!isCurrent()) return;
            if (data.url) {
                if (hasPurchasedPack(packId)) {
                    refreshVisibleStore();
                    UI.showModal("Already Unlocked", `You already own ${pack.title}!`);
                    return;
                }
                if (state.gameState?.user) {
                    const saved = await saveGame(true).catch(() => false);
                    if (!isCurrent() || state.saveSession?.status === 'conflict') return;
                    if (!saved) {
                        UI.showModal("Checkout Paused", "We couldn't save your progress. Save your game in Settings and try again. No payment was started.");
                        return;
                    }
                }
                window.location.href = data.url;
                return;
            } else if (data.sandbox && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
                console.warn("Stripe key not detected on backend. Running sandbox fallback for local development.");
                simulateSandboxPurchase(pack);
                return;
            } else {
                UI.showModal("Checkout Unavailable", "Payment service is currently unavailable. Please try again later.");
                return;
            }
        } else {
            const errData = await response.json().catch(() => ({}));
            if (!isCurrent()) return;
            console.error("Stripe API Error:", errData);
            if (response.status === 401) {
                UI.showCustomModal({
                    title: "Authentication Required",
                    content: `
                        <div class="space-y-3 text-left">
                            <div class="bg-slate-900 p-3.5 rounded-xl border border-amber-500/40 flex items-center gap-3">
                                <div class="w-10 h-10 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-500/40 flex items-center justify-center text-lg shrink-0">
                                    <i class="fas fa-lock"></i>
                                </div>
                                <div>
                                    <div class="text-sm font-bold text-white">${pack.title}</div>
                                    <div class="text-xs text-amber-400 font-semibold">Login Session Refresh Needed</div>
                                </div>
                            </div>
                            <p class="text-xs text-slate-300 leading-relaxed">
                                Your login session has expired or requires renewal to securely initiate checkout. Please sign in to continue with your purchase.
                            </p>
                        </div>
                    `,
                    confirmText: "Sign In / Refresh Session",
                    cancelText: "Cancel",
                    onConfirm: () => {
                        if (typeof login === 'function') {
                            login();
                        }
                    }
                });
                return;
            }
            if (response.status === 409 && errData?.alreadyOwned === true && errData.packId === packId) {
                setVerifiedPurchases(new Set([...(state.verifiedPurchases || []), packId]));
                if (packId === 'vip_supporter') onVipPurchased();
                refreshVisibleStore();
                UI.showModal("Already Owned", Utils.escapeHtml(errData.error || `You already own ${pack.title}!`));
                return;
            }
            UI.showModal("Checkout Error", Utils.escapeHtml(errData.error || "Failed to initiate payment session."));
            return;
        }
    } catch (err) {
        if (!isCurrent()) return;
        console.error("Stripe Checkout Network Error:", err);
        UI.showModal("Connection Error", "Could not connect to payment gateway. Please check your internet connection and try again.");
    }
}

/**
 * Simulates sandbox approval for testing entitlement activation
 */
function simulateSandboxPurchase(pack) {
    // Only an explicit local sandbox response gets a simulated unlock.
    // Never merge another account's cached purchases or rewrite inactive slots.
    setVerifiedPurchases([...(state.verifiedPurchases || []), pack.id]);
    refreshVisibleStore();

    if (pack.id === 'vip_supporter') {
        onVipPurchased();
    }

    const celebrationHTML = `
        <div class="text-center py-2 space-y-3">
            <div class="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center text-3xl mx-auto animate-bounce">
                <i class="fas ${pack.icon}"></i>
            </div>
            <h3 class="text-lg font-extrabold text-white">Pack Unlocked!</h3>
            <p class="text-xs text-slate-300">
                ${pack.id === 'vip_supporter' ? '⭐ <strong>VIP Supporter — Ad-Free Active</strong>. Your 100% ad-free experience is now active.' : `You have successfully unlocked <strong>${pack.title}</strong>! All included features are now active for your character.`}
            </p>
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs text-amber-300 font-semibold text-left">
                <i class="fas fa-gift mr-1"></i> Local sandbox only. No payment was made.
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "Sandbox Purchase",
        content: celebrationHTML,
        confirmText: "Awesome!",
        onConfirm: () => {
            refreshVisibleStore();
            if (pack.id === 'time_machine') {
                import('../../core/saveSlotManager.js').then(m => {
                    if (m && typeof m.renderSaveSlotManagerModal === 'function') {
                        m.renderSaveSlotManagerModal();
                    }
                }).catch(() => {});
            }
        }
    });
}

/**
 * Restores user purchases from database session
 */
export function restorePurchases() {
    return runStoreAction(restoreAccountPacks);
}

async function restoreAccountPacks(isCurrent) {
    if (!state.userAuthId || !state.auth0Client) {
        UI.showModal("Sign In Required", "Sign in to the account you used to buy your packs.");
        return;
    }

    try {
        const authToken = await getAuthToken();
        if (!isCurrent()) return;
        if (!authToken) throw new Error('Session expired');
        const response = await fetch('/api/getPurchases', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = response.ok ? await response.json() : null;
        if (!isCurrent()) return;
        if (!Array.isArray(data?.purchases)) throw new Error('Purchase list unavailable');
        setVerifiedPurchases(data.purchases);
        resolveAdState(state.verifiedPurchases);
        refreshVisibleStore();
        const count = state.verifiedPurchases.length;
        UI.showModal("Purchases Restored", count
            ? `Restored ${count} purchased ${count === 1 ? 'pack' : 'packs'}.`
            : "No purchases were found for this account.");
    } catch (err) {
        if (!isCurrent()) return;
        console.warn("Purchase restoration failed:", err);
        UI.showModal("Restore Failed", "We couldn't verify your purchases. Please try again later.");
    }
}
