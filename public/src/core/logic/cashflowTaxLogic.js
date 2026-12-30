import { balanceSheet } from './balanceSheet.js';
import { processLoanYear } from './loanPayments.js';
import { addStudentLoanPayment } from './educationLogic.js';
import { payroll, savingsLabel } from '../clubBenefits.js';
import { isWorkingCreator, socialSummary } from './socialMediaLogic.js';
import { addLivingExpenses } from './playerStatsLogic.js';
import { calculateTotalAutoLoanMonthlyOutflow } from './vehiclesJewelryLogic.js';
import { getDietPlan, calculateActiveHealthCosts, calculateChildMonthlyOutflow, isDependentChild } from './healthMortalityLogic.js';
import { calculateTotalRentalIncome, PROPERTY_MANAGER_FEE_RATE, isPropertyManagerHired, calculatePropertyMonthlyOutflow } from './landlordTenantLogic.js';
import { calculateSpousalIncomeContribution } from './npcGeneratorLogic.js';
import { formatUsdBillionsPlus } from '../numberFormat.js';
import {
    COUNTRY_TAX_MULTIPLIERS,
    INCOME_TAX_BRACKETS,
    BASE_PROPERTY_TAX_RATE,
    BASE_CAPITAL_GAINS_RATE,
    getCountryTaxMultiplier,
    getEffectiveTaxMultiplier,
    calculateProgressiveIncomeTax,
    calculateAnnualPropertyTax,
    calculateCapitalGainsTax,
    calculateAnnualTaxBreakdown,
    projectInvestmentIncome
} from './taxEngineLogic.js';

export {
    COUNTRY_TAX_MULTIPLIERS,
    INCOME_TAX_BRACKETS,
    BASE_PROPERTY_TAX_RATE,
    BASE_CAPITAL_GAINS_RATE,
    getCountryTaxMultiplier,
    getEffectiveTaxMultiplier,
    calculateProgressiveIncomeTax,
    calculateAnnualPropertyTax,
    calculateCapitalGainsTax,
    calculateAnnualTaxBreakdown
};

export function getMinRetireYears(userOrTrack) {
    const trackKey = typeof userOrTrack === 'string' ? userOrTrack : (userOrTrack?.careerTrack || '');
    if (trackKey === 'military') return 20;
    if (trackKey === 'law_enforcement') return 25;
    return 30;
}

// Loan qualifications continue to use the player's recurring income.
// Household cashflow additionally includes investment returns and spouse pay.
function recurringIncome(user) {
    if (user.inPrison) {
        const socialIncome = socialSummary(user).earnings;
        return { jobAnnual: 0, jobMonthly: 0, socialIncome, ceoMonthly: 0, pensionAnnual: 0,
            pensionMonthly: 0, formerHeadStipend: 0, rentalMonthly: 0, coreMonthlyIncome: Math.floor(socialIncome / 12) };
    }
    const jobAnnual = user.jobTitle && user.jobSalary > 0 ? Math.round(user.jobSalary) : 0;
    const jobMonthly = Math.floor(jobAnnual / 12);
    const socialIncome = socialSummary(user).earnings;
    const ceoMonthly = user.hasBusiness && user.ceoSalary > 0 ? Math.round(user.ceoSalary) : 0;
    const pensionAnnual = user.isRetired && user.retirementPension > 0 ? Math.round(user.retirementPension) : 0;
    const pensionMonthly = Math.floor(pensionAnnual / 12);
    const pol = user.politicalCareer;
    const formerHeadStipend = pol?.retiredHeadOfState && pol.headOfStatePensionGranted &&
        !user.isRetired && user.careerTrack !== 'politician' ? 200000 : 0;
    const rentalMonthly = calculateTotalRentalIncome(user.assets, user);
    const coreMonthlyIncome = jobMonthly + Math.floor(socialIncome / 12) + ceoMonthly + pensionMonthly +
        Math.floor(formerHeadStipend / 12) + rentalMonthly;
    return { jobAnnual, jobMonthly, socialIncome, ceoMonthly, pensionAnnual, pensionMonthly,
        formerHeadStipend, rentalMonthly, coreMonthlyIncome };
}

export function calculateLoanMonthlyIncome(user) {
    return user ? recurringIncome(user).coreMonthlyIncome : 0;
}

