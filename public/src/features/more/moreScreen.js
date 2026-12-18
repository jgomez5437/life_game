import { clubIcon } from '../../ui/clubIcons.js';
import { showStaff } from './clubStaff.js';
export { manageClubStaff } from './clubStaff.js';
import { renderPrivateClub as showClubScreen } from './privateClub.js';
import { checkClubMembership, CLUB_THRESHOLD } from '../../core/clubMembership.js';
import { currentTier } from '../../core/clubBenefits.js';
export { openPrivateClub, chooseClubOffer, previewClubPaint } from './privateClub.js';
import { GameLogic } from '../../core/gameLogic.js';
import { state } from '../../core/state.js';
import { getCareerCollection } from '../../core/careerCollection.js';
import { getAchievementProgress } from '../../core/achievementManager.js';
import { renderLifeDashboard, renderDeathScreen } from '../player/mainScreen.js';
import { processNextFuneral, processNextTeacherReplacement } from '../relationships/funeralScreen.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';
import { SKILL_TRACKS } from '../../core/constants.js';
import {
    renderSkillsHub,
    openSkillsModal,
    setSkillsCategory,
    openSkillDetail,
    backToSkillsHub,
    toggleSkillExpand,
    collapseSkills,
    practiceSkill,
    enrollSkillCourse,
    askParentInstrumentPermission,
    takeInstrumentLesson,
    resetSkillsViewState
} from './skillsScreen.js';

export {
    renderSkillsHub,
    openSkillsModal,
    setSkillsCategory,
    openSkillDetail,
    backToSkillsHub,
    toggleSkillExpand,
    collapseSkills,
    practiceSkill,
    enrollSkillCourse,
    askParentInstrumentPermission,
    takeInstrumentLesson
};

export * from './moreActivitiesModals.js';

const get = id => document.getElementById(id);

