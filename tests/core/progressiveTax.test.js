import { jest } from '@jest/globals';
import { GameLogic } from '../../public/src/core/gameLogic.js';
import { COUNTRIES_DATA } from '../../public/src/ui/utils.js';
import { state } from '../../public/src/core/state.js';
import { ageUp } from '../../public/src/features/player/mainScreen.js';

describe('Progressive Tax Engine (taxEngineLogic.js)', () => {
    beforeEach(() => {
        document.body.innerHTML = `
            <div id="game-container"></div>
            <div id="avatar-container"></div>
            <div id="header-user-info"><span id="header-name">Tax Test</span><span id="header-age">28</span></div>
            <div id="header-bank">$50,000</div>
            <div id="ui-health">100%</div>
            <div id="modal-overlay" class="hidden"><div id="modal-title"></div><div id="modal-content"></div><div id="modal-actions"></div></div>
        `;
    });

    test('COUNTRY_TAX_MULTIPLIERS maps every country in COUNTRIES_DATA', () => {
        COUNTRIES_DATA.forEach(c => {
            expect(typeof GameLogic.COUNTRY_TAX_MULTIPLIERS[c.name]).toBe('number');
            expect(GameLogic.COUNTRY_TAX_MULTIPLIERS[c.name]).toBeGreaterThan(0);
        });
    });

    test('calculateProgressiveIncomeTax computes marginal brackets accurately in US baseline', () => {
        expect(GameLogic.calculateProgressiveIncomeTax(15000, 'United States').taxAmount).toBe(0);

        // $50,000: $0 on first 15k + 12% on $35k = $4,200
        const mid = GameLogic.calculateProgressiveIncomeTax(50000, 'United States');
        expect(mid.taxAmount).toBe(4200);
        expect(mid.effectiveRate).toBe(8.4);

        // $120,000: $4,200 + 22% on $70k ($15,400) = $19,600
        const high = GameLogic.calculateProgressiveIncomeTax(120000, 'United States');
        expect(high.taxAmount).toBe(19600);
    });

    test('country multipliers and legislative policyTaxModifier scale income, property, and capital gains taxes', () => {
        const usTax = GameLogic.calculateProgressiveIncomeTax(120000, 'United States', 0).taxAmount;
        const uaeTax = GameLogic.calculateProgressiveIncomeTax(120000, 'United Arab Emirates', 0).taxAmount;
        const swedenTax = GameLogic.calculateProgressiveIncomeTax(120000, 'Sweden', 0).taxAmount;
        expect(uaeTax).toBeLessThan(usTax);
        expect(swedenTax).toBeGreaterThan(usTax);

        const taxCut = GameLogic.calculateProgressiveIncomeTax(120000, 'United States', -0.15).taxAmount;
        const surtax = GameLogic.calculateProgressiveIncomeTax(120000, 'United States', 0.15).taxAmount;
        expect(taxCut).toBeLessThan(usTax);
        expect(surtax).toBeGreaterThan(usTax);

        // Property tax: 1.1% on $500k in US = $5,500
        const propTax = GameLogic.calculateAnnualPropertyTax([{ category: 'property', value: 500000 }], 'United States', 0);
        expect(propTax).toBe(5500);

        // Capital gains: 15% on $20k gain in US = $3,000, $0 on loss
        expect(GameLogic.calculateCapitalGainsTax(20000, 'United States', 0)).toBe(3000);
        expect(GameLogic.calculateCapitalGainsTax(-5000, 'United States', 0)).toBe(0);
    });

    test('sellStock and completePropertySale withhold capital gains tax on positive profit only', () => {
        const user = {
            age: 30,
            health: 100,
            country: 'United States',
            money: 10000,
            assets: [
                {
                    id: 'prop_1',
                    category: 'property',
                    name: 'Flip Condo',
                    purchasePrice: 200000,
                    value: 250000,
                    activeOffer: { offerAmount: 260000, buyer: { name: 'Buyer' } }
                }
            ],
            investments: {
                savings: 0,
                stockMarket: [{ symbol: 'AETH', name: 'Aether Tech', price: 200, dividendYield: 0 }],
                stocks: { AETH: { shares: 10, totalCost: 1000 } }, // $1k cost basis -> $2k proceeds -> $1k profit -> $150 tax
                blogPosts: []
            }
        };

        const stockRes = GameLogic.sellStock(user, 'AETH', 10);
        expect(stockRes.success).toBe(true);
        expect(stockRes.capitalGainsTax).toBe(150);
        expect(user.money).toBe(10000 + 2000 - 150);

        const propRes = GameLogic.completePropertySale(user, 'prop_1');
        expect(propRes.success).toBe(true);
        // Profit = $260k - $200k = $60k -> 15% = $9,000
        expect(propRes.capitalGainsTax).toBe(9000);
        expect(propRes.netProceeds).toBe(251000);
    });

    test('mafia syndicate income and minors under 18 pay $0 legal income tax', () => {
        const mafiaUser = {
            age: 30, health: 100, country: 'United States',
            careerTrack: 'mafia_syndicate', jobTitle: 'Underboss', jobSalary: 250000,
            assets: []
        };
        expect(GameLogic.calculateAnnualTaxBreakdown(mafiaUser).incomeTax).toBe(0);

        const teenWorker = {
            age: 16, health: 100, country: 'United States',
            jobTitle: 'Cashier', jobSalary: 30000,
            assets: []
        };
        expect(GameLogic.calculateAnnualTaxBreakdown(teenWorker).totalAnnualTax).toBe(0);
    });

    test('ageUp deducts annual income and property taxes and sets lastAnnualTaxPaid', async () => {
        state.gameState = {
            user: {
                username: 'Tax Payer',
                age: 30,
                country: 'United States',
                city: 'Chicago',
                money: 50000,
                health: 100,
                happiness: 90,
                smarts: 80,
                looks: 75,
                jobTitle: 'Engineer',
                careerTrack: 'tech',
                careerLevel: 0,
                jobSalary: 120000,
                jobPerformance: 60,
                hasSeenJobSalary: true,
                assets: [{ id: 1, category: 'property', name: 'Loft', value: 200000, condition: 100, maxCondition: 100 }],
                relationships: [],
                purchases: []
            },
            lifeLog: [{ age: 30, events: [] }],
            snapshots: []
        };

        await ageUp();
        const u = state.gameState.user;
        expect(u.lastAnnualTaxPaid).toBeGreaterThan(15000);
        expect(state.gameState.lifeLog[0].events.some(e => e.msg.includes('in taxes'))).toBe(true);
    });
});
