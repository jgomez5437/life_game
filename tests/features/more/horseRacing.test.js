import fs from 'fs';
import path from 'path';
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
                city: 'New York',
                money: 50000,
                health: 100,
                happiness: 75,
                purchases: [],
                lifeStatus: 'Alive',
                inPrison: false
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

        test('buildHorseRaceSimulation creates 60 monotonic frames with winner crossing 100% first and real horse names in commentary', () => {
            const lineup = GameLogic.generateHorseRaceLineup(() => 0.15);
            const sim = GameLogic.buildHorseRaceSimulation(lineup, 3, () => 0.42);

            expect(['duel', 'closer', 'pack']).toContain(sim.archetype);
            expect(sim.winner.lane).toBe(3);
            expect(sim.finishingOrder).toHaveLength(5);
            expect(sim.finishingOrder[0].lane).toBe(3);
            expect(sim.frames).toHaveLength(60);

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

            const finalFrame = sim.frames[59];
            expect(finalFrame[sim.finishingOrder[0].lane]).toBe(100);
            expect(finalFrame[sim.finishingOrder[1].lane]).toBeGreaterThan(finalFrame[sim.finishingOrder[2].lane]);
            expect(finalFrame[sim.finishingOrder[2].lane]).toBeGreaterThan(finalFrame[sim.finishingOrder[3].lane]);
            expect(finalFrame[sim.finishingOrder[3].lane]).toBeGreaterThan(finalFrame[sim.finishingOrder[4].lane]);

            expect(sim.commentary).toHaveLength(4);
            expect(sim.commentary.map(c => c.frame)).toEqual([0, 20, 40, 59]);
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

        test('runHorseRace enforces wager bounds, funds, age >= 18, prison, and alive checks', () => {
            const lineup = GameLogic.generateHorseRaceLineup(() => 0.2);

            const tooLow = GameLogic.runHorseRace({ age: 25, money: 5000, health: 100 }, lineup, 1, 24);
            expect(tooLow.success).toBe(false);

            const tooHigh = GameLogic.runHorseRace({ age: 25, money: 500000, health: 100 }, lineup, 1, 100001);
            expect(tooHigh.success).toBe(false);

            const broke = GameLogic.runHorseRace({ age: 25, money: 100, health: 100 }, lineup, 1, 500);
            expect(broke.success).toBe(false);

            const underage = GameLogic.runHorseRace({ age: 17, money: 5000, health: 100 }, lineup, 1, 100);
            expect(underage.success).toBe(false);

            const prisoner = GameLogic.runHorseRace({ age: 25, money: 5000, health: 100, inPrison: true }, lineup, 1, 100);
            expect(prisoner.success).toBe(false);

            const deadUser = { age: 40, money: 5000, health: 0, lifeStatus: 'Deceased' };
            const deadRes = GameLogic.runHorseRace(deadUser, lineup, 1, 100);
            expect(deadRes.success).toBe(false);
            expect(deadUser.money).toBe(5000);
        });
    });

    describe('More Screen Integration', () => {
        test('renderMoreDashboard displays Derby Downs Horse Racing directly after Royal Palm Casino and respects Age 18+ lock', () => {
            state.gameState.user.age = 17;
            renderMoreDashboard();
            let html = document.getElementById('game-container').innerHTML;
            expect(html).toContain('Derby Downs Horse Racing');
            expect(html).not.toContain('data-action="openHorseRacingModal"');

            state.gameState.user.age = 18;
            renderMoreDashboard();
            const container = document.getElementById('game-container');
            html = container.innerHTML;
            const casinoIdx = html.indexOf('Royal Palm Casino');
            const racingIdx = html.indexOf('Derby Downs Horse Racing');
            expect(casinoIdx).toBeGreaterThan(-1);
            expect(racingIdx).toBeGreaterThan(casinoIdx);
            expect(container.textContent).toContain('Live 5-horse races & track odds (up to 15:1)');
            expect(html.toLowerCase()).not.toContain('funny');
            expect(container.querySelector('[data-action="openHorseRacingModal"]')).not.toBeNull();
        });
    });

    describe('Horse Racing Modal, Animation, Debounce & Trophy Flow', () => {
        test('openHorseRacingModal enforces age, prison, and minimum cash guards', () => {
            state.gameState.user.inPrison = true;
            openHorseRacingModal();
            expect(document.getElementById('modal-title').innerText).toBe('Incarcerated');

            UI.closeAllModals();
            state.gameState.user.inPrison = false;
            state.gameState.user.age = 17;
            openHorseRacingModal();
            expect(document.getElementById('modal-title').innerText).toBe('Age Restriction');

            UI.closeAllModals();
            state.gameState.user.age = 22;
            state.gameState.user.money = 10;
            openHorseRacingModal();
            expect(document.getElementById('modal-title').innerText).toBe('Insufficient Cash');
        });

        test('openHorseRacingModal renders concise betting UI with zero inline onclick, local currency, and non-duplicate disabled presets for low bankroll', () => {
            // 1. Local currency check (London -> GBP £)
            state.gameState.user.city = 'London';
            state.gameState.user.money = 80;
            openHorseRacingModal();

            const overlay = document.getElementById('modal-overlay');
            const content = document.getElementById('modal-content');
            expect(overlay.classList.contains('hidden')).toBe(false);
            expect(content.innerHTML).not.toContain('onclick=');
            expect(content.textContent).toContain('£25');
            expect(content.textContent).toContain('£100,000');
            expect(content.textContent).not.toContain('$25');

            // 2. Low bankroll presets ($80 / £80): £100 and £500 disabled, zero duplicate £80 buttons
            const presetButtons = Array.from(content.querySelectorAll('[data-action="setHorseRaceBet"]'));
            expect(presetButtons).toHaveLength(4);
            expect(presetButtons[0].disabled).toBe(false);
            expect(presetButtons[1].disabled).toBe(true);
            expect(presetButtons[2].disabled).toBe(true);
            expect(presetButtons[3].disabled).toBe(false);
            expect(presetButtons.filter(b => b.textContent.trim() === '£80')).toHaveLength(0);

            // 3. Standard USD bankroll interaction checks
            UI.closeAllModals();
            state.gameState.user.city = 'New York';
            state.gameState.user.money = 50000;
            openHorseRacingModal();

            const refreshedContent = document.getElementById('modal-content');
            expect(refreshedContent.querySelectorAll('[data-action="selectRaceHorse"]').length).toBe(5);
            expect(refreshedContent.querySelector('[data-action="closeAllModals"]')).not.toBeNull();

            selectRaceHorse(3);
            setHorseRaceBet(500);
            const betInput = document.getElementById('horse-race-bet-amt');
            expect(betInput.value).toBe('500');
            expect(document.getElementById('horse-race-payout-preview').textContent).not.toBe('$0');

            setHorseRaceBet('max');
            expect(betInput.value).toBe('50000');

            refreshHorseRaceLineup();
            expect(document.getElementById('modal-content').querySelectorAll('[data-action="selectRaceHorse"]').length).toBe(5);
        });

        test('confirmHorseRaceBet plays raceStart, debounces clicks, updates live ranks, holds photo finish, matches podium 100%, and exits cleanly', () => {
            openHorseRacingModal();
            const initialMoney = state.gameState.user.money;
            setHorseRaceBet(1000);

            // Capture rendered horse names by lane
            const horseNamesByLane = {};
            document.querySelectorAll('[data-action="selectRaceHorse"]').forEach(btn => {
                const lane = Number(btn.dataset.args);
                const nameSpan = btn.querySelector('span.truncate');
                horseNamesByLane[lane] = nameSpan.textContent.trim();
            });

            // Force deterministic favorite winner on lane 1
            const lineupSpy = jest.spyOn(GameLogic, 'pickHorseRaceWinner').mockImplementation(horses => horses[0]);
            const soundSpy = jest.spyOn(SoundManager, 'play');

            // Rapid double-call
            confirmHorseRaceBet();
            confirmHorseRaceBet();

            expect(soundSpy).toHaveBeenCalledWith('raceStart');
            expect(document.getElementById('modal-title').innerText).toBe('Race in Progress...');
            expect(document.getElementById('horse-race-track')).not.toBeNull();
            expect(document.getElementById('horse-race-commentary')).not.toBeNull();
            expect(state.gameState.user.money).toBe(initialMoney);
            expect(lineupSpy).toHaveBeenCalledTimes(1);

            // Mid-race check (~1700ms into 5s sprint): live ranks updated from 'Gate' to ordinals
            jest.advanceTimersByTime(1700);
            expect(document.getElementById('modal-title').innerText).toBe('Race in Progress...');
            expect(state.gameState.user.money).toBe(initialMoney);
            const midRanks = [1, 2, 3, 4, 5].map(l => document.getElementById(`horse-rank-${l}`).textContent.trim());
            expect(midRanks).toEqual(expect.arrayContaining(['1st', '2nd', '3rd', '4th', '5th']));

            // Advance to end of 59 * 85ms = 5015ms (total 5050ms -> Photo-Finish Hold phase)
            jest.advanceTimersByTime(3350);
            expect(document.getElementById('modal-title').innerText).toBe('Race in Progress...');
            expect(document.getElementById('horse-lane-box-1').classList.contains('horse-lane-winner')).toBe(true);
            expect(document.getElementById('horse-rank-1').textContent).toContain('1ST');
            // Bankroll must still wait until Photo-Finish Hold completes
            expect(state.gameState.user.money).toBe(initialMoney);

            // Record exact animated top-3 order on final frame
            const animatedTop3 = [1, 2, 3, 4, 5]
                .map(lane => ({
                    lane,
                    name: horseNamesByLane[lane],
                    width: parseFloat(document.getElementById(`horse-bar-${lane}`).style.width)
                }))
                .sort((a, b) => b.width - a.width)
                .slice(0, 3)
                .map(x => x.name);

            // Advance past 750ms Photo-Finish Hold -> Race Results
            jest.advanceTimersByTime(800);

            expect(document.getElementById('modal-title').innerText).toBe('Race Results');
            const content = document.getElementById('modal-content');
            expect(content.innerHTML).toContain('Official Podium');

            // Verify Official Podium Top-3 matches animated Top-3 100% identically
            const podiumRows = Array.from(content.querySelectorAll('div.flex.items-center.justify-between.px-2\\.5'));
            const podiumNames = podiumRows.map(row => row.querySelector('span.truncate').textContent.trim());
            expect(podiumNames).toEqual(animatedTop3);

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
            jest.advanceTimersByTime(6000);

            expect(isAchievementUnlocked('dark_horse_whisperer')).toBe(true);
            expect(soundSpy).toHaveBeenCalledWith('jackpot');
            expect(document.getElementById('modal-content').innerHTML).toContain('LONGSHOT UPSET');
        });

        test('styles.css defines horseGallop animation, checkered finish tape, and Light Mode overrides', () => {
            const cssPath = path.resolve(process.cwd(), 'public/styles.css');
            const cssContent = fs.readFileSync(cssPath, 'utf8');
            expect(cssContent).toContain('@keyframes horseGallop');
            expect(cssContent).toContain('.horse-finish-line');
            expect(cssContent).toContain('body.light-mode #horse-race-bet-amt');
            expect(cssContent).toContain('body.light-mode .bg-amber-950\\/70');
            expect(cssContent).toContain('body.light-mode .horse-longshot-odds');
            expect(cssContent).toContain(':not(.bg-rose-600)');
        });
    });
});
