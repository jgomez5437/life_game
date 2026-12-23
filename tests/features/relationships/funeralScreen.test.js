import { jest } from '@jest/globals';

jest.unstable_mockModule('../../../public/src/features/player/mainScreen.js', () => ({
    renderLifeDashboard: jest.fn(),
    addLog: jest.fn()
}));

jest.unstable_mockModule('../../../public/src/core/main.js', () => ({
    saveGame: jest.fn()
}));

jest.unstable_mockModule('../../../public/src/ui/avatarRenderer.js', () => ({
    renderAvatar: jest.fn(() => '<svg></svg>')
}));

const { state } = await import('../../../public/src/core/state.js');
const { UI } = await import('../../../public/src/ui/ui.js');
const { processNextFuneral, confirmFuneralPlan, skipFuneral } = await import('../../../public/src/features/relationships/funeralScreen.js');

describe('Funeral Screen Minor vs Adult Logic', () => {
    beforeEach(() => {
        document.body.innerHTML = '<div id="game-container"></div>';
        jest.restoreAllMocks();
    });

    test('Family member death for minor (< 18) shows Attend Funeral and Not Attend Funeral options', () => {
        const spyRender = jest.spyOn(UI, 'renderScreen').mockImplementation(() => {});

        state.gameState = {
            user: {
                username: 'Young Alex',
                age: 14,
                money: 100,
                relationships: [],
                deceasedFamily: []
            },
            pendingFunerals: [
                {
                    id: 'father_1',
                    name: 'John Smith',
                    type: 'Father',
                    category: 'family',
                    age: 45,
                    deathCause: 'Illness'
                }
            ]
        };

        processNextFuneral();

        expect(spyRender).toHaveBeenCalledTimes(1);
        const renderedHtml = spyRender.mock.calls[0][0];

        expect(renderedHtml).toContain('Attend Funeral');
        expect(renderedHtml).toContain('Not Attend Funeral');
        expect(renderedHtml).not.toContain('Plan Their Funeral');
        expect(renderedHtml).not.toContain('Donate Body to Science');
    });

    test('Family member death for adult (>= 18) shows Plan Their Funeral options', () => {
        const spyRender = jest.spyOn(UI, 'renderScreen').mockImplementation(() => {});

        state.gameState = {
            user: {
                username: 'Adult Alex',
                age: 25,
                money: 10000,
                relationships: [],
                deceasedFamily: []
            },
            pendingFunerals: [
                {
                    id: 'father_1',
                    name: 'John Smith',
                    type: 'Father',
                    category: 'family',
                    age: 55,
                    deathCause: 'Old Age'
                }
            ]
        };

        processNextFuneral();

        expect(spyRender).toHaveBeenCalledTimes(1);
        const renderedHtml = spyRender.mock.calls[0][0];

        expect(renderedHtml).toContain('Plan Their Funeral');
        expect(renderedHtml).toContain('Donate Body to Science');
        expect(renderedHtml).toContain('Look the Other Way');
        expect(renderedHtml).toContain('fa-monument');
        expect(renderedHtml).not.toContain('fa-tombstone');
    });

    test('Funeral screen renders fa-monument and card buttons with readable classes', () => {
        const spyRender = jest.spyOn(UI, 'renderScreen').mockImplementation(() => {});

        state.gameState = {
            user: {
                username: 'Alex',
                age: 16,
                money: 500,
                relationships: [],
                deceasedFamily: []
            },
            pendingFunerals: [
                {
                    id: 'mother_1',
                    name: 'Ashley Campbell',
                    type: 'Mother',
                    category: 'family',
                    age: 54,
                    deathCause: 'a sudden heart attack',
                    inheritanceAmt: 119000
                }
            ]
        };

        processNextFuneral();

        expect(spyRender).toHaveBeenCalledTimes(1);
        const renderedHtml = spyRender.mock.calls[0][0];

        expect(renderedHtml).toContain('fa-monument');
        expect(renderedHtml).not.toContain('fa-tombstone');
        expect(renderedHtml).toContain('Tragedy Strikes');
        expect(renderedHtml).toContain('Inheritance');
        expect(renderedHtml).toContain('$119,000');
        expect(renderedHtml).toContain('Attend Funeral');
        expect(renderedHtml).toContain('Not Attend Funeral');
    });

    test('funeral expenses, inheritance and capped grief reconcile across the queue', () => {
        const summary = { cashDelta: 200, netWorthDelta: 400, statDeltas: { happiness: 2 } };
        state.gameState = {
            user: { age: 31, money: 6000, happiness: 28, assets: [] },
            lifeLog: [{ age: 31, events: [], summary }],
            pendingFunerals: [
                { name: 'Alex', type: 'Father', category: 'family', inheritanceAmt: 12000 },
                { name: 'Sam', type: 'Friend', category: 'friend' }
            ]
        };
        jest.spyOn(UI, 'renderScreen').mockImplementation(() => {});
        confirmFuneralPlan(0);
        expect(summary).toMatchObject({ cashDelta: 7200, netWorthDelta: 7400, statDeltas: { happiness: -13 } });
        skipFuneral();
        skipFuneral();
        expect(state.gameState.user.money).toBe(13000);
        expect(summary.statDeltas.happiness).toBe(-26);
    });
});
