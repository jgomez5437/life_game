import { renderCharCreation } from '../features/player/charCreationScreen.js';
import { UI } from '../ui/ui.js';

export const renderLoginScreen = () => {
    UI.resetHeader();
    const container = document.getElementById('game-container');
    const isLight = (typeof localStorage !== 'undefined' && localStorage.getItem('life_game_theme') === 'light') ||
                    (typeof document !== 'undefined' && document.body && document.body.classList.contains('light-mode'));
    
    const html = `
    <div class="h-full flex flex-col items-center justify-center fade-in text-center py-8 px-6">
        
        <div class="mb-5 relative">
            <div class="absolute inset-0 bg-blue-500 blur-2xl opacity-20 rounded-full"></div>
            <i class="fas fa-globe-americas text-6xl text-blue-400 relative z-10 animate-pulse"></i>
        </div>

        <h1 class="text-4xl font-bold text-white mb-2 tracking-tight">Start a Life</h1>
        <p class="text-slate-300 text-base mb-7 max-w-xs mx-auto font-medium">
            Live a customized life. Make choices. Leave a legacy.
        </p>

        <div class="w-full max-w-xs space-y-3">
            
            <button data-action="login" class="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-900/50 transition-all flex items-center justify-center gap-3">
                <i class="fas fa-cloud"></i>
                <span>Cloud Save / Login</span>
            </button>

            <button data-action="startGuestMode" class="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-4 rounded-xl border border-slate-700 transition-all">
                Play as Guest
            </button>

            <div class="pt-1 flex justify-center">
                <button id="login-theme-toggle" data-action="toggleSettingTheme" aria-label="Toggle Light or Dark Mode" title="Switch between Light and Dark Mode" class="inline-flex items-center gap-2 bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-semibold py-1.5 px-3 rounded-full border border-slate-700/80 transition-all text-xs">
                    <i id="login-theme-icon" class="fas ${isLight ? 'fa-sun text-amber-400' : 'fa-moon text-blue-400'} text-xs"></i>
                    <span id="login-theme-label">Theme: ${isLight ? 'Light Mode' : 'Dark Mode'}</span>
                    <span id="login-theme-action-badge" class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-700/80 text-slate-300 border border-slate-600/60">
                        Switch to ${isLight ? 'Dark' : 'Light'}
                    </span>
                </button>
            </div>
        </div>
        
        <div class="text-center text-xs text-slate-500 mt-6 space-y-1.5">
            <div class="flex items-center justify-center gap-3">
                <a href="/about" class="hover:text-blue-400 text-slate-400 transition">About</a>
                <span class="text-slate-700">&bull;</span>
                <a href="/how-to-play" class="hover:text-blue-400 text-slate-400 transition">How to Play</a>
            </div>
            <div>&copy; 2026 Start a Life &bull; v1.7.2</div>
        </div>
    </div>
    `;

    UI.hideBottomNav();
    UI.renderScreen(html);
}

// Add this small helper for guests
export function startGuestMode() {
    console.log("Starting as guest...");
    renderCharCreation();
}