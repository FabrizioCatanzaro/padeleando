import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shopPerms, shopForm, shopPayload, shopError, productForm, productPayload, productError, marginText, stockState } from '../src/utils/clubShop.js'

const shop = {
  registers: [{ id: 'r1', name: 'Recepción', description: null, opening_float: 20000, is_main: true }],
  payment_methods: [{ id: 'm1', kind: 'cash', name: 'Efectivo', active: true }],
  categories: [{ id: 'c1', name: 'Comidas', extras: true }],
  extras: [{ id: 'e1', name: 'Huevo frito', price: 800 }],
  bar: { tables: 6, court_tabs: true, kitchen_orders: false },
}

test('shopPerms: dueño todo, encargado por permiso', () => {
  assert.deepEqual(shopPerms({ is_owner: true }), { caja: true, stock: true, config: true, any: true })
  assert.deepEqual(shopPerms({ viewer_perms: ['caja'] }), { caja: true, stock: false, config: false, any: true })
  assert.equal(shopPerms({ viewer_perms: ['config'] }).stock, true)
  assert.equal(shopPerms({ viewer_perms: ['reservas'] }).any, false)
})

test('shopForm y shopPayload van y vuelven', () => {
  const f = shopForm(shop)
  assert.equal(f.registers[0].opening_float, '20000')
  assert.equal(f.bar.tables, '6')
  const p = shopPayload(f)
  assert.equal(p.registers[0].opening_float, 20000)
  assert.equal(p.extras[0].price, 800)
  assert.deepEqual(p.bar, { tables: 6, court_tabs: true, kitchen_orders: false })
})

test('shopError', () => {
  const f = shopForm(shop)
  assert.equal(shopError(f), null)
  assert.match(shopError({ ...f, extras: [{ name: 'Huevo', price: '' }] }), /precio/)
  assert.match(shopError({ ...f, categories: [{ name: 'Bebidas' }, { name: 'bebidas' }] }), /dos categorías/)
  assert.match(shopError({ ...f, registers: [] }), /al menos una caja/)
})

test('producto: formulario, carga y errores', () => {
  const f = productForm(null, { categoryId: 'c1', registerIds: ['r1'] })
  assert.equal(f.track_stock, true)
  assert.equal(productError(f), 'Poné el nombre del producto')
  const p = productPayload({ ...f, name: ' Gatorade ', price: '2800', cost: '1600', stock_qty: '24', stock_min: '12' })
  assert.deepEqual(p, { name: 'Gatorade', category_id: 'c1', price: 2800, cost: 1600, track_stock: true, stock_qty: 24, stock_min: 12, register_ids: ['r1'], active: true })
  assert.equal(productPayload({ ...f, name: 'Tostado', price: '4800', track_stock: false, stock_min: '5' }).stock_min, null)
  assert.equal(productError({ ...f, name: 'X', price: '1', register_ids: [] }, 2), 'Elegí en qué caja se vende')
})

test('marginText y stockState', () => {
  assert.equal(marginText('2800', '1600'), 'Ganás $1.200 por unidad')
  assert.equal(marginText('1000', '1600'), 'Perdés $600 por unidad')
  assert.equal(marginText('1000', ''), null)
  assert.equal(stockState({ track_stock: false }), 'none')
  assert.equal(stockState({ track_stock: true, stock_qty: 0 }), 'out')
  assert.equal(stockState({ track_stock: true, stock_qty: 4, stock_min: 12 }), 'low')
  assert.equal(stockState({ track_stock: true, stock_qty: 40, stock_min: 12 }), 'ok')
})
