import { UI } from './ui.js';

export function openQuickGuide() {
    const content = `
        <div id="quick-guide-modal" class="space-y-3 text-left max-h-[65vh] overflow-y-auto pr-1 text-xs text-slate-300">
            <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-1.5">
                <div class="font-extrabold text-indigo-300 text-sm flex items-center gap-2">
                    <i class="fas fa-heart-pulse text-emerald-400"></i> Core Loop &amp; Survival
                </div>
                <p>Click <strong>Age Up +</strong> (or press <kbd class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white font-mono text-[10px]">Space</kbd> on the dashboard) to advance one year. Watch <strong>Health, Happiness, Smarts, and Looks</strong> in your header bar.</p>
                <p>Upgrade your <strong>Diet Plan</strong> or use the <strong>Gym</strong> (up to 4x/yr) and <strong>Medical Clinic</strong> under <em>More</em> to counter aging decay.</p>
            </div>

            <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-1.5">
                <div class="font-extrabold text-amber-300 text-sm flex items-center gap-2">
                    <i class="fas fa-briefcase text-amber-400"></i> Careers, Business &amp; Politics
                </div>
                <p>Earn university &amp; graduate degrees (or master certified skills) to unlock high-paying careers, launch a startup, draft into pro sports, rise in organized crime, or campaign across <strong>6 electable political offices</strong> up to Head of State.</p>
            </div>

            <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-1.5">
                <div class="font-extrabold text-emerald-300 text-sm flex items-center gap-2">
                    <i class="fas fa-coins text-emerald-400"></i> Taxes, Real Estate &amp; Investments
                </div>
                <p>Your country's progressive income tax, capital gains tax (15% on realized investment profits), and property tax apply automatically. Track everything in the <strong>Year-End Recap strip</strong> and <strong>Cashflow Breakdown</strong>.</p>
            </div>

            <div class="bg-slate-900/90 border border-slate-700 rounded-xl p-3 space-y-1.5">
                <div class="font-extrabold text-cyan-300 text-sm flex items-center gap-2">
                    <i class="fas fa-keyboard text-cyan-400"></i> Keyboard Shortcuts
                </div>
                <ul class="space-y-1">
                    <li><kbd class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white font-mono text-[10px]">Space</kbd> &mdash; Age Up +1 Year (when on main Life History view)</li>
                    <li><kbd class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white font-mono text-[10px]">Esc</kbd> &mdash; Close dismissible popups &amp; modals</li>
                    <li><kbd class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white font-mono text-[10px]">1</kbd>–<kbd class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-white font-mono text-[10px]">5</kbd> &mdash; Switch tabs: Assets (1), Work (2), Home (3), Social (4), More (5)</li>
                </ul>
            </div>
        </div>
    `;

    UI.showCustomModal({
        title: "Quick Guide & Shortcuts",
        content,
        showCloseBtn: true
    });
}

export function dismissOnboardingTip() {
    try {
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('life_game_guide_dismissed', 'true');
        }
    } catch {}
    if (typeof document !== 'undefined') {
        const el = document.getElementById('onboarding-guide-banner');
        if (el) el.remove();
    }
}
