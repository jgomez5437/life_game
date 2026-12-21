import { propertyLabel } from '../propertyCatalog.js';
import { addLog } from '../state.js';
import { AvatarLogic } from '../avatarLogic.js';
import { isAlive } from './playerStatsLogic.js';
import { getRandomFirstName, getLastName } from './npcGeneratorLogic.js';
import { calculateUserMonthlyIncome } from './cashflowTaxLogic.js';
import { calculateCapitalGainsTax } from './taxEngineLogic.js';
import { calculatePropertyMonthlyOutflow } from './landlordTenantLogic.js';
import { calculateTotalAutoLoanMonthlyOutflow } from './vehiclesJewelryLogic.js';
export * from './landlordTenantLogic.js';

export { PROPERTIES_FOR_SALE, getPropertyCatalog } from '../propertyCatalog.js';

export const PROPERTY_TYPES = {
    apartment: { icon: "fa-building", color: "text-blue-400" },
    townhouse: { icon: "fa-city", color: "text-indigo-400" },
    house: { icon: "fa-house", color: "text-green-400" },
    condo: { icon: "fa-building-user", color: "text-purple-400" },
    villa: { icon: "fa-place-of-worship", color: "text-amber-400" },
    estate: { icon: "fa-landmark", color: "text-emerald-400" },
    penthouse: { icon: "fa-crown", color: "text-yellow-400" },
    default: { icon: "fa-home", color: "text-slate-400" }
};

export function getPropertyIcon(type) {
    const key = type ? type.toLowerCase() : 'default';
    return PROPERTY_TYPES[key] || PROPERTY_TYPES.default;
}

export function calculateMonthlyMortgage(principal, annualRate = 0.065, years = 30) {
    if (!principal || principal <= 0 || !Number.isFinite(principal)) return 0;
    const safeYears = Math.max(1, (typeof years === 'number' && Number.isFinite(years)) ? years : 30);
    const safeAnnualRate = (typeof annualRate === 'number' && Number.isFinite(annualRate) && annualRate >= 0) ? annualRate : 0.065;
    const numPayments = safeYears * 12;

    if (safeAnnualRate === 0) {
        return Math.round(principal / numPayments);
    }

    const monthlyRate = safeAnnualRate / 12;
    const factor = Math.pow(1 + monthlyRate, numPayments);
    const monthlyPayment = principal * (monthlyRate * factor) / (factor - 1);
    return Number.isFinite(monthlyPayment) ? Math.round(monthlyPayment) : 0;
}


export function calculateTotalMonthlyMortgages(user) {
    if (!user || !Array.isArray(user.assets)) return 0;
    return calculatePropertyMonthlyOutflow(user.assets);
}

export function canAffordMortgage(user, newMonthlyPayment) {
    if (!isAlive(user)) {
        return {
            allowed: false,
            ratio: 1.0,
            currentMortgages: 0,
            monthlyIncome: 0,
            reason: "Cannot apply for a mortgage while dead or at 0 HP."
        };
    }
    if (!Number.isFinite(newMonthlyPayment) || newMonthlyPayment < 0) {
        return {
            allowed: false,
            ratio: 1.0,
            currentMortgages: calculateTotalMonthlyMortgages(user),
            monthlyIncome: calculateUserMonthlyIncome(user),
            reason: "Invalid mortgage payment amount."
        };
    }
    const monthlyIncome = calculateUserMonthlyIncome(user);
    if (monthlyIncome <= 0) {
        return {
            allowed: false,
            ratio: 1.0,
            currentMortgages: calculateTotalMonthlyMortgages(user),
            monthlyIncome: 0,
            reason: "You need monthly income from a job or business to qualify for a mortgage."
        };
    }
    const currentMortgages = calculateTotalMonthlyMortgages(user);
    const currentAutoLoans = calculateTotalAutoLoanMonthlyOutflow(user.assets);
    const totalDebtPayment = currentMortgages + currentAutoLoans + newMonthlyPayment;
    const ratio = totalDebtPayment / monthlyIncome;

    if (ratio >= 0.40) {
        return {
            allowed: false,
            ratio,
            currentMortgages,
            monthlyIncome,
            reason: `Total debt payments would take up ${(ratio * 100).toFixed(1)}% of your monthly income (Max: 40%).`
        };
    }

    return {
        allowed: true,
        ratio,
        currentMortgages,
        monthlyIncome,
        reason: "Qualified for mortgage."
    };
}

