import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitEqual, tabParts, tabSplit, partShares, defaultNames, elapsed, tableGrid, payRegister, kitchenGroups, courtWhen, lightCharge, barAvisos, avisosText } from '../src/utils/tabs.js'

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
  assert.deepEqual(tableGrid(2, [{ kind: 'table', table_number: 4, id: 'e' }, { kind: 'table', table_number: 3, id: 'd' }]).map((t) => [t.number, !!t.extra]), [[1, false], [2, false], [3, true], [4, true]])
  const regs = [{ id: 'a', session_id: null, is_main: true }, { id: 'b', session_id: 's', is_main: false }]
  assert.equal(payRegister(regs, null).id, 'b')
  assert.equal(payRegister([{ id: 'a', session_id: null }], null), null)
  const k = kitchenGroups([{ tab_id: 't1', tab_label: 'Mesa 1' }, { tab_id: 't2', tab_label: 'Mesa 2' }, { tab_id: 't1', tab_label: 'Mesa 1' }])
  assert.deepEqual(k.map((x) => [x.label, x.items.length]), [['Mesa 1', 2], ['Mesa 2', 1]])
})

test('tabSplit y partShares por consumo', () => {
  assert.deepEqual(tabSplit({ kind: 'court' }).names, ['Jugador 1', 'Jugador 2', 'Jugador 3', 'Jugador 4'])
  assert.deepEqual(tabSplit({ kind: 'table' }).names, ['Jugador 1'])
  assert.deepEqual(tabSplit({ kind: 'table', split: { mode: 'items', names: ['A', 'B'] } }), { mode: 'items', names: ['A', 'B'] })
  const tab = { total: 34000, remaining: 34000, payments: [], items: [
    { part: 'Ana', line_total: 3000 }, { part: 'Beto', line_total: 1000 }, { part: null, line_total: 2000 }, { part: 'Ana', line_total: 900, voided_at: 'x' },
  ] }
  const split = { mode: 'items', names: ['Ana', 'Beto'] }
  assert.deepEqual(partShares(tab, split), [3000 + 15000, 1000 + 15000])
  assert.deepEqual(tabParts(tab, split).map((p) => p.amount), [18000, 16000])
  assert.deepEqual(partShares(tab, { mode: 'equal', names: ['Ana', 'Beto'] }), [17000, 17000])
})

test('courtWhen y lightCharge', () => {
  assert.equal(courtWhen({ starts_at: '2026-12-22T21:00:00.000Z', court_minutes: 90 }), '18:00 a 19:30')
  assert.equal(courtWhen({}), null)
  assert.equal(lightCharge(4000, 90), 6000)
  assert.equal(lightCharge(null, 90), 0)
})

test('barAvisos y avisosText', () => {
  const bar = { kitchen: [{ tab_id: 't1' }, { tab_id: 't1' }, { tab_id: 'sale:x' }], tabs: [{ asked_bill: true }, { asked_bill: false }] }
  assert.deepEqual(barAvisos(bar), { kitchen: 2, asked: 1 })
  assert.equal(avisosText({ kitchen: 2, asked: 1 }), '2 comandas y 1 cuenta para cobrar')
  assert.equal(avisosText({ kitchen: 0, asked: 0 }), null)
})
