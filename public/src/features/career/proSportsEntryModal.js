import { GameLogic } from '../../core/gameLogic.js';
import { state, hasPurchasedPack } from '../../core/state.js';
import { addLog } from '../player/mainScreen.js';
import { saveGame } from '../../core/main.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { PRO_SPORTS_LEAGUES } from '../../core/constants.js';
import { SoundManager } from '../../core/soundManager.js';
import { renderAthleteManager } from './jobCareerManagerScreen.js';

function canEnterLeague(sportKey) {
    if (!hasPurchasedPack('athlete_pack')) {
        UI.showModal('Athlete Pack Required', 'Unlock Athlete & Pro Sports in The Spot to enter a league.');
        return false;
    }
    return state.gameState?.user?.careerTrack !== 'pro_athlete' && Object.hasOwn(PRO_SPORTS_LEAGUES, sportKey);
}

export function openProSportsEntryModal(selectedSportKey = 'football') {
    const user = state.gameState.user;
    if (!user) return;
    if (!canEnterLeague(selectedSportKey)) return;

    const prospect = GameLogic.evaluateAthleteProspect(user, selectedSportKey);
    const league = prospect.league;

    const sportsTabs = [
        { key: 'football', label: 'Football', icon: 'fa-football-ball' },
        { key: 'basketball', label: 'Basketball', icon: 'fa-basketball-ball' },
        { key: 'baseball', label: 'Baseball', icon: 'fa-baseball-ball' },
        { key: 'soccer', label: 'Soccer', icon: 'fa-futbol' }
    ];

    const tabsHtml = `
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-700/80 mb-3">
            ${sportsTabs.map(tab => {
                const isActive = tab.key === selectedSportKey;
                return `
                    <button type="button" data-action="selectProSportTab" data-args="&apos;${tab.key}&apos;" class="py-2 px-1 rounded-lg text-xs font-bold transition flex flex-col items-center gap-1 ${
                        isActive
                            ? 'bg-emerald-600 text-white shadow'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }">
                        <i class="fas ${tab.icon} text-sm"></i>
                        <span class="text-[10px] truncate">${tab.label}</span>
                    </button>
                `;
            }).join('')}
        </div>
    `;

    const sportSkill = GameLogic.getSkillState(user, league.skillKey);
    const condSkill = GameLogic.getSkillState(user, 'conditioning');

    const formatOdds = odds => odds > 0 && odds < 0.001 ? '&lt;0.1' : Number((odds * 100).toFixed(1));
    const draftEntered = Boolean(user.athleteDraftsEntered?.[selectedSportKey]);
    const triedThisYear = user.athleteTryoutYear?.[selectedSportKey] === user.age;
    const isDraftEligible = user.age >= 18 && user.age <= 23 && !draftEntered && prospect.eligible;
    const isTryoutEligible = user.age >= 18 && user.age <= 35 && !triedThisYear && prospect.eligible && prospect.tryoutOdds > 0;

    const gradeBadgeCls = prospect.gradeCode.startsWith('A')
        ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700/60'
        : prospect.gradeCode === 'B'
            ? 'bg-blue-950/80 text-blue-300 border border-blue-700/60'
            : 'bg-amber-950/80 text-amber-300 border border-amber-700/60';

    const modalContent = `
        <div class="space-y-3.5 text-left max-h-[75vh] overflow-y-auto pr-1">
            ${tabsHtml}

            <!-- League Header Card -->
            <div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-emerald-950/60 border border-emerald-700/60 flex items-center justify-center text-emerald-400 text-lg shrink-0">
                        <i class="fas ${league.icon}"></i>
                    </div>
                    <div class="min-w-0">
                        <h4 class="font-bold text-white text-sm truncate">${league.name}</h4>
                        <div class="text-[11px] text-emerald-400 font-semibold truncate">${league.leagueName}</div>
                    </div>
                </div>
                <div class="text-right shrink-0">
                    <div class="text-[10px] uppercase font-bold text-slate-400">Pay Range</div>
                    <div class="text-xs font-black text-white">${Utils.formatMoney(GameLogic.calculateScaledSalary(league.levels[0].salary, user.city))}–${Utils.formatMoney(GameLogic.calculateScaledSalary(league.levels[4].salary, user.city))}</div>
                </div>
            </div>

            <!-- 3-Column Scouting Strip -->
            <div class="bg-slate-900/90 p-3 rounded-xl border border-slate-700/80 space-y-2">
                <div class="flex items-center justify-between">
                    <span class="text-xs font-bold text-white flex items-center gap-1.5">
                        <i class="fas fa-clipboard-check text-emerald-400"></i> Scouting Combine Evaluation
                    </span>
                    <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-lg ${gradeBadgeCls}">${prospect.grade}</span>
                </div>

                <div class="grid grid-cols-3 gap-2 text-center">
                    <div class="bg-slate-800/80 p-2 rounded-lg border border-slate-700/60">
                        <div class="text-[10px] uppercase font-bold text-slate-400">Health</div>
                        <div class="text-xs font-extrabold ${prospect.passedPhysical ? 'text-emerald-400' : 'text-red-400'} mt-0.5">${user.health || 0}%</div>
                        <div class="text-[9px] text-slate-400">${prospect.healthPoints}/35 pts</div>
                    </div>
                    <div class="bg-slate-800/80 p-2 rounded-lg border border-slate-700/60">
                        <div class="text-[10px] uppercase font-bold text-slate-400">${league.name}</div>
                        <div class="text-xs font-extrabold text-indigo-300 mt-0.5">${sportSkill.xp || 0} XP</div>
                        <div class="text-[9px] text-slate-400">${prospect.sportPoints}/45 pts</div>
                    </div>
                    <div class="bg-slate-800/80 p-2 rounded-lg border border-slate-700/60">
                        <div class="text-[10px] uppercase font-bold text-slate-400">Condition</div>
                        <div class="text-xs font-extrabold text-orange-300 mt-0.5">${condSkill.xp || 0} XP</div>
                        <div class="text-[9px] text-slate-400">${prospect.conditioningPoints}/20 pts</div>
                    </div>
                </div>

                ${prospect.schoolBonus ? `<p class="text-xs text-emerald-400">School sports · +${prospect.schoolBonus}/20 scouting points</p>` : ''}
                ${!prospect.eligible ? `
                    <div class="p-2 rounded-lg bg-red-950/60 border border-red-800/60 text-red-300 text-[11px] flex items-center gap-2">
                        <i class="fas fa-exclamation-triangle shrink-0"></i>
                        <span>${prospect.warnings.join(' ')}</span>
                    </div>
                ` : ''}
            </div>

            <!-- Two Entry Options -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex flex-col justify-between gap-2.5">
                    <div>
                        <div class="flex items-center justify-between mb-1">
                            <span class="text-xs font-bold text-white flex items-center gap-1.5">
                                <i class="fas fa-trophy text-amber-400"></i> Pro Draft Combine
                            </span>
                            <span class="text-[10px] font-bold text-slate-400">Ages 18–23</span>
                        </div>
                        <p class="text-[11px] text-slate-400 leading-snug">Multi-year rookie deals + signing bonus.</p>
                        <div class="text-[11px] font-bold text-emerald-400 mt-1.5">Odds: ${formatOdds(prospect.draftOdds)}%</div>
                    </div>
                    <button type="button" data-action="enterProSportsDraft" data-args="&apos;${selectedSportKey}&apos;" ${!isDraftEligible ? 'disabled' : ''} class="w-full py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isDraftEligible
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }">
                        <i class="fas fa-file-contract"></i> ${draftEntered ? 'Draft Already Entered' : user.age > 23 ? 'Age Exceeded (23)' : !prospect.passedPhysical ? 'Failed Physical' : !prospect.eligible ? 'Training Required' : 'Declare for Draft'}
                    </button>
                </div>

                <div class="bg-slate-900 p-3 rounded-xl border border-slate-700 flex flex-col justify-between gap-2.5">
                    <div>
                        <div class="flex items-center justify-between mb-1">
                            <span class="text-xs font-bold text-white flex items-center gap-1.5">
                                <i class="fas fa-running text-cyan-400"></i> Walk-On Tryouts
                            </span>
                            <span class="text-[10px] font-bold text-slate-400">Ages 18–35</span>
                        </div>
                        <p class="text-[11px] text-slate-400 leading-snug">1–2 yr trial deal at ${Utils.formatMoney(GameLogic.calculateScaledSalary(league.levels[0].salary, user.city))}/yr.</p>
                        <div class="text-[11px] font-bold text-cyan-400 mt-1.5">Odds: ${formatOdds(prospect.tryoutOdds)}%</div>
                    </div>
                    <button type="button" data-action="enterProSportsTryout" data-args="&apos;${selectedSportKey}&apos;" ${!isTryoutEligible ? 'disabled' : ''} class="w-full py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                        isTryoutEligible
                            ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow'
                            : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                    }">
                        <i class="fas fa-shoe-prints"></i> ${triedThisYear ? 'Tried Out This Year' : user.age > 35 ? 'Age Limit (35)' : !prospect.passedPhysical ? 'Failed Physical' : !prospect.eligible ? 'Training Required' : !prospect.tryoutOdds ? 'Improve Skills or Conditioning' : 'Attend Tryout'}
                    </button>
                </div>
            </div>
        </div>
    `;

    const modalOverlay = document.getElementById('modal-overlay');
    const isAlreadyOpen = modalOverlay && !modalOverlay.classList.contains('hidden');
    if (isAlreadyOpen) {
        UI.replaceModalContent("Pro Sports Combine & Leagues", modalContent, { showCloseBtn: true });
    } else {
        UI.showCustomModal({
            title: "Pro Sports Combine & Leagues",
            content: modalContent,
            showCloseBtn: true
        });
    }
}

