/**
 * Pure retirement maths. No Vue, no DOM, so it can be tested with `node --test`.
 * Formulas and rates are unchanged from the original calculator.
 */

export const RATES = Object.freeze({
  retirementAccountAnnual: 0.055,
  investmentAnnual: 0.10,
  inflationAnnual: 0.025,
  compoundingPerYear: 12,
  defaultPassiveRatePercent: 4.0,
  burgerCost1993: 5.0,
  projectionCapMonths: 1200, // withdrawal runs are capped at 100 years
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
 * Months until the principal is used up. Each month: interest is added, then the
 * withdrawal is taken. With `indexed`, the withdrawal rises with inflation once
 * per year of retirement (year 1 = the entered amount).
 * Returns { months, capped }; capped means it lasted the full projection cap.
 */
export function monthsUntilDepleted({ principal, annualRatePercent, withdrawal, indexed = false }) {
  const monthlyRate = toNumber(annualRatePercent) / 100 / 12
  const firstYear = toNumber(withdrawal)
  let remaining = toNumber(principal)
  let months = 0
  while (remaining > 0 && months < RATES.projectionCapMonths) {
    const payment = indexed
      ? firstYear * Math.pow(1 + RATES.inflationAnnual, Math.floor(months / 12))
      : firstYear
    remaining = remaining + remaining * monthlyRate - payment
    months++
  }
  return { months, capped: remaining > 0 }
}

/**
 * Passive income from the nominal net worth at a given annual rate (percent).
 *
 * `withdrawal` is the monthly amount in the first year of retirement, in nominal RM.
 * - principalYears: flat withdrawals (same RM every month). Infinity when interest
 *   covers the withdrawal; otherwise whole years until the principal runs out.
 * - indexedPrincipalYears: withdrawals rise with inflation each year. Infinity when
 *   the withdrawal is zero.
 * Either run is capped at 100 years; flatCapped / indexedCapped say so.
 */
export function computePassiveIncome({ netWorth, realNetWorth, ratePercent, withdrawal, years }) {
  const rate = toNumber(ratePercent)
  const monthlyWithdrawal = toNumber(withdrawal)
  const monthlyIncome = (netWorth * (rate / 100)) / 12
  const realMonthlyIncome = (realNetWorth * (rate / 100)) / 12
  const sustainable = monthlyIncome >= monthlyWithdrawal || monthlyWithdrawal === 0

  let principalYears = Infinity
  let flatCapped = false
  if (!sustainable) {
    const flat = monthsUntilDepleted({ principal: netWorth, annualRatePercent: rate, withdrawal: monthlyWithdrawal })
    principalYears = Math.floor(flat.months / 12)
    flatCapped = flat.capped
  }

  let indexedPrincipalYears = Infinity
  let indexedCapped = false
  if (monthlyWithdrawal > 0) {
    const indexed = monthsUntilDepleted({
      principal: netWorth, annualRatePercent: rate, withdrawal: monthlyWithdrawal, indexed: true,
    })
    indexedCapped = indexed.capped
    indexedPrincipalYears = Math.floor(indexed.months / 12)
  }

  return {
    monthlyIncome,
    realMonthlyIncome,
    sustainable,
    principalYears,
    flatCapped,
    indexedPrincipalYears,
    indexedCapped,
    todayValueOfWithdrawal: monthlyWithdrawal / Math.pow(1 + RATES.inflationAnnual, years),
  }
}

/**
 * Age when the money runs out, counting withdrawals from retirementAge.
 * Returns null when there is no retirement age yet or the run never ends.
 */
export function runOutAge(retirementAge, yearsOfWithdrawals) {
  const age = toNumber(retirementAge)
  if (age <= 0 || !Number.isFinite(yearsOfWithdrawals)) return null
  return age + yearsOfWithdrawals
}

/** Burger in today's money vs the 1993 price, using the same inflation rate. */
export function burgerCosts(yearsSince1993, yearsToRetirement) {
  const currentBurgerCost = RATES.burgerCost1993 * Math.pow(1 + RATES.inflationAnnual, yearsSince1993)
  const futureBurgerCost = currentBurgerCost * Math.pow(1 + RATES.inflationAnnual, yearsToRetirement)
  return { currentBurgerCost, futureBurgerCost }
}
