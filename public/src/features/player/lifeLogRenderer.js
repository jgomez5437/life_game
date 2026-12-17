import { careerIcon } from '../../ui/careerIcons.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { Utils } from '../../ui/utils.js';
import { buildRecommendations } from '../../core/recommendations.js';

function serializeArgs(args) {
    if (!Array.isArray(args) || args.length === 0) return '';
    return args.map(a => (typeof a === 'number' || typeof a === 'boolean') ? String(a) : `'${String(a).replace(/[',]/g, '')}'`).join(', ');
}

const FINANCE_REGEX = /\b(cash|money|tax|taxes|salary|wage|bonus|raise|stock|stocks|dividend|invest|portfolio|savings|rent|mortgage|property|house|apartment|mansion|business|revenue|profit|loss|loan|debt|estate|inherit|bought|sold|paid|earned|pension|income|bill|tuition|scholarship|bet|wager|jackpot|lottery|bribe|honorarium|grant|stipend|taxed)\b|[$£¥€₹]/i;

let _activeLogFilter = 'all';
let _activeLogSearch = '';
let _visibleYearsLimit = 12;
let _mobileNextStepsDismissedAge = null;

export function resetLifeLogView() {
    _activeLogFilter = 'all';
    _activeLogSearch = '';
    _visibleYearsLimit = 12;
    _mobileNextStepsDismissedAge = null;
}

export function getLifeLogFilterState() {
    return {
        filter: _activeLogFilter,
        search: _activeLogSearch,
        visibleYearsLimit: _visibleYearsLimit
    };
}

export function capturePreAgeSnapshot(user) {
    if (!user) return null;
    const netWorth = typeof GameLogic.calculateNetWorth === 'function'
        ? GameLogic.calculateNetWorth(user)
        : (user.money || 0);
    return {
        money: user.money || 0,
        netWorth,
        health: user.health ?? user.stats?.health ?? 0,
        happiness: user.happiness ?? user.stats?.happiness ?? 0,
        smarts: user.smarts ?? user.stats?.smarts ?? 0,
        looks: user.looks ?? user.stats?.looks ?? 0,
        bizCash: user.business?.cash || 0
    };
}

export function buildYearSummary(preSnap, user) {
    if (!preSnap || !user) return null;
    const postNetWorth = typeof GameLogic.calculateNetWorth === 'function'
        ? GameLogic.calculateNetWorth(user)
        : (user.money || 0);
    const postHealth = user.health ?? user.stats?.health ?? 0;
    const postHap = user.happiness ?? user.stats?.happiness ?? 0;
    const postSmarts = user.smarts ?? user.stats?.smarts ?? 0;
    const postLooks = user.looks ?? user.stats?.looks ?? 0;
    const postBizCash = user.business?.cash || 0;

    return {
        cashDelta: Math.round((user.money || 0) - (preSnap.money || 0)),
        netWorthDelta: Math.round(postNetWorth - (preSnap.netWorth || 0)),
        taxPaid: Math.round(user.lastAnnualTaxPaid || 0),
        bizDelta: user.hasBusiness ? Math.round(postBizCash - (preSnap.bizCash || 0)) : 0,
        statDeltas: {
            health: Math.round(postHealth - (preSnap.health || 0)),
            happiness: Math.round(postHap - (preSnap.happiness || 0)),
            smarts: Math.round(postSmarts - (preSnap.smarts || 0)),
            looks: Math.round(postLooks - (preSnap.looks || 0))
        }
    };
}

export function attachYearSummary(gameState, age, preSnap, user) {
    if (!gameState || !Array.isArray(gameState.lifeLog) || !preSnap || !user) return null;
    const entry = gameState.lifeLog.find(l => l.age === age);
    if (!entry) return null;
    entry.summary = buildYearSummary(preSnap, user);
    return entry.summary;
}

