import { savingsRate, savingsLabel } from '../../core/clubBenefits.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { saveGame } from '../../core/main.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { checkPeriodicAchievements } from '../../core/achievementManager.js';
import { SoundManager } from '../../core/soundManager.js';

const get = id => document.getElementById(id);
let activeTab = 'stocks'; // 'stocks' | 'portfolio' | 'savings' | 'blogs'
let stockFilter = 'all'; // 'all' | 'owned'

export function renderStockSparkline(history, width = 120, height = 36, showDots = false, change = null) {
    if (!history || history.length === 0) return '';
    const points = history.length === 1 ? [history[0], history[0]] : history;
    const minP = Math.min(...points);
    const maxP = Math.max(...points);
    const range = (maxP - minP) || (minP * 0.05) || 1;

    const delta = change ?? (points[points.length - 1] - points[0]);
    const strokeColor = delta === 0 ? '#94a3b8' : delta > 0 ? '#10b981' : '#f43f5e';
    const gradId = `spark-${Math.random().toString(36).substr(2, 6)}`;

    const padX = 4;
    const padY = 4;
    const effW = width - (padX * 2);
    const effH = height - (padY * 2);

    const coords = points.map((p, i) => {
        const x = padX + (i / (points.length - 1)) * effW;
        const y = (height - padY) - ((p - minP) / range) * effH;
        return { x: x.toFixed(1), y: y.toFixed(1), price: p };
    });

    const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
    const areaD = `${pathD} L ${coords[coords.length - 1].x} ${height} L ${coords[0].x} ${height} Z`;

    const dots = showDots ? coords.map(c => `
        <circle cx="${c.x}" cy="${c.y}" r="3" fill="${strokeColor}" class="transition-all hover:r-4">
            <title>${Utils.formatMoney(c.price)}</title>
        </circle>
    `).join('') : '';

    return `
        <svg viewBox="0 0 ${width} ${height}" class="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.25" />
                    <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.0" />
                </linearGradient>
            </defs>
            <path d="${areaD}" fill="url(#${gradId})" />
            <path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            ${dots}
        </svg>
    `;
}

