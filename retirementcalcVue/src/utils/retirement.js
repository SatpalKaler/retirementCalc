/**
 * Pure retirement maths. No Vue, no DOM, so it can be tested with `node --test`.
 * Formulas and rates are unchanged from the original calculator.
 */

export const RATES = Object.freeze({
  retirementAccountAnnual: 0.05,
  investmentAnnual: 0.10,
  inflationAnnual: 0.03,
  compoundingPerYear: 12,
  defaultPassiveRatePercent: 4.0,
  burgerCost1993: 5.0,
  projectionCapMonths: 1200, // principal longevity is capped at 100 years
})

/** Turn a text-field value ("1,250.50", "", null) into a finite number. */
export const toNumber = (value) => {
  const n = Number(String(value ?? '').replace(/,/g, '').trim())
  return Number.isFinite(n) ? n : 0
}

/**
 * A = P(1 + r/n)^(nt) + PMT * ((1 + r/n)^(nt) - 1) / (r/n)
 * r must be non-zero (all callers use fixed positive rates).
 */
export const futureValue = (P, r, n, t, PMT) => {
  const growth = Math.pow(1 + r / n, n * t)
  return P * growth + PMT * ((growth - 1) / (r / n))
}

/** Deflate a future amount back to today's money: FV / (1 + i)^t */
export const deflate = (amount, years, inflation = RATES.inflationAnnual) =>
  amount / Math.pow(1 + inflation, years)

/**
 * Projection for the Retirement Account and Investments.
 * Years never go negative; the form warns when retirement age <= current age.
 */
export function computeProjection(inputs) {
  const years = Math.max(0, toNumber(inputs.retirementAge) - toNumber(inputs.currentAge))
  const n = RATES.compoundingPerYear

  const account = futureValue(
    toNumber(inputs.currentRetirementAccount),
    RATES.retirementAccountAnnual, n, years,
    toNumber(inputs.monthlyRetirementAccountContribution),
  )
  const investments = futureValue(
    toNumber(inputs.currentInvestments),
    RATES.investmentAnnual, n, years,
    toNumber(inputs.monthlyInvestments),
  )

  const realAccount = deflate(account, years)
  const realInvestments = deflate(investments, years)

  return {
    years,
    account,
    investments,
    netWorth: account + investments,
    realAccount,
    realInvestments,
    realNetWorth: realAccount + realInvestments,
  }
}

/**
 * Passive income from the nominal net worth at a given annual rate (percent).
 * principalYears is Infinity when the principal is untouched, otherwise whole years
 * until the principal runs out (capped at 100 years).
 */
export function computePassiveIncome({ netWorth, realNetWorth, ratePercent, withdrawal, years }) {
  const rate = toNumber(ratePercent) / 100
  const monthlyWithdrawal = toNumber(withdrawal)
  const monthlyIncome = (netWorth * rate) / 12
  const realMonthlyIncome = (realNetWorth * rate) / 12
  const sustainable = monthlyIncome >= monthlyWithdrawal || monthlyWithdrawal === 0

  let principalYears = Infinity
  if (!sustainable) {
    const monthlyRate = rate / 12
    let remaining = netWorth
    let months = 0
    while (remaining > 0 && months < RATES.projectionCapMonths) {
      remaining = remaining + remaining * monthlyRate - monthlyWithdrawal
      months++
    }
    principalYears = Math.floor(months / 12)
  }

  return {
    monthlyIncome,
    realMonthlyIncome,
    sustainable,
    principalYears,
    todayValueOfWithdrawal: monthlyWithdrawal / Math.pow(1 + RATES.inflationAnnual, years),
  }
}

/** Burger in today's money vs the 1993 price, using the same 3% inflation. */
export function burgerCosts(yearsSince1993, yearsToRetirement) {
  const currentBurgerCost = RATES.burgerCost1993 * Math.pow(1 + RATES.inflationAnnual, yearsSince1993)
  const futureBurgerCost = currentBurgerCost * Math.pow(1 + RATES.inflationAnnual, yearsToRetirement)
  return { currentBurgerCost, futureBurgerCost }
}