export function eventMatchesFilter(evt, filterKey) {
    if (!evt) return false;
    if (!filterKey || filterKey === 'all') return true;
    const colorStr = String(evt.color || '').toLowerCase();
    if (filterKey === 'major') return colorStr.includes('yellow') || colorStr.includes('amber');
    if (filterKey === 'good') return colorStr.includes('green') || colorStr.includes('emerald');
    if (filterKey === 'bad') return colorStr.includes('red') || colorStr.includes('rose');
    if (filterKey === 'finance') return FINANCE_REGEX.test(String(evt.msg || '')) || colorStr.includes('finance');
    return true;
}

export function filterLifeLogs(lifeLog = [], filterKey = 'all', searchQuery = '') {
    const q = String(searchQuery || '').trim().toLowerCase();
    const list = Array.isArray(lifeLog) ? lifeLog : [];
    const out = [];

    for (const entry of list) {
        if (!entry) continue;
        const rawEvents = Array.isArray(entry.events) ? entry.events : [];
        const matchedEvents = rawEvents.filter(evt => {
            if (!eventMatchesFilter(evt, filterKey)) return false;
            if (!q) return true;
            const ageStr = `age ${entry.age}`;
            return String(evt.msg || '').toLowerCase().includes(q) || ageStr.includes(q);
        });

        const matchesEmptyYear = rawEvents.length === 0 && filterKey === 'all' && !q;
        const summaryMatch = filterKey === 'finance' && entry.summary && !q && (entry.summary.cashDelta !== 0 || entry.summary.netWorthDelta !== 0 || entry.summary.taxPaid > 0);
        if (matchedEvents.length > 0 || matchesEmptyYear || summaryMatch) {
            out.push({
                ...entry,
                events: matchedEvents
            });
        }
    }
    return out;
}

function formatSummaryPills(summary, city) {
    if (!summary || typeof summary !== 'object') return '';
    const pills = [];
    const fmtDelta = (val) => `${val >= 0 ? '+' : '-'}${Utils.formatCompactMoney(Math.abs(val), city)}`;

    if (summary.netWorthDelta && summary.netWorthDelta !== 0) {
        const cls = summary.netWorthDelta > 0
            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
            : 'bg-rose-950/60 text-rose-300 border-rose-500/30';
        pills.push(`<span class="inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${cls}">Net ${Utils.escapeHtml(fmtDelta(summary.netWorthDelta))}</span>`);
    } else if (summary.cashDelta && summary.cashDelta !== 0) {
        const cls = summary.cashDelta > 0
            ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/30'
            : 'bg-rose-950/60 text-rose-300 border-rose-500/30';
        pills.push(`<span class="inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${cls}">Cash ${Utils.escapeHtml(fmtDelta(summary.cashDelta))}</span>`);
    }

    if (summary.taxPaid > 0) {
        pills.push(`<span class="inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold bg-amber-950/60 text-amber-300 border-amber-500/30">Tax -${Utils.escapeHtml(Utils.formatCompactMoney(summary.taxPaid, city))}</span>`);
    }

    if (summary.bizDelta && summary.bizDelta !== 0) {
        const cls = summary.bizDelta > 0
            ? 'bg-blue-950/60 text-blue-300 border-blue-500/30'
            : 'bg-rose-950/60 text-rose-300 border-rose-500/30';
        pills.push(`<span class="inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${cls}">Biz ${Utils.escapeHtml(fmtDelta(summary.bizDelta))}</span>`);
    }

    const sd = summary.statDeltas || {};
    const statLabels = [
        ['health', 'HP'],
        ['happiness', 'Hap'],
        ['smarts', 'Smarts'],
        ['looks', 'Looks']
    ];
    for (const [k, label] of statLabels) {
        const d = Number(sd[k]) || 0;
        if (d !== 0) {
            const cls = d > 0
                ? 'bg-slate-900/80 text-emerald-300 border-slate-700'
                : 'bg-slate-900/80 text-rose-300 border-slate-700';
            pills.push(`<span class="inline-flex items-center px-1.5 py-0.5 rounded border text-[9px] font-semibold ${cls}">${label} ${d > 0 ? `+${d}` : d}</span>`);
        }
    }

    if (pills.length === 0) return '';
    return `<div class="year-summary-strip flex flex-wrap gap-1 mb-1.5">${pills.join('')}</div>`;
}

