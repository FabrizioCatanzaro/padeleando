import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agendaBlocks, agendaKpis, busyCells, pagoCorto } from '../src/components/ClubPanel/agendaBlocks.js'

const slots = ['19:00', '19:30', '20:00', '20:30', '21:00'].map((time) => ({ date: '2026-12-21', time }))
const row = (o) => ({ group_id: 'g1', court_id: 'c1', date: '2026-12-21', start_time: '20:00:00', duration_minutes: 30, price: 21000, status: 'confirmed', guest_name: 'Lucía', ...o })

test('bloques de reservas y turnos fijos con su posición', () => {
  const data = {
    bookings: [row({}), row({ id: 2, start_time: '20:30:00' }), row({ group_id: 'g2', court_id: 'c2', status: 'pending', start_time: '19:00:00', guest_name: 'Nico' })],
    fixed: [{ turn_id: 't1', date: '2026-12-21', court_id: 'c3', start: '19:00', end: '20:30', slots: 3, who: 'Grupo', state: 'aviso' }],
  }
  const b = agendaBlocks(data, slots)
  assert.deepEqual(b.map((x) => [x.kind, x.from, x.span, x.court_id]), [['pendiente', 0, 1, 'c2'], ['fijo', 0, 3, 'c3'], ['eventual', 2, 2, 'c1']])
  assert.equal(b[1].sub, 'Avisó que no viene')
  assert.deepEqual([...busyCells(b, 'c1')], [2, 3])
})

test('números del día', () => {
  const b = agendaBlocks({ bookings: [row({ amount_paid: 12600, pay_mode: 'deposit' })], fixed: [] }, slots)
  assert.deepEqual(agendaKpis(b, 2, 5, 3), { turnos: 1, ocupacion: 10, porConfirmar: 3, cobrado: 12600 })
  assert.equal(pagoCorto({ pay_mode: 'deposit', amount_paid: 1 }), 'Seña pagada')
  assert.equal(pagoCorto({ pay_mode: 'club' }), 'Paga en el club')
})