function householdIncome(user) {
    const recurring = recurringIncome(user);
    const investments = projectInvestmentIncome(user);
    const dividendsMonthly = Math.round(investments.dividendsAnnual / 12);
    const savingsInterestMonthly = Math.round(investments.savingsInterestAnnual / 12);
    const spousalInfo = user.inPrison ? { amount: 0 } : calculateSpousalIncomeContribution(user, { preview: true });
    const spousalAnnual = spousalInfo.amount;
    const spousalMonthly = Math.round(spousalAnnual / 12);
    const totalMonthlyIncome = recurring.coreMonthlyIncome + dividendsMonthly + savingsInterestMonthly + spousalMonthly;
    return { ...recurring, ...investments, dividendsMonthly, savingsInterestMonthly,
        spousalInfo, spousalAnnual, spousalMonthly, totalMonthlyIncome };
}

export function calculateUserMonthlyIncome(user) {
    return user ? householdIncome(user).totalMonthlyIncome : 0;
}

export function calculateUserMonthlyOutflow(user) {
    if (!user) return 0;
    let monthlyOutflow = 0;

    // 1. Living Expenses (annual / 12)
    const annualLiving = user.inPrison ? 0 : addLivingExpenses(user.age, user.isStudent, user.city);
    monthlyOutflow += Math.round(annualLiving / 12);

    // 2. Student Loans (monthly)
    monthlyOutflow += Math.round(addStudentLoanPayment(user.age, user.studentLoans, user.isStudent) / 12);

    // 3. Property Mortgages (monthly)
    monthlyOutflow += calculatePropertyMonthlyOutflow(user.assets);

    // 4. Auto Loans (monthly)
    monthlyOutflow += calculateTotalAutoLoanMonthlyOutflow(user.assets);

    if (user.inPrison) return monthlyOutflow + calculateAnnualTaxBreakdown(user).monthlyTax;

    // 5. Children ($500/mo per child under 21)
    monthlyOutflow += calculateChildMonthlyOutflow(user.relationships);

    // 6. Active Health & Diet (monthly)
    const annualHealth = calculateActiveHealthCosts(user);
    monthlyOutflow += Math.round(annualHealth / 12);

    // 7. Vehicle & Jewelry Insurance (monthly)
    if (Array.isArray(user.assets)) {
        user.assets.forEach(asset => {
            if (!asset || !asset.insured) return;
            const val = Number(asset.value) || 0;
            if (asset.category === 'vehicle') {
                const annualFee = Math.max(20, Math.floor(val * 0.008));
                monthlyOutflow += Math.round(annualFee / 12);
            } else if (asset.category === 'jewelry') {
                const annualFee = Math.max(10, Math.floor(val * 0.005));
                monthlyOutflow += Math.round(annualFee / 12);
            }
        });
    }

    // 8. Progressive Income & Property Taxes (monthly)
    const taxMonthly = (typeof user.monthlyTaxes === 'number' && user.monthlyTaxes >= 0)
        ? Math.round(user.monthlyTaxes)
        : calculateAnnualTaxBreakdown(user).monthlyTax;
    monthlyOutflow += taxMonthly;

    return monthlyOutflow + Math.round(payroll(user) / 12);
}

/**
 * Calculates a complete itemized breakdown of monthly/annual cashflow (income vs. expenses)
 * and net worth (assets vs. liabilities) for the Cashflow & Net Worth Breakdown Modal (1.1).
 * @param {Object} user - The active user state object.
 * @returns {Object} Itemized cashflow and net worth breakdown.
 */
