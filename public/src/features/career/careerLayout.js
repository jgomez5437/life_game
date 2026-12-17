import { careerIcon } from '../../ui/careerIcons.js';
import { Utils } from '../../ui/utils.js';
import { UI } from '../../ui/ui.js';

export function careerBack(detail = false) {
    return `
        <div class="mb-3">
            <button type="button" data-action="${detail ? 'renderCareerManager' : 'renderActivities'}" class="text-slate-400 hover:text-white text-xs flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-800 transition border border-slate-700/50">
                <i class="fas fa-arrow-left"></i> Back to ${detail ? 'Career' : 'Work'}
            </button>
        </div>`;
}

export function careerRow(title, icon, action, { arg, description, disabled, exit } = {}) {
    const style = disabled ? 'bg-slate-700 border-slate-600 opacity-55 cursor-not-allowed'
        : exit ? 'bg-red-900/50 border-red-700 hover:bg-red-900 mt-2'
        : 'bg-slate-800 border-slate-700 hover:bg-slate-700';
    return `
        <button type="button" data-action="${action}" ${arg ? `data-args="&apos;${Utils.escapeHtml(arg)}&apos;"` : ''} ${disabled ? 'disabled' : ''}
            class="w-full p-4 rounded-xl border flex items-center justify-between gap-2 transition group ${style}">
            <span class="flex items-center gap-3 min-w-0">
                <span class="w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${exit ? 'bg-red-900/30 text-red-400' : 'bg-blue-900/50 text-blue-400'}">
                    <i class="fas ${icon}"></i>
                </span>
                <span class="text-left min-w-0 break-words">
                    <span class="block font-bold text-white ${exit ? 'group-hover:text-red-300' : ''}">${Utils.escapeHtml(title)}</span>
                    ${description ? `<span class="block text-xs ${exit ? 'text-red-300' : 'text-slate-400'}">${Utils.escapeHtml(description)}</span>` : ''}
                </span>
            </span>
            <i class="fas fa-chevron-right ${exit ? 'text-red-500' : 'text-slate-500'}"></i>
        </button>`;
}

export function showCareerScreen({ title, trackKey, salary, summary, banner = '', rows = '', detail = false }) {
    const container = document.getElementById('game-container');
    UI.updateBottomNav('work');
    container.innerHTML = `
        <div class="fade-in flex flex-col h-full max-w-lg mx-auto">
            ${careerBack(detail)}
            ${banner}
            <div class="text-center mb-4">
                ${trackKey ? `<div class="flex justify-center mb-2">${careerIcon(trackKey)}</div>` : ''}
                <h2 class="text-2xl font-bold text-white break-words">${Utils.escapeHtml(title)}</h2>
                ${detail ? '' : `<p class="text-green-400 text-sm font-bold">${Utils.formatMoney(salary)} / year</p>`}
            </div>
            ${summary ? `<div class="bg-slate-800 p-4 rounded-xl border border-slate-700 mb-4 text-sm text-slate-300 space-y-2 break-words">${summary}</div>` : ''}
            <div class="grid grid-cols-1 gap-2.5 pb-6">${rows}</div>
        </div>`;
    container.scrollTop = 0;
}
