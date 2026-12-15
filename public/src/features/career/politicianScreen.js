import { state, hasPurchasedPack } from '../../core/state.js';
import { GameLogic } from '../../core/gameLogic.js';
import { AchievementManager } from '../../core/achievementManager.js';
import { SoundManager } from '../../core/soundManager.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';
import { saveGame } from '../../core/main.js';
import { addLog } from '../player/mainScreen.js';
import { renderActivities } from './occupationScreen.js';
import { previewPackDetails } from '../store/storeScreen.js';
import {
    showPoliticianEntryModal,
    showCampaignHqModal
} from './politicianCampaignModal.js';
import {
    buildAgendaSummaryCardHtml,
    showPoliticalAgendaModal
} from './politicianAgendaModal.js';

let _selectedParty = 'Independent';
let _pendingPoliticalBanner = null;

function requirePoliticianPack() {
    if (hasPurchasedPack('politician_pack')) return true;
    previewPackDetails('politician_pack');
    return false;
}

function getGameContainer() {
    return document.getElementById('game-container');
}

function syncAfterPoliticalChange() {
    const user = state.gameState?.user;
    if (!user) return null;
    AchievementManager.checkPeriodicAchievements(user);
    UI.updateHeader(user);
    if (typeof saveGame === 'function') saveGame();
    return state.gameState?.user || user;
}

export function openPoliticianHub() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const pol = GameLogic.ensurePoliticalCareer(user);
    if (pol.activeCampaign) {
        showCampaignHqModal(user);
        return;
    }
    _selectedParty = pol.party || 'Independent';
    showPoliticianEntryModal(user, _selectedParty);
}

export function selectPoliticalParty(party) {
    const user = state.gameState?.user;
    if (!user) return;
    _selectedParty = party || 'Independent';
    const pol = GameLogic.ensurePoliticalCareer(user);
    pol.party = _selectedParty;
    showPoliticianEntryModal(user, _selectedParty);
}

export function startPoliticalRun(officeKey) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;

    const res = GameLogic.startPoliticalCampaign(user, officeKey, _selectedParty);
    if (!res.ok) {
        showPoliticianEntryModal(user, _selectedParty, res.message);
        return;
    }

    SoundManager.play('gavel');
    addLog(res.message, 'good');
    const liveUser = syncAfterPoliticalChange() || user;
    showCampaignHqModal(liveUser, res.message);
}

export function openCampaignModalAction() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    showCampaignHqModal(user);
}

export function politicalFundraise(mode) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.fundraiseForCampaign(user, mode);
    if (res.ok) {
        SoundManager.play('coin');
        addLog(res.message, mode === 'pac' ? 'neutral' : 'good');
        const liveUser = syncAfterPoliticalChange() || user;
        return showCampaignHqModal(liveUser, res.message);
    }
    showCampaignHqModal(user, res.message);
}

export function politicalCampaignAction(activityType) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.runCampaignActivity(user, activityType);
    if (res.ok) {
        SoundManager.play('click');
        addLog(res.message, 'good');
        const liveUser = syncAfterPoliticalChange() || user;
        return showCampaignHqModal(liveUser, res.message);
    }
    showCampaignHqModal(user, res.message);
}

export function politicalOppoResearch() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.runOppositionResearch(user);
    if (res.ok) {
        SoundManager.play('study');
        addLog(res.message, 'neutral');
        const liveUser = syncAfterPoliticalChange() || user;
        return showCampaignHqModal(liveUser, res.message);
    }
    showCampaignHqModal(user, res.message);
}

export function politicalAttackAd() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.runAttackAd(user);
    if (res.ok) {
        SoundManager.play('click');
        addLog(res.message, res.backfired ? 'bad' : 'neutral');
        const liveUser = syncAfterPoliticalChange() || user;
        return showCampaignHqModal(liveUser, res.message);
    }
    showCampaignHqModal(user, res.message);
}

export function politicalDebateAnswer(choiceIndex) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.answerDebateQuestion(user, Number(choiceIndex));
    if (res.ok) {
        SoundManager.play(res.supportDelta >= 0 ? 'milestone' : 'click');
        addLog(res.message, res.supportDelta >= 0 ? 'good' : 'bad');
        const liveUser = syncAfterPoliticalChange() || user;
        return showCampaignHqModal(liveUser, res.message);
    }
    showCampaignHqModal(user, res.message);
}

