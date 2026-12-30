import { savingsRate, savingsLabel } from '../clubBenefits.js';
import { state, addLog } from '../state.js';
import { isAlive } from './playerStatsLogic.js';
import { formatUsdBillionsPlus } from '../numberFormat.js';
import { calculateCapitalGainsTax } from './taxEngineLogic.js';

import { INITIAL_STOCKS, BLOG_TEMPLATES } from './investmentsData.js';
export { INITIAL_STOCKS, BLOG_TEMPLATES };

export function ensureInvestmentState(user) {
    if (!user.investments || typeof user.investments !== 'object' || Array.isArray(user.investments)) {
        user.investments = {
            savings: 0,
            stocks: {},
            stockMarket: JSON.parse(JSON.stringify(INITIAL_STOCKS)),
            blogPosts: []
        };
    }
    if (typeof user.investments.savings !== 'number' || !Number.isFinite(user.investments.savings) || user.investments.savings < 0) {
        const legacyBal = user.investments.savingsAccount?.balance;
        user.investments.savings = (typeof legacyBal === 'number' && Number.isFinite(legacyBal) && legacyBal >= 0) ? legacyBal : 0;
    }
    if (!user.investments.stocks || typeof user.investments.stocks !== 'object' || Array.isArray(user.investments.stocks)) {
        const normalizedStocks = {};
        if (Array.isArray(user.investments.stocks)) {
            for (const entry of user.investments.stocks) {
                if (entry && typeof entry === 'object' && typeof entry.symbol === 'string' && entry.symbol.trim()) {
                    const shares = Number(entry.shares) || 0;
                    const totalCost = Number(entry.totalCost) || 0;
                    if (shares > 0) {
                        normalizedStocks[entry.symbol.trim()] = { shares, totalCost };
                    }
                }
            }
            for (const key of Object.keys(user.investments.stocks)) {
                if (!/^\d+$/.test(key)) {
                    const val = user.investments.stocks[key];
                    if (val && typeof val === 'object' && Number(val.shares) > 0) {
                        normalizedStocks[key] = {
                            shares: Number(val.shares) || 0,
                            totalCost: Number(val.totalCost) || 0
                        };
                    }
                }
            }
        }
        user.investments.stocks = normalizedStocks;
    }
    if (!Array.isArray(user.investments.stockMarket) || user.investments.stockMarket.length === 0) {
        user.investments.stockMarket = JSON.parse(JSON.stringify(INITIAL_STOCKS));
    }
    if (!Array.isArray(user.investments.blogPosts)) user.investments.blogPosts = [];
    
    // Ensure all initial stocks are present in market
    INITIAL_STOCKS.forEach(initStock => {
        const existing = user.investments.stockMarket.find(s => s.symbol === initStock.symbol);
        if (!existing) {
            user.investments.stockMarket.push(JSON.parse(JSON.stringify(initStock)));
        } else {
            if (!existing.priceHistory) existing.priceHistory = [existing.price || initStock.basePrice];
        }
    });

    if (user.age >= 14 && user.investments.blogPosts.length === 0) {
        user.investments.blogPosts = generateInvestmentBlogPosts(user.investments.stockMarket, user.age);
    }
}

export function generateInvestmentBlogPosts(stockMarket, age) {
    const shuffled = [...BLOG_TEMPLATES].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, 3);
    
    return selected.map((tpl, i) => {
        const isBullish = Math.random() < 0.5;
        const data = isBullish ? tpl.bullish : tpl.bearish;
        const stock = stockMarket.find(s => s.symbol === tpl.symbol);

        return {
            id: `blog_${age}_${i}_${Date.now()}`,
            title: data.title,
            author: data.author,
            symbol: tpl.symbol,
            stockName: stock ? stock.name : tpl.symbol,
            sector: stock ? stock.sector : 'General',
            sentiment: isBullish ? 'bullish' : 'bearish',
            impact: data.impact,
            excerpt: data.excerpt,
            age: age
        };
    });
}

