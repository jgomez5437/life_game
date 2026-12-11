import { state } from '../../core/state.js';
import { renderActivities } from './occupationScreen.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';
import { PART_TIME_JOBS } from '../../core/constants.js';
import { GameLogic } from '../../core/gameLogic.js';
import { isPartTimeJobLocked } from '../../core/recommendations.js';

const get = id => document.getElementById(id);

//PART TIME JOBS JOB MARKET PAGE

export function renderJobMarket() {
    const user = state.gameState.user;
    const mult = GameLogic.getCityCostMultiplier(user.city);

    const decorated = PART_TIME_JOBS.map(job => {
        const isCurrent = user.jobTitle === job.title;
        const locked = !isCurrent && isPartTimeJobLocked(job, user);
        return { job, isCurrent, locked };
    }).sort((a, b) => {
        if (a.locked !== b.locked) return a.locked ? 1 : -1;
        return b.job.hourly - a.job.hourly;
    });

    const activeBannerHtml = user.jobTitle ? (user.careerTrack ? `
        <div class="bg-amber-950/40 border border-amber-700/50 rounded-xl p-3 mb-3 flex items-center justify-between gap-2">
            <div class="text-xs text-amber-200 min-w-0">
                <span class="font-bold text-amber-300"><i class="fas fa-exclamation-triangle mr-1"></i>Note:</span>
                Taking a part-time job replaces your full-time career as <strong>${Utils.escapeHtml(user.jobTitle)}</strong>.
            </div>
            <button type="button" data-action="renderCareerManager" class="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white border border-slate-600 shrink-0">
                Manage &rarr;
            </button>
        </div>
    ` : `
        <button type="button" data-action="renderCareerManager" class="w-full bg-slate-800 hover:bg-slate-700/80 border border-orange-500/40 rounded-xl p-3 mb-3 flex items-center justify-between text-left transition">
            <div class="min-w-0">
                <div class="text-[10px] font-extrabold uppercase tracking-wider text-orange-400">Active Role</div>
                <div class="text-xs font-bold text-white truncate">${Utils.escapeHtml(user.jobTitle)}</div>
            </div>
            <span class="text-xs font-bold text-orange-300 shrink-0">Manage &rarr;</span>
        </button>
    `) : '';

    const listHtml = decorated.map(({ job, isCurrent, locked }) => {
        const scaledHourly = Math.round(job.hourly * mult);
        const scaledSalary = Math.round(job.salary * mult);
        const meetsAgeReq = !job.minAge || user.age >= job.minAge;

        let btn;
        if (isCurrent) {
            btn = `<button type="button" data-action="renderCareerManager" class="text-xs font-bold py-1.5 px-3 rounded-lg bg-green-600/20 text-green-400 border border-green-600/50 hover:bg-green-600/30 transition shrink-0">Manage</button>`;
        } else if (locked) {
            btn = `<span class="text-xs font-bold py-1.5 px-3 rounded-lg bg-slate-700 text-slate-500 cursor-not-allowed shrink-0">Locked</span>`;
        } else {
            btn = `<button type="button" data-action="applyForJob" data-args="&apos;${job.title}&apos;, ${scaledSalary}" class="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold py-1.5 px-3.5 rounded-lg transition shrink-0">Apply</button>`;
        }

        const reqHtml = !meetsAgeReq
            ? `<div class="text-[10px] text-red-400 mt-0.5"><i class="fas fa-lock mr-1"></i>Requires age ${job.minAge}+</div>`
            : locked
            ? `<div class="text-[10px] text-red-400 mt-0.5"><i class="fas fa-lock mr-1"></i>Requires university enrollment</div>`
            : '';

        return `
        <div class="bg-slate-800 p-3.5 rounded-xl border ${isCurrent ? 'border-green-500/30' : locked ? 'border-slate-700 opacity-60' : 'border-slate-700'} mb-2.5">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-full bg-indigo-900/30 flex items-center justify-center text-indigo-400 shrink-0">
                        <i class="fas ${job.icon}"></i>
                    </div>
                    <div class="min-w-0">
                        <h3 class="font-bold text-white text-sm truncate">${job.title}</h3>
                        <div class="text-xs text-green-400">${Utils.formatMoney(scaledHourly)}/hr <span class="text-slate-500">(${Utils.formatMoney(scaledSalary)}/yr)</span></div>
                        ${reqHtml}
                    </div>
                </div>
                ${btn}
            </div>
        </div>
    `}).join('');

    UI.updateBottomNav('work');
    get('game-container').innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            <div class="mb-3">
                <button type="button" data-action="renderActivities" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                    <i class="fas fa-arrow-left"></i> Back to Work
                </button>
            </div>
            
            <h2 class="text-xl font-extrabold text-white mb-1 px-1">Part-Time Jobs</h2>
            <p class="text-xs text-slate-400 mb-3 px-1">Flexible hourly pay alongside school or while building skills.</p>
            
            ${activeBannerHtml}

            <div class="flex-1 overflow-y-auto pb-4">
                ${listHtml}
            </div>
        </div>
    `;
}