export function politicalResolveElection() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.resolveElectionDay(user);
    if (!res.ok) return;

    syncAfterPoliticalChange();
    addLog(res.message, res.won ? 'major' : 'bad');
    SoundManager.play(res.won ? 'promotion' : 'gavel');
    UI.closeAllModals();

    if (res.won) {
        _pendingPoliticalBanner = { tone: 'good', text: res.message };
        renderPoliticianManager();
        return;
    }

    const tallyHtml = res.rival ? `
        <div class="grid grid-cols-2 gap-2 text-left pt-1">
            <div class="bg-slate-800/80 border border-slate-700 rounded-xl p-2 flex items-center gap-2 min-w-0">
                <div class="w-9 h-9 rounded-full bg-slate-700 overflow-hidden shrink-0">${renderAvatar(user)}</div>
                <div class="min-w-0">
                    <div class="text-[11px] font-bold text-white truncate">${Utils.escapeHtml(user.username || user.name || 'You')}</div>
                    <div class="text-xs font-black text-rose-400">${res.voteShare}%</div>
                </div>
            </div>
            <div class="bg-slate-800/80 border border-emerald-500/40 rounded-xl p-2 flex items-center gap-2 min-w-0">
                <div class="w-9 h-9 rounded-full bg-slate-700 overflow-hidden shrink-0">${renderAvatar(res.rival)}</div>
                <div class="min-w-0">
                    <div class="text-[11px] font-bold text-white truncate">${Utils.escapeHtml(res.rivalName || res.rival.name)}</div>
                    <div class="text-xs font-black text-emerald-400">${res.rivalVoteShare}%</div>
                </div>
            </div>
        </div>
    ` : '';

    UI.showCustomModal({
        title: 'Election Results',
        content: `
            <div class="text-center space-y-3 py-2">
                <div class="w-14 h-14 mx-auto rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-2xl text-slate-300">
                    <i class="fas fa-poll"></i>
                </div>
                <h4 class="text-base font-extrabold text-white">${Utils.escapeHtml(res.officeTitle)} Race</h4>
                <div class="text-2xl font-black text-rose-400">${res.voteShare}% Vote Share</div>
                ${tallyHtml}
                <p class="text-xs text-slate-300 leading-relaxed">${Utils.escapeHtml(res.message)}</p>
            </div>
        `,
        showCloseBtn: true
    });
    renderActivities();
}

export function politicalPassBill(billId) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.proposeLegislation(user, billId);
    if (!res.ok) {
        _pendingPoliticalBanner = { tone: 'bad', text: res.message };
        return renderPoliticianManager();
    }

    SoundManager.play('gavel');
    addLog(res.message, res.passed ? 'major' : 'neutral');
    _pendingPoliticalBanner = { tone: res.passed ? 'good' : 'warn', text: res.message };
    syncAfterPoliticalChange();
    renderPoliticianManager();
}

export function politicalPublicEvent(mode) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.holdTownHallOrPress(user, mode);
    if (!res.ok) {
        _pendingPoliticalBanner = { tone: 'bad', text: res.message };
        return renderPoliticianManager();
    }

    SoundManager.play('milestone');
    addLog(res.message, 'good');
    _pendingPoliticalBanner = { tone: 'good', text: res.message };
    syncAfterPoliticalChange();
    renderPoliticianManager();
}

export function politicalDiplomaticSummit(summitId) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.attendDiplomaticSummit(user, summitId);
    if (!res.ok) {
        _pendingPoliticalBanner = { tone: 'bad', text: res.message };
        return renderPoliticianManager();
    }

    SoundManager.play('gavel');
    addLog(res.message, 'good');
    _pendingPoliticalBanner = { tone: 'good', text: res.message };
    syncAfterPoliticalChange();
    renderPoliticianManager();
}

export function openPoliticalAgendaModal() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    showPoliticalAgendaModal(user);
}

export function politicalSetCategoryHours(categoryKey, hours) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.setPoliticalCategoryHours(user, categoryKey, Number(hours));
    if (res.ok) {
        const liveUser = syncAfterPoliticalChange() || user;
        showPoliticalAgendaModal(liveUser);
        if (document.getElementById('politician-manager-view')) {
            renderPoliticianManager();
        }
    }
}