export function renderInvestmentsScreen(tabName, filterName) {
    const user = state.gameState.user;

    if (user && user.age < 14) {
        UI.showModal("Investments Locked 🔒", "You must be at least 14 years old to manage investments, open a High-Yield Savings Account, or trade stocks on the financial markets.");
        return;
    }

    if (tabName && typeof tabName === 'string') {
        activeTab = tabName === 'hub' ? 'stocks' : tabName;
    }
    if (filterName && typeof filterName === 'string') {
        stockFilter = filterName;
    }

    GameLogic.ensureInvestmentState(user);

    const savingsBalance = user.investments.savings || 0;
    let totalStockValue = 0;
    let totalStockCost = 0;
    let ownedCompaniesCount = 0;
    let totalDividendsEarned = 0;

    user.investments.stockMarket.forEach(stock => {
        const holding = user.investments.stocks[stock.symbol];
        if (holding && holding.shares > 0) {
            totalStockValue += Math.round(holding.shares * stock.price);
            totalStockCost += holding.totalCost || 0;
            ownedCompaniesCount++;
            if (stock.dividendYield > 0) {
                totalDividendsEarned += Math.round(holding.shares * stock.price * stock.dividendYield);
            }
        }
    });

    const netPortfolioValue = savingsBalance + totalStockValue;
    const totalProfitLoss = totalStockValue - totalStockCost;
    const isProfitable = totalProfitLoss >= 0;
    const blogCount = (user.investments.blogPosts || []).length;

    let tabBodyHtml = '';
    if (activeTab === 'portfolio') {
        tabBodyHtml = renderPortfolioSection(user, ownedCompaniesCount, totalStockValue, totalStockCost, totalDividendsEarned);
    } else if (activeTab === 'savings') {
        tabBodyHtml = renderSavingsSection(user);
    } else if (activeTab === 'blogs') {
        tabBodyHtml = renderMarketBlogsSection(user);
    } else {
        activeTab = 'stocks';
        tabBodyHtml = renderStockMarketSection(user);
    }

    const tabs = [
        { id: 'stocks', label: 'Market', icon: 'fa-chart-line' },
        { id: 'portfolio', label: `Portfolio${ownedCompaniesCount > 0 ? ` (${ownedCompaniesCount})` : ''}`, icon: 'fa-briefcase' },
        { id: 'savings', label: 'Savings', icon: 'fa-piggy-bank' },
        { id: 'blogs', label: `News${blogCount > 0 ? ` (${blogCount})` : ''}`, icon: 'fa-newspaper' }
    ];

    const tabsBarHtml = `
        <div class="grid grid-cols-4 gap-1 p-1 bg-slate-900 border border-slate-700/80 rounded-xl mb-3 shrink-0">
            ${tabs.map(t => `
                <button type="button" data-action="switchInvestmentTab" data-args="'${t.id}'" class="py-2 px-1 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition truncate ${
                    activeTab === t.id ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                }">
                    <i class="fas ${t.icon} text-[10px]"></i>
                    <span class="truncate">${t.label}</span>
                </button>
            `).join('')}
        </div>
    `;

    UI.updateBottomNav('assets');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3 flex items-center justify-between">
                <button type="button" data-action="renderAssets" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Assets
                </button>
                <span class="text-xs text-slate-400 font-bold uppercase tracking-wider">Investments</span>
            </div>

            <!-- Compact Portfolio Summary Bar -->
            <div class="bg-gradient-to-br from-slate-800 to-slate-900 p-4 rounded-2xl border border-slate-700 shadow-lg mb-3 shrink-0">
                <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Portfolio Value</span>
                    <span class="text-[11px] px-2 py-0.5 rounded-full font-bold ${isProfitable ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700' : 'bg-red-900/60 text-red-300 border border-red-700'}">
                        ${isProfitable ? '+' : ''}${Utils.formatMoney(totalProfitLoss)} P&L
                    </span>
                </div>
                <div class="text-2xl font-extrabold text-white mb-2.5">${Utils.formatMoney(netPortfolioValue)}</div>

                <div class="grid grid-cols-3 gap-2 pt-2 border-t border-slate-700/80 text-center">
                    <div>
                        <div class="text-[10px] text-slate-400 uppercase font-semibold">Liquid Cash</div>
                        <div class="text-emerald-400 font-bold text-xs mt-0.5">${Utils.formatCompactMoney(user.money)}</div>
                    </div>
                    <div class="border-x border-slate-700 px-1">
                        <div class="text-[10px] text-slate-400 uppercase font-semibold">Savings (${savingsLabel(user)})</div>
                        <div class="text-cyan-400 font-bold text-xs mt-0.5">${Utils.formatCompactMoney(savingsBalance)}</div>
                    </div>
                    <div>
                        <div class="text-[10px] text-slate-400 uppercase font-semibold">Stocks</div>
                        <div class="text-purple-400 font-bold text-xs mt-0.5">${Utils.formatCompactMoney(totalStockValue)}</div>
                    </div>
                </div>
            </div>

            ${tabsBarHtml}

            <div class="flex-1 overflow-y-auto pb-6">
                ${tabBodyHtml}
            </div>
        </div>
    `;
}

export function switchInvestmentTab(tab) {
    activeTab = tab === 'hub' ? 'stocks' : tab;
    renderInvestmentsScreen();
}

export function setStockFilter(filter) {
    activeTab = 'stocks';
    stockFilter = filter;
    renderInvestmentsScreen();
}

// --- TAB 1: PORTFOLIO ---
function renderPortfolioSection(user, ownedCompaniesCount, totalStockValue, totalStockCost, totalDividendsEarned) {
    const market = user.investments.stockMarket || [];
    const ownedStocks = market.filter(s => (user.investments.stocks[s.symbol]?.shares || 0) > 0);
    const totalProfitLoss = totalStockValue - totalStockCost;
    const isProfitable = totalProfitLoss >= 0;

    if (ownedStocks.length === 0) {
        return `
            <div class="bg-slate-800 p-6 rounded-2xl border border-slate-700 text-center text-slate-400 my-2">
                <div class="w-12 h-12 rounded-full bg-purple-900/30 border border-purple-700/50 flex items-center justify-center text-purple-400 text-xl mx-auto mb-3">
                    <i class="fas fa-briefcase"></i>
                </div>
                <h4 class="font-bold text-white text-sm mb-1">No Active Stock Holdings</h4>
                <p class="text-xs text-slate-400 mb-3">Buy shares in the Market tab to start building equity.</p>
                <button type="button" data-action="switchInvestmentTab" data-args="'stocks'" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition">
                    Browse Market
                </button>
            </div>
        `;
    }

    return `
        <div class="bg-slate-800/80 p-3 rounded-xl border border-purple-800/50 mb-3 grid grid-cols-3 gap-2 text-center text-xs">
            <div>
                <div class="text-[10px] text-slate-400 uppercase font-semibold">Cost Basis</div>
                <div class="text-slate-200 font-bold mt-0.5">${Utils.formatCompactMoney(totalStockCost)}</div>
            </div>
            <div class="border-x border-slate-700 px-1">
                <div class="text-[10px] text-slate-400 uppercase font-semibold">Return</div>
                <div class="font-bold mt-0.5 ${isProfitable ? 'text-emerald-400' : 'text-red-400'}">${isProfitable ? '+' : ''}${Utils.formatCompactMoney(totalProfitLoss)}</div>
            </div>
            <div>
                <div class="text-[10px] text-slate-400 uppercase font-semibold">Dividends</div>
                <div class="text-emerald-400 font-bold mt-0.5">${Utils.formatCompactMoney(totalDividendsEarned)}/yr</div>
            </div>
        </div>

        <div class="space-y-2">
            ${ownedStocks.map(stock => {
                const holding = user.investments.stocks[stock.symbol] || { shares: 0, totalCost: 0 };
                const ownedShares = holding.shares;
                const ownedValue = Math.round(ownedShares * stock.price);
                const avgCost = ownedShares > 0 ? Math.round(holding.totalCost / ownedShares) : 0;
                const returnAmt = ownedValue - holding.totalCost;
                const returnUp = returnAmt >= 0;
                const safeSymbol = Utils.escapeHtml(stock.symbol);
                const safeName = Utils.escapeHtml(stock.name);
                const safeIcon = Utils.escapeHtml(stock.icon);
                const safeColor = Utils.escapeHtml(stock.color);

                return `
                    <button type="button" data-action="openStockDetailsModal" data-args="'${safeSymbol}'" class="w-full text-left bg-slate-800 hover:bg-slate-750 p-3 rounded-xl border border-slate-700 flex items-center justify-between gap-2 transition">
                        <div class="flex items-center gap-2.5 min-w-0 flex-1">
                            <div class="w-9 h-9 rounded-xl bg-slate-900 flex items-center justify-center text-sm border border-slate-700 shrink-0">
                                <i class="fas ${safeIcon} ${safeColor}"></i>
                            </div>
                            <div class="min-w-0">
                                <div class="flex items-center gap-1.5">
                                    <span class="font-bold text-white text-sm truncate">${safeName}</span>
                                    <span class="bg-slate-900 text-slate-400 text-[9px] font-mono px-1.5 py-0.5 rounded border border-slate-700 font-bold shrink-0">${safeSymbol}</span>
                                </div>
                                <div class="text-[11px] text-slate-400 mt-0.5">${ownedShares} sh @ avg ${Utils.formatMoney(avgCost)}</div>
                            </div>
                        </div>
                        <div class="text-right shrink-0">
                            <div class="text-white font-extrabold text-sm">${Utils.formatMoney(ownedValue)}</div>
                            <div class="text-[11px] font-bold ${returnUp ? 'text-emerald-400' : 'text-red-400'}">
                                ${returnUp ? '+' : ''}${Utils.formatMoney(returnAmt)}
                            </div>
                        </div>
                    </button>
                `;
            }).join('')}
        </div>
    `;
}

// --- TAB 2: STOCK MARKET ---
const SECTORS_ORDER = [
    { name: 'Technology', icon: 'fa-microchip', color: 'text-cyan-400' },
    { name: 'Cybersecurity', icon: 'fa-shield-halved', color: 'text-indigo-400' },
    { name: 'Healthcare & Biotech', icon: 'fa-dna', color: 'text-emerald-400' },
    { name: 'Financials', icon: 'fa-building-columns', color: 'text-amber-400' },
    { name: 'Renewable Energy', icon: 'fa-sun', color: 'text-yellow-400' },
    { name: 'Energy', icon: 'fa-oil-well', color: 'text-orange-400' },
    { name: 'Consumer Goods', icon: 'fa-cart-shopping', color: 'text-blue-400' },
    { name: 'Aerospace & Defense', icon: 'fa-rocket', color: 'text-purple-400' },
    { name: 'Entertainment', icon: 'fa-gamepad', color: 'text-pink-400' }
];

function annualPriceChange(stock) {
    const previous = stock.prevPrice || stock.basePrice || stock.price;
    const delta = stock.price - previous;
    const percent = previous > 0 ? (100 * delta / previous).toFixed(1) : '0.0';
    const color = delta === 0 ? 'text-slate-400' : delta > 0 ? 'text-emerald-400' : 'text-red-400';
    return { delta, color, label: `${delta > 0 ? '+' : ''}${percent}%` };
}

function renderStockMarketSection(user) {
    const market = user.investments.stockMarket || [];

    return SECTORS_ORDER.map(sectorInfo => {
        const sectorStocks = market.filter(s => s.sector === sectorInfo.name && (stockFilter !== 'owned' || (user.investments.stocks[s.symbol]?.shares || 0) > 0));
        if (sectorStocks.length === 0) return '';

        const stocksHtml = sectorStocks.map(stock => {
            const holding = user.investments.stocks[stock.symbol] || { shares: 0, totalCost: 0 };
            const ownedShares = holding.shares;
            const annual = annualPriceChange(stock);
            const safeSymbol = Utils.escapeHtml(stock.symbol);
            const safeName = Utils.escapeHtml(stock.name);
            const safeIcon = Utils.escapeHtml(stock.icon);
            const safeColor = Utils.escapeHtml(stock.color);

            return `
                <button type="button" data-action="openStockDetailsModal" data-args="'${safeSymbol}'" class="w-full text-left bg-slate-800 hover:bg-slate-750 p-3 rounded-xl border border-slate-700/80 flex items-center justify-between gap-2 mb-2 transition">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1">
                        <div class="w-9 h-9 rounded-full bg-slate-900 flex items-center justify-center text-sm border border-slate-700 shrink-0">
                            <i class="fas ${safeIcon} ${safeColor}"></i>
                        </div>
                        <div class="min-w-0 flex-1">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                <span class="font-bold text-white text-xs truncate">${safeName}</span>
                                <span class="bg-slate-900 text-slate-400 text-[9px] font-mono px-1.5 py-0.5 rounded border border-slate-700 font-bold">${safeSymbol}</span>
                                ${ownedShares > 0 ? `<span class="bg-purple-900/80 text-purple-300 text-[9px] font-bold px-1.5 py-0.5 rounded border border-purple-700">${ownedShares} sh</span>` : ''}
                            </div>
                            <div class="text-[10px] text-slate-400 mt-0.5">
                                ${stock.dividendYield > 0 ? `${(stock.dividendYield * 100).toFixed(1)}% Yield` : 'Growth Stock'}
                            </div>
                        </div>
                    </div>

                    <div class="w-14 h-7 hidden sm:block shrink-0 px-1">
                        ${renderStockSparkline(stock.priceHistory || [stock.price], 56, 26, false, annual.delta)}
                    </div>

                    <div class="flex items-center gap-2 shrink-0">
                        <div class="text-right min-w-[68px]">
                            <div class="text-white font-extrabold text-xs">${Utils.formatMoney(stock.price)}</div>
                            <div title="Annual change" class="text-[10px] font-bold ${annual.color}">
                                ${annual.label}
                            </div>
                        </div>
                        <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
                    </div>
                </button>
            `;
        }).join('');

        return `
            <div class="mb-4">
                <div class="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5 px-1">
                    <i class="fas ${sectorInfo.icon} ${sectorInfo.color}"></i> ${sectorInfo.name}
                </div>
                <div>${stocksHtml}</div>
            </div>
        `;
    }).join('');
}

// --- TAB 3: SAVINGS ACCOUNT ---
function renderSavingsSection(user) {
    const savings = user.investments.savings || 0;
    const estAnnualInterest = Math.floor(savings * savingsRate(user));

    return `
        <div class="bg-slate-800 p-5 rounded-2xl border border-slate-700 text-center space-y-4">
            <div class="w-14 h-14 rounded-full bg-cyan-900/40 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto text-2xl">
                <i class="fas fa-piggy-bank"></i>
            </div>
            <div>
                <h3 class="text-lg font-bold text-white">High-Yield Savings</h3>
                <span class="inline-block mt-1 bg-cyan-900/40 border border-cyan-500/40 rounded-full px-3 py-0.5 text-cyan-300 font-bold text-xs">
                    ${savingsLabel(user)} Guaranteed APY
                </span>
            </div>

            <div class="bg-slate-900 p-4 rounded-xl border border-slate-700 text-left space-y-2">
                <div class="flex justify-between items-center text-sm">
                    <span class="text-slate-400">Balance</span>
                    <span class="text-white font-extrabold text-lg">${Utils.formatMoney(savings)}</span>
                </div>
                <div class="flex justify-between items-center text-xs pt-2 border-t border-slate-800">
                    <span class="text-slate-400">Est. Annual Interest</span>
                    <span class="text-emerald-400 font-bold">+${Utils.formatMoney(estAnnualInterest)}/yr</span>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
                <button type="button" data-action="openDepositSavingsModal" class="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5">
                    <i class="fas fa-plus-circle"></i> Deposit
                </button>
                <button type="button" data-action="openWithdrawSavingsModal" ${savings > 0 ? '' : 'disabled'} class="${savings > 0 ? 'bg-cyan-600 hover:bg-cyan-500 text-white' : 'bg-slate-700 text-slate-500 cursor-not-allowed'} font-bold py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5">
                    <i class="fas fa-minus-circle"></i> Withdraw
                </button>
            </div>
        </div>
    `;
}

// --- TAB 4: MARKET BLOGS & NEWS ---
function renderMarketBlogsSection(user) {
    const blogs = user.investments.blogPosts || [];
    if (blogs.length === 0) {
        return `
            <div class="bg-slate-800 p-6 rounded-2xl border border-slate-700 text-center text-slate-400">
                <i class="fas fa-newspaper text-2xl text-slate-600 mb-2"></i>
                <p class="text-xs">No market articles right now. Check back next year.</p>
            </div>
        `;
    }

    return `
        <div class="space-y-3">
            ${blogs.map(post => {
                const safeSymbol = Utils.escapeHtml(post.symbol);
                return `
                <div class="bg-slate-800 p-4 rounded-xl border border-slate-700 space-y-2">
                    <div class="text-[11px] font-bold text-purple-400">${Utils.escapeHtml(post.author)} <span class="text-slate-500 font-normal">· ${Utils.escapeHtml(post.sector)}</span></div>
                    <h4 class="font-bold text-white text-sm leading-snug">${Utils.escapeHtml(post.title)}</h4>
                    <p class="text-slate-300 text-xs leading-relaxed">${Utils.escapeHtml(post.excerpt)}</p>
                    <div class="bg-slate-900 p-2.5 rounded-lg border border-slate-700 flex items-center justify-between text-xs">
                        <span class="text-slate-400">Target: <strong class="text-amber-300">${Utils.escapeHtml(post.stockName)} (${safeSymbol})</strong></span>
                        <button type="button" data-action="openBuyStockModal" data-args="'${safeSymbol}'" class="bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-600 px-2.5 py-1 rounded-lg font-bold transition">
                            Trade ${safeSymbol}
                        </button>
                    </div>
                </div>
            `;
            }).join('')}
        </div>
    `;
}

// --- UNIFIED STOCK DETAILS & TRADE MODALS ---

export function openStockDetailsModal(symbol) {
    const user = state.gameState.user;
    const stock = (user.investments.stockMarket || []).find(s => s.symbol === symbol);
    if (!stock) return;

    const safeSymbol = Utils.escapeHtml(stock.symbol);
    const safeName = Utils.escapeHtml(stock.name);
    const safeSector = Utils.escapeHtml(stock.sector);
    const safeDesc = Utils.escapeHtml(stock.desc);
    const safeIcon = Utils.escapeHtml(stock.icon);
    const safeColor = Utils.escapeHtml(stock.color);

    const history = stock.priceHistory && stock.priceHistory.length > 0 ? stock.priceHistory : [stock.price];
    const minPrice = Math.min(...history);
    const maxPrice = Math.max(...history);
    const firstP = history[0];
    const lastP = history[history.length - 1];
    const overallChangePct = firstP > 0 ? (((lastP - firstP) / firstP) * 100).toFixed(1) : '0.0';
    const isOverallUp = lastP > firstP;
    const annual = annualPriceChange(stock);

    const holding = (user.investments.stocks || {})[symbol] || { shares: 0, totalCost: 0 };

    const modalHTML = `
        <div class="space-y-3.5 text-left">
            <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-full bg-slate-900 flex items-center justify-center border border-slate-700 text-lg shrink-0">
                    <i class="fas ${safeIcon} ${safeColor}"></i>
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between gap-2">
                        <h3 class="font-bold text-white text-base truncate">${safeName} (${safeSymbol})</h3>
                        <span class="text-xs font-extrabold px-2 py-0.5 rounded-full shrink-0 ${lastP === firstP ? 'bg-slate-800 text-slate-300' : isOverallUp ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700' : 'bg-red-900/60 text-red-300 border border-red-700'}">
                            ${isOverallUp ? '+' : ''}${overallChangePct}% overall
                        </span>
                    </div>
                    <div class="text-xs text-slate-400">${safeSector} · ${stock.dividendYield > 0 ? (stock.dividendYield * 100).toFixed(1) + '% Dividend' : 'No Dividend'}</div>
                </div>
            </div>

            <p class="text-slate-300 text-xs leading-relaxed bg-slate-900 p-2.5 rounded-lg border border-slate-700">${safeDesc}</p>

            <div class="bg-slate-900 p-3.5 rounded-xl border border-slate-700 space-y-2">
                <div class="flex justify-between items-center text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>Price history</span>
                    <span class="${annual.color}">Year ${annual.label}</span>
                    <span class="text-white font-extrabold text-sm">${Utils.formatMoney(stock.price)}</span>
                </div>
                <div class="w-full h-20">${renderStockSparkline(history, 300, 72, true)}</div>
                <div class="flex justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/60">
                    <span>Low: <strong class="text-red-400">${Utils.formatMoney(minPrice)}</strong></span>
                    <span>High: <strong class="text-emerald-400">${Utils.formatMoney(maxPrice)}</strong></span>
                </div>
            </div>

            ${holding.shares > 0 ? `
                <div class="bg-purple-900/30 p-3 rounded-xl border border-purple-700/50 flex justify-between items-center text-xs">
                    <div>
                        <div class="text-purple-300 font-bold">Position: ${holding.shares} shares</div>
                        <div class="text-slate-300">Avg ${Utils.formatMoney(holding.totalCost / holding.shares)}</div>
                    </div>
                    <div class="text-right font-extrabold text-white">${Utils.formatMoney(holding.shares * stock.price)}</div>
                </div>
            ` : ''}

            <div class="flex gap-2 pt-1">
                <button type="button" data-action="openBuyStockModal" data-args="'${safeSymbol}'" class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl transition text-sm">
                    Buy ${safeSymbol}
                </button>
                ${holding.shares > 0 ? `
                    <button type="button" data-action="openSellStockModal" data-args="'${safeSymbol}'" class="flex-1 bg-purple-600 hover:bg-purple-500 text-white font-bold py-2.5 rounded-xl transition text-sm">
                        Sell ${safeSymbol}
                    </button>
                ` : ''}
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: `${stock.name} Stock Overview`,
        content: modalHTML,
        showCloseBtn: true
    });
}

