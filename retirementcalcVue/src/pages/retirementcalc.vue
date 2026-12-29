<template>
  <div class="rc-page">
    <div class="rc-shell">
      <header class="rc-header">
        <div>
          <p class="rc-eyebrow">Plan your retirement</p>
          <h1 class="rc-title">Retirement Calculator</h1>
        </div>
        <v-btn
          class="rc-theme-toggle"
          :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          variant="tonal"
          color="primary"
          size="large"
          :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
          @click="toggleTheme"
        />
      </header>

      <!-- 1. Inputs -->
      <section class="rc-card rc-surface" aria-labelledby="inputs-heading">
        <h2 id="inputs-heading" class="rc-section-title">
          <v-icon icon="mdi-tune-variant" size="small" />
          Your numbers
        </h2>

        <v-row dense>
          <v-col cols="12" sm="2">
            <v-text-field
              v-model="form.currency"
              label="Currency"
              maxlength="5"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>
          <v-col cols="6" sm="5">
            <v-text-field
              v-model="form.currentAge"
              label="Current age"
              inputmode="numeric"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>
          <v-col cols="6" sm="5">
            <v-text-field
              v-model="form.retirementAge"
              label="Retirement age"
              inputmode="numeric"
              autocomplete="off"
              :error="yearsInvalid"
              :error-messages="yearsInvalid ? ['Must be later than your current age'] : []"
              v-bind="fieldProps"
            />
          </v-col>

          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.currentRetirementAccount"
              :label="`Retirement account balance (${form.currency})`"
              prepend-inner-icon="mdi-bank-outline"
              inputmode="decimal"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.monthlyRetirementAccountContribution"
              :label="`Monthly contribution (${form.currency})`"
              prepend-inner-icon="mdi-bank-outline"
              inputmode="decimal"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>

          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.currentInvestments"
              :label="`Investments balance (${form.currency})`"
              prepend-inner-icon="mdi-chart-line"
              inputmode="decimal"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.monthlyInvestments"
              :label="`Monthly investment (${form.currency})`"
              prepend-inner-icon="mdi-chart-line"
              inputmode="decimal"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>
        </v-row>
      </section>

      <!-- 2. Result -->
      <section class="rc-card rc-hero" aria-labelledby="result-heading">
        <p id="result-heading" class="rc-eyebrow">Inflation-adjusted net worth</p>
        <p class="rc-note">{{ projectionNote }}</p>

        <div class="rc-hero-value">{{ format(shown.realNetWorth) }}</div>
        <p class="rc-note rc-hero-nominal">
          Nominal net worth at retirement: <strong>{{ format(shown.netWorth) }}</strong>
        </p>

        <div class="rc-tiles">
          <div class="rc-tile">
            <span class="rc-tile-label">Retirement account</span>
            <span class="rc-tile-value">{{ format(shown.realAccount) }}</span>
            <span class="rc-tile-sub">Nominal {{ format(shown.account) }}</span>
          </div>
          <div class="rc-tile">
            <span class="rc-tile-label">Investments</span>
            <span class="rc-tile-value">{{ format(shown.realInvestments) }}</span>
            <span class="rc-tile-sub">Nominal {{ format(shown.investments) }}</span>
          </div>
        </div>

        <v-alert type="info" variant="tonal" density="comfortable" class="rc-alert">
          You will have <strong>{{ format(projection.netWorth) }}</strong> in your accounts, but it will be worth
          <strong>{{ format(projection.realNetWorth) }}</strong> when adjusted for inflation. This is your actual purchasing power.
        </v-alert>

        <v-btn
          class="rc-save"
          color="primary"
          variant="flat"
          size="large"
          prepend-icon="mdi-image-outline"
          :loading="saving"
          :disabled="saving"
          @click="saveAsJpeg"
        >
          Save as JPEG
        </v-btn>
      </section>

      <!-- 3. Passive income -->
      <section class="rc-card rc-surface" aria-labelledby="passive-heading">
        <h2 id="passive-heading" class="rc-section-title">
          <v-icon icon="mdi-cash-multiple" size="small" />
          Passive income
        </h2>
        <p class="rc-muted">
          How much monthly income your retirement savings could generate if invested in safe instruments.
        </p>

        <v-row dense>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.passiveRate"
              label="Annual interest rate (%)"
              inputmode="decimal"
              autocomplete="off"
              suffix="%"
              v-bind="fieldProps"
            />
          </v-col>
          <v-col cols="12" sm="6">
            <v-text-field
              v-model="form.monthlyWithdrawal"
              :label="`Monthly withdrawal in first retirement year (${form.currency})`"
              :hint="withdrawalHint"
              persistent-hint
              inputmode="decimal"
              autocomplete="off"
              v-bind="fieldProps"
            />
          </v-col>
        </v-row>

        <div class="rc-stats">
          <div class="rc-stat">
            <span class="rc-stat-label">Monthly interest income</span>
            <span class="rc-stat-value">{{ format(passive.monthlyIncome) }}</span>
            <span class="rc-stat-sub">
              Based on {{ toNumber(form.passiveRate) }}% a year on {{ format(projection.netWorth) }}
            </span>
          </div>
          <div class="rc-stat">
            <span class="rc-stat-label">Money runs out</span>
            <span class="rc-stat-value" :class="longevityClass">{{ longevityText }}</span>
            <span class="rc-stat-sub">{{ longevitySub }}</span>
            <span class="rc-stat-alt">{{ indexedLine }}</span>
          </div>
        </div>

        <v-alert :type="passiveAlertType" variant="tonal" density="comfortable" class="rc-alert">
          {{ passiveMessage }}
        </v-alert>
      </section>

      <!-- 4. Explanations -->
      <v-expansion-panels variant="accordion" class="rc-panels">
        <v-expansion-panel title="How inflation works" rounded="xl">
          <v-expansion-panel-text>
            <InflationExplanation
              :years-since-1993="yearsSince1993"
              :current-burger-cost="burger.currentBurgerCost"
              :future-burger-cost="burger.futureBurgerCost"
              :net-worth="projection.netWorth"
              :real-net-worth="projection.realNetWorth"
              :years-to-retirement="years"
              :currency="form.currency"
            />
          </v-expansion-panel-text>
        </v-expansion-panel>

        <v-expansion-panel title="Assumptions and formulas" rounded="xl">
          <v-expansion-panel-text>
            <div class="rc-block-title">Disclaimer</div>
            <p class="text-body-2 mb-4">
              This calculator provides an estimate based on the inputs and assumptions provided. Actual results may vary.
              <br><br>
              Please don't hunt me down in {{ years }} years.
            </p>

            <div class="rc-block-title">Assumptions</div>
            <ul class="rc-list">
              <li v-for="(value, label) in assumptions" :key="label">
                {{ label }}: <strong>{{ value }}</strong>
              </li>
            </ul>

            <div class="rc-block-title">Formulas</div>
            <p class="rc-formula-label">Future value (FV)</p>
            <code class="rc-formula">A = P(1 + r/n)^(nt) + PMT((1 + r/n)^(nt) - 1)/(r/n)</code>
            <p class="text-body-2 mb-4">
              P = present value, r = annual interest rate, n = compounding periods per year,
              t = years, PMT = payment per period.
            </p>

            <p class="rc-formula-label">Inflation-adjusted value</p>
            <code class="rc-formula">FV_adjusted = FV / (1 + i)^t</code>
            <p class="text-body-2 mb-4">
              FV_adjusted = future value in today's money, i = inflation rate, t = years.
            </p>

            <div class="rc-block-title">References</div>
            <ul class="rc-list">
              <li v-for="link in references" :key="link.url">
                <a :href="link.url" target="_blank" rel="noopener">{{ link.text }}</a>
              </li>
            </ul>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <v-snackbar v-model="snackbar.show" :color="snackbar.color" location="bottom" :timeout="3500">
        {{ snackbar.text }}
      </v-snackbar>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onBeforeUnmount } from 'vue'