export function selectProSportTab(sportKey) {
    openProSportsEntryModal(sportKey);
}

export function enterProSportsDraft(sportKey) {
    const user = state.gameState.user;
    if (!canEnterLeague(sportKey)) return;
    const result = GameLogic.attemptAthleteDraft(user, sportKey);
    if (result.reason) return UI.showModal('Entry Requirements', result.message);
    const joined = result.success && result.drafted;
    addLog(result.message, joined ? 'major' : 'bad');
    if (typeof saveGame === 'function') saveGame();
    UI.updateHeader(user);

    if (joined) {
        SoundManager.play('milestone');
        if (UI.isModalOpen()) UI.hideModal();
        UI.showModal("Drafted into Pro League!", `
            <div class="text-center space-y-3">
                <div class="text-4xl">🏆</div>
                <h3 class="text-lg font-black text-emerald-400">Welcome to the Pros!</h3>
                <p class="text-xs text-slate-300">${result.message}</p>
                <div class="p-3 bg-slate-900 rounded-xl border border-emerald-500/30 text-left space-y-1 text-xs">
                    <div class="flex justify-between text-slate-300">
                        <span>Contract Deal:</span>
                        <span class="font-bold text-white">${result.contract.totalYears}-Yr / ${Utils.formatMoney(result.contract.totalValue)}</span>
                    </div>
                    <div class="flex justify-between text-slate-300">
                        <span>Annual Salary:</span>
                        <span class="font-bold text-emerald-400">${Utils.formatMoney(result.annualSalary)} / yr</span>
                    </div>
                    <div class="flex justify-between text-slate-300">
                        <span>Upfront Signing Bonus:</span>
                        <span class="font-bold text-amber-400">${Utils.formatMoney(result.signingBonus)}</span>
                    </div>
                </div>
            </div>
        `);
        renderAthleteManager();
    } else {
        openProSportsEntryModal(sportKey);
        UI.showModal("Draft Results", `
            <div class="text-center space-y-3">
                <div class="text-4xl">📋</div>
                <h3 class="text-lg font-bold text-amber-400">Undrafted</h3>
                <p class="text-xs text-slate-300">${result.message}</p>
            </div>
        `);
    }
}