export function setInvestmentInputPreset(inputId, value) {
    const inp = get(inputId);
    if (inp) inp.value = value;
}

function renderPresetRow(inputId, presets, colsClass = 'flex gap-2') {
    const itemCls = colsClass.startsWith('flex') ? 'flex-1 ' : '';
    return `<div class="${colsClass}">${presets.map(p => `<button type="button" data-action="setInvestmentInputPreset" data-args="'${inputId}', ${p.val}" class="${itemCls}bg-slate-800 hover:bg-slate-750 ${p.cls || 'text-slate-300'} text-xs py-1.5 rounded-lg font-bold border border-slate-700">${p.label}</button>`).join('')}</div>`;
}

function finishInvestmentTransaction(result, { successTitle, failTitle, successClass, tab }) {
    const user = state.gameState.user;
    UI.closeAllModals();
    if (result.success) {
        SoundManager.play('trade');
        checkPeriodicAchievements(user);
        UI.updateHeader(user);
        saveGame();
        UI.showModal(successTitle, `<p class="${successClass} font-bold">${Utils.escapeHtml(result.msg)}</p>`);
    } else {
        UI.showModal(failTitle, `<p class="text-red-400 font-bold">${Utils.escapeHtml(result.msg)}</p>`);
    }
    renderInvestmentsScreen(tab);
}

