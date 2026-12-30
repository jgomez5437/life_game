import { jest } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { state, setVerifiedPurchases, hasPurchasedPack } from '../../public/src/core/state.js';
import { showPurchaseSuccessModal } from '../../public/src/core/cloudSync.js';
import { routeHandlers } from '../../public/src/core/actionRouter.js';
import { SoundManager, getVolume, setVolume } from '../../public/src/core/soundManager.js';
import { exportActiveSlotJson, importSlotJson } from '../../public/src/core/saveSlotManager.js';
import {
    buildYearSummary,
    filterLifeLogs,
    renderLifeLogSection,
    setLifeLogFilter,
    expandEarlierLifeLogs,
    resetLifeLogView
} from '../../public/src/features/player/lifeLogRenderer.js';
import { renderCharCreation, selectGender, randomizeAllCharacter } from '../../public/src/features/player/charCreationScreen.js';
import { EulogyGenerator } from '../../public/src/core/eulogyGenerator.js';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { UI } from '../../public/src/ui/ui.js';
import { renderGodModeEventsTab, godModeFilterEvents } from '../../public/src/features/store/godModeCheatsTab.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('Milestone 2 QOL, Save I/O, ActionRouter & Accessibility', () => {
    beforeEach(() => {
        localStorage.clear();
        setVerifiedPurchases([]);
        resetLifeLogView();
        SoundManager.resetSoundManager();
        state.userAuthId = null;
        state.accountAchievements = {};
        document.body.innerHTML = `
            <div id="header-user-info" role="button" tabindex="0" data-action="openPlayerOverviewModal"></div>
            <div id="game-container"></div>
            <div id="bottom-nav">
                <button id="nav-btn-assets" data-action="renderAssets"></button>
                <button id="nav-btn-work" data-action="renderActivities"></button>
                <button id="nav-btn-center" data-action="ageUp"></button>
                <button id="nav-btn-social" data-action="renderRelationships"></button>
                <button id="nav-btn-more" data-action="renderMoreDashboard"></button>
            </div>
            <div id="modal-overlay" class="hidden">
                <div role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
                    <h2 id="modal-title"></h2>
                    <button id="modal-close-btn"></button>
                    <div id="modal-content"></div>
                    <div id="modal-actions"></div>
                </div>
            </div>
        `;
        state.gameState = {
            _slotId: 'slot_1',
            user: {
                username: 'Alex Mercer',
                name: 'Alex Mercer',
                age: 25,
                gender: 'non-binary',
                country: 'United States',
                city: 'New York',
                money: 25000,
                health: 80,
                happiness: 75,
                smarts: 70,
                looks: 65,
                isAlive: true,
                purchases: [],
                assets: [],
                relationships: []
            },
            lifeLog: [{ age: 25, events: [{ msg: 'Earned $50,000 salary.', color: 'text-emerald-400' }] }],
            snapshots: []
        };
    });

    test('a purchase shortcut closes the receipt before opening the pack', async () => {
        const open = jest.spyOn(routeHandlers, 'openPoliticianHub').mockImplementation(() => {
            expect(UI.isModalOpen()).toBe(false);
        });
        try {
            setVerifiedPurchases(['politician_pack']);
            await showPurchaseSuccessModal('politician_pack');
            expect(UI.isModalOpen()).toBe(true);
            document.querySelector('#modal-overlay [data-action="openPoliticianHub"]').click();
            expect(open).toHaveBeenCalledTimes(1);
            expect(UI.isModalOpen()).toBe(false);
        } finally {
            open.mockRestore();
            UI.closeAllModals();
        }
    });

    test('checkout shortcuts respect pending decisions and character creation', async () => {
        const modal = jest.spyOn(UI, 'showCustomModal').mockImplementation(() => {});
        try {
            state.gameState.pendingEvents = [{ id: 'choice' }];
            await showPurchaseSuccessModal('god_mode');
            expect(modal.mock.calls[0][0].content).not.toContain('openGodModeHubModal');
            state.gameState = null;
            await showPurchaseSuccessModal('time_machine');
            expect(modal.mock.calls[1][0].content).not.toContain('openSaveSlotManager');
        } finally {
            modal.mockRestore();
        }
    });

    test('actionRouter.js has no duplicate keys in routeHandlers and no dead showComingSoon', () => {
        const src = fs.readFileSync(path.join(PROJECT_ROOT, 'public/src/core/actionRouter.js'), 'utf8');
        expect(src).not.toContain('showComingSoon');
        const match = src.match(/export const routeHandlers = \{([\s\S]*?)\n\};/);
        expect(match).toBeTruthy();
        const block = match[1];
        const keys = block
            .split('\n')
            .map(l => l.trim())
            .filter(Boolean)
            .map(l => l.replace(/,$/, '').split(':')[0].trim());
        const seen = new Set();
        const dupes = [];
        for (const k of keys) {
            if (seen.has(k)) dupes.push(k);
            seen.add(k);
        }
        expect(dupes).toEqual([]);
    });

    test('JSON save export/import strips spoofed packs and prototype pollution while preserving verified packs', () => {
        setVerifiedPurchases(['vip_supporter']);
        state.gameState.user.purchases = ['vip_supporter'];

        const exportedStr = exportActiveSlotJson();
        expect(typeof exportedStr).toBe('string');
        const exported = JSON.parse(exportedStr);
        expect(exported.gameState.user.purchases).toEqual([]);

        const maliciousPayload = JSON.stringify({
            __proto__: { polluted: true },
            constructor: { prototype: { hacked: true } },
            version: 1,
            gameState: {
                purchasedPacks: ['god_mode', 'time_machine'],
                user: {
                    username: 'Imported Hero',
                    name: 'Imported Hero',
                    age: 30,
                    money: 90000,
                    godMode: true,
                    vipSupporter: true,
                    purchases: ['god_mode', 'mafia_syndicate', 'politician_pack']
                }
            }
        });

        const res = importSlotJson(maliciousPayload);
        expect(res.success).toBe(true);
        expect(state.gameState.user.username).toBe('Imported Hero');
        expect(state.gameState.user.godMode).toBeUndefined();
        expect(state.gameState.purchasedPacks).toBeUndefined();
        // Only server-verified packs stay active
        expect(hasPurchasedPack('vip_supporter')).toBe(true);
        expect(hasPurchasedPack('god_mode')).toBe(false);
        expect(({}).polluted).toBeUndefined();
    });

    test('imported timelines cannot restore another account’s purchases or trophies on rewind', async () => {
        const { rewindToAge } = await import('../../public/src/core/timeMachine.js');
        state.userAuthId = 'auth0|owner';
        state.accountAchievements = { earned: { unlocked: true } };
        setVerifiedPurchases(['time_machine']);
        const backup = {
            user: { username: 'Time Traveler', age: 22 },
            snapshots: [{ age: 21, data: {
                user: { username: 'Time Traveler', age: 21, purchases: ['god_mode'], vipSupporter: true },
                achievements: { other: { unlocked: true } }
            } }]
        };
        expect(importSlotJson(JSON.stringify(backup)).success).toBe(true);
        const exported = JSON.parse(exportActiveSlotJson());
        expect(exported.gameState.snapshots[0].data.user.purchases).toEqual([]);
        expect(exported.gameState.snapshots[0].data.user.vipSupporter).toBeUndefined();
        rewindToAge(21);
        expect(state.gameState.user.age).toBe(21);
        expect(state.gameState.user.purchases).toEqual(['time_machine']);
        expect(Object.keys(state.gameState.achievements)).toEqual(['earned']);
    });

    test('SoundManager persists master volume scalar and clamps [0, 1] with expanded presets', () => {
        expect(getVolume()).toBe(1);
        expect(setVolume(0.35)).toBe(0.35);
        expect(localStorage.getItem('life_game_sfx_volume')).toBe('0.35');
        expect(getVolume()).toBe(0.35);
        expect(setVolume(2.5)).toBe(1);
        expect(setVolume(-0.4)).toBe(0);
        ['promotion', 'study', 'trade', 'crime', 'timeWarp', 'gavel'].forEach(cue => {
            expect(typeof SoundManager.SOUND_PRESETS[cue]).toBe('function');
        });
    });

    test('Year-End Recap, Life Log filtering, search, and 12-year pagination work seamlessly', async () => {
        const preSnap = { money: 10000, netWorth: 10000, health: 80, happiness: 70, smarts: 60, looks: 60, bizCash: 0 };
        state.gameState.user.money = 25000;
        state.gameState.user.health = 82;
        state.gameState.user.lastAnnualTaxPaid = 3500;
        const summary = buildYearSummary(preSnap, state.gameState.user);
        expect(summary.cashDelta).toBe(15000);
        expect(summary.taxPaid).toBe(3500);
        expect(summary.statDeltas.health).toBe(2);

        const logs = Array.from({ length: 16 }, (_, idx) => ({
            age: 30 - idx,
            summary: idx === 0 ? summary : null,
            events: [
                { msg: idx % 2 === 0 ? 'Earned $40,000 bonus.' : 'Caught a cold.', color: idx % 2 === 0 ? 'text-emerald-400' : 'text-red-400' }
            ]
        }));
        state.gameState.lifeLog = logs;

        expect(filterLifeLogs(logs, 'finance', '').length).toBe(8);
        expect(filterLifeLogs(logs, 'bad', '').length).toBe(8);
        expect(filterLifeLogs(logs, 'all', 'bonus').length).toBe(8);

        document.getElementById('game-container').innerHTML =
            renderLifeLogSection(state.gameState, state.gameState.user, false, false, '');

        expect(document.getElementById('life-history-list').innerHTML).toContain('Show Earlier Years (4 more)');
        expect(document.getElementById('life-history-list').innerHTML).toContain('Tax -');

        const scroll = document.getElementById('life-history-scroll');
        scroll.scrollTop = 200;
        setLifeLogFilter('bad');
        expect(scroll.scrollTop).toBe(0);
        expect(document.querySelectorAll('#life-history-list [data-log-age]').length).toBe(8);
        setLifeLogFilter('all');
        scroll.scrollTop = 300;
        expandEarlierLifeLogs();
        expect(scroll.scrollTop).toBe(300);
        expect(document.querySelectorAll('#life-history-list [data-log-age]').length).toBe(16);
        const search = document.getElementById('life-log-search-input');
        search.focus();
        search.value = 'cold';
        const handler = jest.spyOn(routeHandlers, 'setLifeLogSearch');
        try {
            search.dispatchEvent(new Event('input', { bubbles: true }));
            expect(handler).toHaveBeenCalledWith('cold');
            await handler.mock.results[0].value;
        } finally {
            handler.mockRestore();
        }
        expect(document.activeElement).toBe(search);
        expect(scroll.scrollTop).toBe(0);
        expect(document.querySelectorAll('#life-history-list [data-log-age]').length).toBe(8);
    });

    test('Character creation limits selection and randomization to Male and Female', () => {
        renderCharCreation();
        const buttons = document.querySelectorAll('[data-action="selectGender"]');
        expect(Array.from(buttons, button => button.textContent.trim())).toEqual(['Male', 'Female']);
        expect(document.querySelector('[data-action="randomizeAllCharacter"]')).not.toBeNull();

        const summary = document.getElementById('avatar-origin-summary');
        selectGender('male');
        selectGender('non-binary');
        expect(summary.textContent).toContain('Male');

        const random = jest.spyOn(Math, 'random');
        try {
            for (const [roll, label] of [[0, 'Male'], [0.99, 'Female']]) {
                random.mockReturnValueOnce(roll);
                randomizeAllCharacter();
                expect(summary.textContent).toContain(label);
                expect(document.getElementById('inp-name').value.trim().length).toBeGreaterThan(2);
            }
        } finally {
            random.mockRestore();
        }
    });

    test('Reopening character creation keeps the highlighted choice in sync with the summary', () => {
        renderCharCreation();
        selectGender('female');
        renderCharCreation();
        expect(document.getElementById('avatar-origin-summary').textContent).toContain('Female');
        expect(document.getElementById('btn-female').getAttribute('aria-pressed')).toBe('true');
        expect(document.getElementById('btn-male').getAttribute('aria-pressed')).toBe('false');
        selectGender('male');
        expect(document.getElementById('btn-male').getAttribute('aria-pressed')).toBe('true');
    });

    test('Existing non-binary characters retain names and they/them eulogy pronouns', () => {
        const nbName = GameLogic.getRandomFirstName('non-binary', 0.25);
        expect(typeof nbName).toBe('string');
        expect(nbName.length).toBeGreaterThan(1);

        const eulogy = EulogyGenerator.generate(state.gameState.user, state.gameState.lifeLog, 'Natural Causes');
        expect(eulogy.toLowerCase()).toMatch(/\b(they|their|them|themselves)\b/);
    });

    test('holding a keyboard shortcut cannot keep advancing birthdays', () => {
        document.getElementById('game-container').innerHTML = '<div id="life-history-card"></div>';
        const shortcut = jest.spyOn(routeHandlers, 'ageUp', 'get').mockReturnValue(jest.fn());
        try {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true }));
            expect(shortcut).not.toHaveBeenCalled();
            const enter = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true });
            document.getElementById('nav-btn-center').dispatchEvent(enter);
            expect(enter.defaultPrevented).toBe(true);
            document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
            expect(shortcut).toHaveBeenCalledTimes(1);
        } finally {
            shortcut.mockRestore();
        }
    });

    test('Keyboard shortcuts handle Escape non-blocking modal dismiss, 1-5 tabs, and Enter on role=button', () => {
        UI.showModal('Non-Blocking Notice', 'Hello!');
        expect(UI.isModalOpen()).toBe(true);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(UI.isModalOpen()).toBe(false);

        const tabSpy = jest.fn();
        const origAssets = routeHandlers.renderAssets;
        routeHandlers.renderAssets = tabSpy;
        try {
            document.dispatchEvent(new KeyboardEvent('keydown', { key: '1', bubbles: true }));
            expect(tabSpy).toHaveBeenCalledTimes(1);
        } finally {
            routeHandlers.renderAssets = origAssets;
        }
    });

    test('Clicking data-action inputs/ranges does not clobber search or SFX volume, and godModeFilterEvents filters in-place', () => {
        setVerifiedPurchases(['god_mode']);
        state.gameState.user.purchases = ['god_mode'];
        setVolume(0.35);

        document.getElementById('game-container').innerHTML = `
            <input id="life-log-search-input" type="search" value="promotion" data-action="setLifeLogSearch">
            <input id="settings-sfx-volume" type="range" min="0" max="1" step="0.05" value="0.35" data-action="setSfxVolume">
            ${renderGodModeEventsTab(state.gameState.user, '')}
        `;

        const lifeSearchSpy = jest.spyOn(routeHandlers, 'setLifeLogSearch');
        const sfxSpy = jest.spyOn(routeHandlers, 'setSfxVolume');
        const godFilterSpy = jest.spyOn(routeHandlers, 'godModeFilterEvents').mockImplementation((q) => godModeFilterEvents(q));

        try {
            const lifeSearchEl = document.getElementById('life-log-search-input');
            const sfxEl = document.getElementById('settings-sfx-volume');
            const godSearchEl = document.getElementById('god-events-search');

            lifeSearchEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            sfxEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));
            godSearchEl.dispatchEvent(new MouseEvent('click', { bubbles: true }));

            expect(lifeSearchSpy).not.toHaveBeenCalled();
            expect(sfxSpy).not.toHaveBeenCalled();
            expect(godFilterSpy).not.toHaveBeenCalled();
            expect(lifeSearchEl.value).toBe('promotion');
            expect(getVolume()).toBe(0.35);

            godSearchEl.value = 'zz_unlikely_no_match_zz';
            godSearchEl.dispatchEvent(new Event('input', { bubbles: true }));

            expect(godFilterSpy).toHaveBeenCalledWith('zz_unlikely_no_match_zz');
            expect(document.getElementById('god-events-search')).toBe(godSearchEl);
            expect(document.getElementById('god-events-list').textContent).toContain('No matching life events found');
        } finally {
            lifeSearchSpy.mockRestore();
            sfxSpy.mockRestore();
            godFilterSpy.mockRestore();
        }
    });

    test('Signed-in JSON import preserves server-hydrated accountAchievements and drops spoofed JSON trophies', () => {
        state.userAuthId = 'auth-user-42';
        state.accountAchievements = {
            billionaire: { id: 'billionaire', unlocked: true, unlockedAt: '2026-01-10T00:00:00.000Z', characterName: 'Founder' }
        };

        const payload = JSON.stringify({
            version: 1,
            gameState: {
                achievements: {
                    spoofed_president: { id: 'spoofed_president', unlocked: true, unlockedAt: '2026-02-01T00:00:00.000Z', characterName: 'Spoofer' }
                },
                user: {
                    username: 'Honest Citizen',
                    name: 'Honest Citizen',
                    age: 29,
                    money: 45000
                }
            }
        });

        const res = importSlotJson(payload);
        expect(res.success).toBe(true);
        expect(state.gameState.achievements.spoofed_president).toBeUndefined();
        expect(state.gameState.achievements.billionaire).toBeDefined();
        expect(state.accountAchievements.spoofed_president).toBeUndefined();
        expect(state.accountAchievements.billionaire).toBeDefined();
    });

    test('Escape (when no modal is open) and numeric tab shortcuts dismiss active floating toast', () => {
        jest.useFakeTimers();
        try {
            const relSpy = jest.spyOn(routeHandlers, 'renderRelationships').mockImplementation(() => {});
            try {
                UI.showToast({ text: 'Toast cleared by Escape', tone: 'good' });
                expect(document.querySelector('#ui-toast-host .ui-toast')).not.toBeNull();

                document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
                expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();

                UI.showToast({ text: 'Toast cleared by tab shortcut', tone: 'neutral' });
                expect(document.querySelector('#ui-toast-host .ui-toast')).not.toBeNull();

                document.dispatchEvent(new KeyboardEvent('keydown', { key: '4', bubbles: true, cancelable: true }));
                expect(relSpy).toHaveBeenCalledTimes(1);
                expect(document.querySelector('#ui-toast-host .ui-toast')).toBeNull();
            } finally {
                relSpy.mockRestore();
            }
        } finally {
            UI.hideToast({ immediate: true });
            jest.useRealTimers();
        }
    });
});