import { useTheme } from 'vuetify'
import InflationExplanation from '@/components/inflation.vue'
import { THEME_STORAGE_KEY } from '@/plugins/vuetify'
import {
  RATES,
  toNumber,
  computeProjection,
  computePassiveIncome,
  burgerCosts,
  runOutAge,
} from '@/utils/retirement'
import { renderProjectionJpeg, downloadBlob } from '@/utils/exportJpeg'

// Shared props for every text field: 16px text (no iOS zoom), 48px+ touch targets.
const fieldProps = {
  variant: 'outlined',
  density: 'comfortable',
  color: 'primary',
  hideDetails: 'auto',
}

// Inputs are kept as typed strings; every calculation goes through toNumber().
const form = reactive({
  currency: 'RM',
  currentAge: '',
  retirementAge: '',
  currentRetirementAccount: '',
  monthlyRetirementAccountContribution: '',
  currentInvestments: '',
  monthlyInvestments: '',
  passiveRate: String(RATES.defaultPassiveRatePercent),
  monthlyWithdrawal: '',
})

const yearsSince1993 = computed(() => new Date().getFullYear() - 1993)

const projection = computed(() => computeProjection(form))
const years = computed(() => projection.value.years)

const yearsInvalid = computed(() => {
  const age = toNumber(form.currentAge)
  const retire = toNumber(form.retirementAge)
  return age > 0 && retire > 0 && retire <= age
})

