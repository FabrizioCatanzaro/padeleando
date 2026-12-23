import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planBanner, planLocked } from '../src/utils/clubPlan.js'

test('planLocked', () => {
  assert.equal(planLocked({ club_plan: { enabled: true, active: false } }), true)
  assert.equal(planLocked({ club_plan: { enabled: true, active: true } }), false)
  assert.equal(planLocked({ club_plan: { enabled: false, active: true } }), false)
  assert.equal(planLocked({}), false)
})

test('planBanner', () => {
  assert.equal(planBanner({ enabled: true, via: 'plan', plan_ends_at: '2027-01-01T03:00:00Z' }), null)
  const ok = planBanner({ enabled: true, via: 'plan', plan_ends_at: '2027-01-01T03:00:00Z', plan_starts_at: '2026-12-01T03:00:00Z', plan_amount: 130000, plan_billing: 'monthly' }, { isOwner: true, now: Date.parse('2026-12-10T12:00:00Z') })
  assert.equal(ok.tone, 'ok')
  assert.match(ok.text, /^Abono de \$130\.000 por mes desde el 1 de diciembre · vence el 1 de enero$/)
  assert.equal(planBanner({ enabled: true, via: 'plan', plan_ends_at: '2027-01-01T03:00:00Z' }, { isOwner: true, now: Date.parse('2026-12-28T12:00:00Z') }).tone, 'premium')
  const t = planBanner({ enabled: true, via: 'trial', trial_days_left: 20, trial_ends_at: '2027-01-10T12:00:00Z' }, { isOwner: true, price: 90000 })
  assert.match(t.title, /te quedan 20 días/)
  assert.match(t.text, /\$90\.000 por mes/)
  assert.equal(t.canRequest, true)
  assert.match(planBanner({ enabled: true, via: 'trial', trial_days_left: 1, trial_ends_at: 'x' }).title, /mañana/)
  const off = planBanner({ enabled: true, via: null, trial_ends_at: 'x', requested_at: 'y' }, { isOwner: true })
  assert.deepEqual([off.tone, off.canRequest, off.text], ['danger', false, 'Ya pediste el plan: te vamos a contactar.'])
})

test('abono: canchas activas por el turno de 1 h de la más cara (espejo de la API)', async () => {
  const { clubMonthlyPrice, CLUB_MIN_PRICE } = await import('../src/utils/plan.js')
  const c = (price_60, active = true) => ({ price_60, active })
  assert.equal(clubMonthlyPrice([c(40000), c(40000), c(20000), c(30000)]), 160000)
  assert.equal(clubMonthlyPrice([c(50000), c(90000, false)]), 50000)
  assert.equal(clubMonthlyPrice([c(10000)]), CLUB_MIN_PRICE)
})