export function renderLifeLogEntriesHtml(lifeLog, user, isCompact = false) {
    const filteredLogs = filterLifeLogs(lifeLog, _activeLogFilter, _activeLogSearch);
    const totalCount = filteredLogs.length;
    if (totalCount === 0) {
        const hasAnyLogs = Array.isArray(lifeLog) && lifeLog.length > 0;
        if (!hasAnyLogs) {
            return '<div class="text-slate-600 text-sm italic">Life has just begun...</div>';
        }
        return '<div class="text-slate-400 text-xs italic py-4 text-center">No life events match your current filter or search.</div>';
    }

    const visibleLogs = filteredLogs.slice(0, _visibleYearsLimit);
    const remainingYears = totalCount - visibleLogs.length;

    const cardsHtml = visibleLogs.map(l => {
        const safeAge = Number.isFinite(Number(l.age)) ? Math.floor(Number(l.age)) : 0;
        const isCurrentYear = safeAge === (user?.age ?? -1);
        const badgeClasses = isCurrentYear
            ? 'active-age-badge bg-gradient-to-r from-indigo-600 to-blue-600 text-white border-indigo-400/80 shadow-md shadow-indigo-500/25'
            : 'bg-slate-800 text-blue-100 border-slate-600 shadow-sm';
        const summaryHtml = formatSummaryPills(l.summary, user?.city);

        return `
        <div class="${isCompact ? 'mb-2.5' : 'mb-4'} ${isCurrentYear ? 'current-age-log-card' : ''} group" data-log-age="${safeAge}">
            <div class="flex items-center ${isCompact ? 'mb-1' : 'mb-2'}">
                <div class="${badgeClasses} ${isCompact ? 'text-[9px] px-2 py-0.5' : 'text-[10px] px-3 py-1'} uppercase font-bold rounded-full border z-10 flex items-center">
                    <span>Age ${safeAge}</span>
                    ${isCurrentYear ? '<span class="ml-1.5 text-[8px] tracking-widest opacity-90">• Now</span>' : ''}
                </div>
                <div class="h-px bg-gradient-to-r from-slate-700 to-transparent flex-grow ml-2"></div>
            </div>
            ${summaryHtml}
            <div class="${isCompact ? 'pl-2.5 border-l border-slate-700/50 ml-2.5 space-y-0.5 pb-0' : 'pl-3.5 border-l border-slate-700/50 ml-3.5 space-y-1.5 pb-0.5'}">
                ${(l.events || []).map(e => {
                    const rawColor = typeof e.color === 'string' ? e.color : '';
                    const colorStr = rawColor.replace(/[^a-zA-Z0-9_\-\s/]/g, '').trim();
                    const isGood = colorStr.includes('green') || colorStr.includes('emerald');
                    const isBad = colorStr.includes('red') || colorStr.includes('rose');
                    const isMajor = colorStr.includes('yellow') || colorStr.includes('amber');
                    const dotClass = isMajor
                        ? 'bg-amber-400 ring-2 ring-amber-400/30'
                        : isGood
                            ? 'bg-emerald-400'
                            : isBad
                                ? 'bg-rose-400'
                                : 'bg-slate-500';
                    return `
                    <div class="flex items-start gap-2 ${colorStr} ${isCompact ? 'text-xs py-0 leading-snug' : 'text-sm py-0.5'} transition-transform duration-200 hover:translate-x-1">
                        <span class="timeline-dot ${dotClass}"></span>
                        <span class="flex-1">${Utils.escapeHtml(e.msg)}</span>
                    </div>
                    `;
                }).join('')}
            </div>
        </div>
        `;
    }).join('');

    const loadMoreBtn = remainingYears > 0 ? `
        <div class="pt-1 pb-2 text-center">
            <button type="button" data-action="expandEarlierLifeLogs" class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 transition">
                <i class="fas fa-history mr-1.5 text-slate-400"></i>Show Earlier Years (${remainingYears} more)
            </button>
        </div>
    ` : '';

    return `${cardsHtml}${loadMoreBtn}`;
}