export function enterProSportsTryout(sportKey) {
    const user = state.gameState.user;
    if (!canEnterLeague(sportKey)) return;
    const result = GameLogic.attemptAthleteTryout(user, sportKey);
    if (result.reason) return UI.showModal('Entry Requirements', result.message);
    const joined = result.success && result.signed;
    addLog(result.message, joined ? 'major' : 'bad');
    if (typeof saveGame === 'function') saveGame();
    UI.updateHeader(user);

    if (joined) {
        SoundManager.play('milestone');
        if (UI.isModalOpen()) UI.hideModal();
        UI.showModal("Pro Tryout Successful!", `
            <div class="text-center space-y-3">
                <div class="text-4xl">⭐</div>
                <h3 class="text-lg font-black text-emerald-400">Contract Signed!</h3>
                <p class="text-xs text-slate-300">${result.message}</p>
                <div class="p-3 bg-slate-900 rounded-xl border border-emerald-500/30 text-left space-y-1 text-xs">
                    <div class="flex justify-between text-slate-300">
                        <span>Contract Deal:</span>
                        <span class="font-bold text-white">${result.contract.totalYears}-Yr / ${Utils.formatMoney(result.contract.totalValue)}</span>
                    </div>
                    <div class="flex justify-between text-slate-300">
                        <span>Annual Salary:</span>
                        <span class="font-bold text-emerald-400">${Utils.formatMoney(result.annualSalary)} / yr</span>
                    </div>
                </div>
            </div>
        `);
        renderAthleteManager();
    } else {
        openProSportsEntryModal(sportKey);
        UI.showModal("Tryout Feedback", `
            <div class="text-center space-y-3">
                <div class="text-4xl">🏃</div>
                <h3 class="text-lg font-bold text-slate-300">Tryout Completed</h3>
                <p class="text-xs text-slate-300">${result.message}</p>
            </div>
        `);
    }
}