const passive = computed(() => computePassiveIncome({
  netWorth: projection.value.netWorth,
  realNetWorth: projection.value.realNetWorth,
  ratePercent: form.passiveRate,
  withdrawal: form.monthlyWithdrawal,
  years: years.value,
}))

const burger = computed(() => burgerCosts(yearsSince1993.value, years.value))

const inflationPercent = RATES.inflationAnnual * 100

const projectionNote = computed(() => (
  years.value > 0
    ? `Over ${years.value} years, at ${inflationPercent}% inflation a year`
    : 'Enter your current and retirement ages to see a projection'
))

// Formatting: same output as before, now driven by the typed currency.
const format = (value) => `${form.currency}${Number(value).toLocaleString(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})}`

// Passive income. The entered withdrawal is the nominal monthly amount in the first
// retirement year; the card and hint also show what that is in today's money.
const withdrawalAmount = computed(() => toNumber(form.monthlyWithdrawal))
const ageAt = (yearsOfWithdrawals) => runOutAge(form.retirementAge, yearsOfWithdrawals)

const withdrawalHint = computed(() => (
  `Today's money: ${format(passive.value.todayValueOfWithdrawal)} a month, at ${inflationPercent}% inflation`
))

const longevityText = computed(() => {
  const p = passive.value
  if (p.sustainable) return 'Indefinite'
  if (p.flatCapped) return '100+ years'
  const age = ageAt(p.principalYears)
  return age === null ? `${p.principalYears} years` : `Age ${age}`
})
const longevitySub = computed(() => {
  const p = passive.value
  if (p.sustainable) return `Interest covers ${format(withdrawalAmount.value)} a month, flat`
  const span = p.flatCapped ? 'Over 100' : `${p.principalYears}`
  return `${span} years of ${format(withdrawalAmount.value)} a month, flat`
})

// If the withdrawal rises with inflation each year, the same first-year amount runs out sooner.
const indexedLine = computed(() => {
  const p = passive.value
  const rise = `If withdrawals rise ${inflationPercent}% a year`
  if (p.indexedPrincipalYears === Infinity) return `${rise}: never runs out`
  if (p.indexedCapped) return `${rise}: lasts over 100 years`
  const age = ageAt(p.indexedPrincipalYears)
  return age === null
    ? `${rise}: runs out after ${p.indexedPrincipalYears} years`
    : `${rise}: runs out at age ${age}, after ${p.indexedPrincipalYears} years`
})
/** "at age 95, after 45 years" / "after 45 years" / "after more than 100 years" */
function runOutDescription(years, capped) {
  if (capped) return 'after more than 100 years'
  const age = ageAt(years)
  return age === null ? `after ${years} years` : `at age ${age}, after ${years} years`
}

const longevityClass = computed(() => {
  const p = passive.value
  if (p.sustainable || p.principalYears > 30) return 'rc-good'
  if (p.principalYears > 15) return 'rc-warn'
  return 'rc-bad'
})
const passiveAlertType = computed(() => {
  const p = passive.value
  if (p.sustainable) return 'success'
  return p.principalYears > 20 ? 'info' : 'warning'
})
const passiveStatusColor = computed(() => {
  const c = longevityClass.value
  return c === 'rc-good' ? 'good' : c === 'rc-warn' ? 'warn' : 'bad'
})
const passiveMessage = computed(() => {
  const p = passive.value
  const withdrawal = toNumber(form.monthlyWithdrawal)
  if (p.sustainable) {
    return `Living off interest alone, you can withdraw up to ${format(p.monthlyIncome)} monthly without depleting your principal. This is equivalent to ${format(p.realMonthlyIncome)} in today's value.`
  }
  const todayValue = format(p.todayValueOfWithdrawal)
  const tail = `Note that this withdrawal amount would be equivalent to ${todayValue} in today's dollars.`
  if (p.flatCapped) {
    return `At your desired withdrawal rate of ${format(withdrawal)} monthly, your principal will last more than 100 years. ${tail}`
  }
  const age = ageAt(p.principalYears)
  const when = age === null ? '' : `, around age ${age}`
  return `At your desired withdrawal rate of ${format(withdrawal)} monthly, your principal will be depleted in approximately ${p.principalYears} years${when}. ${tail}`
})

const assumptions = {
  'Retirement account annual return': '5%',
  'Investment annual return': '10%',
  'Inflation rate (past & future)': `${inflationPercent}%`,
  'Compounding frequency': 'Monthly',
  'Passive income default rate': `${RATES.defaultPassiveRatePercent}%`,
}