export function calculateFinancialBreakdown(user) {
    if (!user) {
        return {
            cashflow: {
                incomeItems: [],
                expenseItems: [],
                coreMonthlyIncome: 0,
                monthlyIncome: 0,
                annualIncome: 0,
                monthlyOutflow: 0,
                annualOutflow: 0,
                netMonthly: 0,
                netAnnual: 0
            },
            netWorth: {
                assetItems: [],
                liabilityItems: [],
                cash: 0,
                savingsBalance: 0,
                stockPortfolioVal: 0,
                propGrossVal: 0,
                propDebt: 0,
                propEquity: 0,
                vehGrossVal: 0,
                vehDebt: 0,
                vehEquity: 0,
                jewelryVal: 0,
                businessCash: 0,
                studentLoanBalance: 0,
                totalAssets: 0,
                totalLiabilities: 0,
                netWorth: 0
            }
        };
    }

    const assets = Array.isArray(user.assets) ? user.assets : [];
    const balances = balanceSheet(user);
    const relationships = Array.isArray(user.relationships) ? user.relationships : [];

    // ─── 1. CASHFLOW: INCOME STREAMS ──────────────────────────────────────────
    const incomeItems = [];

    // 1.1 Job Salary
    const { jobAnnual, jobMonthly, socialIncome, ceoMonthly, pensionAnnual, pensionMonthly,
        formerHeadStipend, rentalMonthly, coreMonthlyIncome, dividendsAnnual, dividendStockCount,
        dividendsMonthly, savingsInterestAnnual, savingsInterestMonthly, spousalInfo,
        spousalAnnual, spousalMonthly, totalMonthlyIncome } = householdIncome(user);
    incomeItems.push({
        id: 'salary',
        label: user.jobTitle ? `Salary (${user.jobTitle})` : 'Job Salary',
        sublabel: user.jobTitle ? 'Primary Career' : isWorkingCreator(user) ? 'Self-employed' : 'Unemployed',
        icon: 'fa-briefcase',
        color: 'text-emerald-400',
        monthly: jobMonthly,
        annual: jobAnnual,
        active: jobAnnual > 0
    });

    if (socialIncome > 0) {
        incomeItems.push({
            id: 'social_media', label: 'Social Media', sublabel: 'Earned this year · monthly average',
            icon: 'fa-hashtag', color: 'text-emerald-400', active: true,
            monthly: Math.floor(socialIncome / 12), annual: socialIncome
        });
    }

    // 1.2 CEO / Business Salary
    const ceoAnnual = ceoMonthly * 12;
    if (user.hasBusiness || ceoMonthly > 0) {
        incomeItems.push({
            id: 'ceo_salary',
            label: `CEO Salary (${user.companyName || 'Business'})`,
            sublabel: 'Executive Compensation',
            icon: 'fa-building',
            color: 'text-indigo-400',
            monthly: ceoMonthly,
            annual: ceoAnnual,
            active: ceoMonthly > 0
        });
    }

    // 1.3 Retirement Pension & Former Head of State Stipend
    if (user.isRetired || pensionAnnual > 0) {
        incomeItems.push({
            id: 'pension',
            label: 'Retirement Pension',
            sublabel: 'Guaranteed Retirement Benefit',
            icon: 'fa-cocktail',
            color: 'text-amber-400',
            monthly: pensionMonthly,
            annual: pensionAnnual,
            active: pensionAnnual > 0
        });
    }
    if (formerHeadStipend > 0) {
        incomeItems.push({
            id: 'former_head_stipend',
            label: 'Former Head of State Stipend',
            sublabel: 'Lifetime Statesperson Benefit',
            icon: 'fa-landmark',
            color: 'text-amber-400',
            monthly: Math.floor(formerHeadStipend / 12),
            annual: formerHeadStipend,
            active: true
        });
    }

    // 1.4 Rental Income
    const managed = isPropertyManagerHired(user);
    const rentedProperties = user.inPrison ? [] : assets.filter(a => a?.category === 'property' && a.isRented &&
        a.tenant?.monthlyRent > 0 && (managed || !a.tenant.renewalPending));
    // Apply the fee to cumulative rent so the detail rows sum to the
    // portfolio total even when individual fees include fractional dollars.
    let gross = 0;
    let previousFee = 0;
    const rentDetails = rentedProperties.map(p => {
        const rent = p.tenant.monthlyRent;
        gross += rent;
        const fee = managed ? Math.round(gross * PROPERTY_MANAGER_FEE_RATE) : 0;
        const monthly = rent - (fee - previousFee);
        previousFee = fee;
        return { name: p.name || 'Property', monthly };
    });
    const rentalAnnual = rentalMonthly * 12;
    incomeItems.push({
        id: 'rental_income',
        label: 'Rental Income',
        sublabel: rentedProperties.length > 0
            ? `${rentedProperties.length} Rented ${rentedProperties.length === 1 ? 'Property' : 'Properties'}${managed ? ' • Managed (after 10% fee)' : ''}`
            : 'No Active Tenants',
        icon: 'fa-house-user',
        color: 'text-teal-400',
        monthly: rentalMonthly,
        annual: rentalAnnual,
        active: rentalMonthly > 0,
        details: rentDetails
    });

    // 1.5 Stock Dividends
    incomeItems.push({
        id: 'dividends',
        label: 'Stock Dividends',
        sublabel: dividendStockCount > 0
            ? `${dividendStockCount} Yielding ${dividendStockCount === 1 ? 'Position' : 'Positions'}`
            : 'No Dividend Stocks Owned',
        icon: 'fa-chart-pie',
        color: 'text-purple-400',
        monthly: dividendsMonthly,
        annual: dividendsAnnual,
        active: dividendsAnnual > 0
    });

    // 1.6 High-Yield Savings Interest
    const { savingsBalance } = balances;
    if (savingsBalance > 0) {
        incomeItems.push({
            id: 'savings_interest',
            label: `Savings Interest (${savingsLabel(user)} APY)`,
            sublabel: 'High-Yield Savings Compounding',
            icon: 'fa-piggy-bank',
            color: 'text-cyan-400',
            monthly: savingsInterestMonthly,
            annual: savingsInterestAnnual,
            active: savingsInterestAnnual > 0
        });
    }

    // 1.7 Spousal Income Contribution
    if (spousalInfo.spouseName || spousalAnnual > 0) {
        incomeItems.push({
            id: 'spousal_income',
            label: `Spouse Contribution (${spousalInfo.spouseName || 'Spouse'})`,
            sublabel: spousalInfo.spouseJob ? `50% of ${spousalInfo.spouseJob} Income` : 'Household Contribution',
            icon: 'fa-ring',
            color: 'text-pink-400',
            monthly: spousalMonthly,
            annual: spousalAnnual,
            active: spousalAnnual > 0
        });
    }

    // ─── 2. CASHFLOW: EXPENSE / OUTFLOW STREAMS ───────────────────────────────
    const expenseItems = [];

    // 2.1 Progressive Income & Property Taxes
    const taxBreakdown = calculateAnnualTaxBreakdown(user);
    const hasExplicitTax = !user.inPrison && typeof user.monthlyTaxes === 'number' && user.monthlyTaxes >= 0;
    const taxesMonthly = hasExplicitTax ? Math.round(user.monthlyTaxes) : taxBreakdown.monthlyTax;
    const taxesAnnual = hasExplicitTax ? taxesMonthly * 12 : taxBreakdown.totalAnnualTax;
    const taxSubparts = [];
    if (hasExplicitTax && taxesMonthly > 0) {
        taxSubparts.push('Custom Tax Assessment');
    } else if (taxesMonthly > 0 || taxesAnnual > 0) {
        if (taxBreakdown.incomeTax > 0) taxSubparts.push(`Income ${formatUsdBillionsPlus(taxBreakdown.incomeTax)}/yr`);
        if (taxBreakdown.propertyTax > 0) taxSubparts.push(`Property ${formatUsdBillionsPlus(taxBreakdown.propertyTax)}/yr`);
        if (taxBreakdown.effectiveRate > 0) taxSubparts.push(`${taxBreakdown.effectiveRate}% Eff.`);
    }
    const taxLawMod = Number(user.politicalCareer?.activePolicies?.taxModifier) || 0;
    if (taxLawMod !== 0) {
        const pct = Math.round(taxLawMod * 100);
        taxSubparts.push(`Tax Law ${pct > 0 ? '+' : ''}${pct}%`);
    }
    expenseItems.push({
        id: 'taxes',
        label: 'Taxes',
        sublabel: taxSubparts.length > 0 ? taxSubparts.join(' · ') : 'No Active Tax Liability ($0)',
        icon: 'fa-landmark',
        color: taxesMonthly > 0 ? 'text-rose-400' : 'text-slate-400',
        monthly: taxesMonthly,
        annual: taxesAnnual,
        active: taxesMonthly > 0
    });

    // 2.2 Living Expenses
    const livingAnnual = user.inPrison ? 0 : addLivingExpenses(user.age, user.isStudent, user.city);
    const livingMonthly = Math.round(livingAnnual / 12);
    expenseItems.push({
        id: 'living_expenses',
        label: `Living Expenses (${user.city || 'Standard'})`,
        sublabel: (user.age < 19 || user.isStudent) ? 'Exempt while dependent / student' : 'Housing, Utilities & Essentials',
        icon: 'fa-basket-shopping',
        color: 'text-rose-400',
        monthly: livingMonthly,
        annual: livingAnnual,
        active: livingMonthly > 0
    });

    // 2.3 Property Mortgages
    const mortgagedProperties = assets.filter(a => a && a.category === 'property' && a.mortgage && a.mortgage.remainingBalance > 0);
    const mortgageMonthly = calculatePropertyMonthlyOutflow(assets);
    // Project on copies so the final partial year is capped at payoff.
    const mortgageAnnual = mortgagedProperties.reduce((sum, p) => sum + processLoanYear({ ...p.mortgage }), 0);
    expenseItems.push({
        id: 'mortgages',
        label: 'Property Mortgages',
        sublabel: mortgagedProperties.length > 0
            ? `${mortgagedProperties.length} Active ${mortgagedProperties.length === 1 ? 'Mortgage' : 'Mortgages'}`
            : 'No Active Mortgages',
        icon: 'fa-house',
        color: 'text-rose-400',
        monthly: mortgageMonthly,
        annual: mortgageAnnual,
        active: mortgageMonthly > 0,
        details: mortgagedProperties.map(p => ({
            name: p.name || 'Property',
            monthly: Math.max(0, Number(p.mortgage.monthlyPayment) || 0),
            remainingBalance: Math.max(0, Number(p.mortgage.remainingBalance) || 0)
        }))
    });

    // 2.4 Auto Loans
    const financedVehicles = assets.filter(a => a && a.category === 'vehicle' && a.loan && a.loan.remainingBalance > 0);
    const autoLoanMonthly = calculateTotalAutoLoanMonthlyOutflow(assets);
    const autoLoanAnnual = financedVehicles.reduce((sum, v) => sum + processLoanYear({ ...v.loan }), 0);
    if (financedVehicles.length > 0 || assets.some(a => a && a.category === 'vehicle')) {
        expenseItems.push({
            id: 'auto_loans',
            label: 'Auto Loans',
            sublabel: financedVehicles.length > 0
                ? `${financedVehicles.length} Financed ${financedVehicles.length === 1 ? 'Vehicle' : 'Vehicles'}`
                : 'Paid in Full',
            icon: 'fa-car',
            color: 'text-rose-400',
            monthly: autoLoanMonthly,
            annual: autoLoanAnnual,
            active: autoLoanMonthly > 0
        });
    }

    // 2.5 Student Loans
    const { studentLoanBalance } = balances;
    const studentLoanAnnual = addStudentLoanPayment(user.age, studentLoanBalance, user.isStudent);
    const studentLoanMonthly = Math.round(studentLoanAnnual / 12);
    if (studentLoanBalance > 0) {
        expenseItems.push({
            id: 'student_loans',
            label: 'Student Loan Repayment',
            sublabel: user.isStudent ? 'Deferred while enrolled' : `${formatUsdBillionsPlus(studentLoanBalance)} remaining`,
            icon: 'fa-graduation-cap',
            color: 'text-rose-400',
            monthly: studentLoanMonthly,
            annual: studentLoanAnnual,
            active: studentLoanMonthly > 0
        });
    }

    const annualStaff = payroll(user);
    if (annualStaff) expenseItems.push({
        id: 'club_staff', label: 'Personal Staff', sublabel: 'Annual contract renewals',
        icon: 'fa-user-tie', color: 'text-rose-400', monthly: Math.round(annualStaff / 12),
        annual: annualStaff, active: true
    });

    // 2.6 Diet & Gym Membership
    const healthAnnual = user.inPrison ? 0 : calculateActiveHealthCosts(user);
    const healthMonthly = Math.round(healthAnnual / 12);
    const dietKey = user.diet || (user.hasBetterDiet ? 'balanced' : 'junk');
    const dietPlan = getDietPlan(dietKey);
    const dietSubparts = [];
    if (dietPlan && dietPlan.monthlyCost > 0) dietSubparts.push(`${dietPlan.name} ($${dietPlan.monthlyCost}/mo)`);
    if (user.gymMembership) dietSubparts.push('Gym ($50/mo)');
    expenseItems.push({
        id: 'diet_gym',
        label: 'Diet & Gym',
        sublabel: dietSubparts.length > 0 ? dietSubparts.join(' • ') : `${dietPlan.name} ($0/mo)`,
        icon: 'fa-dumbbell',
        color: 'text-rose-400',
        monthly: healthMonthly,
        annual: healthAnnual,
        active: healthMonthly > 0
    });

    // 2.7 Child Support / Child Expenses ($500/mo per child under 21)
    const childrenUnder21 = relationships.filter(isDependentChild);
    const childMonthly = user.inPrison ? 0 : calculateChildMonthlyOutflow(relationships);
    const childAnnual = childMonthly * 12;
    expenseItems.push({
        id: 'child_support',
        label: 'Child Support & Care',
        sublabel: childrenUnder21.length > 0
            ? `${childrenUnder21.length} ${childrenUnder21.length === 1 ? 'Child' : 'Children'} under 21 ($500/mo each)`
            : 'No Dependent Children under 21',
        icon: 'fa-baby',
        color: 'text-rose-400',
        monthly: childMonthly,
        annual: childAnnual,
        active: childMonthly > 0
    });

    // 2.8 Asset Insurance (Vehicles & Jewelry)
    let insuranceMonthly = 0;
    let insuranceAnnual = 0;
    let insuredCount = 0;
    assets.forEach(asset => {
        if (user.inPrison || !asset || !asset.insured) return;
        if (asset.category === 'vehicle') {
            const annualFee = Math.max(20, Math.floor((asset.value || 0) * 0.008));
            insuranceAnnual += annualFee;
            insuranceMonthly += Math.round(annualFee / 12);
            insuredCount++;
        } else if (asset.category === 'jewelry') {
            const annualFee = Math.max(10, Math.floor((asset.value || 0) * 0.005));
            insuranceAnnual += annualFee;
            insuranceMonthly += Math.round(annualFee / 12);
            insuredCount++;
        }
    });
    if (insuredCount > 0) {
        expenseItems.push({
            id: 'insurance',
            label: 'Asset Insurance Policies',
            sublabel: `${insuredCount} Insured ${insuredCount === 1 ? 'Asset' : 'Assets'}`,
            icon: 'fa-shield-halved',
            color: 'text-rose-400',
            monthly: insuranceMonthly,
            annual: insuranceAnnual,
            active: insuranceMonthly > 0
        });
    }

    // Totals (outflow reuses the canonical engine so ledger never drifts from the header)
    const totalAnnualIncome = incomeItems.reduce((sum, item) => sum + item.annual, 0);

    const totalMonthlyOutflow = calculateUserMonthlyOutflow(user);
    const totalAnnualOutflow = expenseItems.reduce((sum, item) => sum + item.annual, 0);

    const netMonthly = totalMonthlyIncome - totalMonthlyOutflow;
    const netAnnual = totalAnnualIncome - totalAnnualOutflow;

    // ─── 3. NET WORTH: ASSETS & LIABILITIES ───────────────────────────────────
    const { cash, properties, vehicles, jewelry, propGrossVal, propDebt, propEquity,
        vehGrossVal, vehDebt, vehEquity, jewelryVal, businessCash, corporateDebt, stockPortfolioVal,
        totalAssets, totalLiabilities, totalNetWorth } = balances;
    const assetItems = [
        { id: 'cash', label: 'Bank Balance (Liquid Cash)', sublabel: 'Checking Account', icon: 'fa-wallet', color: 'text-emerald-400', value: Math.max(0, cash) },
        { id: 'savings', label: 'High-Yield Savings', sublabel: `${savingsLabel(user)} APY Account`, icon: 'fa-piggy-bank', color: 'text-cyan-400', value: savingsBalance },
        { id: 'stocks', label: 'Stock Market Portfolio', sublabel: 'Equities & Shares', icon: 'fa-chart-line', color: 'text-purple-400', value: stockPortfolioVal },
        {
            id: 'real_estate',
            label: 'Real Estate Value',
            sublabel: `${properties.length} ${properties.length === 1 ? 'Property' : 'Properties'} (Equity: ${formatUsdBillionsPlus(propEquity)})`,
            icon: 'fa-building',
            color: 'text-amber-400',
            value: propGrossVal,
            equity: propEquity
        },
        {
            id: 'vehicles',
            label: 'Vehicles Value',
            sublabel: `${vehicles.length} ${vehicles.length === 1 ? 'Vehicle' : 'Vehicles'} (Equity: ${formatUsdBillionsPlus(vehEquity)})`,
            icon: 'fa-car',
            color: 'text-blue-400',
            value: vehGrossVal,
            equity: vehEquity
        },
        {
            id: 'jewelry',
            label: 'Jewelry & Collectibles',
            sublabel: `${jewelry.length} ${jewelry.length === 1 ? 'Item' : 'Items'}`,
            icon: 'fa-gem',
            color: 'text-pink-400',
            value: jewelryVal
        }
    ];

    if (balances.otherAssetValue > 0) {
        assetItems.push({
            id: 'other_assets', label: 'Other Assets', sublabel: 'Uncategorized property',
            icon: 'fa-box', color: 'text-slate-400', value: balances.otherAssetValue
        });
    }

    if (user.hasBusiness || businessCash > 0) {
        assetItems.push({
            id: 'business_cash',
            label: `Company Treasury (${user.companyName || 'Business'})`,
            sublabel: 'Liquid Corporate Cash',
            icon: 'fa-briefcase',
            color: 'text-indigo-400',
            value: businessCash
        });
    }

    const liabilityItems = [];
    if (cash < 0) {
        liabilityItems.push({
            id: 'bank_overdraft',
            label: 'Bank Overdraft / Negative Balance',
            sublabel: 'Account Deficit',
            icon: 'fa-triangle-exclamation',
            color: 'text-rose-400',
            value: Math.abs(cash)
        });
    }
    if (propDebt > 0) {
        liabilityItems.push({
            id: 'mortgage_debt',
            label: 'Mortgage Balances',
            sublabel: `${mortgagedProperties.length} Active ${mortgagedProperties.length === 1 ? 'Loan' : 'Loans'}`,
            icon: 'fa-file-invoice-dollar',
            color: 'text-rose-400',
            value: propDebt
        });
    }
    if (vehDebt > 0) {
        liabilityItems.push({
            id: 'auto_loan_debt',
            label: 'Auto Loan Balances',
            sublabel: `${financedVehicles.length} Financed ${financedVehicles.length === 1 ? 'Vehicle' : 'Vehicles'}`,
            icon: 'fa-car-burst',
            color: 'text-rose-400',
            value: vehDebt
        });
    }
    if (studentLoanBalance > 0) {
        liabilityItems.push({
            id: 'student_loan_debt',
            label: 'Student Loans',
            sublabel: user.isStudent ? 'In-School Deferment' : 'Active Repayment ($200/mo)',
            icon: 'fa-graduation-cap',
            color: 'text-rose-400',
            value: studentLoanBalance
        });
    }
    if (corporateDebt > 0) {
        liabilityItems.push({
            id: 'corporate_debt',
            label: 'Corporate Debt',
            sublabel: 'Business Loan Principal',
            icon: 'fa-building-columns',
            color: 'text-rose-400',
            value: corporateDebt
        });
    }

    return {
        cashflow: {
            incomeItems,
            expenseItems,
            coreMonthlyIncome,
            monthlyIncome: totalMonthlyIncome,
            annualIncome: totalAnnualIncome,
            monthlyOutflow: totalMonthlyOutflow,
            annualOutflow: totalAnnualOutflow,
            netMonthly,
            netAnnual
        },
        netWorth: {
            assetItems,
            liabilityItems,
            cash,
            savingsBalance,
            stockPortfolioVal,
            propGrossVal,
            propDebt,
            propEquity,
            vehGrossVal,
            vehDebt,
            vehEquity,
            jewelryVal,
            businessCash,
            corporateDebt,
            studentLoanBalance,
            totalAssets,
            totalLiabilities,
            netWorth: totalNetWorth
        }
    };
}

export function calculateNetWorth(user) {
    if (!user) return 0;
    return balanceSheet(user).totalNetWorth;
}