export function processMortgagePayments(user) {
    if (!user || !Array.isArray(user.assets)) return { totalPaid: 0, paidOff: [] };

    let totalPaidThisYear = 0;
    const paidOffProperties = [];

    user.assets.forEach(asset => {
        if (!asset || asset.category !== 'property' || !asset.mortgage || !(asset.mortgage.remainingBalance > 0)) return;
        const annualRate = Number.isFinite(Number(asset.mortgage.annualRate)) ? Number(asset.mortgage.annualRate) : 0.065;
        const monthlyRate = annualRate / 12;
        let basePayment = Number(asset.mortgage.monthlyPayment);
        if (!Number.isFinite(basePayment) || basePayment <= 0) {
            basePayment = Math.max(100, Math.round(asset.mortgage.remainingBalance * (monthlyRate + 0.005)));
        }
        let paidForThisProperty = 0;

        for (let month = 0; month < 12; month++) {
            if (asset.mortgage.remainingBalance <= 0) break;

            const interestForMonth = asset.mortgage.remainingBalance * monthlyRate;
            const payoffAmount = asset.mortgage.remainingBalance + interestForMonth;
            let paymentThisMonth = basePayment;
            if (paymentThisMonth <= interestForMonth) {
                paymentThisMonth = Math.ceil(interestForMonth) + 1;
            }

            if (payoffAmount <= paymentThisMonth) {
                paymentThisMonth = Math.round(payoffAmount);
                asset.mortgage.remainingBalance = 0;
                paidForThisProperty += paymentThisMonth;
                break;
            } else {
                const principalThisMonth = paymentThisMonth - interestForMonth;
                asset.mortgage.remainingBalance -= principalThisMonth;
                paidForThisProperty += paymentThisMonth;
            }
        }

        asset.mortgage.remainingBalance = Math.max(0, Math.round(asset.mortgage.remainingBalance));
        user.money = (Number(user.money) || 0) - Math.round(paidForThisProperty);
        totalPaidThisYear += Math.round(paidForThisProperty);

        if (asset.mortgage.remainingBalance <= 0) {
            paidOffProperties.push(propertyLabel(asset));
            asset.mortgage = null;
        }
    });

    return { totalPaid: totalPaidThisYear, paidOff: paidOffProperties };
}


export function updateOwnedProperties(user) {
    if (!user || !Array.isArray(user.assets)) return;

    user.assets.forEach(asset => {
        if (asset && asset.category === 'property') {
            delete asset.activeOffer; // Invalidate any unaccepted buyer offers from previous years

            if (asset.condition === undefined) asset.condition = 100;
            if (asset.maxCondition === undefined) asset.maxCondition = 100;

            // Reset annual renovation & listing tracking
            asset.renovatedThisYear = false;
            asset.listedThisYear = false;

            const decay = Math.floor(Math.random() * 3) + 2; // 2-4% condition drop per year
            asset.maxCondition = Math.max(50, asset.maxCondition - 1); // 1% permanent cap degradation per year
            asset.condition = Math.max(0, Math.min(asset.maxCondition, asset.condition - decay));

            // Value impact based on condition
            let multiplier = 1.03; // Standard 3% appreciation
            if (asset.condition < 25) {
                multiplier = 0.92; // 8% depreciation if severe disrepair
            } else if (asset.condition < 50) {
                multiplier = 0.97; // 3% depreciation if poor condition
            } else if (asset.condition < 80) {
                multiplier = 1.01; // Slower 1% appreciation if fair condition
            }

            asset.value = Math.max(10000, Math.floor(asset.value * multiplier));

            if (asset.condition < 20 && asset.condition + decay >= 20) {
                addLog(`URGENT: Your ${propertyLabel(asset)} is in severe disrepair (${asset.condition}% condition)!`, 'bad');
            }
        }
    });
}

export function calculateMaintenanceCost(property) {
    if (!property || !property.value) return 0;
    return Math.max(250, Math.floor(property.value * 0.0075));
}