function showOrReplaceModal(title, html) {
    if (UI.isModalOpen()) {
        UI.replaceModalContent(title, html, { showCloseBtn: true });
    } else {
        UI.showCustomModal({ title, content: html, showCloseBtn: true });
    }
}

export function openBuyStockModal(symbol) {
    const user = state.gameState.user;
    GameLogic.ensureInvestmentState(user);
    const stock = (user.investments.stockMarket || []).find(s => s.symbol === symbol);
    if (!stock) return;
    const safeSymbol = Utils.escapeHtml(stock.symbol);
    const safeName = Utils.escapeHtml(stock.name);
    const maxAffordable = (Number.isFinite(stock.price) && stock.price > 0)
        ? Math.max(0, Math.floor((user.money || 0) / stock.price))
        : 0;
    const modalHTML = `
        <div class="space-y-4 text-left">
            <div class="flex justify-between items-center bg-slate-900 p-3 rounded-xl border border-slate-700">
                <div><h4 class="font-bold text-white text-base">${safeName} (${safeSymbol})</h4><div class="text-xs text-slate-400">Share Price</div></div>
                <div class="text-right font-extrabold text-emerald-400 text-lg">${Utils.formatMoney(stock.price)}</div>
            </div>
            <div>
                <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Number of Shares</label>
                <input type="number" id="inp-buy-shares" value="1" min="1" max="${Math.max(1, maxAffordable)}" class="w-full bg-slate-900 border border-slate-600 rounded-xl p-3 text-white text-center font-bold text-lg outline-none focus:border-emerald-500">
            </div>
            ${renderPresetRow('inp-buy-shares', [
                { val: 1, label: '1 Share' },
                { val: 10, label: '10 Shares' },
                { val: Math.max(1, maxAffordable), label: `Max (${maxAffordable})`, cls: 'text-emerald-400' }
            ])}
            <div class="text-xs text-slate-400 flex justify-between px-1"><span>Liquid Cash Available:</span><strong class="text-white">${Utils.formatMoney(user.money)}</strong></div>
            <button type="button" data-action="confirmBuyStock" data-args="'${safeSymbol}'" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-sm shadow transition">Confirm Purchase</button>
        </div>`;
    showOrReplaceModal(`Buy ${stock.symbol} Shares`, modalHTML);
}

