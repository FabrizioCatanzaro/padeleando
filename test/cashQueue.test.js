import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newClientId, isNetworkError, queuedExpected, mergeExpected, queuedRows, queueBanner, pendingOf } from '../src/utils/cashQueue.js'

const sale = { id: 'a', type: 'sale', label: '2 Gatorade', body: { session_id: 's', queued_at: '2026-12-21T23:00:00Z', payments: [{ method_id: 'c', amount: 3000 }, { method_id: 't', amount: 1000 }] } }
const out = { id: 'b', type: 'movement', body: { session_id: 's', queued_at: '2026-12-21T23:05:00Z', kind: 'out', method_id: 'c', amount: 500, reason: 'gasto', note: 'hielo' } }
const bad = { id: 'c', type: 'movement', error: 'La caja está cerrada', body: { session_id: 'x', kind: 'in', method_id: 'c', amount: 9 } }

test('newClientId cumple el formato de la API', () => {
  const id = newClientId()
  assert.match(id, /^[\w-]{8,40}$/)
  assert.notEqual(id, newClientId())
})

test('isNetworkError', () => {
  assert.equal(isNetworkError(new TypeError('Failed to fetch')), true)
  assert.equal(isNetworkError(Object.assign(new Error('x'), { status: 409 })), false)
  assert.equal(isNetworkError(new Error('x'), false), true)
})

test('lo esperado incluye la cola y saltea los errores', () => {
  assert.deepEqual(queuedExpected([sale, out, bad]), { c: 2500, t: 1000 })
  assert.deepEqual(mergeExpected({ c: 10000 }, { c: 2500, t: 1000 }), { c: 12500, t: 1000 })
  assert.equal(pendingOf([sale, out, bad], 's').length, 2)
})

test('queuedRows: lo último arriba y una fila por medio', () => {
  const rows = queuedRows([sale, out])
  assert.deepEqual(rows.map((r) => [r.kind, r.amount]), [['out', 500], ['sale', 3000], ['sale', 1000]])
  assert.equal(rows[1].note, '2 Gatorade')
})

test('queueBanner', () => {
  assert.equal(queueBanner({ online: true, pending: 0, errors: 0 }), null)
  assert.match(queueBanner({ online: false, pending: 2, errors: 0 }).title, /2 cobros en cola/)
  assert.match(queueBanner({ online: true, pending: 1, errors: 0, sending: true }).title, /Mandando 1 cobro/)
  assert.equal(queueBanner({ online: true, pending: 0, errors: 1 }).tone, 'danger')
})