export function renderLifeLogSection(currentState, user, isVip, isCompact = false, vipPillHtml = '', cardExtraClass = '') {
    const filters = [
        { key: 'all', label: 'All' },
        { key: 'major', label: 'Major' },
        { key: 'good', label: 'Good' },
        { key: 'bad', label: 'Bad' },
        { key: 'finance', label: 'Finance' }
    ];

    const chipsHtml = filters.map(f => {
        const active = _activeLogFilter === f.key;
        const cls = active
            ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
            : 'bg-slate-900/70 text-slate-400 border-slate-700/70 hover:text-white hover:border-slate-500';
        return `<button type="button" data-action="setLifeLogFilter" data-args="'${f.key}'" data-log-filter="${f.key}" class="px-2 py-0.5 rounded-md border text-[10px] font-bold transition shrink-0 ${cls}">${f.label}</button>`;
    }).join('');

    const entriesHtml = renderLifeLogEntriesHtml(currentState?.lifeLog || [], user, isCompact);

    return `
        <div id="life-history-card" class="relative flex-1 min-h-0 flex flex-col overflow-hidden ${cardExtraClass} bg-slate-800/50 rounded-xl border border-slate-700/50">
            <h3 id="life-history-header" class="font-bold text-slate-300 px-4 pt-2.5 pb-1.5 shrink-0 ${isVip ? 'pr-32' : ''}">Life History</h3>
            ${vipPillHtml}
            <div id="life-log-toolbar" class="px-4 pb-2 border-b border-slate-700/50 shrink-0 flex flex-wrap items-center gap-1.5">
                <div id="life-log-filter-chips" class="flex items-center gap-1 flex-wrap">
                    ${chipsHtml}
                </div>
                <input type="search" id="life-log-search-input" data-action="setLifeLogSearch" value="${Utils.escapeHtml(_activeLogSearch)}" placeholder="Search log..." aria-label="Search life history" class="ml-auto w-28 sm:w-36 bg-slate-900/80 border border-slate-700 rounded-md px-2 py-0.5 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-400">
            </div>
            <div id="life-history-scroll" class="flex-1 overflow-y-auto p-4">
                <div id="life-history-list" class="space-y-2">
                    ${entriesHtml}
                </div>
            </div>
        </div>
    `;
}

export function renderMobileNextStepsBar(user) {
    if (!user || user.isAlive === false || _mobileNextStepsDismissedAge === user.age) return '';
    const allRecs = buildRecommendations(user) || [];
    const prioritized = [
        ...allRecs.filter(r => r && r.action),
        ...allRecs.filter(r => r && !r.action && (r.tone === 'warn' || r.tone === 'bad'))
    ].slice(0, 3);
    if (prioritized.length === 0) return '';

    const chips = prioritized.map(rec => {
        const toneCls = rec.tone === 'bad'
            ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
            : rec.tone === 'warn'
                ? 'border-amber-500/40 bg-amber-950/40 text-amber-200'
                : rec.tone === 'good'
                    ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                    : 'border-slate-700 bg-slate-900/80 text-slate-200';
        const argsStr = rec.action ? serializeArgs(rec.args) : '';
        const actionAttr = rec.action
            ? `data-action="${Utils.escapeHtml(rec.action)}"${argsStr ? ` data-args="${Utils.escapeHtml(argsStr)}"` : ''}`
            : 'data-action="renderActivities"';
        return `
            <button type="button" ${actionAttr} class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition hover:brightness-110 ${toneCls}" title="${Utils.escapeHtml(rec.subtitle || rec.title)}">
                ${rec.kind === 'career' || rec.kind === 'job'
                    ? careerIcon(rec.args[0], 20)
                    : `<i class="fas ${Utils.escapeHtml(rec.icon || 'fa-bolt')} text-[10px]"></i>`}
                <span class="truncate max-w-[145px]">${Utils.escapeHtml(rec.title)}</span>
            </button>
        `;
    }).join('');

    return `
        <div id="mobile-next-steps-bar" class="lg:hidden mb-2.5 bg-slate-800/80 border border-slate-700/70 rounded-xl px-2.5 py-1.5 shrink-0 shadow-sm">
            <div class="flex items-center justify-between gap-2 mb-1">
                <span class="text-[9px] uppercase tracking-wider font-extrabold text-slate-400 flex items-center gap-1"><i class="fas fa-compass text-indigo-400"></i> Next Steps</span>
                <button type="button" data-action="dismissMobileNextSteps" aria-label="Dismiss Next Steps" class="text-slate-400 hover:text-white text-xs px-1 leading-none">&times;</button>
            </div>
            <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                ${chips}
            </div>
        </div>
    `;
}