export function politicalAdjustCategoryHours(categoryKey, delta) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const pol = GameLogic.ensurePoliticalCareer(user);
    const current = Number(pol?.weeklyAgenda?.[categoryKey]) || 0;
    politicalSetCategoryHours(categoryKey, current + Number(delta));
}

export function politicalApplyAgendaPreset(preset) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.applyPoliticalAgendaPreset(user, preset);
    if (res.ok) {
        SoundManager.play('click');
        const liveUser = syncAfterPoliticalChange() || user;
        showPoliticalAgendaModal(liveUser);
        if (document.getElementById('politician-manager-view')) {
            renderPoliticianManager();
        }
    }
}

export function politicalResignOffice() {
    const user = state.gameState?.user;
    if (!user) return;
    const pol = GameLogic.ensurePoliticalCareer(user);
    const title = pol.officeTitle || user.jobTitle || 'Public Office';
    const retireNote = pol.officeKey === 'head_of_state'
        ? 'Stepping down grants your $200,000/yr lifetime Head of State pension & speaking tours.'
        : 'Your active legislative policies will sunset upon stepping down.';

    UI.showCustomModal({
        title: `Step Down as ${Utils.escapeHtml(title)}?`,
        content: `<p class="text-xs text-slate-300 leading-relaxed">${Utils.escapeHtml(retireNote)}</p>`,
        confirmText: 'Confirm Step Down',
        cancelText: 'Stay in Office',
        showCloseBtn: true,
        onConfirm: () => confirmPoliticalResign()
    });
}

export function confirmPoliticalResign() {
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.resignOrRetireFromOffice(user);
    if (!res.ok) return;

    SoundManager.play('gavel');
    addLog(res.message, res.retiredHeadOfState ? 'major' : 'neutral');
    syncAfterPoliticalChange();
    UI.closeAllModals();
    renderActivities();
}

export function politicalSpeakingTour() {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.giveRetiredSpeakingTour(user);
    let liveUser = user;
    if (res.ok) {
        SoundManager.play('coin');
        addLog(res.message, 'good');
        liveUser = syncAfterPoliticalChange() || user;
    }
    if (document.getElementById('politician-entry-modal')) {
        showPoliticianEntryModal(liveUser, _selectedParty, res.message);
    } else if (liveUser.careerTrack === 'politician') {
        _pendingPoliticalBanner = { tone: res.ok ? 'good' : 'bad', text: res.message };
        renderPoliticianManager();
    } else {
        UI.showModal('Global Speaking Tour', `<p class="text-xs text-slate-200">${Utils.escapeHtml(res.message)}</p>`);
    }
}

export function politicalPostOfficeGig(gigId) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.performPostOfficeGig(user, gigId);
    let liveUser = user;
    if (res.ok) {
        SoundManager.play('coin');
        addLog(res.message, 'good');
        liveUser = syncAfterPoliticalChange() || user;
    }
    if (document.getElementById('politician-entry-modal')) {
        showPoliticianEntryModal(liveUser, _selectedParty, res.message);
    } else {
        UI.showModal('Post-Office Career', `<p class="text-xs text-slate-200">${Utils.escapeHtml(res.message)}</p>`);
    }
}