function renderSlimOptionRow({ icon, artwork, iconBg, iconColor, title, subtitle, badgeText, badgeColor, action, buttonText, buttonStyle, isLocked, lockText }) {
    if (isLocked) {
        return `
            <div class="bg-slate-800/60 px-3 py-2.5 rounded-xl border border-slate-700/60 flex items-center justify-between gap-2 opacity-80">
                <div class="flex items-center gap-2.5 min-w-0 flex-1">
                    <div class="w-8 h-8 rounded-lg ${iconBg} ${iconColor} border ${badgeColor || 'border-slate-700'} flex items-center justify-center text-sm shrink-0">
                        ${artwork || `<i class="fas ${icon}"></i>`}
                    </div>
                    <div class="min-w-0 flex-1 text-left">
                        <div class="font-bold text-white text-xs truncate flex items-center gap-1.5">
                            ${title}
                            ${badgeText ? `<span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${badgeColor}">${badgeText}</span>` : ''}
                        </div>
                        <div class="text-[11px] text-slate-400 truncate">${subtitle}</div>
                    </div>
                </div>
                <span class="text-[10px] font-bold text-red-400 bg-red-950/40 border border-red-800/40 px-2 py-1 rounded-lg shrink-0 flex items-center gap-1">
                    <i class="fas fa-lock text-[9px]"></i> ${lockText || 'Locked'}
                </span>
            </div>
        `;
    }

    return `
        <button type="button" data-action="${action}" class="w-full bg-slate-800/90 hover:bg-slate-800 px-3 py-2.5 rounded-xl border border-slate-700/80 hover:border-slate-500 transition flex items-center justify-between gap-2 text-left">
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
                <div class="w-8 h-8 rounded-lg ${iconBg} ${iconColor} border ${badgeColor || 'border-slate-700'} flex items-center justify-center text-sm shrink-0">
                    ${artwork || `<i class="fas ${icon}"></i>`}
                </div>
                <div class="min-w-0 flex-1 text-left">
                    <div class="font-bold text-white text-xs truncate flex items-center gap-1.5">
                        ${title}
                        ${badgeText ? `<span class="text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${badgeColor}">${badgeText}</span>` : ''}
                    </div>
                    <div class="text-[11px] text-slate-400 truncate">${subtitle}</div>
                </div>
            </div>
            <span class="more-option-btn text-white ${buttonStyle || 'bg-slate-700'} font-bold text-xs px-2.5 py-1 rounded-lg transition shrink-0">
                ${buttonText}
            </span>
        </button>
    `;
}

function renderExtraTile({ icon, iconBg, iconColor, title, badgeText, action, btnBg }) {
    return `
        <button type="button" data-action="${action}" class="more-option-btn text-white bg-slate-800/90 hover:bg-slate-800 p-3 rounded-xl border border-slate-700/80 hover:border-slate-500 transition flex items-center gap-2.5 text-left">
            <div class="w-9 h-9 rounded-lg ${iconBg} ${iconColor} border border-slate-700 flex items-center justify-center text-sm shrink-0">
                <i class="fas ${icon}"></i>
            </div>
            <div class="min-w-0 flex-1">
                <div class="font-bold text-white text-xs leading-tight">${title}</div>
                ${badgeText ? `<div class="text-[10px] font-semibold ${btnBg || 'text-slate-400'} truncate mt-0.5">${badgeText}</div>` : ''}
            </div>
        </button>
    `;
}

export function closeSkillsModal() {
    resetSkillsViewState();
    UI.closeAllModals();
    renderMoreDashboard();
}

// Keep the list position across club screens, including visits to Relationships.
let clubEntryScroll = 0;

export function renderPrivateClub() {
    clubEntryScroll = get('more-options-list')?.scrollTop ?? 0;
    return showClubScreen();
}

export function renderMoreDashboard(returnFrom) {
    resetSkillsViewState();
    const user = state.gameState?.user;
    if (!user) return;

    if (user.lifeStatus === 'Deceased') {
        renderDeathScreen(user, user.deathCause || 'natural causes');
        return;
    }

    if (state.gameState?.pendingFunerals && state.gameState.pendingFunerals.length > 0) {
        processNextFuneral();
        return;
    }

    if (state.gameState?.pendingTeacherReplacements && state.gameState.pendingTeacherReplacements.length > 0) {
        processNextTeacherReplacement();
        return;
    }
    const age = user.age || 0;
    const gymLocked = age < 12;
    const dietLocked = age <= 12;
    const skillsLocked = age < 6;
    const wageringLocked = age < 18;
    const relocateLocked = age < 18;
    const crimeLocked = age < 12;
    const travelLocked = age < 16;
    const worth = checkClubMembership(state.gameState);
    const currentDiet = GameLogic.getDietPlan(user.diet || (user.hasBetterDiet ? 'balanced' : 'junk'));
    const ticketsLeft = 10 - (user.lotteryTicketsBoughtThisYear || 0);
    const certCount = SKILL_TRACKS.filter(s => user.skills?.[s.key]?.certified).length;
    const careers = getCareerCollection();
    const achProgress = getAchievementProgress();

    UI.updateBottomNav('more');
    const backBtnHtml = !UI.isBottomNavEnabled() ? `
        <div class="mb-3 flex items-center justify-between">
            <button type="button" data-action="renderLifeDashboard" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition">
                <i class="fas fa-arrow-left"></i> Back to Dashboard
            </button>
        </div>
    ` : '';
    get('game-container').innerHTML = `
        <div id="more-options-screen" class="fade-in flex flex-col h-full max-w-lg mx-auto">
            ${backBtnHtml}
            
            <div class="mb-3 px-1 text-left">
                <h2 class="text-xl font-extrabold text-white">More</h2>
                <p class="text-slate-400 text-xs">Health, lifestyle, wagering, underworld &amp; extras.</p>
            </div>
            
            <div id="more-options-list" class="flex-1 overflow-y-auto pb-6 space-y-4">

                <!-- 1. HEALTH & BODY -->
                <div class="space-y-1.5 text-left">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 px-1 flex items-center gap-1.5">
                        <i class="fas fa-heartbeat"></i> Health &amp; Body
                    </div>
                    <div class="grid grid-cols-1 gap-1.5">
                        ${renderSlimOptionRow({
                            icon: 'fa-apple-alt',
                            iconBg: 'bg-emerald-950/60',
                            iconColor: 'text-emerald-400',
                            badgeColor: 'border-emerald-800/60 text-emerald-300 bg-emerald-950/40',
                            title: 'Diet Plan',
                            subtitle: `${currentDiet.name} (${currentDiet.monthlyCost > 0 ? `${Utils.formatMoney(currentDiet.monthlyCost)}/mo` : 'Free'})`,
                            action: 'openDietSelectionModal',
                            buttonText: 'Change',
                            buttonStyle: 'bg-emerald-700 hover:bg-emerald-600 text-white',
                            isLocked: dietLocked,
                            lockText: 'Age 13+'
                        })}

                        ${renderSlimOptionRow({
                            icon: 'fa-dumbbell',
                            iconBg: 'bg-blue-950/60',
                            iconColor: 'text-blue-400',
                            badgeText: user.gymMembership ? 'Active' : '',
                            badgeColor: 'border-blue-800/60 text-blue-300 bg-blue-950/40',
                            title: 'Gym Membership',
                            subtitle: user.gymMembership ? `Active Member ($50/mo)` : `Not a member ($20 drop-in or $50/mo)`,
                            action: 'openGymModal',
                            buttonText: user.gymMembership ? 'Manage' : 'Gym Options',
                            buttonStyle: user.gymMembership ? 'bg-blue-600 hover:bg-blue-500 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white',
                            isLocked: gymLocked,
                            lockText: 'Age 12+'
                        })}

                        ${(() => {
                            const activeDiseases = Array.isArray(user.diseases) ? user.diseases : [];
                            const isMinor = age < 18;
                            const costLabel = isMinor ? 'Free' : '$1,000';
                            const subtitle = activeDiseases.length > 0
                                ? `Active: ${activeDiseases.map(d => Utils.escapeHtml(d.name)).join(', ')}`
                                : `Visit Doctor (+10 Health)`;
                            return renderSlimOptionRow({
                                icon: 'fa-stethoscope',
                                iconBg: 'bg-red-950/60',
                                iconColor: 'text-red-400',
                                badgeText: activeDiseases.length > 0 ? `${activeDiseases.length} Active` : '',
                                badgeColor: activeDiseases.length > 0 ? 'border-rose-600/60 text-rose-300 bg-rose-950/50' : 'border-red-800/60 text-red-300',
                                title: activeDiseases.length > 0 ? 'Medical Clinic &amp; Doctor' : 'Medical Checkup',
                                subtitle,
                                action: 'visitDoctor',
                                buttonText: activeDiseases.length > 0 ? 'Clinic' : `Visit (${costLabel})`,
                                buttonStyle: 'bg-red-700 hover:bg-red-600 text-white'
                            });
                        })()}
                    </div>
                </div>

                <!-- 2. LIFESTYLE & FUN -->
                <div class="space-y-1.5 text-left">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-cyan-400 px-1 flex items-center gap-1.5">
                        <i class="fas fa-compass"></i> Lifestyle &amp; Fun
                    </div>
                    <div class="grid grid-cols-1 gap-1.5">
                        ${renderSlimOptionRow({
                            icon: 'fa-book-open',
                            iconBg: 'bg-indigo-950/60',
                            iconColor: 'text-indigo-400',
                            badgeText: certCount > 0 ? `${certCount} Certified` : '',
                            badgeColor: 'border-indigo-800/60 text-indigo-300 bg-indigo-950/40',
                            title: 'Skill Workshops &amp; Courses',
                            subtitle: 'Music, Coding, Leadership, Defense, Culinary &amp; Sports',
                            action: 'renderSkillsHub',
                            buttonText: 'Explore',
                            buttonStyle: 'bg-indigo-700 hover:bg-indigo-600 text-white',
                            isLocked: skillsLocked,
                            lockText: 'Age 6+'
                        })}

                        ${renderSlimOptionRow({
                            icon: 'fa-plane-departure',
                            iconBg: 'bg-cyan-950/60',
                            iconColor: 'text-cyan-400',
                            badgeColor: 'border-cyan-800/60 text-cyan-300 bg-cyan-950/40',
                            title: 'Travel &amp; Vacations',
                            subtitle: 'Local Getaways &amp; Luxury Tours',
                            action: 'openTravelModal',
                            buttonText: 'Book Trip',
                            buttonStyle: 'bg-cyan-700 hover:bg-cyan-600 text-white',
                            isLocked: travelLocked,
                            lockText: 'Age 16+'
                        })}

                        ${renderSlimOptionRow({
                            artwork: `<span class="w-5 h-5">${clubIcon('crown')}</span>`,
                            iconBg: 'bg-amber-950/60',
                            iconColor: 'text-amber-400',
                            title: 'Private Club',
                            subtitle: user.clubMember ? `${currentTier(user).name} member`
                                : `${Utils.formatMoney(worth)} / ${Utils.formatCompactMoney(CLUB_THRESHOLD)} net worth`,
                            action: 'renderPrivateClub',
                            buttonText: 'Enter',
                            buttonStyle: 'bg-amber-700 hover:bg-amber-600',
                            isLocked: !user.clubMember
                        })}

                        ${renderSlimOptionRow({
                            icon: 'fa-globe-americas',
                            iconBg: 'bg-emerald-950/60',
                            iconColor: 'text-emerald-400',
                            badgeColor: 'border-emerald-800/60 text-emerald-300 bg-emerald-950/40',
                            title: 'Relocate Country',
                            subtitle: `Current: ${Utils.escapeHtml(user.country || 'United States')} (${Utils.formatMoney(2000)})`,
                            action: 'openMoveCountryModal',
                            buttonText: 'Move',
                            buttonStyle: 'bg-emerald-700 hover:bg-emerald-600 text-white',
                            isLocked: relocateLocked,
                            lockText: 'Age 18+'
                        })}

                        ${renderSlimOptionRow({
                            icon: 'fa-dice-five',
                            iconBg: 'bg-purple-950/60',
                            iconColor: 'text-purple-300',
                            badgeColor: 'border-purple-800/60 text-purple-300 bg-purple-950/40',
                            title: 'Entertainment &amp; Wagering',
                            subtitle: `Casino, Horse Racing &amp; Lottery (${ticketsLeft} tickets left)`,
                            action: 'renderCasinoHub',
                            buttonText: 'Play',
                            buttonStyle: 'bg-gradient-to-r from-amber-600 to-purple-600 text-white shadow',
                            isLocked: wageringLocked,
                            lockText: 'Age 18+'
                        })}
                    </div>
                </div>

                <!-- 3. UNDERWORLD -->
                <div class="space-y-1.5 text-left">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-red-400 px-1 flex items-center gap-1.5">
                        <i class="fas fa-user-ninja"></i> Underworld
                    </div>
                    <div class="grid grid-cols-1 gap-1.5">
                        ${renderSlimOptionRow({
                            icon: 'fa-mask',
                            iconBg: 'bg-red-950/60',
                            iconColor: 'text-red-400',
                            badgeColor: 'border-red-800/60 text-red-300 bg-red-950/40',
                            title: 'Underworld &amp; Crime Hub',
                            subtitle: 'Mischief, Theft &amp; Bank Heists',
                            action: 'renderCrimeDashboard',
                            buttonText: 'Crime Hub',
                            buttonStyle: 'bg-red-700 hover:bg-red-600 text-white shadow',
                            isLocked: crimeLocked,
                            lockText: 'Age 12+'
                        })}
                    </div>
                </div>

                <!-- 4. STORE & EXTRAS -->
                <div class="space-y-1.5 text-left pt-2 border-t border-slate-700/60">
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 px-1 flex items-center gap-1.5">
                        <i class="fas fa-gem"></i> Store &amp; Extras
                    </div>
                    <div class="grid grid-cols-2 gap-2">
                        ${renderExtraTile({
                            icon: 'fa-trophy',
                            iconBg: 'bg-amber-500/15',
                            iconColor: 'text-amber-400',
                            title: 'Trophies',
                            badgeText: `${achProgress.unlockedCount}/${achProgress.total} (${achProgress.percentage}%)`,
                            action: 'openAchievementsModal',
                            btnBg: 'text-amber-300'
                        })}
                        ${renderExtraTile({
                            icon: 'fa-briefcase',
                            iconBg: 'bg-emerald-500/15',
                            iconColor: 'text-emerald-400',
                            title: 'Career Collection',
                            badgeText: `${careers.collected.size}/${careers.total} collected`,
                            action: 'openCareerCollection',
                            btnBg: 'text-emerald-300'
                        })}
                        ${renderExtraTile({
                            icon: 'fa-store',
                            iconBg: 'bg-amber-500/15',
                            iconColor: 'text-amber-400',
                            title: 'Store',
                            badgeText: 'Packs &amp; VIP',
                            action: 'renderStoreScreen',
                            btnBg: 'text-amber-300'
                        })}
                        ${renderExtraTile({
                            icon: 'fa-bolt',
                            iconBg: 'bg-amber-950/60',
                            iconColor: 'text-amber-400',
                            title: 'God Mode',
                            badgeText: 'Stats &amp; Avatar',
                            action: 'openGodModeHubModal',
                            btnBg: 'text-amber-300'
                        })}
                        ${renderExtraTile({
                            icon: 'fa-hourglass-half',
                            iconBg: 'bg-cyan-950/60',
                            iconColor: 'text-cyan-400',
                            title: 'Time Machine',
                            badgeText: 'Rewind &amp; Undo',
                            action: 'openTimeMachineModal',
                            btnBg: 'text-cyan-300'
                        })}
                    </div>
                </div>

            </div>
        </div>
    `;
    if (returnFrom === 'privateClub') {
        const list = get('more-options-list');
        list.scrollTop = clubEntryScroll;
        const entry = list.querySelector('[data-action="renderPrivateClub"]');
        entry?.focus({ preventScroll: true });
        entry?.scrollIntoView?.({ block: 'nearest' });
    }
}

export function returnToClubStaff() {
    const personId = get('game-container')?.querySelector('[data-person-interaction-id]')?.dataset.personInteractionId;
    const role = state.gameState?.user?.relationships?.find(person => person.id === personId)?.staffRole;
    if (showClubScreen() && !UI.isModalOpen()) showStaff(state.gameState.user, role);
}
