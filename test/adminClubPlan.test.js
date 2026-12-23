import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clubGrantForm, clubGrantError, trialText, inboxItems } from '../src/utils/admin.js'

const now = Date.parse('2026-12-22T15:00:00Z')

test('formulario del abono del plan Club', () => {
  assert.deepEqual(clubGrantForm({ suggested_amount: 90000 }, now), { billing_period: 'monthly', starts_at: '2026-12-22', amount: '90000' })
  assert.equal(clubGrantError({ billing_period: 'monthly', starts_at: '2026-12-01', amount: '90000' }, now), null)
  assert.match(clubGrantError({ billing_period: 'monthly', starts_at: '2026-12-30', amount: '1' }, now), /futura/)
  assert.match(clubGrantError({ billing_period: 'monthly', starts_at: '2026-10-01', amount: '1' }, now), /ya terminó/)
  assert.equal(clubGrantError({ billing_period: 'annual', starts_at: '2026-10-01', amount: '1' }, now), null)
  assert.match(clubGrantError({ billing_period: 'monthly', starts_at: '2026-12-01', amount: '' }, now), /monto/)
})

test('trialText', () => {
  assert.equal(trialText(null, now), 'Sin prueba')
  assert.equal(trialText('2027-01-21T12:00:00Z', now), 'Prueba hasta el 21/1')
  assert.equal(trialText('2026-12-01T12:00:00Z', now), 'Prueba terminada')
})

test('Para revisar suma los pedidos del plan Club', () => {
  const items = inboxItems({ plan_requests: { count: 1, club: 'Bela', oldest: '2026-12-22T14:00:00Z' } }, now)
  assert.equal(items[0].key, 'plan_requests')
  assert.match(items[0].detail, /^Bela/)
})
