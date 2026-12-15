import { GameLogic } from '../../core/gameLogic.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';

function getBandBadgeClass(band) {
    if (band === 'burnout') return 'bg-rose-950/70 text-rose-300 border-rose-500/50';
    if (band === 'overtime') return 'bg-amber-950/70 text-amber-300 border-amber-500/50';
    if (band === 'neglect') return 'bg-rose-950/50 text-rose-300 border-rose-500/40';
    return 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40';
}

function getMeterBarColor(totalHours) {
    if (totalHours > 60) return 'bg-rose-500';
    if (totalHours > 48) return 'bg-amber-400';
    if (totalHours < 25) return 'bg-rose-400';
    return 'bg-emerald-500';
}

export function buildAgendaSummaryCardHtml(user, pol) {
    if (!pol || !pol.officeKey) return '';
    const agenda = GameLogic.ensureWeeklyAgenda(pol) || {};
    const categories = GameLogic.getAgendaCategoriesForOffice(pol.officeKey);
    const officeMaxHours = Math.min(GameLogic.MAX_TOTAL_AGENDA_HOURS, categories.length * GameLogic.MAX_CATEGORY_HOURS);
    const impact = GameLogic.evaluateWeeklyAgendaImpact(user, pol);
    const badgeCls = getBandBadgeClass(impact.band);

    const pillsHtml = categories.map(cat => {
        const hrs = agenda[cat.key] || 0;
        const zeroCls = hrs === 0
            ? 'border-rose-500/40 text-rose-300 bg-rose-950/30'
            : (hrs >= 8 ? 'border-indigo-500/40 text-indigo-200 bg-indigo-950/40' : 'border-slate-700 text-slate-300 bg-slate-900/70');
        return `<span class="px-2 py-0.5 rounded-md border text-[10px] font-semibold ${zeroCls}">${Utils.escapeHtml(cat.shortLabel)}: ${hrs}h</span>`;
    }).join('');

    const healthTxt = impact.healthDelta < 0 ? `${impact.healthDelta} Health/yr` : '0 Health Strain';
    const healthCls = impact.healthDelta < 0 ? 'text-rose-300' : 'text-emerald-300';
    const appSign = impact.approvalDelta >= 0 ? '+' : '';
    const appCls = impact.approvalDelta >= 0 ? 'text-emerald-300' : 'text-rose-300';

    return `
        <div class="bg-slate-800/90 border border-slate-700 rounded-2xl p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
                <div>
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-[11px] font-extrabold uppercase tracking-wider text-indigo-400">Weekly Policy Agenda</span>
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeCls}">${Utils.escapeHtml(impact.bandLabel)}</span>
                    </div>
                    <div class="text-xs text-slate-300 mt-0.5">
                        <strong>${impact.totalHours}</strong> / ${officeMaxHours} hrs/wk across ${categories.length} ${categories.length === 1 ? 'area' : 'areas'}
                    </div>
                </div>
                <button type="button" data-action="openPoliticalAgendaModal" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shrink-0 transition">
                    Adjust Hours
                </button>
            </div>

            <div class="flex flex-wrap gap-1">${pillsHtml}</div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] pt-0.5">
                <span class="font-bold ${appCls}">${appSign}${impact.approvalDelta}% Approval/yr</span>
                <span class="font-bold ${healthCls}">${healthTxt}</span>
                ${impact.partySynergy ? '<span class="font-bold text-sky-300"><i class="fas fa-bolt mr-1"></i>Party Synergy (+1%)</span>' : ''}
            </div>
        </div>
    `;
}