export function performPropertyMaintenance(user, propertyId) {
    if (!user || !Array.isArray(user.assets)) return { success: false, reason: "No assets found." };
    if (!isAlive(user)) return { success: false, reason: "Cannot perform maintenance while dead or at 0 HP." };
    const property = user.assets.find(a => a.id === propertyId);
    if (!property || property.category !== 'property') return { success: false, reason: "Property not found." };

    if (property.condition === undefined) property.condition = 100;
    if (property.maxCondition === undefined) property.maxCondition = 100;

    if (property.condition >= property.maxCondition) {
        return { success: false, reason: "Property is already in peak maintained condition." };
    }

    const cost = calculateMaintenanceCost(property);
    if (user.money < cost) {
        return { success: false, reason: `Insufficient funds. Routine maintenance costs $${cost.toLocaleString()}.` };
    }

    user.money -= cost;
    property.condition = property.maxCondition;

    return { success: true, cost, restoredCondition: property.condition, maxCondition: property.maxCondition, propertyName: propertyLabel(property) };
}

export function calculateRenovationOptions(property) {
    if (!property || !property.value) return [];
    const val = property.value;

    return [
        {
            id: 'minor',
            name: 'Minor Cosmetic Refresh',
            cost: Math.floor(val * 0.03),
            condGain: 20,
            maxCondGain: 10,
            valueBoostRatio: 0.04,
            desc: 'Fresh interior paint, minor repairs, and updated lighting fixtures.'
        },
        {
            id: 'major',
            name: 'Major Interior Remodel',
            cost: Math.floor(val * 0.08),
            condGain: 50,
            maxCondGain: 25,
            valueBoostRatio: 0.12,
            desc: 'Modernized kitchen, upgraded bathrooms, and premium flooring.'
        },
        {
            id: 'full',
            name: 'Full Gut Renovation',
            cost: Math.floor(val * 0.18),
            condGain: 100,
            maxCondGain: 50,
            valueBoostRatio: 0.25,
            desc: 'Complete structural overhaul, luxury high-end finishes, and full system upgrades.'
        }
    ];
}

export function renovateProperty(user, propertyId, optionId) {
    if (!user || !Array.isArray(user.assets)) return { success: false, reason: "No assets found." };
    if (!isAlive(user)) return { success: false, reason: "Cannot renovate properties while dead or at 0 HP." };
    const property = user.assets.find(a => a.id === propertyId);
    if (!property || property.category !== 'property') return { success: false, reason: "Property not found." };

    if (property.condition === undefined) property.condition = 100;
    if (property.maxCondition === undefined) property.maxCondition = 100;

    // Cooldown: 1 renovation per property per year
    if (property.renovatedThisYear || (user.age !== undefined && property.lastRenovationAge === user.age)) {
        return { success: false, reason: "You have already renovated this property this year. Wait until next year to perform further renovations." };
    }

    // Pristine Condition: already at 100% condition and 100% max condition cap
    if (property.condition >= 100 && property.maxCondition >= 100) {
        return { success: false, reason: "Property is already in pristine condition (100% condition and max capacity)." };
    }

    const options = calculateRenovationOptions(property);
    const selectedOption = options.find(o => o.id === optionId);
    if (!selectedOption) return { success: false, reason: "Invalid renovation option selected." };

    if (user.money < selectedOption.cost) {
        return { success: false, reason: `Insufficient funds. ${selectedOption.name} costs $${selectedOption.cost.toLocaleString()}.` };
    }

    const oldCondition = property.condition;
    const oldMaxCondition = property.maxCondition;

    let newMaxCondition;
    let newCondition;

    if (selectedOption.id === 'full') {
        newMaxCondition = 100;
        newCondition = 100;
    } else {
        newMaxCondition = Math.min(100, oldMaxCondition + selectedOption.maxCondGain);
        newCondition = Math.min(newMaxCondition, oldCondition + selectedOption.condGain);
    }

    const condGained = Math.max(0, newCondition - oldCondition);
    const maxCondGained = Math.max(0, newMaxCondition - oldMaxCondition);
    const actualRestored = condGained + maxCondGained;
    const maxPotential = (selectedOption.condGain || 0) + (selectedOption.maxCondGain || 0);
    const restorationRatio = maxPotential > 0 ? Math.min(1.0, actualRestored / maxPotential) : 0;

    user.money -= selectedOption.cost;

    property.condition = newCondition;
    property.maxCondition = newMaxCondition;
    property.renovatedThisYear = true;
    property.lastRenovationAge = user.age;
    delete property.activeOffer; // Invalidate any existing buyer offers since valuation changed

    const valueIncrease = Math.floor(property.value * selectedOption.valueBoostRatio * restorationRatio);
    property.value += valueIncrease;

    return {
        success: true,
        cost: selectedOption.cost,
        optionName: selectedOption.name,
        propertyName: propertyLabel(property),
        newCondition: property.condition,
        newMaxCondition: property.maxCondition,
        newValue: property.value,
        valueIncrease,
        restorationRatio
    };
}

