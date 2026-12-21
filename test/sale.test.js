import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addLine, setQty, saleTotal, lineDetail, removalText, quickAmounts, stockNote, salePayments, paymentError, salePayload, productsFor } from '../src/utils/sale.js'

const gat = { product_id: 'g', name: 'Gatorade', unit_price: 2800 }
const tos = { product_id: 't', name: 'Tostado', unit_price: 4800, extras: [{ id: 'h', name: 'Huevo frito', price: 800 }], removals: ['Sin manteca'] }

test('addLine agrupa lo simple y separa lo que tiene adicionales', () => {
  let l = addLine([], gat)
  l = addLine(l, gat)
  l = addLine(l, tos)
  l = addLine(l, tos)
  assert.equal(l.length, 3)
  assert.equal(l[0].qty, 2)
  assert.equal(saleTotal(l), 5600 + 5600 * 2)
  assert.equal(setQty(l, l[0].key, 0).length, 2)
})

test('lineDetail y removalText', () => {
  assert.equal(lineDetail({ ...tos, note: 'bien tostado' }), '+ Huevo frito $800 · sin manteca · bien tostado')
  assert.equal(removalText('Manteca'), 'Sin manteca')
  assert.equal(removalText('sin  jamón'), 'Sin jamón')
  assert.equal(removalText('  '), '')
})

test('quickAmounts', () => {
  assert.deepEqual(quickAmounts(23200), [23200, 24000, 25000])
  assert.deepEqual(quickAmounts(5000), [5000, 10000, 20000])
  assert.deepEqual(quickAmounts(0), [])
})

test('stockNote', () => {
  const products = [{ id: 'g', name: 'Gatorade', track_stock: true }, { id: 'b', name: 'tubo', track_stock: true }, { id: 't', track_stock: false }]
  const lines = [{ product_id: 'g', qty: 2 }, { product_id: 't', qty: 1 }, { product_id: 'b', qty: 1 }]
  assert.equal(stockNote(lines, products), 'Descuenta del stock: 2 Gatorade y 1 tubo')
  assert.equal(stockNote([{ name: 'x', qty: 1 }], products), '')
})

test('pagos', () => {
  assert.deepEqual(salePayments({ total: 1000, method: 'c' }), [{ method_id: 'c', amount: 1000 }])
  assert.deepEqual(salePayments({ total: 1000, method: 'c', split: true, method2: 't', amount2: '300' }), [{ method_id: 'c', amount: 700 }, { method_id: 't', amount: 300 }])
  assert.equal(paymentError({ total: 1000, method: 'c', split: true, method2: 'c', amount2: '300' }), 'Elegí un segundo medio distinto')
  assert.equal(paymentError({ total: 1000, method: 'c', split: true, method2: 't', amount2: '1000' }), 'El segundo medio paga una parte del total')
  assert.equal(paymentError({ total: 1000, method: 'c' }), null)
})

test('salePayload y productsFor', () => {
  const lines = addLine(addLine([], tos), { name: 'Hielo', unit_price: 2200, unlisted: true })
  const p = salePayload(lines, { sessionId: 's', payments: [] })
  assert.equal(p.total, 7800)
  assert.deepEqual(p.items[0].extras, [{ id: 'h' }])
  assert.deepEqual(p.items[1], { name: 'Hielo', price: 2200, qty: 1, note: null })
  const shop = { products: [{ id: 'a', active: true, register_ids: [] }, { id: 'b', active: true, register_ids: ['x'] }, { id: 'c', active: false, register_ids: [] }] }
  assert.deepEqual(productsFor(shop, 'y').map((x) => x.id), ['a'])
})
