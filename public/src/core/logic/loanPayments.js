// Both kinds of secured debt keep accruing during a prison sentence.
export function processLoanYear(loan) {
    let balance = Number(loan.remainingBalance);
    if (!Number.isFinite(balance) || balance <= 0) return 0;

    const rate = Number(loan.annualRate ?? 0.065);
    const monthlyRate = (Number.isFinite(rate) && rate >= 0 ? rate : 0.065) / 12;
    let installment = Number(loan.monthlyPayment);
    if (!Number.isFinite(installment) || installment <= 0) {
        installment = Math.max(100, Math.round(balance * (monthlyRate + 0.005)));
    }

    let paid = 0;
    for (let month = 0; month < 12 && balance > 0; month++) {
        const interest = balance * monthlyRate;
        // Keep legacy loans with undersized installments amortizing.
        const due = installment <= interest ? Math.ceil(interest) + 1 : installment;
        const payment = Math.min(balance + interest, due);
        balance = balance + interest - payment;
        paid += payment;
    }
    loan.remainingBalance = Math.round(balance);
    return Math.round(paid);
}