export function getBulkPropertyMaintenanceSummary(user) {
    const empty = {
        totalProperties: 0,
        userMoney: user?.money || 0,
        maintain: { items: [], count: 0, totalCost: 0, canAfford: true },
        restore: {
            items: [],
            count: 0,
            maintenanceCount: 0,
            renovationCount: 0,
            skippedCooldownCount: 0,
            totalCost: 0,
            totalValueIncrease: 0,
            canAfford: true
        }
    };
    if (!user || !Array.isArray(user.assets)) return empty;

    const properties = user.assets.filter(a => a && a.category === 'property');
    const userMoney = typeof user.money === 'number' && Number.isFinite(user.money) ? user.money : 0;

    const maintainItems = [];
    let maintainTotalCost = 0;

    const restoreItems = [];
    let restoreTotalCost = 0;
    let restoreValueIncrease = 0;
    let restoreMaintenanceCount = 0;
    let restoreRenovationCount = 0;
    let skippedCooldownCount = 0;

    for (const prop of properties) {
        const condition = prop.condition === undefined ? 100 : prop.condition;
        const maxCondition = prop.maxCondition === undefined ? 100 : prop.maxCondition;

        if (condition < maxCondition) {
            const cost = calculateMaintenanceCost(prop);
            maintainItems.push({
                propertyId: prop.id,
                propertyName: propertyLabel(prop),
                condition,
                maxCondition,
                actionType: 'maintenance',
                cost
            });
            maintainTotalCost += cost;
        }

        const isPristine = condition >= 100 && maxCondition >= 100;
        if (isPristine) continue;

        const isRenovatedThisYear = Boolean(
            prop.renovatedThisYear || (user.age !== undefined && prop.lastRenovationAge === user.age)
        );

        if (maxCondition >= 100) {
            const cost = calculateMaintenanceCost(prop);
            restoreItems.push({
                propertyId: prop.id,
                propertyName: propertyLabel(prop),
                condition,
                maxCondition,
                actionType: 'maintenance',
                optionId: null,
                optionName: 'Routine Maintenance',
                cost,
                estimatedValueIncrease: 0
            });
            restoreTotalCost += cost;
            restoreMaintenanceCount++;
        } else if (!isRenovatedThisYear) {
            const options = calculateRenovationOptions(prop);
            let targetOptionId = 'full';
            if (maxCondition + 10 >= 100 && condition + 20 >= 100) {
                targetOptionId = 'minor';
            } else if (maxCondition + 25 >= 100 && condition + 50 >= 100) {
                targetOptionId = 'major';
            }
            const opt = options.find(o => o.id === targetOptionId) || options[options.length - 1];
            if (opt) {
                const newMax = opt.id === 'full' ? 100 : Math.min(100, maxCondition + opt.maxCondGain);
                const newCond = opt.id === 'full' ? 100 : Math.min(newMax, condition + opt.condGain);
                const actualRestored = Math.max(0, newCond - condition) + Math.max(0, newMax - maxCondition);
                const maxPotential = (opt.condGain || 0) + (opt.maxCondGain || 0);
                const ratio = maxPotential > 0 ? Math.min(1.0, actualRestored / maxPotential) : 0;
                const estValueIncrease = Math.floor((prop.value || 0) * opt.valueBoostRatio * ratio);

                restoreItems.push({
                    propertyId: prop.id,
                    propertyName: propertyLabel(prop),
                    condition,
                    maxCondition,
                    actionType: 'renovation',
                    optionId: opt.id,
                    optionName: opt.name,
                    cost: opt.cost,
                    estimatedValueIncrease: estValueIncrease
                });
                restoreTotalCost += opt.cost;
                restoreValueIncrease += estValueIncrease;
                restoreRenovationCount++;
            }
        } else {
            skippedCooldownCount++;
            if (condition < maxCondition) {
                const cost = calculateMaintenanceCost(prop);
                restoreItems.push({
                    propertyId: prop.id,
                    propertyName: propertyLabel(prop),
                    condition,
                    maxCondition,
                    actionType: 'maintenance',
                    optionId: null,
                    optionName: 'Routine Maintenance (Renovation Cooldown)',
                    cost,
                    estimatedValueIncrease: 0
                });
                restoreTotalCost += cost;
                restoreMaintenanceCount++;
            }
        }
    }

    return {
        totalProperties: properties.length,
        userMoney,
        maintain: {
            items: maintainItems,
            count: maintainItems.length,
            totalCost: maintainTotalCost,
            canAfford: userMoney >= maintainTotalCost
        },
        restore: {
            items: restoreItems,
            count: restoreItems.length,
            maintenanceCount: restoreMaintenanceCount,
            renovationCount: restoreRenovationCount,
            skippedCooldownCount,
            totalCost: restoreTotalCost,
            totalValueIncrease: restoreValueIncrease,
            canAfford: userMoney >= restoreTotalCost
        }
    };
}

