import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  RATES,
  toNumber,
  futureValue,
  deflate,
  computeProjection,
  computePassiveIncome,
  burgerCosts,
  runOutAge,
  monthsUntilDepleted,
} from '../src/utils/retirement.js'

const close = (actual, expected, eps = 1e-6) =>
  assert.ok(Math.abs(actual - expected) < eps, `expected ${expected}, got ${actual}`)

test('toNumber accepts commas and blanks, and never returns NaN', () => {
  assert.equal(toNumber('1,250.50'), 1250.5)
  assert.equal(toNumber(' 42 '), 42)
  assert.equal(toNumber(''), 0)
  assert.equal(toNumber(null), 0)
  assert.equal(toNumber('abc'), 0)
  assert.equal(toNumber(Infinity), 0)
})

test('futureValue matches the closed-form compound interest formula', () => {
  // 1000 at 5% compounded monthly for 1 year = 1000 * (1 + 0.05/12)^12
  close(futureValue(1000, 0.05, 12, 1, 0), 1000 * Math.pow(1 + 0.05 / 12, 12))
  // 100/month, no lump sum, 10 years at 10%: PMT * ((1+r/n)^(nt) - 1)/(r/n)
  const g = Math.pow(1 + 0.1 / 12, 120)
  close(futureValue(0, 0.1, 12, 10, 100), 100 * ((g - 1) / (0.1 / 12)))
})

test('deflate divides by (1 + inflation)^years', () => {
  close(deflate(1000 * (1 + RATES.inflationAnnual), 1), 1000)
  close(deflate(1000, 0), 1000)
})

test('computeProjection uses the age gap and original rates', () => {
  const p = computeProjection({
    currentAge: '30',
    retirementAge: '60',
    currentRetirementAccount: '50,000',
    monthlyRetirementAccountContribution: '1,000',
    currentInvestments: '20,000',
    monthlyInvestments: '500',
  })
  assert.equal(p.years, 30)
  close(p.account, futureValue(50000, RATES.retirementAccountAnnual, 12, 30, 1000))
  close(p.investments, futureValue(20000, RATES.investmentAnnual, 12, 30, 500))
  close(p.netWorth, p.account + p.investments)
  close(p.realNetWorth, deflate(p.netWorth, 30))
})

test('computeProjection clamps negative years to zero', () => {
  const p = computeProjection({
    currentAge: 40,
    retirementAge: 30,
    currentRetirementAccount: 1000,
    monthlyRetirementAccountContribution: 500,
    currentInvestments: 0,
    monthlyInvestments: 0,
  })
  assert.equal(p.years, 0)
  close(p.account, 1000)
  close(p.realNetWorth, 1000)
})

test('passive income: sustainable when interest covers the withdrawal', () => {
  const r = computePassiveIncome({
    netWorth: 1_000_000, realNetWorth: 500_000, ratePercent: 4, withdrawal: 3000, years: 20,
  })
  close(r.monthlyIncome, 1_000_000 * 0.04 / 12)
  assert.equal(r.sustainable, true)
  assert.equal(r.principalYears, Infinity)
})

test('passive income: zero withdrawal is always sustainable', () => {
  const r = computePassiveIncome({ netWorth: 0, realNetWorth: 0, ratePercent: 4, withdrawal: 0, years: 0 })
  assert.equal(r.sustainable, true)
  assert.equal(r.principalYears, Infinity)
})

test('passive income: principal years matches the annuity formula', () => {
  // n = -ln(1 - P*r/W) / ln(1 + r); loop runs ceil(n) months, reported as floor(months / 12)
  const P = 1_000_000
  const r = 0.04 / 12
  const W = 10_000
  const n = -Math.log(1 - (P * r) / W) / Math.log(1 + r)
  const expectedYears = Math.floor(Math.ceil(n) / 12)
  const out = computePassiveIncome({ netWorth: P, realNetWorth: P, ratePercent: 4, withdrawal: W, years: 0 })
  assert.equal(out.sustainable, false)
  assert.equal(out.principalYears, expectedYears)
  assert.equal(out.principalYears, 10)
})

