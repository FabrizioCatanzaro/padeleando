import { test } from 'node:test'
import assert from 'node:assert/strict'
import { movementText, movementAmount, cashMethods, closePreview, whenText } from '../src/utils/cash.js'

test('movementText y movementAmount', () => {
  assert.deepEqual(movementText({ kind: 'opening' }), { title: 'Apertura', sub: 'Fondo inicial' })
  assert.deepEqual(movementText({ kind: 'out', reason: 'retiro', note: 'Para el bar' }), { title: 'Retiro', sub: 'Para el bar' })
  assert.equal(movementAmount({ kind: 'out', amount: 15000 }), '−$15.000')
  assert.equal(movementAmount({ kind: 'in', amount: 36000 }), '+$36.000')
  assert.equal(movementAmount({ kind: 'opening', amount: 20000 }), '$20.000')
})

test('cashMethods: activos y usados', () => {
  const ms = [{ id: 'a', active: true }, { id: 'b', active: false }, { id: 'c', active: false }]
  assert.deepEqual(cashMethods(ms, { b: 100 }).map((m) => m.id), ['a', 'b'])
})

test('closePreview', () => {
  const methods = [{ id: 'c', name: 'Efectivo', kind: 'cash' }, { id: 't', name: 'Transferencia', kind: 'transfer' }]
  const p = closePreview({ methods, expected: { c: 167500, t: 96000 }, counted: { c: '167000' }, nextFloat: '20000' })
  assert.equal(p.missing, 1)
  assert.equal(p.difference, null)
  assert.equal(p.hasDiff, true)
  assert.equal(p.withdrawn, 147000)
  const ok = closePreview({ methods, expected: { c: 100 }, counted: { c: '100', t: '0' }, nextFloat: '200' })
  assert.equal(ok.difference, 0)
  assert.equal(ok.floatTooBig, true)
})

test('whenText', () => {
  const now = new Date(2026, 11, 21, 20, 0)
  assert.equal(whenText(new Date(2026, 11, 21, 9, 2).toISOString(), now), 'hoy a las 09:02')
  assert.equal(whenText(new Date(2026, 11, 20, 9, 2).toISOString(), now), "el dom 20/12 a las 09:02")
})