export function performBulkPropertyMaintenance(user, mode = 'maintain') {
    if (!user || !Array.isArray(user.assets)) return { success: false, reason: "No assets found." };
    if (!isAlive(user)) return { success: false, reason: "Cannot repair or maintain properties while dead or at 0 HP." };
    if (mode !== 'maintain' && mode !== 'restore') {
        return { success: false, reason: "Invalid bulk maintenance mode." };
    }

    const summary = getBulkPropertyMaintenanceSummary(user);
    const plan = mode === 'restore' ? summary.restore : summary.maintain;

    if (plan.count === 0) {
        return {
            success: false,
            reason: mode === 'restore'
                ? "All eligible properties are already in pristine condition or on renovation cooldown."
                : "All properties are already in peak maintained condition."
        };
    }

    const availableMoney = typeof user.money === 'number' && Number.isFinite(user.money) ? user.money : 0;
    if (availableMoney < plan.totalCost) {
        return {
            success: false,
            reason: `Insufficient funds. Total cost is $${plan.totalCost.toLocaleString()}, but you only have $${Math.max(0, availableMoney).toLocaleString()}.`,
            requiredCost: plan.totalCost,
            availableMoney
        };
    }

    let totalCost = 0;
    let totalValueIncrease = 0;
    let maintainedCount = 0;
    let renovatedCount = 0;
    const updatedProperties = [];

    for (const item of plan.items) {
        let res;
        if (item.actionType === 'renovation') {
            res = renovateProperty(user, item.propertyId, item.optionId);
            if (res.success) {
                renovatedCount++;
                totalCost += res.cost;
                totalValueIncrease += res.valueIncrease || 0;
                updatedProperties.push({
                    propertyId: item.propertyId,
                    propertyName: res.propertyName,
                    actionType: 'renovation',
                    optionName: res.optionName,
                    cost: res.cost,
                    newCondition: res.newCondition,
                    newMaxCondition: res.newMaxCondition,
                    valueIncrease: res.valueIncrease || 0
                });
            }
        } else {
            res = performPropertyMaintenance(user, item.propertyId);
            if (res.success) {
                maintainedCount++;
                totalCost += res.cost;
                updatedProperties.push({
                    propertyId: item.propertyId,
                    propertyName: res.propertyName,
                    actionType: 'maintenance',
                    optionName: 'Routine Maintenance',
                    cost: res.cost,
                    newCondition: res.restoredCondition,
                    newMaxCondition: res.maxCondition,
                    valueIncrease: 0
                });
            }
        }

        if (!res || !res.success) {
            return { success: false, reason: res?.reason || "Failed to complete bulk maintenance." };
        }
    }

    return {
        success: true,
        mode,
        totalCost,
        totalValueIncrease,
        maintainedCount,
        renovatedCount,
        skippedCooldownCount: mode === 'restore' ? summary.restore.skippedCooldownCount : 0,
        updatedCount: updatedProperties.length,
        updatedProperties
    };
}

