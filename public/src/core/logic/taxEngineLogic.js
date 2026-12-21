import { savingsRate } from '../clubBenefits.js';
import { socialSummary } from './socialMediaLogic.js';
import { isAlive } from './playerStatsLogic.js';
import { calculateTotalRentalIncome } from './landlordTenantLogic.js';

/**
 * Progressive Tax Engine
 *
 * Computes country-scaled marginal income taxes, annual property taxes,
 * and realized capital gains taxes. Supports active legislative tax modifiers
 * passed via `user.politicalCareer.activePolicies.taxModifier`.
 */

export const COUNTRY_TAX_MULTIPLIERS = {
    'United Arab Emirates': 0.25,
    'Brunei': 0.35,
    'Singapore': 0.65,
    'Egypt': 0.85,
    'Mexico': 0.90,
    'China': 0.95,
    'India': 0.95,
    'United States': 1.00,
    'Brazil': 1.00,
    'South Africa': 1.00,
    'Argentina': 1.00,
    'South Korea': 1.05,
    'Australia': 1.05,
    'Canada': 1.10,
    'United Kingdom': 1.12,
    'Japan': 1.15,
    'Spain': 1.15,
    'Italy': 1.18,
    'Germany': 1.20,
    'France': 1.22,
    'Sweden': 1.25
};

export const INCOME_TAX_BRACKETS = [
    { min: 0, max: 15000, rate: 0.00 },
    { min: 15000, max: 50000, rate: 0.12 },
    { min: 50000, max: 120000, rate: 0.22 },
    { min: 120000, max: 250000, rate: 0.28 },
    { min: 250000, max: 500000, rate: 0.33 },
    { min: 500000, max: Infinity, rate: 0.37 }
];

export const BASE_PROPERTY_TAX_RATE = 0.011;
export const BASE_CAPITAL_GAINS_RATE = 0.15;

export function getCountryTaxMultiplier(country = 'United States') {
    if (!country || typeof country !== 'string') return 1.0;
    return COUNTRY_TAX_MULTIPLIERS[country] ?? 1.0;
}

export function getEffectiveTaxMultiplier(countryOrUser, policyTaxModifier = 0) {
    let country = 'United States';
    let policyMod = policyTaxModifier;

    if (countryOrUser && typeof countryOrUser === 'object') {
        country = countryOrUser.country || 'United States';
        if (policyMod === 0 || policyMod === undefined) {
            policyMod = Number(countryOrUser.politicalCareer?.activePolicies?.taxModifier) || 0;
        }
    } else if (typeof countryOrUser === 'string') {
        country = countryOrUser;
    }

    const baseMult = getCountryTaxMultiplier(country);
    const policyFactor = Math.max(0.5, 1 + (Number(policyMod) || 0));
    return baseMult * policyFactor;
}

export function calculateProgressiveIncomeTax(taxableAnnualIncome, country = 'United States', policyTaxModifier = 0) {
    const income = Math.max(0, Number(taxableAnnualIncome) || 0);
    if (income <= 0) {
        return { taxAmount: 0, effectiveRate: 0, topBracket: 0 };
    }

    const mult = getEffectiveTaxMultiplier(country, policyTaxModifier);
    let taxAmount = 0;
    let topBracket = 0;

    for (const bracket of INCOME_TAX_BRACKETS) {
        if (income <= bracket.min) break;
        const taxableInBracket = Math.min(income, bracket.max) - bracket.min;
        if (taxableInBracket > 0) {
            const scaledRate = Math.min(0.55, bracket.rate * mult);
            taxAmount += taxableInBracket * scaledRate;
            if (scaledRate > 0) {
                topBracket = Math.round(scaledRate * 1000) / 10;
            }
        }
    }

    const roundedTax = Math.round(taxAmount);
    const effectiveRate = income > 0 ? Math.round((roundedTax / income) * 1000) / 10 : 0;
    return {
        taxAmount: roundedTax,
        effectiveRate,
        topBracket
    };
}

export function calculateAnnualPropertyTax(assets, country = 'United States', policyTaxModifier = 0) {
    if (!Array.isArray(assets) || assets.length === 0) return 0;
    const mult = getEffectiveTaxMultiplier(country, policyTaxModifier);
    const rate = Math.min(0.03, BASE_PROPERTY_TAX_RATE * mult);
    const totalPropertyValue = assets.reduce((sum, asset) => {
        if (asset && asset.category === 'property' && Number(asset.value) > 0) {
            return sum + Number(asset.value);
        }
        return sum;
    }, 0);
    return Math.round(totalPropertyValue * rate);
}

