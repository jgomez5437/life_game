// Use the same liquidation values for the ledger, life log, eulogy and heirs.
function amount(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

function positive(value) {
    return Math.max(0, amount(value));
}

export function balanceSheet(user) {
    const assets = Array.isArray(user.assets) ? user.assets : [];
    const cash = amount(user.money);
    const savingsBalance = positive(user.investments?.savings);
    const studentLoanBalance = positive(user.studentLoans);
    const businessCash = user.hasBusiness ? positive(user.compCash) : 0;
    const corporateDebt = user.hasBusiness ? positive(user.corporateDebt?.principal) : 0;

    const properties = assets.filter(a => a?.category === 'property');
    const vehicles = assets.filter(a => a?.category === 'vehicle');
    const jewelry = assets.filter(a => a?.category === 'jewelry');
    const other = assets.filter(a => a && !['property', 'vehicle', 'jewelry'].includes(a.category));
    const gross = items => items.reduce((sum, a) => sum + positive(a.value), 0);
    const propGrossVal = gross(properties);
    const vehGrossVal = gross(vehicles);
    const jewelryVal = gross(jewelry);
    const otherAssetValue = gross(other);
    const propDebt = properties.reduce((sum, p) => sum + positive(p.mortgage?.remainingBalance), 0);
    const vehDebt = vehicles.reduce((sum, v) => sum + positive(v.loan?.remainingBalance), 0);

    let stockPortfolioVal = 0;
    const priced = new Set();
    const { stocks, stockMarket } = user.investments || {};
    if (stocks && Array.isArray(stockMarket)) {
        for (const stock of stockMarket) {
            if (!stock?.symbol || priced.has(stock.symbol) || !(positive(stock.price) > 0)) continue;
            const shares = positive(stocks[stock.symbol]?.shares);
            if (!shares) continue;
            stockPortfolioVal += Math.round(amount(shares * stock.price));
            priced.add(stock.symbol);
        }
    }

    const totalAssets = Math.max(0, cash) + savingsBalance + stockPortfolioVal +
        propGrossVal + vehGrossVal + jewelryVal + otherAssetValue + businessCash;
    const totalLiabilities = Math.max(0, -cash) + propDebt + vehDebt + studentLoanBalance + corporateDebt;
    return {
        cash, savingsBalance, stockPortfolioVal, ownedStockCount: priced.size, studentLoanBalance,
        properties, propGrossVal, propDebt, propEquity: propGrossVal - propDebt,
        vehicles, vehGrossVal, vehDebt, vehEquity: vehGrossVal - vehDebt,
        jewelry, jewelryVal, otherAssetValue, businessCash, corporateDebt,
        totalAssets, totalLiabilities, totalNetWorth: totalAssets - totalLiabilities
    };
}