const references = [
  { text: 'CPI Inflation Calculator', url: 'https://www.dosm.gov.my/cpi_calc/index.php' },
  { text: 'Compound Interest Calculator', url: 'https://www.thecalculatorsite.com/finance/calculators/compound-interest-formula' },
  { text: 'Compound Interest (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Compound_interest' },
  { text: 'Future Value (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Future_value' },
]

// Count-up animation. It replaces the old random-jitter timers, which could overlap
// when inputs changed quickly. Users with reduced motion see the final value at once.
const TWEEN_KEYS = ['realNetWorth', 'realAccount', 'realInvestments', 'netWorth', 'account', 'investments']
const shown = reactive(Object.fromEntries(TWEEN_KEYS.map((key) => [key, 0])))

const results = computed(() => {
  const p = projection.value
  return {
    realNetWorth: p.realNetWorth,
    realAccount: p.realAccount,
    realInvestments: p.realInvestments,
    netWorth: p.netWorth,
    account: p.account,
    investments: p.investments,
  }
})

const prefersReducedMotion = () => (
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
)

let frameId = 0
function tweenTo(target) {
  cancelAnimationFrame(frameId)
  const from = { ...shown }
  const duration = prefersReducedMotion() ? 0 : 600
  const start = performance.now()
  const step = (now) => {
    const t = duration === 0 ? 1 : Math.min(1, (now - start) / duration)
    const eased = 1 - Math.pow(1 - t, 3)
    for (const key of TWEEN_KEYS) {
      shown[key] = from[key] + (target[key] - from[key]) * eased
    }
    if (t < 1) frameId = requestAnimationFrame(step)
  }
  frameId = requestAnimationFrame(step)
}

watch(results, tweenTo, { immediate: true })
onBeforeUnmount(() => cancelAnimationFrame(frameId))

// Theme: dark by default (as before), and the choice is remembered on this device.
const theme = useTheme()
const isDark = computed(() => theme.global.current.value.dark)

function toggleTheme() {
  const next = isDark.value ? 'light' : 'dark'
  theme.global.name.value = next
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next)
  } catch {
    // Private mode can block storage; the switch still works for this visit.
  }
}

// Save as JPEG. The image is drawn from the final numbers, not the animated ones.
const saving = ref(false)
const snackbar = reactive({ show: false, text: '', color: 'success' })