export function confirmBuyStock(symbol) {
    const inp = get('inp-buy-shares');
    if (!inp) return;
    const result = GameLogic.buyStock(state.gameState.user, symbol, parseInt(inp.value, 10));
    finishInvestmentTransaction(result, { successTitle: 'Trade Executed', failTitle: 'Trade Failed', successClass: 'text-emerald-400' });
}

export function openSellStockModal(symbol) {
    const user = state.gameState.user;
    GameLogic.ensureInvestmentState(user);
    const holding = (user.investments.stocks || {})[symbol];
    const stock = (user.investments.stockMarket || []).find(s => s.symbol === symbol);
    if (!holding || !stock) return;
    const safeSymbol = Utils.escapeHtml(stock.symbol);
    const safeName = Utils.escapeHtml(stock.name);
    const ownedShares = holding.shares;
    const modalHTML = `
        <div class="space-y-4 text-left">
            <div class="flex justify-between items-center bg-slate-900 p-3 rounded-xl border border-slate-700">
                <div><h4 class="font-bold text-white text-base">${safeName} (${safeSymbol})</h4><div class="text-xs text-slate-400">Current Selling Price</div></div>
                <div class="text-right font-extrabold text-purple-300 text-lg">${Utils.formatMoney(stock.price)}</div>
            </div>
            <div>
                <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Shares to Sell (Owned: ${ownedShares})</label>
                <input type="number" id="inp-sell-shares" value="1" min="1" max="${ownedShares}" class="w-full bg-slate-900 border border-slate-600 rounded-xl p-3 text-white text-center font-bold text-lg outline-none focus:border-purple-500">
            </div>
            ${renderPresetRow('inp-sell-shares', [
                { val: 1, label: '1 Share' },
                { val: Math.max(1, Math.floor(ownedShares / 2)), label: '50%' },
                { val: ownedShares, label: `Sell All (${ownedShares})`, cls: 'text-purple-300' }
            ])}
            <button type="button" data-action="confirmSellStock" data-args="'${safeSymbol}'" class="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl text-sm shadow transition">Confirm Sale</button>
        </div>`;
    showOrReplaceModal(`Sell ${stock.symbol} Shares`, modalHTML);
}