export function calculatePropertySaleTiers(property) {
    if (!property || !property.value) return [];
    const val = property.value;

    return [
        {
            id: 'below',
            name: 'Below Market Value',
            price: Math.floor(val * 0.85),
            chance: 0.95,
            desc: 'Discounted pricing to attract fast, eager buyers.'
        },
        {
            id: 'slightly_below',
            name: 'Slightly Below Market Value',
            price: Math.floor(val * 0.95),
            chance: 0.85,
            desc: 'Competitive price for a quick and reliable sale.'
        },
        {
            id: 'at_market',
            name: 'At Market Value',
            price: val,
            chance: 0.70,
            desc: 'Accurately priced according to current market comps.'
        },
        {
            id: 'slightly_above',
            name: 'Slightly Above Market Value',
            price: Math.floor(val * 1.08),
            chance: 0.45,
            desc: 'Targeted at interested buyers willing to pay extra.'
        },
        {
            id: 'above',
            name: 'Above Market Value',
            price: Math.floor(val * 1.18),
            chance: 0.25,
            desc: 'Premium pricing aimed at maximizing total profit.'
        }
    ];
}

function propertySaleAmounts(property, offerAmount, user = {}) {
    const remainingMortgage = (property.mortgage && property.mortgage.remainingBalance > 0) ? property.mortgage.remainingBalance : 0;
    const costBasis = Number(property.purchasePrice) || Number(property.value) || offerAmount;
    const profit = offerAmount - costBasis;
    const policyMod = Number(user.politicalCareer?.activePolicies?.taxModifier) || 0;
    const capitalGainsTax = profit > 0 ? calculateCapitalGainsTax(profit, user.country, policyMod) : 0;
    const netProceeds = offerAmount - remainingMortgage - capitalGainsTax;

    return { remainingMortgage, capitalGainsTax, netProceeds };
}

export function generatePropertyBuyerOffer(property, tierId, options = {}) {
    if (!property || !property.value) return { hasOffer: false };
    const tiers = calculatePropertySaleTiers(property);
    const selectedTier = tiers.find(t => t.id === tierId) || tiers[2];

    if (options?.enforceAnnualLimit && property.listedThisYear) {
        return { hasOffer: false, alreadyListedThisYear: true, tierName: selectedTier.name, listPrice: selectedTier.price };
    }
    if (options?.markListed) {
        property.listedThisYear = true;
    }

    const roll = Math.random();
    if (roll > selectedTier.chance) {
        delete property.activeOffer;
        return { hasOffer: false, tierName: selectedTier.name, listPrice: selectedTier.price };
    }

    const gender = Math.random() < 0.5 ? 'male' : 'female';
    const buyerName = `${getRandomFirstName(gender)} ${getLastName()}`;
    const buyerAge = Math.floor(Math.random() * 30) + 28;
    const seed = `buyer_${property.id}_${Date.now()}_${Math.random()}`;
    const appearance = AvatarLogic.generateRandomAppearance(seed, gender);

    const buyer = {
        name: buyerName,
        gender,
        age: buyerAge,
        appearance
    };

    const offerAmount = selectedTier.price;

    property.activeOffer = {
        offerAmount,
        buyer,
        tierId: selectedTier.id,
        tierName: selectedTier.name,
        timestamp: Date.now()
    };

    return {
        hasOffer: true,
        buyer,
        offerAmount,
        ...propertySaleAmounts(property, offerAmount, options.user),
        tierName: selectedTier.name
    };
}

export function completePropertySale(user, propertyId, offerAmount) {
    if (!user || !Array.isArray(user.assets)) return { success: false, reason: "No assets found." };
    if (!isAlive(user)) return { success: false, reason: "Cannot sell properties while dead or at 0 HP." };
    const index = user.assets.findIndex(a => a.id === propertyId);
    if (index === -1) return { success: false, reason: "Property not found." };

    const property = user.assets[index];

    // Security check (C-9): Never trust client-supplied offer amounts.
    // Sale price must strictly come from the verified activeOffer stored on the property state.
    if (!property.activeOffer || typeof property.activeOffer.offerAmount !== 'number' || !isFinite(property.activeOffer.offerAmount) || property.activeOffer.offerAmount <= 0) {
        return { success: false, reason: "No valid active offer found for this property." };
    }

    const verifiedOfferAmount = property.activeOffer.offerAmount;
    const buyerName = property.activeOffer.buyer?.name || "the buyer";
    const { remainingMortgage, capitalGainsTax, netProceeds } = propertySaleAmounts(property, verifiedOfferAmount, user);
    user.money += netProceeds;
    user.assets.splice(index, 1);

    return {
        success: true,
        propertyName: propertyLabel(property),
        buyerName,
        offerAmount: verifiedOfferAmount,
        remainingMortgage,
        capitalGainsTax,
        netProceeds
    };
}
