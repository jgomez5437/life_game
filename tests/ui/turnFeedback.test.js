import { jest } from '@jest/globals';
import { state } from '../../public/src/core/state.js';
import { routeHandlers } from '../../public/src/core/actionRouter.js';
import { AvatarLogic } from '../../public/src/core/avatarLogic.js';
import { renderAvatar } from '../../public/src/ui/avatarRenderer.js';
import { renderDesktopPanels } from '../../public/src/features/player/desktopPanels.js';
import { renderStockSparkline } from '../../public/src/features/assets/investmentsScreen.js';
import { occupationLogType } from '../../public/src/features/player/ageUpLifeHandlers.js';
import { capturePreAgeSnapshot, attachYearSummary, includeYearOutcome, renderLifeLogEntriesHtml } from '../../public/src/features/player/lifeLogRenderer.js';
import { treatDiseaseAtDoctor } from '../../public/src/core/logic/diseasesLogic.js';
import { loadAndRenderGame } from '../../public/src/core/cloudSync.js';
import { migrateState } from '../../public/src/core/stateMigration.js';

afterEach(() => {
    state.gameState = null;
    document.body.innerHTML = '';
});

test.each([
    [3, 'too-young', 'ageUp', []],
    [16, 'job-Freelancer', 'applyForJob', ['Freelancer', 26000]]
])('Next Steps at age %i survives a refresh and routes once', (age, id, action, args) => {
    const user = { name: 'Test', city: 'New York', age, health: 90, happiness: 90, money: 0, relationships: [] };
    state.gameState = { user, lifeLog: [] };
    document.body.innerHTML = '<aside id="desktop-right-panel"></aside>';
    renderDesktopPanels(user);
    const button = document.querySelector(`[data-rec-id="${id}"] button`);
    button.focus();
    renderDesktopPanels(user);
    expect(document.activeElement).toBe(button);
    const handler = jest.fn();
    const original = Object.getOwnPropertyDescriptor(routeHandlers, action);
    try {
        Object.defineProperty(routeHandlers, action, { value: handler, configurable: true });
        button.click();
        expect(handler).toHaveBeenCalledTimes(1);
        expect(handler).toHaveBeenCalledWith(...args);
    } finally {
        Object.defineProperty(routeHandlers, action, original);
    }
    renderDesktopPanels({ ...user, age: age + 1 });
    expect(button.isConnected).toBe(false);
});

test('random traits respect age without erasing the adult appearance', () => {
    const appearance = { ...AvatarLogic.generateRandomAppearance('test', 'male'), glassesStyle: 'square', facialHairStyle: 'fullBeard' };
    const svg = (age, traits = {}) => renderAvatar({ age, appearance: { ...appearance, ...traits } })
        .replaceAll('fullBeard', 'none').replaceAll('square', 'none');
    expect(svg(3)).toBe(svg(3, { glassesStyle: 'none', facialHairStyle: 'none' }));
    expect(svg(13)).not.toBe(svg(13, { glassesStyle: 'none' }));
    expect(svg(17)).toBe(svg(17, { facialHairStyle: 'none' }));
    expect(svg(18)).not.toBe(svg(18, { facialHairStyle: 'none' }));
    for (let i = 0; i < 100; i++) {
        expect(AvatarLogic.generateRandomAppearance('sister' + i, 'female').hairColorBase).not.toBe('gray');
    }
});

test.each([
    [[50, 100, 85.2], -14.8, '#f43f5e'],
    [[150, 100, 109.3], 9.3, '#10b981'],
    [[150, 100, 100], 0, '#94a3b8']
])('market history %j uses the latest change for color', (history, delta, color) => {
    expect(renderStockSparkline(history, 56, 26, false, delta)).toContain(`stroke="${color}"`);
});

test('occupation milestones reflect the resulting status', () => {
    expect(['unemployed', 'retired', 'job'].map(occupationType => occupationLogType({ occupationType })))
        .toEqual(['bad', 'neutral', 'good']);
});

test('new lives start with a birth entry and old saves retain the fallback', () => {
    const user = { name: 'Test', age: 0, city: 'New York' };
    loadAndRenderGame(user);
    expect(state.gameState.lifeLog[0].events.map(e => e.msg)).toEqual(['Born in New York. Welcome to the world!']);
    expect(migrateState({ user }).lifeLog[0].events[0].msg).toBe('Game Loaded.');
});

test('year summary includes payout and capped flu recovery once each', () => {
    const user = { age: 9, money: 100, health: 100, happiness: 100, diseases: [
        { id: 'seasonal_flu', name: 'Flu', curable: true, cureChance: 1 }
    ] };
    const game = { user, lifeLog: [{ age: 9, events: [] }] };
    const start = capturePreAgeSnapshot(user);
    Object.assign(user, { health: 98, happiness: 99 });
    const summary = attachYearSummary(game, 9, start, user);
    const beforeChoice = capturePreAgeSnapshot(user);
    user.money += 250;
    includeYearOutcome(game, beforeChoice);
    const beforeVisit = capturePreAgeSnapshot(user);
    expect(treatDiseaseAtDoctor(user, 'seasonal_flu', 0).message).toContain('+2 Health, +1 Happiness');
    includeYearOutcome(game, beforeVisit);
    expect(summary.cashDelta).toBe(250);
    expect(summary.netWorthDelta).toBe(250);
    expect(summary.statDeltas).toMatchObject({ health: 0, happiness: 0 });
});

test('cash stays visible when asset changes make the net worth delta different', () => {
    const summary = { netWorthDelta: 300, cashDelta: -500 };
    const entries = [{ age: 20, events: [], summary }];
    const render = () => renderLifeLogEntriesHtml(entries, { age: 20, city: 'New York' });
    expect(render()).toContain('Net +$300');
    expect(render()).toContain('Cash -$500');
    summary.cashDelta = 300;
    expect(render()).not.toContain('Cash +$300');
});

test('a delayed dashboard from a previous life leaves the active search alone', async () => {
    const { renderLifeDashboard } = await import('../../public/src/features/player/mainScreen.js');
    const previous = { user: { name: 'Past', age: 30, health: 80 }, lifeLog: [] };
    state.gameState = { user: { name: 'Active', age: 19 }, lifeLog: [] };
    document.body.innerHTML = '<main id="game-container"><input id="life-log-search-input"></main>';
    const search = document.querySelector('input');
    search.focus();
    renderLifeDashboard(previous);
    expect(document.activeElement).toBe(search);
});