export function confirmSellStock(symbol) {
    const inp = get('inp-sell-shares');
    if (!inp) return;
    const result = GameLogic.sellStock(state.gameState.user, symbol, parseInt(inp.value, 10));
    finishInvestmentTransaction(result, { successTitle: 'Trade Executed', failTitle: 'Trade Failed', successClass: 'text-purple-300' });
}

export function openDepositSavingsModal() {
    const user = state.gameState.user;
    const maxCash = Math.max(0, Math.floor(user.money || 0));
    const modalHTML = `
        <div class="space-y-4 text-left">
            <div>
                <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Deposit Amount</label>
                <input type="number" id="inp-deposit-amt" value="1000" min="100" max="${maxCash}" class="w-full bg-slate-900 border border-slate-600 rounded-xl p-3 text-white text-center font-bold text-lg outline-none focus:border-emerald-500">
            </div>
            ${renderPresetRow('inp-deposit-amt', [
                { val: 500, label: Utils.formatMoney(500) },
                { val: 2500, label: Utils.formatMoney(2500) },
                { val: 10000, label: Utils.formatMoney(10000) },
                { val: maxCash, label: 'Max', cls: 'text-emerald-400' }
            ], 'grid grid-cols-4 gap-1.5')}
            <div class="text-xs text-slate-400 flex justify-between px-1"><span>Available Cash:</span><strong class="text-white">${Utils.formatMoney(user.money)}</strong></div>
            <button type="button" data-action="confirmDepositSavings" class="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl text-sm shadow transition">Confirm Deposit</button>
        </div>`;
    UI.showCustomModal({ title: 'Deposit into High-Yield Savings', content: modalHTML, showCloseBtn: true });
}

