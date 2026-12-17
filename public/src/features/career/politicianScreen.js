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
import { buildPoliticalAgendaHtml } from './politicianAgenda.js';
import { careerRow, showCareerScreen } from './careerLayout.js';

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
    // Campaign HQ overlays the current screen. Keep the incumbent's overview
    // current without replacing Work or the dashboard when launched there.
    if (user.politicalCareer?.activeCampaign && getGameContainer()?.querySelector('[data-action="politicalResignOffice"]')) {
        renderPoliticianManager();
    }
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

    addLog(res.message, res.won ? 'major' : 'bad');
    syncAfterPoliticalChange();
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

// Keep the original router entry for older shortcuts.
export function openPoliticalAgendaModal() {
    renderPoliticianManager('hours');
}

function refreshAgenda() {
    const user = syncAfterPoliticalChange();
    const agenda = document.getElementById('politician-agenda');
    if (!user || !agenda) return;
    const container = getGameContainer();
    const scrollTop = container.scrollTop;
    const focused = [...agenda.querySelectorAll('[data-action]')].indexOf(document.activeElement);
    agenda.outerHTML = buildPoliticalAgendaHtml(user);
    if (focused >= 0) {
        container.querySelectorAll('#politician-agenda [data-action]')[focused]?.focus({ preventScroll: true });
    }
    container.scrollTop = scrollTop;
}

export function politicalSetCategoryHours(categoryKey, hours) {
    if (!requirePoliticianPack()) return;
    const user = state.gameState?.user;
    if (!user) return;
    const res = GameLogic.setPoliticalCategoryHours(user, categoryKey, Number(hours));
    if (res.ok) {
        refreshAgenda();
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
        refreshAgenda();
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

export function renderPoliticianManager(page) {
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
    const canSummit = pol.tier >= 5 && summits.length > 0;
    const remaining = `Actions remaining ${actionsLeft}/3`;
    const detail = (title, rows, summary) => showCareerScreen({ title, detail: true, rows, summary });

    if (page === 'hours') return detail('Adjust Working Hours', buildPoliticalAgendaHtml(user));
    if (page === 'events') {
        const event = (title, icon, arg, description) => careerRow(title, icon, 'politicalPublicEvent', {
            arg, description, disabled: !actionsLeft
        });
        return detail('Public Events', [
            event('Town Hall', 'fa-bullhorn', 'town_hall', '+7 Approval · −3 Scandal Heat'),
            event('Press Conference', 'fa-microphone', 'press_conference', '+4 Approval · −8 Scandal Heat'),
            event('Charity Gala', 'fa-champagne-glasses', 'charity_gala', '+3 Approval · Raise campaign funds')
        ].join(''), remaining);
    }
    if (page === 'bills' && bills.length) {
        const rows = bills.map(bill => {
            const enacted = pol.billsPassed.includes(bill.id);
            return careerRow(bill.title, 'fa-scroll', 'politicalPassBill', {
                arg: bill.id, disabled: enacted || !actionsLeft,
                description: `${enacted ? 'Enacted' : 'Sponsor'} · ${bill.description}`
            });
        });
        return detail('Propose Legislation', rows.join(''), `${Utils.escapeHtml(meta.legislationHeader)} · ${remaining}`);
    }
    if (page === 'summits' && canSummit) {
        const rows = summits.map(s => careerRow(s.title, 'fa-globe', 'politicalDiplomaticSummit', {
            arg: s.id, description: s.summary, disabled: !actionsLeft
        }));
        return detail('Diplomatic Summits', rows.join(''), `${Utils.escapeHtml(meta.summitHeader)} · ${remaining}`);
    }
    if (page === 'stats') {
        const pct = value => Math.round((value || 0) * 100);
        return detail('Political Statistics', '', `
            <p>Tier ${pol.tier} · ${Utils.escapeHtml(meta.scopeTag)} · ${Utils.escapeHtml(pol.party)}</p>
            <p>${Utils.escapeHtml(meta.locationLabel)} · Term year ${pol.termYear}/${pol.termLength}</p>
            <p>Approval ${pol.approvalRating}% · Scandal Heat ${pol.scandalHeat}%</p>
            <p>Bills passed ${pol.billsPassed.length} · Summits attended ${pol.summitsAttended}</p>
            <p>Tax Law ${pct(pol.activePolicies.taxModifier)}%</p>
            <p>Clinic Subsidy ${pct(pol.activePolicies.healthSubsidy)}%</p>
            <p>Business Demand ${pct(pol.activePolicies.businessBoom)}%</p>`);
    }

    const banner = _pendingPoliticalBanner;
    _pendingPoliticalBanner = null;

    const bannerCls = banner?.tone === 'good'
        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
        : banner?.tone === 'warn'
            ? 'bg-amber-950/60 border-amber-500/40 text-amber-200'
            : 'bg-rose-950/60 border-rose-500/40 text-rose-200';

    const impact = GameLogic.evaluateWeeklyAgendaImpact(user, pol);
    const campaign = pol.activeCampaign;
    const section = (title, icon, arg, disabled = false, description = '') =>
        careerRow(title, icon, 'renderPoliticianManager', { arg, disabled, description });
    showCareerScreen({
        trackKey: 'politician',
        title: pol.officeTitle || user.jobTitle,
        salary: user.jobSalary,
        banner: banner ? `<div class="mb-3 rounded-xl border px-3 py-2 text-xs font-semibold ${bannerCls}">${Utils.escapeHtml(banner.text)}</div>` : '',
        summary: `
            <div class="flex justify-between font-bold"><span>Approval</span><span>${pol.approvalRating}%</span></div>
            <div class="w-full bg-slate-900 h-3 rounded-full overflow-hidden">
                <div class="h-full bg-green-500" style="width:${Number(pol.approvalRating)}%"></div>
            </div>
            <div>${remaining}</div>
            ${pol.scandalHeat >= 65 ? `<p class="text-rose-300">Scandal Heat ${pol.scandalHeat}% · Impeachment risk</p>` : ''}
            ${pol.reelectionDue ? '<p class="text-amber-300">Re-election required. Run again or aim higher.</p>' : ''}`,
        rows: [
            section('Adjust Working Hours', 'fa-clock', 'hours', false, `${impact.totalHours} hrs/week · ${impact.bandLabel}`),
            section('Public Events', 'fa-bullhorn', 'events', !actionsLeft),
            bills.length ? section('Propose Legislation', 'fa-scroll', 'bills', !actionsLeft) : '',
            canSummit ? section('Diplomatic Summits', 'fa-globe', 'summits', !actionsLeft) : '',
            section('View Political Statistics', 'fa-chart-bar', 'stats'),
            careerRow(campaign ? 'Campaign HQ' : 'Campaign for Office', 'fa-vote-yea', 'openPoliticianHub', {
                description: campaign ? `${campaign.officeTitle} · ${campaign.pollSupport}% polls` : ''
            }),
            careerRow('Step Down', 'fa-door-open', 'politicalResignOffice', { exit: true, description: 'Resign or retire from office' })
        ].join('')
    });
}