export function calculateCapitalGainsTax(profitAmount, country = 'United States', policyTaxModifier = 0) {
    const profit = Number(profitAmount) || 0;
    if (profit <= 0) return 0;
    const mult = getEffectiveTaxMultiplier(country, policyTaxModifier);
    const rate = Math.min(0.35, BASE_CAPITAL_GAINS_RATE * mult);
    return Math.round(profit * rate);
}

export function calculateAnnualTaxBreakdown(user, options = {}) {
    if (!user || !isAlive(user) || (user.age || 0) < 18) {
        return {
            taxableIncome: 0,
            incomeTax: 0,
            propertyTax: 0,
            totalAnnualTax: 0,
            monthlyTax: 0,
            effectiveRate: 0,
            topBracket: 0,
            countryMultiplier: getEffectiveTaxMultiplier(user)
        };
    }

    const country = user.country || 'United States';
    const policyMod = Number(user.politicalCareer?.activePolicies?.taxModifier) || 0;
    const creatorIncome = socialSummary(user).earnings;
    // In prison the regular income and property cycle pauses, but past posts already paid out.
    if (user.inPrison) return annualTotals(creatorIncome, 0, country, policyMod);
    const assets = Array.isArray(user.assets) ? user.assets : [];

    // Unreported Mafia syndicate earnings are excluded from legal income tax
    let jobAnnual = (user.jobTitle && user.jobSalary > 0 && user.careerTrack !== 'mafia_syndicate')
        ? Math.round(user.jobSalary)
        : 0;
    if (typeof options?.jobAnnualOverride === 'number' && options.jobAnnualOverride >= 0) {
        jobAnnual = Math.round(options.jobAnnualOverride);
    }
    let ceoAnnual = (user.hasBusiness && user.ceoSalary > 0)
        ? Math.round(user.ceoSalary) * 12
        : 0;
    if (typeof options?.ceoAnnualOverride === 'number' && Number.isFinite(options.ceoAnnualOverride) && options.ceoAnnualOverride >= 0) {
        ceoAnnual = Math.round(options.ceoAnnualOverride);
    }
    const pensionAnnual = (user.isRetired && user.retirementPension > 0)
        ? Math.round(user.retirementPension)
        : 0;
    const pol = user.politicalCareer;
    const formerHeadStipend = (pol?.retiredHeadOfState && pol?.headOfStatePensionGranted && !user.isRetired && user.careerTrack !== 'politician')
        ? 200000
        : 0;
    let rentalAnnual = calculateTotalRentalIncome(assets, user) * 12;
    if (typeof options?.rentalAnnualOverride === 'number' && Number.isFinite(options.rentalAnnualOverride) && options.rentalAnnualOverride >= 0) {
        rentalAnnual = Math.round(options.rentalAnnualOverride);
    }

    let dividendsAnnual = 0;
    if (user.investments && Array.isArray(user.investments.stockMarket) && user.investments.stocks) {
        user.investments.stockMarket.forEach(stock => {
            const holding = user.investments.stocks[stock.symbol];
            if (holding && holding.shares > 0 && stock.dividendYield > 0) {
                const div = Math.floor(holding.shares * stock.price * stock.dividendYield);
                if (div > 0) dividendsAnnual += div;
            }
        });
    }

    const savingsBalance = (user.investments && typeof user.investments.savings === 'number' && user.investments.savings > 0)
        ? user.investments.savings
        : 0;
    const savingsInterestAnnual = savingsBalance > 0 ? Math.floor(savingsBalance * savingsRate(user)) : 0;

    const taxableIncome = creatorIncome + jobAnnual + ceoAnnual + pensionAnnual + formerHeadStipend + rentalAnnual + dividendsAnnual + savingsInterestAnnual;
    const propertyTax = calculateAnnualPropertyTax(assets, country, policyMod);
    return annualTotals(taxableIncome, propertyTax, country, policyMod);
}

function annualTotals(taxableIncome, propertyTax, country, policyMod) {
    const incomeTaxResult = calculateProgressiveIncomeTax(taxableIncome, country, policyMod);
    const totalAnnualTax = incomeTaxResult.taxAmount + propertyTax;

    return {
        taxableIncome,
        incomeTax: incomeTaxResult.taxAmount,
        propertyTax,
        totalAnnualTax,
        monthlyTax: Math.round(totalAnnualTax / 12),
        effectiveRate: incomeTaxResult.effectiveRate,
        topBracket: incomeTaxResult.topBracket,
        countryMultiplier: getEffectiveTaxMultiplier(country, policyMod)
    };
}
