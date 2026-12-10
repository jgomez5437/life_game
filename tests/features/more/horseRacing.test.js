import { jest } from '@jest/globals';
import { state } from '../../../public/src/core/state.js';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { UI } from '../../../public/src/ui/ui.js';
import { SoundManager } from '../../../public/src/core/soundManager.js';
import { isAchievementUnlocked, resetAchievements } from '../../../public/src/core/achievementManager.js';
import { renderMoreDashboard } from '../../../public/src/features/more/moreScreen.js';
import {
    openHorseRacingModal,
    refreshHorseRaceLineup,
    selectRaceHorse,
    setHorseRaceBet,
    confirmHorseRaceBet,
    _resetHorseRacingStateForTesting
} from '../../../public/src/features/more/horseRacingScreen.js';

function setupDom() {
    document.body.innerHTML = `
        <div id="game-container"></div>
        <div id="header-user-info"></div>
        <div id="header-bank"></div>
        <div id="modal-overlay" class="hidden">
            <div id="modal-title"></div>
            <button id="modal-close-btn"></button>
            <div id="modal-content"></div>
            <div id="modal-actions"></div>
        </div>
    `;
}

describe('Derby Downs Horse Racing', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        localStorage.clear();
        setupDom();
        UI.closeAllModals();
        resetAchievements();
        SoundManager.resetSoundManager();
        _resetHorseRacingStateForTesting();

        state.gameState = {
            user: {
                username: 'Track Regular',
                age: 25,
                money: 50000,
                health: 100,
                happiness: 75,
                purchases: [],
                lifeStatus: 'Alive'
            },
            lifeLog: [],
            achievements: {}
        };
        window.saveGame = jest.fn();
    });

    afterEach(() => {
        _resetHorseRacingStateForTesting();
        resetAchievements();
        UI.closeAllModals();
        jest.clearAllTimers();
        jest.useRealTimers();
        jest.restoreAllMocks();
        delete window.saveGame;
    });

    describe('Pure Logic (horseRacingLogic.js)', () => {
        test('HORSE_NAME_POOL contains at least 35 unique funny names', () => {
            expect(Array.isArray(GameLogic.HORSE_NAME_POOL)).toBe(true);
            expect(GameLogic.HORSE_NAME_POOL.length).toBeGreaterThanOrEqual(35);
            expect(new Set(GameLogic.HORSE_NAME_POOL).size).toBe(GameLogic.HORSE_NAME_POOL.length);
        });

        test('generateHorseRaceLineup produces 5 unique horses with valid odds and at least one 10:1+ longshot', () => {
            for (let i = 0; i < 10; i++) {
                const lineup = GameLogic.generateHorseRaceLineup();
                expect(lineup).toHaveLength(5);
                const names = lineup.map(h => h.name);
                expect(new Set(names).size).toBe(5);
                lineup.forEach((horse, idx) => {
                    expect(horse.lane).toBe(idx + 1);
                    expect(GameLogic.HORSE_NAME_POOL).toContain(horse.name);
                    expect(Number.isInteger(horse.odds)).toBe(true);
                    expect(horse.oddsLabel).toBe(`${horse.odds}:1`);
                    expect(horse.payoutMultiplier).toBe(horse.odds + 1);
                    expect(horse.silk).toBeDefined();
                });
                expect(lineup.some(h => h.odds >= 10)).toBe(true);
            }
        });

        test('pickHorseRaceWinner returns a valid horse across probability rolls', () => {
            const lineup = GameLogic.generateHorseRaceLineup(() => 0.25);
            const first = GameLogic.pickHorseRaceWinner(lineup, () => 0);
            const last = GameLogic.pickHorseRaceWinner(lineup, () => 0.9999);
            expect(lineup).toContainEqual(first);
            expect(lineup).toContainEqual(last);
        });

        test('buildHorseRaceSimulation creates 12 monotonic frames with winner crossing 100% first and real horse names in commentary', () => {
            const lineup = GameLogic.generateHorseRaceLineup(() => 0.15);
            const sim = GameLogic.buildHorseRaceSimulation(lineup, 3, () => 0.42);

            expect(sim.winner.lane).toBe(3);
            expect(sim.finishingOrder).toHaveLength(5);
            expect(sim.finishingOrder[0].lane).toBe(3);
            expect(sim.frames).toHaveLength(12);

            for (let step = 0; step < sim.frames.length; step++) {
                for (const horse of lineup) {
                    const pct = sim.frames[step][horse.lane];
                    expect(pct).toBeGreaterThanOrEqual(0);
                    expect(pct).toBeLessThanOrEqual(100);
                    if (step > 0) {
                        expect(pct).toBeGreaterThanOrEqual(sim.frames[step - 1][horse.lane]);
                    }
                    if (step < sim.frames.length - 1) {
                        expect(pct).toBeLessThan(100);
                    }
                }
            }

            const finalFrame = sim.frames[11];
            expect(finalFrame[sim.finishingOrder[0].lane]).toBe(100);
            expect(finalFrame[sim.finishingOrder[1].lane]).toBeGreaterThan(finalFrame[sim.finishingOrder[2].lane]);
            expect(finalFrame[sim.finishingOrder[2].lane]).toBeGreaterThan(finalFrame[sim.finishingOrder[3].lane]);
            expect(finalFrame[sim.finishingOrder[3].lane]).toBeGreaterThan(finalFrame[sim.finishingOrder[4].lane]);

            expect(sim.commentary).toHaveLength(4);
            expect(sim.commentary[3].text).toContain(sim.winner.name);
            expect(sim.commentary[3].text).toContain(sim.runnerUp.name);
        });

        test('runHorseRace settles deterministic wins, longshots, and losses accurately', () => {
            const lineup = GameLogic.generateHorseRaceLineup(() => 0.5);
            const favorite = lineup.find(h => h.odds < 10);
            const longshot = lineup.find(h => h.odds >= 10);
            const user = { age: 25, money: 10000, health: 100, lifeStatus: 'Alive' };

            // Regular win
            const winRes = GameLogic.runHorseRace(user, lineup, favorite.lane, 1000, favorite.lane, () => 0.3);
            expect(winRes.success).toBe(true);
            expect(winRes.isWin).toBe(true);
            expect(winRes.isLongshotWin).toBe(false);
            expect(winRes.netProfit).toBe(1000 * favorite.odds);
            expect(winRes.totalPayout).toBe(1000 * (favorite.odds + 1));
            expect(user.money).toBe(10000 + 1000 * favorite.odds);

            // Longshot win (>= 10:1)
            const beforeLongshot = user.money;
            const longRes = GameLogic.runHorseRace(user, lineup, longshot.lane, 500, longshot.lane, () => 0.3);
            expect(longRes.success).toBe(true);
            expect(longRes.isWin).toBe(true);
            expect(longRes.isLongshotWin).toBe(true);
            expect(longRes.netProfit).toBe(500 * longshot.odds);
            expect(user.money).toBe(beforeLongshot + 500 * longshot.odds);

            // Loss
            const beforeLoss = user.money;
            const lossRes = GameLogic.runHorseRace(user, lineup, favorite.lane, 1000, longshot.lane, () => 0.3);
            expect(lossRes.success).toBe(true);
            expect(lossRes.isWin).toBe(false);
            expect(lossRes.isLongshotWin).toBe(false);
            expect(lossRes.totalPayout).toBe(0);
            expect(lossRes.netProfit).toBe(-1000);
            expect(lossRes.selectedFinishRank).toBeGreaterThan(1);
            expect(user.money).toBe(beforeLoss - 1000);
        });

        test('runHorseRace enforces wager bounds, funds, age >= 18, and alive checks', () => {
            const lineup = GameLogic.generateHorseRaceLineup(() => 0.2);

            const tooLow = GameLogic.runHorseRace({ age: 25, money: 5000, health: 100 }, lineup, 1, 24);
            expect(tooLow.success).toBe(false);

            const tooHigh = GameLogic.runHorseRace({ age: 25, money: 500000, health: 100 }, lineup, 1, 100001);
            expect(tooHigh.success).toBe(false);

            const broke = GameLogic.runHorseRace({ age: 25, money: 100, health: 100 }, lineup, 1, 500);
            expect(broke.success).toBe(false);

            const underage = GameLogic.runHorseRace({ age: 17, money: 5000, health: 100 }, lineup, 1, 100);
            expect(underage.success).toBe(false);

            const deadUser = { age: 40, money: 5000, health: 0, lifeStatus: 'Deceased' };
            const deadRes = GameLogic.runHorseRace(deadUser, lineup, 1, 100);
            expect(deadRes.success).toBe(false);
            expect(deadUser.money).toBe(5000);
        });
    });

    describe('More Screen Integration', () => {
        test('renderMoreDashboard displays Derby Downs Horse Racing directly after Royal Palm Casino and respects Age 18+ lock', () => {
            // Locked under 18
            state.gameState.user.age = 17;
            renderMoreDashboard();
            let html = document.getElementById('game-container').innerHTML;
            expect(html).toContain('Derby Downs Horse Racing');
            expect(html).not.toContain('data-action="openHorseRacingModal"');

            // Unlocked at 18+
            state.gameState.user.age = 18;
            renderMoreDashboard();
            const container = document.getElementById('game-container');
            html = container.innerHTML;
            const casinoIdx = html.indexOf('Royal Palm Casino');
            const racingIdx = html.indexOf('Derby Downs Horse Racing');
            expect(casinoIdx).toBeGreaterThan(-1);
            expect(racingIdx).toBeGreaterThan(casinoIdx);
            expect(container.querySelector('[data-action="openHorseRacingModal"]')).not.toBeNull();
        });
    });

    describe('Horse Racing Modal, Animation, Debounce & Trophy Flow', () => {
        test('openHorseRacingModal enforces age and minimum cash guards', () => {
            state.gameState.user.age = 17;
            openHorseRacingModal();
            expect(document.getElementById('modal-title').innerText).toBe('Age Restriction');

            UI.closeAllModals();
            state.gameState.user.age = 22;
            state.gameState.user.money = 10;
            openHorseRacingModal();
            expect(document.getElementById('modal-title').innerText).toBe('Insufficient Cash');
        });

        test('openHorseRacingModal renders concise betting UI with zero inline onclick and supports selection, presets, and refresh', () => {
            openHorseRacingModal();

            const overlay = document.getElementById('modal-overlay');
            const content = document.getElementById('modal-content');
            expect(overlay.classList.contains('hidden')).toBe(false);
            expect(content.innerHTML).not.toContain('onclick=');

            const horseButtons = content.querySelectorAll('[data-action="selectRaceHorse"]');
            expect(horseButtons.length).toBe(5);
            expect(content.querySelector('[data-action="closeAllModals"]')).not.toBeNull();

            // Selecting lane 3 and preset $500 updates payout preview
            selectRaceHorse(3);
            setHorseRaceBet(500);
            const betInput = document.getElementById('horse-race-bet-amt');
            expect(betInput.value).toBe('500');
            const previewAfter500 = document.getElementById('horse-race-payout-preview').textContent;
            expect(previewAfter500).not.toBe('$0');

            // Preset 'max' caps at $50,000 (bankroll < $100k)
            setHorseRaceBet('max');
            expect(betInput.value).toBe('50000');

            // Refreshing lineup keeps modal open and deals 5 runners
            refreshHorseRaceLineup();
            expect(document.getElementById('modal-content').querySelectorAll('[data-action="selectRaceHorse"]').length).toBe(5);
        });

        test('confirmHorseRaceBet debounces rapid clicks, waits to settle cash until finish, animates to podium, and exits cleanly', () => {
            openHorseRacingModal();
            const initialMoney = state.gameState.user.money;
            setHorseRaceBet(1000);

            // Force deterministic favorite winner on lane 1
            const lineupSpy = jest.spyOn(GameLogic, 'pickHorseRaceWinner').mockImplementation(horses => horses[0]);

            // Rapid double-call
            confirmHorseRaceBet();
            confirmHorseRaceBet();

            // Track rendered, money NOT mutated before finish
            expect(document.getElementById('modal-title').innerText).toBe('Race in Progress...');
            expect(document.getElementById('horse-race-track')).not.toBeNull();
            expect(document.getElementById('horse-race-commentary')).not.toBeNull();
            expect(state.gameState.user.money).toBe(initialMoney);
            expect(lineupSpy).toHaveBeenCalledTimes(1);

            // Advance ~2.4s animation
            jest.advanceTimersByTime(2600);

            expect(document.getElementById('modal-title').innerText).toBe('Race Results');
            const content = document.getElementById('modal-content');
            expect(content.innerHTML).toContain('Official Podium');
            expect(content.querySelector('[data-action="openHorseRacingModal"]')).not.toBeNull();

            const exitBtn = content.querySelector('[data-action="closeAllModals"]');
            expect(exitBtn).not.toBeNull();
            expect(exitBtn.textContent).toContain('Exit Track');

            // Cash settled & logged
            expect(state.gameState.user.money).toBeGreaterThan(initialMoney);
            expect(state.gameState.lifeLog.length).toBeGreaterThan(0);
            expect(window.saveGame).toHaveBeenCalled();

            UI.closeAllModals();
            expect(document.getElementById('modal-overlay').classList.contains('hidden')).toBe(true);
        });

        test('winning on a 10:1+ longshot unlocks dark_horse_whisperer and plays jackpot sound', () => {
            openHorseRacingModal();

            // Select the longshot horse from the rendered lineup
            const lineupButtons = Array.from(document.querySelectorAll('[data-action="selectRaceHorse"]'));
            const longshotBtn = lineupButtons.find(btn => /\b(10|12|15):1\b/.test(btn.textContent));
            expect(longshotBtn).toBeDefined();
            const longshotLane = Number(longshotBtn.dataset.args);

            selectRaceHorse(longshotLane);
            setHorseRaceBet(250);

            jest.spyOn(GameLogic, 'pickHorseRaceWinner').mockImplementation(horses =>
                horses.find(h => h.lane === longshotLane)
            );
            const soundSpy = jest.spyOn(SoundManager, 'play');

            confirmHorseRaceBet();
            jest.advanceTimersByTime(2600);

            expect(isAchievementUnlocked('dark_horse_whisperer')).toBe(true);
            expect(soundSpy).toHaveBeenCalledWith('jackpot');
            expect(document.getElementById('modal-content').innerHTML).toContain('LONGSHOT UPSET');
        });
    });
});
