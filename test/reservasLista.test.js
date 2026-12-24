import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listaReservas } from '../src/utils/reservasLista.js'

const g = (id, date, startTime, status, guest_name = 'X') => ({ group_id: id, date, startTime, status, guest_name })
const groups = [
  g('a', '2026-12-23', '19:00', 'pending', 'Lucía Paz'), g('b', '2026-12-23', '18:00', 'confirmed'), g('c', '2026-12-24', '10:00', 'confirmed'),
  g('d', '2026-12-20', '20:00', 'confirmed'), g('e', '2026-12-26', '18:00', 'rejected'),
]
const today = '2026-12-23'

test('listas, orden y grupos por día', () => {
  const p = listaReservas(groups, { lista: 'proximas', today })
  assert.deepEqual(p.dias.map(([d, gs]) => [d, gs.map((x) => x.group_id)]), [['2026-12-23', ['b', 'a']], ['2026-12-24', ['c']]])
  assert.equal(p.counts.pendientes, 1)
  assert.deepEqual(listaReservas(groups, { lista: 'pasadas', today }).dias.map(([d]) => d), ['2026-12-20'])
  assert.equal(listaReservas(groups, { lista: 'rechazadas', today }).total, 1)
})

test('buscador sin tildes', () => {
  assert.equal(listaReservas(groups, { lista: 'proximas', q: 'lucia', today }).total, 1)
  assert.equal(listaReservas(groups, { lista: 'fijos', today }).total, 0)
})