export function processInvestmentsAgeUp(user, { prisonYear = false } = {}) {
    const account = prisonYear ? null : user;
    ensureInvestmentState(user);

    // 1. High-Yield Savings compounding
    let savingsInterest = 0;
    if (user.investments.savings > 0) {
        savingsInterest = Math.floor(user.investments.savings * savingsRate(account));
        user.investments.savings += savingsInterest;
        if (savingsInterest > 0) {
            addLog(`Your High-Yield Savings Account earned ${formatUsdBillionsPlus(savingsInterest)} in interest (${savingsLabel(account)} APY).`, 'good');
        }
    }

    // 2. Stock Market Annual Price Simulation
    const generalMarketDrift = (Math.random() - 0.47) * 0.08; // mild bullish market bias
    const activeBlogs = user.investments.blogPosts || [];
    let totalDividends = 0;

    user.investments.stockMarket.forEach(stock => {
        // Probabilistic blog rumor impact (~70% thesis plays out, 20% priced in, 10% reversal)
        const hint = activeBlogs.find(b => b.symbol === stock.symbol);
        let hintImpact = 0;
        if (hint && typeof hint.impact === 'number') {
            const rumorRoll = Math.random();
            if (rumorRoll < 0.70) {
                hintImpact = hint.impact * (0.6 + Math.random() * 0.4);
            } else if (rumorRoll < 0.90) {
                hintImpact = (Math.random() - 0.5) * 0.06;
            } else {
                hintImpact = -hint.impact * 0.5;
            }
        }

        const randomNoise = (Math.random() + Math.random() - 1.0) * (stock.volatility || 0.15);

        const totalPctChange = generalMarketDrift + randomNoise + hintImpact;
        const clampedChange = Math.max(-0.55, Math.min(0.75, totalPctChange));

        stock.prevPrice = stock.price;
        const newPrice = Math.max(2.50, Math.round((stock.price * (1 + clampedChange)) * 100) / 100);
        stock.price = newPrice;

        if (!stock.priceHistory) stock.priceHistory = [];
        stock.priceHistory.push(newPrice);
        if (stock.priceHistory.length > 8) {
            stock.priceHistory.shift();
        }

        // Dividend payout if user owns shares
        const holding = user.investments.stocks[stock.symbol];
        if (holding && holding.shares > 0 && stock.dividendYield > 0) {
            const divAmount = Math.floor(holding.shares * stock.price * stock.dividendYield);
            if (divAmount > 0) {
                user.money += divAmount;
                totalDividends += divAmount;
            }
        }
    });

    if (totalDividends > 0) {
        addLog(`Received ${formatUsdBillionsPlus(totalDividends)} in cash dividends from your stock portfolio!`, 'good');
    }

    // 3. Generate NEW blog posts for next year
    user.investments.blogPosts = generateInvestmentBlogPosts(user.investments.stockMarket, user.age);
    return { dividends: totalDividends, savingsInterest };
}

export function buyStock(user, symbol, quantity) {
    if (!isAlive(user)) return { success: false, msg: 'Cannot trade stocks while dead or at 0 HP.' };
    if (user.inPrison) return { success: false, msg: 'Cannot trade stocks while incarcerated.' };
    if (typeof user.age === 'number' && user.age < 14) return { success: false, msg: 'You must be at least 14 to trade stocks.' };
    ensureInvestmentState(user);
    const sharesToBuy = parseInt(quantity, 10);
    if (isNaN(sharesToBuy) || sharesToBuy <= 0) {
        return { success: false, msg: 'Invalid share quantity.' };
    }

    const stock = user.investments.stockMarket.find(s => s.symbol === symbol);
    if (!stock || !Number.isFinite(stock.price) || stock.price <= 0) {
        return { success: false, msg: 'Stock not found or unavailable.' };
    }

    const totalCost = Math.round(stock.price * sharesToBuy);
    if ((Number(user.money) || 0) < totalCost) {
        return { success: false, msg: `Insufficient funds. You need ${formatUsdBillionsPlus(totalCost)} to buy ${sharesToBuy} shares of ${symbol}.` };
    }

    user.money = (Number(user.money) || 0) - totalCost;
    user.hasInvested = true;
    if (!user.investments.stocks[symbol]) {
        user.investments.stocks[symbol] = { shares: 0, totalCost: 0 };
    }

    user.investments.stocks[symbol].shares += sharesToBuy;
    user.investments.stocks[symbol].totalCost = (Number(user.investments.stocks[symbol].totalCost) || 0) + totalCost;

    return {
        success: true,
        msg: `Successfully purchased ${sharesToBuy} shares of ${stock.name} (${symbol}) for ${formatUsdBillionsPlus(totalCost)}.`
    };
}