const isoDate = (date) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function buildCard() {
  const p = projection.value
  const pa = passive.value
  const now = new Date()
  const age = toNumber(form.currentAge)
  const retire = toNumber(form.retirementAge)
  return {
    theme: isDark.value ? 'dark' : 'light',
    subtitle: years.value > 0
      ? `Age ${age} to ${retire} \u00B7 ${years.value} years to go`
      : 'Ages not set yet',
    heroNote: `Over ${years.value} years, at ${inflationPercent}% inflation a year`,
    values: {
      realNetWorth: format(p.realNetWorth),
      netWorth: format(p.netWorth),
      realAccount: format(p.realAccount),
      account: format(p.account),
      realInvestments: format(p.realInvestments),
      investments: format(p.investments),
    },
    passive: {
      title: `Passive income at ${toNumber(form.passiveRate)}% a year`,
      monthlyValue: `${format(pa.monthlyIncome)} a month`,
      longevity: pa.sustainable
        ? 'Money lasts indefinitely'
        : `Money runs out ${runOutDescription(pa.principalYears, pa.flatCapped)}`,
      extra: [
        `Withdrawal of ${format(withdrawalAmount.value)} a month is about ${format(pa.todayValueOfWithdrawal)} in today's money`,
        indexedLine.value,
      ],
      statusColor: passiveStatusColor.value,
      message: passiveMessage.value,
    },
    footerLine: `retirementcalc.vercel.app \u00B7 ${now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
    generatedOn: now,
  }
}

async function saveAsJpeg() {
  saving.value = true
  try {
    const card = buildCard()
    const blob = await renderProjectionJpeg(card)
    const filename = `retirement-projection-${isoDate(card.generatedOn)}.jpg`
    downloadBlob(blob, filename)
    snackbar.text = `Saved ${filename}`
    snackbar.color = 'success'
  } catch (err) {
    console.error(err)
    snackbar.text = 'Could not create the JPEG. Please try again.'
    snackbar.color = 'error'
  } finally {
    saving.value = false
    snackbar.show = true
  }
}

</script>

<style scoped>
.rc-page {
  min-height: 100vh;
  min-height: 100dvh;
  background: rgb(var(--v-theme-background));
  color: rgb(var(--v-theme-on-background));
}

.rc-shell {
  max-width: 880px;
  margin: 0 auto;
  padding: 16px 16px calc(32px + env(safe-area-inset-bottom));
}

@media (min-width: 960px) {
  .rc-shell {
    padding: 40px 24px 72px;
  }
}

.rc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.rc-eyebrow {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-primary));
}

.rc-title {
  margin: 4px 0 0;
  font-size: 1.625rem;
  font-weight: 700;
  line-height: 1.2;
}

@media (min-width: 600px) {
  .rc-title {
    font-size: 2.25rem;
  }
}

.rc-card {
  padding: 20px;
  margin-bottom: 16px;
  border-radius: 24px;
  border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

@media (min-width: 600px) {
  .rc-card {
    padding: 28px;
  }
}

.rc-surface {
  background: rgb(var(--v-theme-surface));
}

.rc-hero {
  background:
    linear-gradient(160deg, rgba(var(--v-theme-primary), 0.18) 0%, rgba(var(--v-theme-primary), 0.02) 70%),
    rgb(var(--v-theme-surface));
}

.rc-section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 16px;
  font-size: 1.125rem;
  font-weight: 600;
}

.rc-muted,
.rc-note {
  margin: 0 0 16px;
  font-size: 0.9375rem;
  color: rgba(var(--v-theme-on-surface), 0.72);
}

.rc-hero-value {
  margin: 4px 0 8px;
  font-size: clamp(2rem, 10vw, 3.5rem);
  font-weight: 700;
  line-height: 1.1;
  color: rgb(var(--v-theme-primary));
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.rc-hero-nominal {
  margin-bottom: 0;
}

.rc-tiles {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin: 20px 0;
}

@media (min-width: 480px) {
  .rc-tiles,
  .rc-stats {
    grid-template-columns: 1fr 1fr;
  }
}

.rc-tile,
.rc-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 16px;
  border-radius: 16px;
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.rc-tile-label,
.rc-stat-label {
  font-size: 0.875rem;
  color: rgba(var(--v-theme-on-surface), 0.72);
}

.rc-tile-value,
.rc-stat-value {
  font-size: 1.375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.rc-tile-sub,
.rc-stat-sub {
  font-size: 0.8125rem;
  color: rgba(var(--v-theme-on-surface), 0.6);
}

.rc-stats {
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
  margin: 20px 0;
}

.rc-stat-alt {
  margin-top: 6px;
  padding-top: 8px;
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.1);
  font-size: 0.8125rem;
  line-height: 1.4;
  color: rgba(var(--v-theme-on-surface), 0.8);
}

/* Theme colours, so the status text keeps its contrast on light and dark backgrounds. */
.rc-good {
  color: rgb(var(--v-theme-success));
}

.rc-warn {
  color: rgb(var(--v-theme-warning));
}

.rc-bad {
  color: rgb(var(--v-theme-error));
}

.rc-alert {
  margin-top: 4px;
  border-radius: 16px;
}

.rc-save {
  width: 100%;
  min-height: 48px;
  margin-top: 20px;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}

@media (min-width: 600px) {
  .rc-save {
    width: auto;
    min-width: 220px;
  }
}

.rc-panels {
  margin-top: 8px;
}

.rc-panels :deep(.v-expansion-panel) {
  margin-bottom: 12px;
  background: rgb(var(--v-theme-surface));
}

.rc-panels :deep(.v-expansion-panel-title) {
  min-height: 56px;
  font-weight: 600;
}

.rc-block-title {
  margin: 8px 0 8px;
  font-weight: 600;
}

.rc-list {
  margin: 0 0 16px;
  padding-left: 20px;
  font-size: 0.875rem;
  line-height: 1.8;
}

.rc-list a {
  color: rgb(var(--v-theme-primary));
}

.rc-formula-label {
  margin: 0 0 4px;
  font-size: 0.875rem;
  font-weight: 600;
}

.rc-formula {
  display: block;
  margin: 4px 0 12px;
  padding: 12px;
  border-radius: 12px;
  font-family: inherit;
  font-size: 0.8125rem;
  line-height: 1.6;
  background: rgba(var(--v-theme-on-surface), 0.06);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Text fields: 16px avoids iOS zooming on focus and keeps numbers tabular. */
.rc-page :deep(.v-field__input) {
  font-size: 16px;
  min-height: 48px;
  font-variant-numeric: tabular-nums;
}

@media (prefers-reduced-motion: reduce) {
  .rc-page * {
    transition: none !important;
    animation: none !important;
  }
}
</style>
