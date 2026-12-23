// Solapa Reservas: semana y mes, ítems del calendario, filtros y carriles de turnos que se pisan
import { addDaysStr, dayGridIndex, dayWindow } from '../components/Club/scheduleGrid.js'
import { groupBookings } from './bookings.js'

const toMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m }
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Lunes de la semana de esa fecha. */
export const weekStart = (date) => addDaysStr(date, -dayGridIndex(date))
export const weekDates = (date) => Array.from({ length: 7 }, (_, i) => addDaysStr(weekStart(date), i))

/** Semanas completas, de lunes a domingo, que cubren el mes de esa fecha. */
export function monthDates(date) {
  const first = `${date.slice(0, 7)}-01`
  const last = addDaysStr(`${addDaysStr(first, 40).slice(0, 7)}-01`, -1)
  const out = []
  for (let d = weekStart(first); d <= last || out.length % 7; d = addDaysStr(d, 1)) out.push(d)
  return out
}

/** Reservas y fechas de turnos fijos como ítems del calendario. */
export function calendarItems(data) {
  const items = groupBookings(data?.bookings ?? []).map((g) => ({
    id: g.group_id, kind: g.status === 'awaiting_payment' ? 'pending' : g.status, date: g.date, start: g.startTime, end: g.endTime,
    court_id: g.court_id, court: g.court_name, who: g.guest_name, group: g,
  }))
  for (const f of data?.fixed ?? []) {
    items.push({ id: `fixed:${f.turn_id}:${f.date}`, kind: 'fixed', date: f.date, start: f.start, end: f.end, court_id: f.court_id, court: f.court_name, who: f.who, fixed: f })
  }
  return items.sort((a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`) || String(a.court).localeCompare(String(b.court)))
}

/** Qué muestra cada filtro; las rechazadas solo con su filtro. */
export function filterItems(items, filter) {
  if (filter === 'pending') return items.filter((i) => i.kind === 'pending')
  if (filter === 'confirmed') return items.filter((i) => i.kind === 'confirmed')
  if (filter === 'rejected') return items.filter((i) => i.kind === 'rejected')
  if (filter === 'fixed') return items.filter((i) => i.kind === 'fixed')
  return items.filter((i) => i.kind !== 'rejected')
}

export const matchesName = (item, q) => !q.trim() || norm(item.who).includes(norm(q.trim()))

/** Carriles por día: los turnos que se pisan se reparten el ancho de la columna. */
export function layoutDay(items) {
  const sorted = [...items].sort((a, b) => toMin(a.start) - toMin(b.start))
  const out = []
  let cluster = []
  let clusterEnd = -1
  const flush = () => {
    const lanes = []
    for (const it of cluster) {
      let lane = lanes.findIndex((end) => end <= toMin(it.start))
      if (lane === -1) { lane = lanes.length; lanes.push(0) }
      lanes[lane] = endMin(it)
      out.push({ ...it, lane })
    }
    for (const o of out.slice(out.length - cluster.length)) o.lanes = lanes.length
    cluster = []
  }
  for (const it of sorted) {
    if (cluster.length && toMin(it.start) >= clusterEnd) flush()
    cluster.push(it)
    clusterEnd = Math.max(clusterEnd, endMin(it))
  }
  if (cluster.length) flush()
  return out
}
const endMin = (it) => { const s = toMin(it.start); let e = toMin(it.end); if (e <= s) e += 1440; return e }

/** Horas que muestra la semana: desde la apertura más temprana hasta el cierre más tarde, con lo cargado. */
export function hourRange(grid, dates, items) {
  let lo = 24
  let hi = 0
  for (const d of dates) {
    const w = dayWindow(grid?.[dayGridIndex(d)])
    if (w) { lo = Math.min(lo, Math.floor(w.start / 60)); hi = Math.max(hi, Math.ceil(Math.min(w.end, 1440) / 60)) }
  }
  for (const it of items) { lo = Math.min(lo, Math.floor(toMin(it.start) / 60)); hi = Math.max(hi, Math.ceil(Math.min(endMin(it), 1440) / 60)) }
  if (lo >= hi) return { from: 8, to: 24 }
  return { from: lo, to: hi }
}

/** Posición en px de un turno en la columna del día. */
export function placement(item, range, hourPx) {
  const top = ((toMin(item.start) - range.from * 60) / 60) * hourPx
  const height = Math.max(22, ((Math.min(endMin(item), range.to * 60) - toMin(item.start)) / 60) * hourPx - 3)
  return { top, height }
}

/** Cuántos turnos y pendientes hay cada día, para el mes. */
export function dayCounts(items) {
  const m = new Map()
  for (const i of items) {
    if (i.kind === 'rejected') continue
    const c = m.get(i.date) ?? { total: 0, pending: 0 }
    c.total += 1
    if (i.kind === 'pending') c.pending += 1
    m.set(i.date, c)
  }
  return m
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const monthTitle = (d) => `${MESES[Number(d.slice(5, 7)) - 1].replace(/^./, (c) => c.toUpperCase())} ${d.slice(0, 4)}`
export function weekTitle(dates) {
  const a = dates[0]; const b = dates[6]
  const mes = (d) => MESES[Number(d.slice(5, 7)) - 1]
  return a.slice(5, 7) === b.slice(5, 7) ? `${Number(a.slice(8))} al ${Number(b.slice(8))} de ${mes(b)}` : `${Number(a.slice(8))} de ${mes(a)} al ${Number(b.slice(8))} de ${mes(b)}`
}
