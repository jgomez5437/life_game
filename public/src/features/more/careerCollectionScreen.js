import { CAREER_TRACKS, SPECIAL_CAREER_TRACKS } from '../../core/constants.js';
import { CAREER_GOAL, careerStreak, getCareerCollection } from '../../core/careerCollection.js';
import { state } from '../../core/state.js';
import { careerIcon } from '../../ui/careerIcons.js';
import { UI } from '../../ui/ui.js';
import { Utils } from '../../ui/utils.js';

export function openCareerCollection() {
    const { collected, total } = getCareerCollection();
    const user = state.gameState?.user;
    const percent = Math.round(collected.size / total * 100);

    function card({ key, label }) {
        const record = collected.get(key);
        const active = user?.careerTrack === key && user.jobTitle;
        const colors = record ? 'bg-emerald-500/10 border-emerald-500/40'
            : active ? 'bg-sky-500/20 border-sky-500/40' : 'bg-slate-800 border-slate-700';
        const date = new Date(record?.unlockedAt);
        const detail = record
            ? `<div class="text-emerald-300 font-bold"><i class="fas fa-check-circle" aria-hidden="true"></i> Collected</div>
               <div class="break-words text-slate-300">${Utils.escapeHtml(record.characterName || 'Unknown Adventurer')}</div>
               ${Number.isFinite(date.valueOf()) ? date.toLocaleDateString() : ''}`
            : active ? `<span class="text-sky-300 font-bold">${careerStreak(user)}/${CAREER_GOAL} years</span>`
                : '<i class="fas fa-lock" aria-hidden="true"></i> Locked';
        return `<li class="rounded-xl border p-3 text-center min-w-0 ${colors}">
            <div class="flex justify-center mb-2 ${record || active ? '' : 'opacity-50'}">${careerIcon(key, 44)}</div>
            <div class="text-xs font-bold mb-1 ${record || active ? 'text-white' : 'text-slate-300'}">${Utils.escapeHtml(label)}</div>
            <div class="text-[11px] text-slate-400">${detail}</div>
        </li>`;
    }

    function group(title, tracks) {
        return `<section class="mt-5">
            <h3 class="font-bold text-sm text-white mb-2">${title}</h3>
            <ul class="grid grid-cols-2 sm:grid-cols-3 gap-2">${tracks.map(card).join('')}</ul>
        </section>`;
    }

    UI.showCustomModal({
        title: 'Career Collection',
        showCloseBtn: true,
        content: `<div class="text-left">
            <div class="flex justify-between font-bold text-emerald-300 text-sm">
                <span>${collected.size}/${total} collected</span><span>${percent}%</span>
            </div>
            <div class="my-2 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div class="h-full bg-emerald-400 rounded-full" style="width:${percent}%"></div>
            </div>
            <p class="text-xs text-slate-300">Work in one career for ${CAREER_GOAL} consecutive years in a single life. Promotions keep your streak. Collected careers stay with you across lives.</p>
            ${group('Standard careers', CAREER_TRACKS)}
            ${group('Special careers', SPECIAL_CAREER_TRACKS)}
        </div>`
    });
}