export function confirmDepositSavings() {
    const inp = get('inp-deposit-amt');
    if (!inp) return;
    const result = GameLogic.depositSavings(state.gameState.user, parseInt(inp.value, 10));
    finishInvestmentTransaction(result, { successTitle: 'Deposit Complete', failTitle: 'Deposit Failed', successClass: 'text-emerald-400', tab: 'savings' });
}

export function openWithdrawSavingsModal() {
    const user = state.gameState.user;
    const savings = user.investments?.savings || 0;
    const modalHTML = `
        <div class="space-y-4 text-left">
            <div>
                <label class="block text-xs font-bold text-slate-400 uppercase mb-1">Withdraw Amount</label>
                <input type="number" id="inp-withdraw-amt" value="${Math.min(1000, savings)}" min="100" max="${savings}" class="w-full bg-slate-900 border border-slate-600 rounded-xl p-3 text-white text-center font-bold text-lg outline-none focus:border-cyan-500">
            </div>
            ${renderPresetRow('inp-withdraw-amt', [
                { val: 500, label: Utils.formatMoney(500) },
                { val: 2500, label: Utils.formatMoney(2500) },
                { val: 10000, label: Utils.formatMoney(10000) },
                { val: savings, label: 'Withdraw All', cls: 'text-cyan-400' }
            ], 'grid grid-cols-4 gap-1.5')}
            <div class="text-xs text-slate-400 flex justify-between px-1"><span>Savings Balance:</span><strong class="text-cyan-400">${Utils.formatMoney(savings)}</strong></div>
            <button type="button" data-action="confirmWithdrawSavings" class="w-full bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-3 rounded-xl text-sm shadow transition">Confirm Withdrawal</button>
        </div>`;
    UI.showCustomModal({ title: 'Withdraw from Savings', content: modalHTML, showCloseBtn: true });
}

export function confirmWithdrawSavings() {
    const inp = get('inp-withdraw-amt');
    if (!inp) return;
    const result = GameLogic.withdrawSavings(state.gameState.user, parseInt(inp.value, 10));
    finishInvestmentTransaction(result, { successTitle: 'Withdrawal Complete', failTitle: 'Withdrawal Failed', successClass: 'text-cyan-300', tab: 'savings' });
}
