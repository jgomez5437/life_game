import { jest } from '@jest/globals';
import { GameLogic } from '../../../public/src/core/gameLogic.js';
import { renderActionPanel } from '../../../public/src/features/player/desktopPanels.js';
import { renderMobileNextStepsBar } from '../../../public/src/features/player/lifeLogRenderer.js';
import { state } from '../../../public/src/core/state.js';
import { CAREER_TRACKS, SPECIAL_CAREER_TRACKS, PART_TIME_JOBS } from '../../../public/src/core/constants.js';
import { UI } from '../../../public/src/ui/ui.js';
import { careerIcon } from '../../../public/src/ui/careerIcons.js';
import { renderActivities } from '../../../public/src/features/career/occupationScreen.js';
import { renderJobMarket } from '../../../public/src/features/career/partTimeJobsScreen.js';
import { renderCareerManager } from '../../../public/src/features/career/jobCareerManagerScreen.js';
import { applyForCareerTrack, answerInterview, applyForJob, setCareerMarketFilter, openLockedCareerModal } from '../../../public/src/features/career/careerJobsScreen.js';

const keys = tracks => tracks.map(track => track.key || track.title).sort();
const shown = (id = 'game-container') => [...document.querySelectorAll(`#${id} [data-career-icon]`)]
    .map(svg => svg.dataset.careerIcon).sort();

beforeEach(() => {
    document.body.innerHTML = `<div id="game-container"></div>
        <div id="modal-overlay" class="hidden"><div id="modal-title"></div>
        <div id="modal-content"></div><div id="modal-actions"></div></div>`;
    UI.closeAllModals();
    state.gameState = {
        user: { username: 'Chris', age: 24, city: 'New York', country: 'United States',
            health: 100, happiness: 70, money: 5000, jobPerformance: 60, relationships: [], assets: [] },
        lifeLog: []
    };
});

test('every career and part-time job has distinct, valid 48px artwork', () => {
    const ids = keys([...CAREER_TRACKS, ...SPECIAL_CAREER_TRACKS, ...PART_TIME_JOBS]);
    const art = new Set();
    for (const id of ids) {
        const svg = new DOMParser().parseFromString(careerIcon(id), 'image/svg+xml').documentElement;
        expect(svg.localName).toBe('svg');
        expect(svg.getAttribute('width')).toBe('48');
        expect(svg.getAttribute('data-career-icon')).toBe(id);
        expect(svg.innerHTML).not.toMatch(/NaN|undefined/);
        art.add(svg.innerHTML);
    }
    expect(art.size).toBe(ids.length);
    expect(careerIcon('<script>')).not.toContain('<script>');
    expect(careerIcon('constructor')).not.toContain('svg');
});

test('the career market, locked requirements, part-time list and special cards use the catalog art', () => {
    setCareerMarketFilter('all');
    expect(shown()).toEqual(keys(CAREER_TRACKS));
    openLockedCareerModal('medicine');
    expect(shown('modal-content')).toEqual(['medicine']);
    UI.closeAllModals();
    setCareerMarketFilter('eligible');
    renderJobMarket();
    expect(shown()).toEqual(keys(PART_TIME_JOBS));
    renderActivities();
    expect(shown()).toEqual(keys(SPECIAL_CAREER_TRACKS));
});

test('the interview and current job screens retain the appropriate icon', () => {
    applyForJob('Barista', 25000);
    expect(shown('modal-content')).toEqual(['Barista']);
    UI.closeAllModals();
    for (const [track, title] of [[null, 'Barista'], ['fire_service', 'Firefighter']]) {
        Object.assign(state.gameState.user, { careerTrack: track, jobTitle: title, jobSalary: 45000, careerLevel: 0 });
        renderActivities();
        expect(shown()).toContain(track || title);
        renderCareerManager();
        expect(shown()).toEqual([track || title]);
    }
});

test.each([16, 24])('desktop and mobile recommendations match the application artwork at age %i', age => {
    const user = state.gameState.user;
    user.age = age;
    for (const html of [renderActionPanel(user), renderMobileNextStepsBar(user)]) {
        const panel = document.createElement('div');
        panel.innerHTML = html;
        const buttons = panel.querySelectorAll('[data-action="applyForCareerTrack"], [data-action="applyForJob"]');
        expect(buttons.length).toBeGreaterThan(0);
        for (const button of buttons) {
            const card = button.closest('.desktop-rec-card') || button;
            const id = card.querySelector('svg').dataset.careerIcon;
            expect(button.dataset.args).toContain(id);
        }
    }
});

test('direct applications use the same age and background checks as the market', () => {
    const user = state.gameState.user;
    user.age = 14;
    applyForJob('Babysitter');
    expect(shown('modal-content')).toEqual([]);
    UI.closeAllModals();
    user.age = 24;
    user.criminalRecord = [{severity: 'felony', verdict: 'guilty'}];
    applyForCareerTrack('law_enforcement');
    expect(document.getElementById('modal-content').textContent).toContain('Background Check Failed');
    expect(shown('modal-content')).toEqual([]);
});

test('a part-time hire uses the current local salary even from a stale listing', () => {
    const job = PART_TIME_JOBS.find(j => j.title === 'Barista');
    const roll = jest.spyOn(Math, 'random').mockReturnValue(0);
    try {
        applyForJob(job.title, 1);
        answerInterview(1);
        const user = state.gameState.user;
        expect(user.jobSalary).toBe(Math.round(job.salary * GameLogic.getCityCostMultiplier(user.city)));
        expect(shown()).toContain(job.title);
        renderJobMarket();
        expect(document.querySelector('[data-action="renderCareerManager"] svg').dataset.careerIcon).toBe(job.title);
    } finally {
        roll.mockRestore();
    }
});
