import { test } from 'node:test'
import assert from 'node:assert/strict'
import { yaPaso, partirMisReservas, estadoMiReserva, pagoCorto } from '../src/utils/bookings.js'

const now = new Date(2026, 11, 21, 18, 30)
const g = (o) => ({ date: '2026-12-21', startTime: '20:00', endTime: '21:00', status: 'confirmed', ...o })

test('yaPaso: por fecha, por hora y cruzando la medianoche', () => {
  assert.equal(yaPaso(g({ date: '2026-12-20' }), now), true)
  assert.equal(yaPaso(g({}), now), false)
  assert.equal(yaPaso(g({ startTime: '17:00', endTime: '18:00' }), now), true)
  assert.equal(yaPaso(g({ startTime: '23:30', endTime: '00:30' }), now), false)
})

test('partirMisReservas: próximas ascendentes, historial descendente', () => {
  const a = g({ group_id: 'a', date: '2026-12-23' })
  const b = g({ group_id: 'b', date: '2026-12-22', status: 'pending' })
  const c = g({ group_id: 'c', date: '2026-12-10' })
  const d = g({ group_id: 'd', date: '2026-12-25', status: 'rejected' })
  const { proximas, historial } = partirMisReservas([a, b, c, d], now)
  assert.deepEqual(proximas.map((x) => x.group_id), ['b', 'a'])
  assert.deepEqual(historial.map((x) => x.group_id), ['d', 'c'])
})

test('estadoMiReserva', () => {
  assert.equal(estadoMiReserva(g({}), now).label, 'Confirmada')
  assert.equal(estadoMiReserva(g({ date: '2026-12-01' }), now).label, 'Jugada')
  assert.equal(estadoMiReserva(g({ status: 'pending' }), now).label, 'Por confirmar')
  assert.equal(estadoMiReserva(g({ status: 'pending', date: '2026-12-01' }), now).label, 'Sin respuesta')
  assert.equal(estadoMiReserva(g({ status: 'awaiting_payment' }), now).label, 'Falta pagar')
  assert.equal(estadoMiReserva(g({ status: 'rejected', closed_by: 'me' }), now).label, 'Cancelaste')
  assert.equal(estadoMiReserva(g({ status: 'rejected', closed_by: 'club' }), now).label, 'Rechazada')
  assert.equal(estadoMiReserva(g({ status: 'rejected' }), now).label, 'Cancelada')
})

test('pagoCorto', () => {
  assert.equal(pagoCorto(g({ pay_mode: 'deposit', amount_paid: 10000, balance_amount: 26000 })), 'Seña $10.000 · resto en el club $26.000')
  assert.equal(pagoCorto(g({ amount_paid: 36000 })), 'Pagado $36.000')
  assert.equal(pagoCorto(g({ totalPrice: 36000 }), now), '$36.000 · se paga en el club')
  assert.equal(pagoCorto(g({ totalPrice: 36000, date: '2026-12-01' }), now), '$36.000')
  assert.equal(pagoCorto(g({ totalPrice: 36000, status: 'rejected' }), now), '$36.000')
  assert.equal(pagoCorto(g({ status: 'awaiting_payment', online_amount: 36000 })), 'A pagar $36.000')
  assert.equal(pagoCorto(g({})), null)
})
