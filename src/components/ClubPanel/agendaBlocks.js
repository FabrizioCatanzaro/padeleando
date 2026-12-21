// Agenda del panel: bloques por cancha sobre los turnos del día del club; reglas puras
import { groupBookings } from '../../utils/bookings.js'

const key = (date, time) => `${date} ${String(time).slice(0, 5)}`

/** Cómo paga, corto, para la grilla. */
export function pagoCorto(g) {
  const paid = Number(g.amount_paid) || 0
  if (g.status === 'awaiting_payment') return 'Pagando'
  if (g.pay_mode === 'deposit' && paid) return 'Seña pagada'
  if (paid) return 'Pagado'
  return 'Paga en el club'
}

/** Bloques del día: reservas y turnos fijos que caen en los turnos del club, con su posición. */
export function agendaBlocks(data, slots) {
  const index = new Map(slots.map((s, i) => [key(s.date, s.time), i]))
  const blocks = []
  for (const g of groupBookings(data.bookings ?? [])) {
    const from = index.get(key(g.date, g.startTime))
    if (from == null) continue
    blocks.push({
      id: g.group_id, kind: g.status === 'pending' ? 'pendiente' : g.status === 'awaiting_payment' ? 'pagando' : 'eventual',
      court_id: g.court_id ?? null, from, span: g.slotCount, start: g.startTime, end: g.endTime,
      who: g.guest_name, sub: pagoCorto(g), group: g,
    })
  }
  for (const f of data.fixed ?? []) {
    const from = index.get(key(f.date, f.start))
    if (from == null) continue
    blocks.push({
      id: `fixed:${f.turn_id}:${f.date}`, kind: 'fijo', court_id: f.court_id, from, span: f.slots,
      start: f.start, end: f.end, who: f.who, sub: f.state === 'aviso' ? 'Avisó que no viene' : 'Cobra en el club', fixed: f,
    })
  }
  return blocks.sort((a, b) => a.from - b.from || String(a.court_id).localeCompare(String(b.court_id)))
}

/** Números de arriba: turnos, ocupación y lo cobrado por la app. */
export function agendaKpis(blocks, courtCount, slotCount, pendingCount) {
  const used = blocks.reduce((n, b) => n + b.span, 0)
  const total = courtCount * slotCount
  const cobrado = blocks.reduce((n, b) => n + (Number(b.group?.amount_paid) || 0), 0)
  return { turnos: blocks.length, ocupacion: total ? Math.round((used / total) * 100) : 0, porConfirmar: pendingCount, cobrado }
}

/** Celdas ocupadas de una cancha, para no ofrecer reservar encima. */
export function busyCells(blocks, courtId) {
  const set = new Set()
  for (const b of blocks) if (b.court_id === courtId) for (let i = 0; i < b.span; i++) set.add(b.from + i)
  return set
}