test('passive income: principal longevity caps at 100 years', () => {
  const out = computePassiveIncome({ netWorth: 1_000_000, realNetWorth: 1, ratePercent: 4, withdrawal: 3334, years: 0 })
  assert.ok(out.principalYears <= 100)
})

test('passive income: empty principal with a withdrawal depletes immediately', () => {
  const out = computePassiveIncome({ netWorth: 0, realNetWorth: 0, ratePercent: 4, withdrawal: 500, years: 0 })
  assert.equal(out.sustainable, false)
  assert.equal(out.principalYears, 0)
})

test('burgerCosts: 1993 RM5 burger at the app inflation rate', () => {
  const { currentBurgerCost, futureBurgerCost } = burgerCosts(33, 10)
  close(currentBurgerCost, 5 * Math.pow(1 + RATES.inflationAnnual, 33))
  close(futureBurgerCost, currentBurgerCost * Math.pow(1 + RATES.inflationAnnual, 10))
})

test('indexed withdrawals: same first-year amount runs out sooner than flat ones', () => {
  const out = computePassiveIncome({ netWorth: 1_000_000, realNetWorth: 1, ratePercent: 4, withdrawal: 10_000, years: 0 })
  assert.equal(out.principalYears, 10)
  assert.ok(out.indexedPrincipalYears > 0)
  assert.ok(out.indexedPrincipalYears < out.principalYears, `${out.indexedPrincipalYears} should be < ${out.principalYears}`)
})

test('indexed withdrawals: a flat amount that interest covers can still outlast the cap when it rises', () => {
  // Flat RM3,000 is covered by interest (never runs out), but rising with inflation it
  // lasts past the 100-year cap at this balance (holds at 2.5% inflation too).
  const out = computePassiveIncome({ netWorth: 2_582_637.80, realNetWorth: 1, ratePercent: 4, withdrawal: 3000, years: 30 })
  assert.equal(out.sustainable, true)
  assert.equal(out.principalYears, Infinity)
  assert.equal(out.indexedCapped, true)
  assert.equal(out.indexedPrincipalYears, 100)
})

test('monthsUntilDepleted (indexed) matches a direct year-by-year loop', () => {
  const P = 1_500_000, rate = 4, W = 6000
  const r = rate / 100 / 12
  let bal = P, m = 0
  while (bal > 0 && m < 1200) {
    bal = bal * (1 + r) - W * Math.pow(1 + RATES.inflationAnnual, Math.floor(m / 12))
    m++
  }
  const got = monthsUntilDepleted({ principal: P, annualRatePercent: rate, withdrawal: W, indexed: true })
  assert.equal(got.months, m)
  assert.equal(got.capped, false)
})

test('zero withdrawal never runs out, flat or indexed', () => {
  const out = computePassiveIncome({ netWorth: 500_000, realNetWorth: 300_000, ratePercent: 4, withdrawal: 0, years: 20 })
  assert.equal(out.principalYears, Infinity)
  assert.equal(out.indexedPrincipalYears, Infinity)
})

test('runOutAge: retirement age plus years of withdrawals', () => {
  assert.equal(runOutAge(50, 45), 95)
  assert.equal(runOutAge(50, 0), 50)
  assert.equal(runOutAge(0, 45), null)
  assert.equal(runOutAge(50, Infinity), null)
})

test('todayValueOfWithdrawal discounts the first-year amount by inflation', () => {
  const out = computePassiveIncome({ netWorth: 1, realNetWorth: 1, ratePercent: 4, withdrawal: 3000, years: 30 })
  close(out.todayValueOfWithdrawal, 3000 / Math.pow(1 + RATES.inflationAnnual, 30))
})
