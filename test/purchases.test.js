import { test } from 'node:test'
import assert from 'node:assert/strict'
import { purchaseLine, purchaseTotals, purchaseError, purchasePayload, purchaseNote, adjustPreview, ledgerText } from '../src/utils/purchases.js'

const g = purchaseLine({ id: 'g', name: 'Gatorade', cost: 1600, track_stock: true })

test('purchaseLine y purchaseTotals', () => {
  assert.deepEqual(g, { product_id: 'g', name: 'Gatorade', qty: '1', unit_cost: '1600', track_stock: true })
  assert.equal(purchaseLine({ id: 'x', name: 'X', cost: null }).unit_cost, '')
  assert.deepEqual(purchaseTotals([{ ...g, qty: '24' }, { qty: '2', unit_cost: '$1.200' }, { qty: '3', unit_cost: '' }]), { total: 24 * 1600 + 2400, units: 29 })
})

test('purchaseError', () => {
  const base = { supplierId: 's', lines: [{ ...g, qty: '2' }], mode: 'caja', sessionId: 'x', methodId: 'm' }
  assert.equal(purchaseError(base), null)
  assert.match(purchaseError({ ...base, lines: [] }), /al menos/)
  assert.match(purchaseError({ ...base, lines: [{ ...g, qty: '0' }] }), /cantidad/)
  assert.match(purchaseError({ ...base, lines: [{ ...g, unit_cost: '' }] }), /costo/)
  assert.match(purchaseError({ ...base, mode: 'deuda', supplierId: '' }), /proveedor/)
  assert.match(purchaseError({ ...base, sessionId: null }), /caja/)
})

test('purchasePayload y purchaseNote', () => {
  const p = purchasePayload({ supplierId: '', date: '2026-12-22', lines: [{ ...g, qty: '24' }], mode: 'deuda', note: ' ' })
  assert.deepEqual(p, { supplier_id: null, date: '2026-12-22', note: null, items: [{ product_id: 'g', qty: 24, unit_cost: 1600 }], pay: null })
  assert.equal(purchasePayload({ lines: [], mode: 'caja', sessionId: 's', methodId: 'm' }).pay.session_id, 's')
  assert.equal(purchaseNote([{ ...g, qty: '24' }, { ...g, product_id: 'h', qty: '48' }]), 'Al guardar se suman 72 unidades al stock y se actualiza el costo de cada producto.')
  assert.equal(purchaseNote([{ ...g, track_stock: false }]), 'Al guardar se actualiza su costo. Estos productos no controlan stock.')
  assert.equal(purchaseNote([]), null)
})

test('adjustPreview y ledgerText', () => {
  assert.deepEqual(adjustPreview(4, -2), { after: 2, label: '−2' })
  assert.deepEqual(adjustPreview(4, 3), { after: 7, label: '+3' })
  assert.equal(ledgerText({ kind: 'payment', register_name: 'Recepción' }).title, 'Pago desde Recepción')
  assert.equal(ledgerText({ kind: 'payment' }).title, 'Pago por fuera de la caja')
  assert.deepEqual(ledgerText({ kind: 'purchase', on_credit: true, units: 14 }), { title: 'Compra a cuenta', sub: '14 u.', sign: 1 })
  assert.equal(ledgerText({ kind: 'purchase', on_credit: false, units: 2, register_name: 'Bar' }).sub, '2 u. · desde Bar')
})