export function renderOnboardingTipHtml(user) {
    if (!user || (user.age || 0) !== 0) return '';
    try {
        if (typeof localStorage !== 'undefined' && localStorage.getItem('life_game_guide_dismissed') === 'true') {
            return '';
        }
    } catch {}
    return `
        <div id="onboarding-guide-banner" class="mb-2.5 bg-indigo-950/50 border border-indigo-500/40 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shrink-0 text-xs">
            <div class="flex items-center gap-2 text-indigo-200 min-w-0">
                <i class="fas fa-book-open text-indigo-400 shrink-0"></i>
                <span class="truncate">New here? Learn Age Up, Careers &amp; Shortcuts.</span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-action="openQuickGuide" class="px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[10px] transition">Quick Guide</button>
                <button type="button" data-action="dismissOnboardingTip" aria-label="Dismiss guide tip" class="text-slate-400 hover:text-white px-1 text-xs">&times;</button>
            </div>
        </div>
    `;
}

function updateLifeHistoryDomInPlace() {
    if (typeof document === 'undefined') return;
    const listEl = document.getElementById('life-history-list');
    if (!listEl || !state.gameState?.user) return;
    const isCompact = typeof localStorage !== 'undefined' && localStorage.getItem('life_game_compact') === 'true';
    listEl.innerHTML = renderLifeLogEntriesHtml(state.gameState.lifeLog || [], state.gameState.user, isCompact);

    const chips = document.querySelectorAll('#life-log-filter-chips [data-log-filter]');
    chips.forEach(btn => {
        const active = btn.dataset.logFilter === _activeLogFilter;
        btn.className = `px-2 py-0.5 rounded-md border text-[10px] font-bold transition shrink-0 ${
            active
                ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
                : 'bg-slate-900/70 text-slate-400 border-slate-700/70 hover:text-white hover:border-slate-500'
        }`;
    });
}

export function setLifeLogFilter(filterKey = 'all') {
    const allowed = ['all', 'major', 'good', 'bad', 'finance'];
    _activeLogFilter = allowed.includes(filterKey) ? filterKey : 'all';
    _visibleYearsLimit = 12;
    updateLifeHistoryDomInPlace();
}

export function setLifeLogSearch(query = '') {
    _activeLogSearch = String(query || '');
    _visibleYearsLimit = 12;
    updateLifeHistoryDomInPlace();
}

export function expandEarlierLifeLogs() {
    _visibleYearsLimit += 12;
    updateLifeHistoryDomInPlace();
}

export function dismissMobileNextSteps() {
    _mobileNextStepsDismissedAge = state.gameState?.user?.age ?? null;
    if (typeof document !== 'undefined') {
        const el = document.getElementById('mobile-next-steps-bar');
        if (el) el.remove();
    }
}
