import { jest } from '@jest/globals';
import { state } from '../../../public/src/core/state.js';
import { SPECIAL_CAREER_TRACKS } from '../../../public/src/core/main.js';
import { joinSpecialCareer, confirmJoinSpecialCareer } from '../../../public/src/features/career/careerJobsScreen.js';
import { attemptMafiaCrime, renderCareerManager } from '../../../public/src/features/career/jobCareerManagerScreen.js';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { ageUp } from '../../../public/src/features/player/mainScreen.js';
import { UI } from '../../../public/src/ui/ui.js';

describe('Special Careers & Mafia Syndicate System', () => {

    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="avatar-container"></div>
            <div id="header-user-info">
                <span id="header-name">Player</span>
                <span id="header-age">25</span>
            </div>
            <div id="header-bank"></div>
            <div id="ui-health">100%</div>
            <div id="modal-overlay" class="hidden">
                <div id="modal-title"></div>
                <div id="modal-content"></div>
                <div id="modal-actions"></div>
            </div>
        `;

        state.gameState = {
            user: {
                username: "Tony Soprano",
                age: 25,
                city: "New York",
                money: 10000,
                health: 100,
                happiness: 80,
                smarts: 70,
                looks: 75,
                careerTrack: null,
                careerLevel: 0,
                yearsInRole: 0,
                jobTitle: null,
                jobSalary: 0,
                jobPerformance: 50,
                lifetimeCrimesCommitted: 0,
                mafiaCrimesThisYear: 0,
                lifeStatus: "Alive",
                lifeLog: [],
                purchases: ['mafia_syndicate']
            }
        };
    });

    test('manager shows quota, all five risks and the confirmed exit last', () => {
        Object.assign(state.gameState.user, { careerTrack: 'mafia_syndicate', jobTitle: 'Associate', mafiaCrimesThisYear: 3 });
        renderCareerManager();
        const view = document.getElementById('game-container');
        expect(view.textContent).toContain('Yearly Quota 3 / 3 · Met');
        const jobs = [...view.querySelectorAll('[data-action="attemptMafiaCrime"]')];
        expect(jobs.map(btn => btn.textContent.match(/(Low|Medium|High) Risk/)[1]))
            .toEqual(['Low', 'Medium', 'Medium', 'Low', 'High']);
        expect(view.querySelectorAll('button')[6].dataset.action).toBe('confirmQuitCareer');
    });

    test('the fifth successful job saves its log and disables jobs until next year', () => {
        Object.assign(state.gameState.user, { careerTrack: 'mafia_syndicate', jobTitle: 'Muscle', mafiaCrimesThisYear: 4 });
        const roll = jest.spyOn(Math, 'random').mockReturnValueOnce(0);
        try {
            attemptMafiaCrime('shakedown');
        } finally {
            roll.mockRestore();
        }
        const view = document.getElementById('game-container');
        expect(view.querySelectorAll('[data-action="attemptMafiaCrime"]:disabled')).toHaveLength(5);
        expect(view.querySelector('[data-action="confirmQuitCareer"]').disabled).toBe(false);
        const saved = JSON.parse(localStorage.getItem('life_game_save'));
        expect(saved.user.mafiaCrimesThisYear).toBe(5);
        expect(saved.lifeLog[0].events[0].msg).toContain('Extortion');
        state.gameState.user.mafiaCrimesThisYear = 0;
        renderCareerManager();
        expect(view.querySelectorAll('button:disabled')).toHaveLength(0);
    });

    describe('SPECIAL_CAREER_TRACKS Catalog', () => {
        test('includes La Cosa Nostra mafia_syndicate track with 5 distinct ranks', () => {
            const mafiaTrack = SPECIAL_CAREER_TRACKS.find(t => t.key === 'mafia_syndicate');
            expect(mafiaTrack).toBeDefined();
            expect(mafiaTrack.label).toBe('La Cosa Nostra');
            expect(mafiaTrack.levels.length).toBe(5);
            expect(mafiaTrack.levels[0].title).toBe('Muscle');
            expect(mafiaTrack.levels[1].title).toBe('Made Man');
            expect(mafiaTrack.levels[2].title).toBe('Street Boss');
            expect(mafiaTrack.levels[3].title).toBe('Underboss');
            expect(mafiaTrack.levels[4].title).toBe('The Don');
        });
    });

    describe('Joining Special Career & Prerequisites', () => {
        test('joinSpecialCareer blocks players who have not purchased mafia_syndicate pack', () => {
            state.gameState.user.purchases = [];
            state.gameState.user.lifetimeCrimesCommitted = 5;
            const modalSpy = jest.spyOn(UI, 'showModal');

            joinSpecialCareer('mafia_syndicate');

            expect(modalSpy).toHaveBeenCalledWith("Syndicate Expansion Required", expect.stringContaining("Mafia Syndicate Expansion Pack"));
            expect(state.gameState.user.careerTrack).toBeNull();
            modalSpy.mockRestore();
        });

        test('confirmJoinSpecialCareer blocks players who have not purchased mafia_syndicate pack', () => {
            state.gameState.user.purchases = [];
            const modalSpy = jest.spyOn(UI, 'showModal');

            confirmJoinSpecialCareer('mafia_syndicate');

            expect(modalSpy).toHaveBeenCalledWith("Syndicate Expansion Required", expect.stringContaining("Mafia Syndicate Expansion Pack"));
            expect(state.gameState.user.careerTrack).toBeNull();
            modalSpy.mockRestore();
        });

        test('joinSpecialCareer blocks players with under 3 lifetime crimes', () => {
            state.gameState.user.purchases = ['mafia_syndicate'];
            state.gameState.user.lifetimeCrimesCommitted = 2;
            const modalSpy = jest.spyOn(UI, 'showModal');

            joinSpecialCareer('mafia_syndicate');

            expect(modalSpy).toHaveBeenCalledWith("Not Reputable Enough", expect.stringContaining("3 crimes"));
            expect(state.gameState.user.careerTrack).toBeNull();
            modalSpy.mockRestore();
        });

        test('joinSpecialCareer shows custom modal prompt when requirements met (3+ crimes and owned pack)', () => {
            state.gameState.user.purchases = ['mafia_syndicate'];
            state.gameState.user.lifetimeCrimesCommitted = 3;
            const modalSpy = jest.spyOn(UI, 'showCustomModal');

            joinSpecialCareer('mafia_syndicate');

            expect(modalSpy).toHaveBeenCalledWith("Confirm Job: La Cosa Nostra", expect.stringContaining("Accept Position & Swear Oath"));
            modalSpy.mockRestore();
        });

        test('confirmJoinSpecialCareer initiates player as Muscle in La Cosa Nostra', () => {
            state.gameState.user.purchases = ['mafia_syndicate'];
            state.gameState.user.lifetimeCrimesCommitted = 3;
            confirmJoinSpecialCareer('mafia_syndicate');

            const user = state.gameState.user;
            expect(user.careerTrack).toBe('mafia_syndicate');
            expect(user.careerLevel).toBe(0);
            expect(user.jobTitle).toBe('Muscle');
            expect(user.jobSalary).toBeGreaterThan(0);
            expect(user.mafiaCrimesThisYear).toBe(0);
            expect(user.jobPerformance).toBe(100);
        });
    });

    describe('Mafia Crime Processing Engine (GameLogic.processMafiaCrime)', () => {
        test('shakedown success awards extortion cash payout and increments annual quota', () => {
            const spy = jest.spyOn(Math, 'random').mockReturnValue(0.01);
            const user = state.gameState.user;
            user.mafiaCrimesThisYear = 0;
            const initialMoney = user.money;

            const res = GameLogic.processMafiaCrime('shakedown');

            expect(res.success).toBe(true);
            expect(user.mafiaCrimesThisYear).toBe(1);
            expect(user.money).toBe(initialMoney + 5000);

            spy.mockRestore();
        });

        test('smuggle and hijack award higher cash payouts on success', () => {
            const spy = jest.spyOn(Math, 'random').mockReturnValue(0.01);
            const user = state.gameState.user;
            user.money = 0;

            GameLogic.processMafiaCrime('smuggle');
            expect(user.money).toBe(15000);

            GameLogic.processMafiaCrime('hijack');
            expect(user.money).toBe(15000 + 35000);

            spy.mockRestore();
        });

        test('failing a mafia crime triggers federal arrest with pending trial', () => {
            const spy = jest.spyOn(Math, 'random').mockReturnValue(0.99);
            const user = state.gameState.user;

            const res = GameLogic.processMafiaCrime('whack');

            expect(res.success).toBe(false);
            expect(res.arrested).toBe(true);
            expect(user.pendingTrial).toBeDefined();
            expect(user.pendingTrial.crime.category).toBe('violent');

            spy.mockRestore();
        });
    });

    describe('Mafia Annual Quota & Promotion Turn Engine', () => {
        // Keep unrelated random health events out of the quota and service checks.
        async function advanceQuotaYear() {
            const roll = jest.spyOn(Math, 'random').mockReturnValue(0.5);
            try {
                await ageUp();
            } finally {
                roll.mockRestore();
            }
        }

        test('ageUp inflicts beatings and dock salary if annual quota (<3) not met', async () => {
            state.gameState.user.lifetimeCrimesCommitted = 3;
            confirmJoinSpecialCareer('mafia_syndicate');
            const user = state.gameState.user;
            user.mafiaCrimesThisYear = 1; // Failed quota of 3
            user.health = 100;
            const salary = user.jobSalary;
            const initialMoney = user.money;

            await advanceQuotaYear();

            const activeUser = state.gameState.user;
            expect(activeUser.careerStreakYears).toBe(1);
            expect(activeUser.health).toBeLessThanOrEqual(75); // -25 penalty plus natural age decay
            expect(activeUser.health).toBeGreaterThanOrEqual(70);
            // Money should equal initialMoney minus living expenses, WITHOUT salary added
            const expectedLivingExpenses = GameLogic.addLivingExpenses(activeUser.age - 1, activeUser.isStudent, activeUser.city);
            expect(activeUser.money).toBe(initialMoney - expectedLivingExpenses);
            expect(activeUser.mafiaCrimesThisYear).toBe(0); // Quota reset for next year
        });

        test('ageUp pays salary and advances yearsInRole when annual quota (>=3) is met', async () => {
            state.gameState.user.lifetimeCrimesCommitted = 3;
            confirmJoinSpecialCareer('mafia_syndicate');
            const user = state.gameState.user;
            user.mafiaCrimesThisYear = 3; // Quota met
            user.health = 100;
            const initialMoney = user.money;
            const salary = user.jobSalary;

            await advanceQuotaYear();

            const activeUser = state.gameState.user;
            expect(activeUser.careerStreakYears).toBe(1);
            expect(activeUser.health).toBeGreaterThanOrEqual(95);
            const expectedLivingExpenses = GameLogic.addLivingExpenses(activeUser.age - 1, activeUser.isStudent, activeUser.city);
            expect(activeUser.money).toBe(initialMoney + salary - expectedLivingExpenses);
            expect(activeUser.yearsInRole).toBe(1);
            expect(activeUser.mafiaCrimesThisYear).toBe(0);
        });

        test('ageUp promotes Muscle to Made Man after meeting minYears and eligibility roll', async () => {
            const spy = jest.spyOn(Math, 'random').mockReturnValue(0.1);
            state.gameState.user.lifetimeCrimesCommitted = 3;
            confirmJoinSpecialCareer('mafia_syndicate');
            const user = state.gameState.user;
            user.yearsInRole = 2; // Level 0 (Muscle) minYears is 2
            user.mafiaCrimesThisYear = 3;

            await ageUp();

            const activeUser = state.gameState.user;
            expect(activeUser.careerLevel).toBe(1);
            expect(activeUser.jobTitle).toBe('Made Man');
            expect(activeUser.yearsInRole).toBe(0);

            spy.mockRestore();
        });
    });
});