export function renderPoliticianManager() {
    const container = getGameContainer();
    const user = state.gameState?.user;
    if (!container || !user) return;
    if (!requirePoliticianPack()) return;

    const pol = GameLogic.ensurePoliticalCareer(user);
    if (user.careerTrack !== 'politician' || !pol.officeKey) {
        return openPoliticianHub();
    }

    const meta = GameLogic.getOfficeJurisdictionMeta(pol.officeKey, user);
    const actionsLeft = Math.max(0, 3 - (pol.actionsThisYear || 0));
    const bills = (GameLogic.POLITICAL_BILLS || []).filter(
        b => b.minTier <= pol.tier && (!b.maxTier || pol.tier <= b.maxTier)
    );
    const summits = (GameLogic.DIPLOMATIC_SUMMITS || []).filter(s => s.minTier <= pol.tier);
    const banner = _pendingPoliticalBanner;
    _pendingPoliticalBanner = null;

    const bannerCls = banner?.tone === 'good'
        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
        : banner?.tone === 'warn'
            ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
            : 'bg-rose-950/60 border-rose-500/40 text-rose-200';

    const polTaxPct = Math.round((pol.activePolicies?.taxModifier || 0) * 100);
    const polHealthPct = Math.round((pol.activePolicies?.healthSubsidy || 0) * 100);
    const polBizPct = Math.round((pol.activePolicies?.businessBoom || 0) * 100);

    const billsHtml = bills.map(b => {
        const enacted = pol.billsPassed.includes(b.id);
        const disabled = enacted || actionsLeft <= 0 ? 'disabled' : '';
        return `
            <div class="bg-slate-900/70 border ${enacted ? 'border-emerald-500/40' : 'border-slate-700'} rounded-xl p-3 flex items-center justify-between gap-2.5">
                <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                        <h4 class="text-xs font-bold text-white">${Utils.escapeHtml(b.title)}</h4>
                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">Tier ${b.minTier}${b.maxTier ? `–${b.maxTier}` : '+'}</span>
                    </div>
                    <p class="text-[11px] text-slate-400 mt-0.5 leading-snug">${Utils.escapeHtml(b.description)}</p>
                </div>
                <button type="button" data-action="politicalPassBill" data-args="&apos;${b.id}&apos;" ${disabled} class="px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition ${enacted ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-500/30 cursor-default' : (actionsLeft <= 0 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white')}">
                    ${enacted ? 'Enacted' : 'Sponsor'}
                </button>
            </div>
        `;
    }).join('');

    const summitsHtml = pol.tier >= 5 ? `
        <div class="space-y-2">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-sky-400 px-1">${Utils.escapeHtml(meta.summitHeader)}</div>
            ${summits.map(s => `
                <button type="button" data-action="politicalDiplomaticSummit" data-args="&apos;${s.id}&apos;" ${actionsLeft <= 0 ? 'disabled' : ''} class="w-full text-left bg-slate-900/70 hover:bg-slate-800 border border-slate-700 rounded-xl p-3 flex items-center justify-between gap-2 disabled:opacity-40 transition">
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-white">${Utils.escapeHtml(s.title)}</div>
                        <div class="text-[11px] text-slate-400">${Utils.escapeHtml(s.summary)}</div>
                    </div>
                    <span class="text-[11px] font-bold text-sky-400 shrink-0">Attend</span>
                </button>
            `).join('')}
        </div>
    ` : '';

    UI.updateBottomNav('work');
    container.innerHTML = `
        <div id="politician-manager-view" class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-2.5 flex items-center justify-between gap-2">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
                <button type="button" data-action="openPoliticianHub" class="text-xs font-bold text-amber-300 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 px-2.5 py-1.5 rounded-lg transition">
                    <i class="fas fa-arrow-up mr-1"></i>Run Higher / Election
                </button>
            </div>

            <div class="flex-1 overflow-y-auto space-y-3.5 pb-6 pr-1">
                ${banner ? `<div class="rounded-xl border px-3 py-2 text-xs font-semibold ${bannerCls}">${Utils.escapeHtml(banner.text)}</div>` : ''}

                ${pol.reelectionDue ? `
                    <div class="bg-amber-950/50 border border-amber-500/60 rounded-xl p-3 flex items-center justify-between gap-3">
                        <div class="text-xs text-amber-100"><strong>Re-Election Required!</strong> Your term finished — run again or aim higher.</div>
                        <button type="button" data-action="openPoliticianHub" class="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0">Campaign</button>
                    </div>
                ` : ''}

                ${pol.activeCampaign ? `
                    <div class="bg-indigo-950/50 border border-indigo-500/60 rounded-xl p-3 flex items-center justify-between gap-3">
                        <div class="text-xs text-indigo-100">Active campaign for <strong>${Utils.escapeHtml(pol.activeCampaign.officeTitle)}</strong> (${pol.activeCampaign.pollSupport}% polls).</div>
                        <button type="button" data-action="openCampaignModalAction" class="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shrink-0">Campaign HQ</button>
                    </div>
                ` : ''}

                <div class="bg-slate-800/90 border border-slate-700 rounded-2xl p-4 space-y-3">
                    <div class="flex items-start justify-between gap-2">
                        <div>
                            <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Tier ${pol.tier} • ${Utils.escapeHtml(meta.scopeTag)} • ${Utils.escapeHtml(pol.party)}</div>
                            <h2 class="text-xl font-black text-white">${Utils.escapeHtml(pol.officeTitle || user.jobTitle)}</h2>
                            <div class="text-xs text-slate-400">${Utils.escapeHtml(meta.locationLabel)} • Term Year ${pol.termYear}/${pol.termLength} • Salary ${Utils.formatMoney(user.jobSalary)}/yr</div>
                        </div>
                        <div class="text-right shrink-0">
                            <div class="text-xs font-bold text-emerald-400">${actionsLeft}/3</div>
                            <div class="text-[10px] text-slate-400">Actions Left</div>
                        </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2.5 text-xs">
                        <div class="bg-slate-900/70 rounded-xl p-2.5">
                            <div class="flex justify-between text-[11px] mb-1"><span class="text-slate-400">Approval</span><span class="font-bold text-emerald-400">${pol.approvalRating}%</span></div>
                            <div class="w-full h-1.5 bg-slate-800 rounded-full"><div class="h-1.5 rounded-full bg-emerald-500" style="width:${pol.approvalRating}%"></div></div>
                        </div>
                        <div class="bg-slate-900/70 rounded-xl p-2.5">
                            <div class="flex justify-between text-[11px] mb-1"><span class="text-slate-400">Scandal Heat</span><span class="font-bold ${pol.scandalHeat >= 65 ? 'text-rose-400' : 'text-amber-300'}">${pol.scandalHeat}%</span></div>
                            <div class="w-full h-1.5 bg-slate-800 rounded-full"><div class="h-1.5 rounded-full ${pol.scandalHeat >= 65 ? 'bg-rose-500' : 'bg-amber-400'}" style="width:${pol.scandalHeat}%"></div></div>
                        </div>
                    </div>

                    <div class="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold">
                        <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">Tax Law: ${polTaxPct >= 0 ? '+' : ''}${polTaxPct}%</span>
                        <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-emerald-300">Clinic Subsidy: -${polHealthPct}%</span>
                        <span class="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300">Biz Demand: ${polBizPct >= 0 ? '+' : ''}${polBizPct}%</span>
                    </div>
                </div>

                ${buildAgendaSummaryCardHtml(user, pol)}

                <div class="space-y-2">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 px-1">Public &amp; Press Events</div>
                    <div class="grid grid-cols-3 gap-2">
                        <button type="button" data-action="politicalPublicEvent" data-args="&apos;town_hall&apos;" ${actionsLeft <= 0 ? 'disabled' : ''} class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-center disabled:opacity-40 transition">
                            <i class="fas fa-bullhorn text-emerald-400 text-sm mb-1"></i>
                            <div class="text-[11px] font-bold text-white">Town Hall</div>
                            <div class="text-[9px] text-slate-400">+7 Approval</div>
                        </button>
                        <button type="button" data-action="politicalPublicEvent" data-args="&apos;press_conference&apos;" ${actionsLeft <= 0 ? 'disabled' : ''} class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-center disabled:opacity-40 transition">
                            <i class="fas fa-microphone-alt text-sky-400 text-sm mb-1"></i>
                            <div class="text-[11px] font-bold text-white">Press Conf.</div>
                            <div class="text-[9px] text-slate-400">-8 Heat</div>
                        </button>
                        <button type="button" data-action="politicalPublicEvent" data-args="&apos;charity_gala&apos;" ${actionsLeft <= 0 ? 'disabled' : ''} class="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-center disabled:opacity-40 transition">
                            <i class="fas fa-champagne-glasses text-amber-400 text-sm mb-1"></i>
                            <div class="text-[11px] font-bold text-white">Gala Chest</div>
                            <div class="text-[9px] text-slate-400">+War Chest</div>
                        </button>
                    </div>
                </div>

                <div class="space-y-2">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-indigo-400 px-1">${Utils.escapeHtml(meta.legislationHeader)} (${bills.length} Available)</div>
                    ${billsHtml}
                </div>

                ${summitsHtml}

                <div class="pt-1">
                    <button type="button" data-action="politicalResignOffice" class="w-full p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-left flex items-center justify-between transition">
                        <div>
                            <div class="text-xs font-bold text-slate-200"><i class="fas fa-door-open mr-1.5 text-slate-400"></i>Step Down</div>
                            <div class="text-[10px] text-slate-400">Resign or Retire from Office</div>
                        </div>
                        <i class="fas fa-chevron-right text-slate-500 text-xs"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
}