export function sellStock(user, symbol, quantity) {
    if (!isAlive(user)) return { success: false, msg: 'Cannot trade stocks while dead or at 0 HP.' };
    if (user.inPrison) return { success: false, msg: 'Cannot trade stocks while incarcerated.' };
    if (typeof user.age === 'number' && user.age < 14) return { success: false, msg: 'You must be at least 14 to trade stocks.' };
    ensureInvestmentState(user);
    const sharesToSell = parseInt(quantity, 10);
    if (isNaN(sharesToSell) || sharesToSell <= 0) {
        return { success: false, msg: 'Invalid share quantity.' };
    }

    const holding = user.investments.stocks[symbol];
    if (!holding || holding.shares < sharesToSell) {
        return { success: false, msg: `You do not own ${sharesToSell} shares of ${symbol}.` };
    }

    const stock = user.investments.stockMarket.find(s => s.symbol === symbol);
    if (!stock || !Number.isFinite(stock.price) || stock.price <= 0) {
        return { success: false, msg: 'Stock not found or unavailable.' };
    }

    const totalProceeds = Math.round(stock.price * sharesToSell);
    const safeTotalCost = Number.isFinite(Number(holding.totalCost)) ? Math.max(0, Number(holding.totalCost)) : 0;
    const avgCostPerShare = safeTotalCost / holding.shares;
    const costBasisRemoved = Math.round(avgCostPerShare * sharesToSell);
    const profit = totalProceeds - costBasisRemoved;
    const policyMod = Number(user.politicalCareer?.activePolicies?.taxModifier) || 0;
    const capitalGainsTax = profit > 0 ? calculateCapitalGainsTax(profit, user.country, policyMod) : 0;
    const netProceeds = totalProceeds - capitalGainsTax;

    user.money = (Number(user.money) || 0) + netProceeds;
    holding.shares -= sharesToSell;
    holding.totalCost = Math.max(0, safeTotalCost - costBasisRemoved);

    if (holding.shares <= 0) {
        delete user.investments.stocks[symbol];
    }

    const taxMsg = capitalGainsTax > 0 ? ` (${formatUsdBillionsPlus(capitalGainsTax)} capital gains tax withheld)` : '';
    return {
        success: true,
        capitalGainsTax,
        netProceeds,
        msg: `Successfully sold ${sharesToSell} shares of ${stock.name} (${symbol}) for ${formatUsdBillionsPlus(totalProceeds)}${taxMsg}.`
    };
}

export function depositSavings(user, amount) {
    if (!isAlive(user)) return { success: false, msg: 'Cannot manage savings while dead or at 0 HP.' };
    if (user.inPrison) return { success: false, msg: 'Cannot manage savings while incarcerated.' };
    if (typeof user.age === 'number' && user.age < 14) return { success: false, msg: 'You must be at least 14 to use a savings account.' };
    ensureInvestmentState(user);
    const depositAmt = parseInt(amount, 10);
    if (isNaN(depositAmt) || depositAmt <= 0) {
        return { success: false, msg: 'Invalid deposit amount.' };
    }

    if (user.money < depositAmt) {
        return { success: false, msg: 'Insufficient cash funds available.' };
    }

    user.money -= depositAmt;
    user.investments.savings += depositAmt;

    return {
        success: true,
        msg: `Deposited ${formatUsdBillionsPlus(depositAmt)} into High-Yield Savings.`
    };
}

export function withdrawSavings(user, amount) {
    if (!isAlive(user)) return { success: false, msg: 'Cannot manage savings while dead or at 0 HP.' };
    if (user.inPrison) return { success: false, msg: 'Cannot manage savings while incarcerated.' };
    if (typeof user.age === 'number' && user.age < 14) return { success: false, msg: 'You must be at least 14 to use a savings account.' };
    ensureInvestmentState(user);
    const withdrawAmt = parseInt(amount, 10);
    if (isNaN(withdrawAmt) || withdrawAmt <= 0) {
        return { success: false, msg: 'Invalid withdrawal amount.' };
    }

    if (user.investments.savings < withdrawAmt) {
        return { success: false, msg: 'Insufficient funds in High-Yield Savings.' };
    }

    user.investments.savings -= withdrawAmt;
    user.money += withdrawAmt;

    return {
        success: true,
        msg: `Withdrew ${formatUsdBillionsPlus(withdrawAmt)} from High-Yield Savings.`
    };
}
