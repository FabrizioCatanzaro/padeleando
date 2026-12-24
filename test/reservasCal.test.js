import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weekStart, weekDates, monthDates, calendarItems, filterItems, matchesName, layoutDay, hourRange, dayCounts, weekTitle } from '../src/utils/reservasCal.js'

test('semana y mes', () => {
  assert.equal(weekStart('2026-12-23'), '2026-12-21')
  assert.deepEqual([weekDates('2026-12-23')[0], weekDates('2026-12-23')[6]], ['2026-12-21', '2026-12-27'])
  const m = monthDates('2026-12-10')
  assert.equal(m[0], '2026-11-30')
  assert.equal(m.length % 7, 0)
  assert.equal(m.at(-1), '2027-01-03')
  assert.equal(weekTitle(weekDates('2026-12-30')), '28 de diciembre al 3 de enero')
})

test('ítems, filtros, búsqueda y conteos', () => {
  const items = calendarItems({
    bookings: [
      { group_id: 'g1', status: 'pending', date: '2026-12-23', start_time: '19:30:00', duration_minutes: 90, guest_name: 'Lucía Paz', court_name: 'Cancha 2' },
      { group_id: 'g2', status: 'rejected', date: '2026-12-23', start_time: '18:00:00', duration_minutes: 60, guest_name: 'Juan' },
    ],
    fixed: [{ turn_id: 't1', date: '2026-12-23', start: '22:00', end: '23:30', court_name: 'Cancha 3', who: 'Los miércoles' }],
  })
  assert.deepEqual(items.map((i) => [i.kind, i.start, i.end]), [['rejected', '18:00', '19:00'], ['pending', '19:30', '21:00'], ['fixed', '22:00', '23:30']])
  assert.equal(filterItems(items, 'all').length, 2)
  assert.equal(filterItems(items, 'rejected').length, 1)
  assert.equal(matchesName(items[1], 'lucia'), true)
  assert.deepEqual(dayCounts(items).get('2026-12-23'), { total: 2, pending: 1 })
})

test('carriles y horas de la semana', () => {
  const l = layoutDay([
    { id: 'a', start: '18:00', end: '19:30' }, { id: 'b', start: '19:00', end: '20:00' }, { id: 'c', start: '21:00', end: '22:00' },
  ])
  assert.deepEqual(l.map((i) => [i.id, i.lane, i.lanes]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 1]])
  const grid = Array(7).fill({ open: true, from: '16:00', to: '00:00' })
  assert.deepEqual(hourRange(grid, weekDates('2026-12-23'), []), { from: 16, to: 24 })
  assert.deepEqual(hourRange([], [], []), { from: 8, to: 24 })
})