export function buildPoliticalAgendaModalHtml(user) {
    const pol = GameLogic.ensurePoliticalCareer(user);
    if (!pol || !pol.officeKey) {
        return '<div class="text-xs text-slate-300 p-2">Hold elected office to manage your Weekly Policy Agenda.</div>';
    }
    const agenda = GameLogic.ensureWeeklyAgenda(pol) || {};
    const categories = GameLogic.getAgendaCategoriesForOffice(pol.officeKey);
    const officeMaxHours = Math.min(GameLogic.MAX_TOTAL_AGENDA_HOURS, categories.length * GameLogic.MAX_CATEGORY_HOURS);
    const impact = GameLogic.evaluateWeeklyAgendaImpact(user, pol);
    const badgeCls = getBandBadgeClass(impact.band);
    const barColor = getMeterBarColor(impact.totalHours);
    const barPct = Math.min(100, Math.round((impact.totalHours / Math.max(1, officeMaxHours)) * 100));

    const categoryRowsHtml = categories.map(cat => {
        const hrs = agenda[cat.key] || 0;
        const canAdd = hrs < GameLogic.MAX_CATEGORY_HOURS && impact.totalHours < officeMaxHours;
        return `
            <div class="bg-slate-900/80 border ${hrs === 0 ? 'border-rose-500/40' : 'border-slate-700/80'} rounded-xl p-2.5 space-y-1.5">
                <div class="flex items-center justify-between gap-2">
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-white flex items-center gap-1.5">
                            <i class="fas ${Utils.escapeHtml(cat.icon)} ${Utils.escapeHtml(cat.color)}"></i>
                            <span>${Utils.escapeHtml(cat.label)}</span>
                            ${impact.topCategory === cat.key ? '<span class="text-[9px] uppercase font-extrabold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">Top Focus</span>' : ''}
                        </div>
                        <div class="text-[10px] text-slate-400 truncate">${Utils.escapeHtml(cat.description)}</div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" data-action="politicalAdjustCategoryHours" data-args="&apos;${cat.key}&apos;, -2" ${hrs <= 0 ? 'disabled' : ''} class="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 disabled:opacity-40">-</button>
                        <span id="agenda-hrs-${cat.key}" class="w-9 text-center text-xs font-black ${hrs === 0 ? 'text-rose-300' : 'text-white'}">${hrs}h</span>
                        <button type="button" data-action="politicalAdjustCategoryHours" data-args="&apos;${cat.key}&apos;, 2" ${!canAdd ? 'disabled' : ''} class="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 disabled:opacity-40">+</button>
                    </div>
                </div>
                <input type="range" min="0" max="${GameLogic.MAX_CATEGORY_HOURS}" step="1" value="${hrs}" data-action="politicalSetCategoryHours" data-args="&apos;${cat.key}&apos;" data-live-target="agenda-hrs-${cat.key}" data-live-suffix="h" class="w-full accent-indigo-500 cursor-pointer">
            </div>
        `;
    }).join('');

    return `
        <div id="politician-agenda-modal" class="space-y-3 text-left max-h-[75vh] overflow-y-auto pr-1">
            <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">${Utils.escapeHtml(pol.officeTitle || 'Office')} Schedule (${categories.length} Categories)</div>
                        <div class="text-lg font-black text-white">${impact.totalHours} / ${officeMaxHours} hrs/wk</div>
                    </div>
                    <span class="text-[10px] font-bold px-2.5 py-1 rounded-full border ${badgeCls}">${Utils.escapeHtml(impact.bandLabel)}</span>
                </div>
                <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                    <div class="${barColor} h-2 rounded-full transition-all" style="width:${barPct}%"></div>
                </div>
                <div class="text-[10px] text-slate-400">
                    Healthy pace: <strong class="text-emerald-300">35–48h</strong> · <span class="text-amber-300">&gt;48h strains Health</span> · <span class="text-rose-300">&gt;60h causes severe Burnout</span>
                </div>
                <div class="flex flex-wrap gap-1.5 pt-0.5 text-[10px] font-bold">
                    <span class="px-2 py-0.5 rounded border border-slate-700 bg-slate-800 ${impact.approvalDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}">Approval: ${impact.approvalDelta >= 0 ? '+' : ''}${impact.approvalDelta}%/yr</span>
                    <span class="px-2 py-0.5 rounded border border-slate-700 bg-slate-800 ${impact.healthDelta < 0 ? 'text-rose-300' : 'text-emerald-300'}">Health: ${impact.healthDelta >= 0 ? '+' : ''}${impact.healthDelta}/yr</span>
                    <span class="px-2 py-0.5 rounded border border-slate-700 bg-slate-800 ${impact.happinessDelta < 0 ? 'text-amber-300' : 'text-sky-300'}">Happiness: ${impact.happinessDelta >= 0 ? '+' : ''}${impact.happinessDelta}/yr</span>
                    ${impact.partySynergy ? '<span class="px-2 py-0.5 rounded border border-sky-500/40 bg-sky-950/50 text-sky-300">Party Synergy +1%</span>' : ''}
                </div>
                ${impact.neglectedNames.length > 0 ? `<div class="text-[11px] text-rose-300"><i class="fas fa-exclamation-triangle mr-1"></i>Neglected (0h): ${Utils.escapeHtml(impact.neglectedNames.join(', '))}</div>` : ''}
            </div>

            <div class="grid grid-cols-4 gap-1.5">
                <button type="button" data-action="politicalApplyAgendaPreset" data-args="&apos;light&apos;" class="py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-200 transition">Light 30h</button>
                <button type="button" data-action="politicalApplyAgendaPreset" data-args="&apos;balanced&apos;" class="py-1.5 px-2 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/40 text-[10px] font-bold text-emerald-200 transition">Balanced 40h</button>
                <button type="button" data-action="politicalApplyAgendaPreset" data-args="&apos;overtime&apos;" class="py-1.5 px-2 rounded-lg bg-amber-950/50 hover:bg-amber-900/50 border border-amber-500/40 text-[10px] font-bold text-amber-200 transition">Overtime 56h</button>
                <button type="button" data-action="politicalApplyAgendaPreset" data-args="&apos;max_grind&apos;" class="py-1.5 px-2 rounded-lg bg-rose-950/50 hover:bg-rose-900/50 border border-rose-500/40 text-[10px] font-bold text-rose-200 transition">Max 72h</button>
            </div>

            <div class="space-y-2">${categoryRowsHtml}</div>
        </div>
    `;
}

export function showPoliticalAgendaModal(user) {
    const content = buildPoliticalAgendaModalHtml(user);
    if (UI.isModalOpen() && document.getElementById('politician-agenda-modal')) {
        UI.replaceModalContent('Weekly Policy Agenda', content, { showCloseBtn: true });
    } else {
        UI.showCustomModal({ title: 'Weekly Policy Agenda', content, showCloseBtn: true });
    }
}
