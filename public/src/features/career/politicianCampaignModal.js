import { POLL_GAINS, pollGain } from '../../core/logic/campaignPolls.js';
import { GameLogic } from '../../core/gameLogic.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { renderAvatar } from '../../ui/avatarRenderer.js';

export function buildPoliticianEntryModalHtml(user, selectedParty = 'Independent', feedbackBanner = '') {
    const pol = GameLogic.ensurePoliticalCareer(user);
    const country = user?.country || 'United States';
    const currentParty = selectedParty || pol?.party || 'Independent';
    const parties = GameLogic.POLITICAL_PARTIES || [];
    const offices = GameLogic.POLITICAL_OFFICES || [];

    const partyPills = parties.map(p => {
        const active = p.key === currentParty;
        const cls = active
            ? 'bg-indigo-600 text-white border-indigo-400 shadow-sm'
            : 'bg-slate-900/70 text-slate-400 border-slate-700 hover:text-white';
        return `<button type="button" data-action="selectPoliticalParty" data-args="&apos;${Utils.escapeHtml(p.key)}&apos;" class="px-2.5 py-1 rounded-lg border text-[11px] font-bold transition ${cls}">${Utils.escapeHtml(p.name)}</button>`;
    }).join('');

    const retiredTourCard = pol?.retiredHeadOfState ? `
        <div class="bg-amber-950/30 border border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-3">
            <div class="text-left min-w-0">
                <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Former Head of State</div>
                <div class="text-xs font-bold text-white truncate">${Utils.escapeHtml(pol.highestOfficeTitle || 'Head of State')} • Pension: $200,000/yr</div>
                <div class="text-[11px] text-slate-300">Deliver global keynote speeches ($150k–$400k/yr).</div>
            </div>
            <button type="button" data-action="politicalSpeakingTour" ${pol.speakingToursThisYear >= 1 ? 'disabled' : ''} class="px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${pol.speakingToursThisYear >= 1 ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-amber-500 hover:bg-amber-400 text-slate-950'} transition">
                ${pol.speakingToursThisYear >= 1 ? 'Tour Done' : 'Speaking Tour'}
            </button>
        </div>
    ` : '';

    const postOfficeGigs = (!pol?.officeKey && user?.careerTrack !== 'politician' && (pol?.highestTierReached || 0) >= 3)
        ? (GameLogic.getAvailablePostOfficeGigs(user) || [])
        : [];
    const postOfficeHtml = postOfficeGigs.length > 0 ? `
        <div class="bg-slate-900/75 border border-indigo-500/40 rounded-xl p-3 space-y-2 text-left">
            <div class="flex items-center justify-between">
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-400">Former Public Official Opportunities</span>
                <span class="text-[10px] text-slate-400">Peak: Tier ${pol.highestTierReached}</span>
            </div>
            <div class="space-y-1.5">
                ${postOfficeGigs.map(gig => `
                    <div class="bg-slate-800/70 border border-slate-700/80 rounded-lg p-2.5 flex items-center justify-between gap-2">
                        <div class="min-w-0">
                            <div class="text-xs font-bold text-white flex items-center gap-1.5">
                                <i class="fas ${Utils.escapeHtml(gig.icon || 'fa-briefcase')} text-indigo-400"></i>
                                <span class="truncate">${Utils.escapeHtml(gig.title)}</span>
                            </div>
                            <div class="text-[10px] text-slate-400">${Utils.escapeHtml(gig.summary)}</div>
                            <div class="text-[10px] font-semibold text-emerald-400 mt-0.5">Est. ${Utils.formatMoney(gig.estMin)}–${Utils.formatMoney(gig.estMax)}</div>
                        </div>
                        <button type="button" data-action="politicalPostOfficeGig" data-args="&apos;${Utils.escapeHtml(gig.id)}&apos;" ${gig.available ? '' : 'disabled'} class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition ${gig.available ? 'bg-indigo-600 hover:bg-indigo-500 text-white' : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'}">
                            ${gig.available ? 'Accept' : 'Done'}
                        </button>
                    </div>
                `).join('')}
            </div>
        </div>
    ` : '';

    const officesHtml = offices.map(office => {
        const elig = GameLogic.getPoliticalEligibility(user, office.key);
        const meta = GameLogic.getOfficeJurisdictionMeta(office.key, user);
        const isCurrent = pol?.officeKey === office.key && !pol?.reelectionDue;
        const isReelection = pol?.officeKey === office.key && pol?.reelectionDue;
        const badgeText = isReelection ? 'Re-Election Due' : (isCurrent ? 'Current Office' : `Tier ${office.tier} • ${meta.scopeTag}`);
        const disabled = (!elig.eligible || !elig.canAffordFiling || isCurrent) ? 'disabled' : '';
        const btnLabel = isReelection
            ? 'Run Re-Election'
            : (isCurrent ? 'Holding Seat' : (!elig.eligible ? 'Locked' : (!elig.canAffordFiling ? 'Need Filing Fee' : 'Launch Campaign')));
        const btnCls = disabled
            ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
            : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm';

        return `
            <div class="bg-slate-900/75 border ${isReelection ? 'border-amber-500/60' : 'border-slate-700/80'} rounded-xl p-3 text-left space-y-2">
                <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                        <div class="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 shrink-0">
                            <i class="fas ${office.icon || 'fa-landmark'}"></i>
                        </div>
                        <div class="min-w-0">
                            <div class="text-[10px] font-extrabold uppercase tracking-wider ${isReelection ? 'text-amber-400' : 'text-indigo-400'}">${Utils.escapeHtml(badgeText)}</div>
                            <h4 class="text-sm font-bold text-white truncate">${Utils.escapeHtml(elig.localizedTitle)}</h4>
                        </div>
                    </div>
                    <button type="button" data-action="startPoliticalRun" data-args="&apos;${office.key}&apos;" ${disabled} class="px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition ${btnCls}">
                        ${btnLabel}
                    </button>
                </div>
                <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
                    <span><i class="fas fa-coins text-emerald-400 mr-1"></i>Salary: ${Utils.formatMoney(office.salary)}/yr</span>
                    <span><i class="fas fa-file-invoice-dollar text-amber-400 mr-1"></i>Filing: ${Utils.formatMoney(office.filingFee)}</span>
                    <span><i class="fas fa-clock text-sky-400 mr-1"></i>${office.termLength}-Yr Term${office.maxConsecutiveTerms ? ` (Max ${office.maxConsecutiveTerms})` : ''}</span>
                </div>
                ${!elig.eligible ? `<div class="text-[11px] text-rose-400 font-medium"><i class="fas fa-lock mr-1"></i>${Utils.escapeHtml(elig.reasons[0] || 'Requirements not met')}</div>` : ''}
                ${elig.hasFelonyRecord ? `<div class="text-[10px] text-amber-400"><i class="fas fa-exclamation-triangle mr-1"></i>Criminal record applies a -${elig.felonyPenalty}% polling headwind.</div>` : ''}
            </div>
        `;
    }).join('');

    return `
        <div id="politician-entry-modal" class="space-y-3 text-left max-h-[72vh] overflow-y-auto pr-1">
            ${feedbackBanner ? `
                <div class="bg-slate-800 border border-indigo-500/40 rounded-xl px-3 py-2 text-xs text-slate-200 font-medium">
                    ${Utils.escapeHtml(feedbackBanner)}
                </div>
            ` : ''}
            <div class="bg-slate-900/60 border border-slate-700/70 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between text-xs">
                    <span class="font-bold text-slate-200"><i class="fas fa-globe mr-1.5 text-sky-400"></i>Location: ${Utils.escapeHtml(user?.city ? `${user.city}, ${country}` : country)}</span>
                    <span class="text-slate-400">Bank: <strong class="text-emerald-400">${Utils.formatMoney(user?.money || 0)}</strong></span>
                </div>
                <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Select Party Affiliation</div>
                <div class="flex flex-wrap gap-1.5">${partyPills}</div>
            </div>
            ${retiredTourCard}
            ${postOfficeHtml}
            <div class="space-y-2">${officesHtml}</div>
        </div>
    `;
}

export function buildCampaignModalHtml(user, feedbackBanner = '') {
    const pol = GameLogic.ensurePoliticalCareer(user);
    const camp = pol?.activeCampaign;
    if (!camp) return buildPoliticianEntryModalHtml(user, pol?.party, feedbackBanner);

    const fundraisesLeft = Math.max(0, (camp.maxFundraises || 3) - (camp.fundraisesUsed || 0));
    const activitiesLeft = Math.max(0, (camp.maxActivities || 4) - (camp.activitiesUsed || 0));
    const debateQ = GameLogic.getActiveDebateQuestion(user);
    const meta = GameLogic.getOfficeJurisdictionMeta(camp.officeKey, user);
    const pollBarColor = camp.pollSupport >= 55 ? 'bg-emerald-500' : (camp.pollSupport >= 45 ? 'bg-amber-400' : 'bg-rose-500');

    const rival = camp.rival || null;
    const oppoCost = Math.max(1500, Math.round((camp.recommendedWarChest || 15000) * 0.12));
    const attackAdCost = Math.max(2000, Math.round((camp.recommendedWarChest || 15000) * 0.18));
    const adsLeft = rival ? Math.max(0, (rival.maxAttackAds || 2) - (rival.attackAdsUsed || 0)) : 0;
    const undecidedPct = rival ? Math.max(0, 100 - (camp.pollSupport || 0) - (rival.pollSupport || 0)) : Math.max(0, 100 - (camp.pollSupport || 0));

    const rivalHtml = rival ? `
        <div class="bg-slate-900/75 border border-slate-700/80 rounded-xl p-3 space-y-2.5">
            <div class="flex items-center justify-between text-[11px]">
                <span class="font-extrabold uppercase tracking-wider text-rose-400">Head-to-Head Matchup</span>
                <span class="text-slate-400">${undecidedPct}% Undecided</span>
            </div>
            <div class="grid grid-cols-2 gap-2">
                <div class="bg-slate-800/80 border border-emerald-500/30 rounded-lg p-2 flex items-center gap-2 min-w-0">
                    <div class="w-10 h-10 rounded-full bg-slate-700 overflow-hidden shrink-0 border border-emerald-400/50">${renderAvatar(user)}</div>
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-white truncate">${Utils.escapeHtml(user?.username || user?.name || 'You')}</div>
                        <div class="text-[10px] text-slate-400 truncate">${Utils.escapeHtml(camp.party)}</div>
                        <div class="text-xs font-black text-emerald-400">${camp.pollSupport}%</div>
                    </div>
                </div>
                <div class="bg-slate-800/80 border border-rose-500/30 rounded-lg p-2 flex items-center gap-2 min-w-0">
                    <div class="w-10 h-10 rounded-full bg-slate-700 overflow-hidden shrink-0 border border-rose-400/50">${renderAvatar(rival)}</div>
                    <div class="min-w-0">
                        <div class="text-xs font-bold text-white truncate">${Utils.escapeHtml(rival.name)}</div>
                        <div class="text-[10px] text-slate-400 truncate">${Utils.escapeHtml(rival.party)} · Age ${rival.age}</div>
                        <div class="text-xs font-black text-rose-400">${rival.pollSupport}%</div>
                    </div>
                </div>
            </div>
            <div class="text-[11px] rounded-lg px-2.5 py-1.5 ${rival.weaknessDiscovered ? 'bg-amber-950/40 border border-amber-500/40 text-amber-200' : 'bg-slate-800/70 border border-slate-700 text-slate-400'}">
                ${rival.weaknessDiscovered
                    ? `<i class="fas fa-crosshairs text-amber-400 mr-1"></i><strong>Intel:</strong> ${Utils.escapeHtml(rival.weaknessLabel)} (Targeted ads active!)`
                    : `<i class="fas fa-user-secret mr-1"></i>${Utils.escapeHtml(rival.tagline)} · Vulnerability unknown`}
            </div>
            <div class="grid grid-cols-2 gap-2">
                <button type="button" data-action="politicalOppoResearch" ${rival.researchUsed ? 'disabled' : ''} class="p-2 rounded-lg border text-left transition ${rival.researchUsed ? 'bg-slate-800/50 border-slate-800 text-slate-500 cursor-not-allowed' : 'bg-indigo-950/40 border-indigo-500/40 hover:bg-indigo-900/50 text-white'}">
                    <div class="text-xs font-bold"><i class="fas fa-search text-indigo-400 mr-1"></i>Oppo Research</div>
                    <div class="text-[10px] text-slate-300">${rival.researchUsed ? 'Intel Uncovered' : `${Utils.formatMoney(oppoCost)} · Find Weakness`}</div>
                </button>
                <button type="button" data-action="politicalAttackAd" ${adsLeft <= 0 ? 'disabled' : ''} class="p-2 rounded-lg border text-left transition ${adsLeft <= 0 ? 'bg-slate-800/50 border-slate-800 text-slate-500 cursor-not-allowed' : 'bg-rose-950/35 border-rose-500/40 hover:bg-rose-900/45 text-white'}">
                    <div class="text-xs font-bold"><i class="fas fa-bullhorn text-rose-400 mr-1"></i>Attack Ad (${adsLeft})</div>
                    <div class="text-[10px] text-slate-300">${Utils.formatMoney(attackAdCost)} · ${rival.weaknessDiscovered ? 'Targeted Hit' : 'Blind +Heat Risk'}</div>
                </button>
            </div>
        </div>
    ` : '';

    const debateHtml = camp.debateDone ? `
        <div class="bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3 text-xs text-emerald-200 flex items-center gap-2">
            <i class="fas fa-check-circle text-emerald-400"></i>
            <span>Candidate Debate complete! Net debate impact: <strong>${camp.debateScore >= 0 ? '+' : ''}${camp.debateScore}%</strong> polling.</span>
        </div>
    ` : debateQ ? `
        <div class="bg-slate-900/90 border border-indigo-500/40 rounded-xl p-3 space-y-2">
            <div class="flex items-center justify-between">
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-400">Debate • Question ${camp.debateIndex + 1} of ${camp.debateQuestions.length}</span>
                <span class="text-[10px] text-slate-400"><i class="fas fa-microphone mr-1"></i>${(camp.tier || 1) <= 2 ? 'Community Forum' : 'Broadcast Live'}</span>
            </div>
            <p class="text-xs font-semibold text-white leading-snug">${Utils.escapeHtml(debateQ.prompt)}</p>
            <div class="space-y-1.5">
                ${debateQ.choices.map((ch, idx) => `
                    <button type="button" data-action="politicalDebateAnswer" data-args="${idx}" class="w-full text-left bg-slate-800 hover:bg-indigo-950/60 border border-slate-700 hover:border-indigo-400/60 rounded-lg px-2.5 py-2 text-xs text-slate-200 transition">
                        <span class="font-bold text-indigo-400 mr-1.5">${idx + 1}.</span>${Utils.escapeHtml(ch.label)}
                    </button>
                `).join('')}
            </div>
        </div>
    ` : '';

    return `
        <div id="politician-campaign-modal" class="space-y-3 text-left max-h-[75vh] overflow-y-auto pr-1">
            ${feedbackBanner ? `
                <div class="bg-indigo-950/60 border border-indigo-500/40 rounded-xl px-3 py-2 text-xs text-indigo-100 font-medium">
                    ${Utils.escapeHtml(feedbackBanner)}
                </div>
            ` : ''}

            <div class="bg-slate-900/80 border border-slate-700 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <div>
                        <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">Active Election Campaign</div>
                        <h4 class="text-base font-extrabold text-white">${Utils.escapeHtml(camp.officeTitle)}</h4>
                        <div class="text-[11px] text-slate-400">${Utils.escapeHtml(camp.party)} • Tier ${camp.tier} (${Utils.escapeHtml(meta.scopeTag)}) • ${Utils.escapeHtml(meta.locationLabel)}</div>
                    </div>
                    <div class="text-right">
                        <div class="text-lg font-black ${camp.pollSupport >= 50 ? 'text-emerald-400' : 'text-amber-300'}">${camp.pollSupport}%</div>
                        <div class="text-[10px] text-slate-400">Poll Support</div>
                    </div>
                </div>
                <div class="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div class="${pollBarColor} h-2 rounded-full transition-all" style="width: ${Math.min(100, camp.pollSupport)}%"></div>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-1 text-xs">
                    <div class="bg-slate-800/80 rounded-lg px-2.5 py-1.5">
                        <div class="text-[10px] text-slate-400">Campaign Budget</div>
                        <div class="font-bold text-emerald-400">${Utils.formatMoney(camp.budget)}</div>
                    </div>
                    <div class="bg-slate-800/80 rounded-lg px-2.5 py-1.5">
                        <div class="text-[10px] text-slate-400">Scandal Heat</div>
                        <div class="font-bold ${pol.scandalHeat >= 60 ? 'text-rose-400' : 'text-slate-200'}">${pol.scandalHeat}%</div>
                    </div>
                </div>
            </div>

            ${rivalHtml}

            <div class="bg-slate-900/60 border border-slate-700/70 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between text-[11px]">
                    <span class="font-extrabold uppercase tracking-wider text-emerald-400">Fundraising</span>
                    <span class="text-slate-400">${fundraisesLeft} left</span>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button type="button" data-action="politicalFundraise" data-args="&apos;grassroots&apos;" ${fundraisesLeft <= 0 ? 'disabled' : ''} class="p-2 rounded-lg border text-left transition ${fundraisesLeft <= 0 ? 'bg-slate-800/50 border-slate-800 text-slate-500 cursor-not-allowed' : 'bg-emerald-950/40 border-emerald-500/40 hover:bg-emerald-900/50 text-white'}">
                        <div class="text-xs font-bold"><i class="fas fa-users text-emerald-400 mr-1"></i>Grassroots</div>
                        <div class="text-[10px] text-slate-300">+Clean funds, +${pollGain(camp.pollSupport, POLL_GAINS.grassroots)}% Poll</div>
                    </button>
                    <button type="button" data-action="politicalFundraise" data-args="&apos;pac&apos;" ${fundraisesLeft <= 0 ? 'disabled' : ''} class="p-2 rounded-lg border text-left transition ${fundraisesLeft <= 0 ? 'bg-slate-800/50 border-slate-800 text-slate-500 cursor-not-allowed' : 'bg-rose-950/30 border-rose-500/40 hover:bg-rose-900/40 text-white'}">
                        <div class="text-xs font-bold"><i class="fas fa-briefcase text-rose-400 mr-1"></i>Super PAC</div>
                        <div class="text-[10px] text-slate-300">Massive $, +Scandal Heat</div>
                    </button>
                </div>
            </div>

            <div class="bg-slate-900/60 border border-slate-700/70 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between text-[11px]">
                    <span class="font-extrabold uppercase tracking-wider text-sky-400">Campaign Outreach</span>
                    <span class="text-slate-400">${activitiesLeft} slots left</span>
                </div>
                <div class="grid grid-cols-3 gap-1.5">
                    <button type="button" data-action="politicalCampaignAction" data-args="&apos;canvass&apos;" ${activitiesLeft <= 0 ? 'disabled' : ''} class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-center disabled:opacity-40 transition">
                        <div class="text-[11px] font-bold text-white">Canvass</div>
                        <div class="text-[9px] text-emerald-400">+${pollGain(camp.pollSupport, POLL_GAINS.canvass)}% Poll, -Heat</div>
                    </button>
                    <button type="button" data-action="politicalCampaignAction" data-args="&apos;rally&apos;" ${activitiesLeft <= 0 ? 'disabled' : ''} class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-center disabled:opacity-40 transition">
                        <div class="text-[11px] font-bold text-white">Rally</div>
                        <div class="text-[9px] text-sky-400">+${pollGain(camp.pollSupport, POLL_GAINS.rally)}% Poll</div>
                    </button>
                    <button type="button" data-action="politicalCampaignAction" data-args="&apos;tv_ads&apos;" ${activitiesLeft <= 0 ? 'disabled' : ''} class="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-center disabled:opacity-40 transition">
                        <div class="text-[11px] font-bold text-white">TV Blitz</div>
                        <div class="text-[9px] text-amber-400">+${pollGain(camp.pollSupport, POLL_GAINS.tv_ads)}% Poll</div>
                    </button>
                </div>
            </div>

            ${debateHtml}

            <button type="button" data-action="politicalResolveElection" class="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-sm shadow-lg transition flex items-center justify-center gap-2">
                <i class="fas fa-vote-yea"></i> Proceed to Election Day
            </button>
        </div>
    `;
}

export function showPoliticianEntryModal(user, selectedParty = 'Independent', feedbackBanner = '') {
    const content = buildPoliticianEntryModalHtml(user, selectedParty, feedbackBanner);
    if (UI.isModalOpen() && (document.getElementById('politician-entry-modal') || document.getElementById('politician-campaign-modal'))) {
        UI.replaceModalContent('Politician & Head of State', content, { showCloseBtn: true });
    } else {
        UI.showCustomModal({ title: 'Politician & Head of State', content, showCloseBtn: true });
    }
}

export function showCampaignHqModal(user, feedbackBanner = '') {
    const content = buildCampaignModalHtml(user, feedbackBanner);
    if (UI.isModalOpen() && (document.getElementById('politician-entry-modal') || document.getElementById('politician-campaign-modal'))) {
        UI.replaceModalContent('Election Campaign HQ', content, { showCloseBtn: true });
    } else {
        UI.showCustomModal({ title: 'Election Campaign HQ', content, showCloseBtn: true });
    }
}
