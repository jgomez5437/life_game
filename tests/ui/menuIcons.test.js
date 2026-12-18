import { state } from '../../public/src/core/state.js';
import { menuIcon } from '../../public/src/ui/menuIcons.js';
import { renderMoreDashboard } from '../../public/src/features/more/moreScreen.js';
import { renderActivities } from '../../public/src/features/career/occupationScreen.js';
import { renderAssets, setAssetFilter } from '../../public/src/features/assets/assetsScreen.js';

const icon = key => document.querySelector(`[data-menu-icon="${key}"]`);
const action = key => icon(key)?.closest('button')?.dataset.action;

beforeEach(() => {
    document.body.innerHTML = '<div id="game-container"></div>';
    state.gameState = {
        user: { username: 'Chris', age: 24, country: 'United States', city: 'New York',
            health: 100, happiness: 70, money: 5000, relationships: [], assets: [] },
        lifeLog: []
    };
});

test('menu illustrations are distinct decorative SVGs with safe keys', () => {
    const keys = 'heart diet gym clinic compass skills travel relocate play mask crime gem trophy store god time school degree university diploma clock career startup company poll microphone memoir retired star market invest lock home manager car repair report social'.split(' ');
    const drawings = keys.map(key => {
        const svg = new DOMParser().parseFromString(menuIcon(key), 'image/svg+xml').documentElement;
        expect(svg.localName).toBe('svg');
        expect(svg.getAttribute('aria-hidden')).toBe('true');
        expect(svg.getAttribute('data-menu-icon')).toBe(key);
        return svg.innerHTML;
    });
    expect(new Set(drawings).size).toBe(keys.length);
    expect(menuIcon('constructor')).toBe('');
    expect(menuIcon('<script>')).toBe('');
});

test('More retains illustrations when age locks remove actions', () => {
    renderMoreDashboard();
    expect(action('travel')).toBe('openTravelModal');
    expect(action('play')).toBe('renderCasinoHub');
    expect(icon('travel').getAttribute('width')).toBe('32');
    expect(document.querySelectorAll('[data-menu-icon]')).toHaveLength(17);
    expect(action('career')).toBe('openCareerCollection');
    expect(document.querySelector('[data-action="renderPrivateClub"]')).toBeNull();
    state.gameState.user.money = 1e12;
    renderMoreDashboard();
    expect(document.querySelector('[data-action="renderPrivateClub"] svg')).toBeTruthy();
    state.gameState.user.age = 8;
    renderMoreDashboard();
    expect(icon('play')).toBeTruthy();
    expect(action('play')).toBeUndefined();
});

test('Work switches from milestones to opportunities and company management', () => {
    state.gameState.user.age = 4;
    renderActivities();
    expect(icon('career').getAttribute('width')).toBe('22');
    expect(action('career')).toBeUndefined();
    state.gameState.user.age = 22;
    renderActivities();
    expect(action('career')).toBe('renderCareerMarket');
    expect(icon('career').getAttribute('width')).toBe('40');
    expect(action('startup')).toBe('renderBusinessSetup');
    Object.assign(state.gameState.user, { hasBusiness: true, companyName: 'Sample' });
    renderActivities();
    expect(icon('startup')).toBeNull();
    expect(action('company')).toBe('enterBusinessMode');
    renderAssets();
    expect(action('company')).toBe('enterBusinessMode');
});

test('Assets preserves the investment gate and category filters', () => {
    state.gameState.user.age = 13;
    renderAssets();
    expect(action('lock')).toBe('renderInvestmentsScreen');
    expect(icon('invest')).toBeNull();
    state.gameState.user.age = 14;
    setAssetFilter('vehicle');
    expect(action('invest')).toBe('renderInvestmentsScreen');
    expect(action('market')).toBe('renderShoppingHub');
    expect(icon('market').getAttribute('width')).toBe('36');
    expect(icon('car')).toBeTruthy();
    expect(icon('home')).toBeNull();
    setAssetFilter('all');
    expect(icon('home')).toBeTruthy();
    expect(icon('gem')).toBeTruthy();
});

test.each([['Australia', 16], ['United States', 13]])('Social Media follows the local age gate in %s', (country, age) => {
    Object.assign(state.gameState.user, { country, age: age - 1 });
    renderAssets();
    const button = () => document.querySelector('[data-action="renderSocialMedia"]');
    expect(button().querySelector('[data-menu-icon="lock"]')).toBeTruthy();
    expect(button().textContent).toContain(`Unlocks Age ${age}`);
    state.gameState.user.age = age;
    renderAssets();
    expect(action('social')).toBe('renderSocialMedia');
    expect(button().textContent).toContain('followers');
});
