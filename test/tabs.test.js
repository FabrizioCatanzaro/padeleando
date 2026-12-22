import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitEqual, tabParts, defaultNames, elapsed, tableGrid, payRegister, kitchenGroups } from '../src/utils/tabs.js'

test('splitEqual', () => {
  assert.deepEqual(splitEqual(61400, 4), [15350, 15350, 15350, 15350])
  assert.deepEqual(splitEqual(10001, 3), [3335, 3333, 3333])
  assert.equal(splitEqual(100, 0).length, 1)
})

test('tabParts', () => {
  const tab = { total: 61400, remaining: 46050, payments: [{ label: 'Lucas', amount: 15350 }] }
  const parts = tabParts(tab, ['Lucas', 'Martina', 'Juan', 'Jugador 4'])
  assert.deepEqual(parts.map((p) => [p.done, p.amount]), [[true, 0], [false, 15350], [false, 15350], [false, 15350]])
  const sinNombre = tabParts({ total: 1000, remaining: 300, payments: [{ label: null, amount: 700 }] }, ['A', 'B'])
  assert.deepEqual(sinNombre.map((p) => p.amount), [300, 0])
})

test('defaultNames y elapsed', () => {
  assert.deepEqual(defaultNames(3, ['Carla']), ['Carla', 'Jugador 2', 'Jugador 3'])
  const now = Date.parse('2026-12-21T22:00:00Z')
  assert.equal(elapsed('2026-12-21T21:48:00Z', now), '12 min')
  assert.equal(elapsed('2026-12-21T20:55:00Z', now), '1 h 05')
})

test('tableGrid, payRegister y kitchenGroups', () => {
  const g = tableGrid(3, [{ kind: 'table', table_number: 2, id: 'x' }])
  assert.deepEqual(g.map((t) => !!t.tab), [false, true, false])
  const regs = [{ id: 'a', session_id: null, is_main: true }, { id: 'b', session_id: 's', is_main: false }]
  assert.equal(payRegister(regs, null).id, 'b')
  assert.equal(payRegister([{ id: 'a', session_id: null }], null), null)
  const k = kitchenGroups([{ tab_id: 't1', tab_label: 'Mesa 1' }, { tab_id: 't2', tab_label: 'Mesa 2' }, { tab_id: 't1', tab_label: 'Mesa 1' }])
  assert.deepEqual(k.map((x) => [x.label, x.items.length]), [['Mesa 1', 2], ['Mesa 2', 1]])
})
