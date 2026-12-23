// Reportes del club: rangos, ocupación con el horario del club y textos; espejo de lib/clubReports.js
import { addDaysStr, dayGridIndex, dayWindow } from '../components/Club/scheduleGrid.js'
import { formatMoney } from './money.js'

export const MAX_REPORT_DAYS = 93
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
export const monthName = (ym) => MESES[Number(ym.slice(5, 7)) - 1]
export const daySpan = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000) + 1

/** Rangos rápidos: hoy, últimos 7 días, mes en curso y mes anterior. */
export function presetRange(preset, today) {
  if (preset === 'hoy') return { from: today, to: today }
  if (preset === '7d') return { from: addDaysStr(today, -6), to: today }
  if (preset === 'pasado') {
    const end = addDaysStr(`${today.slice(0, 7)}-01`, -1)
    return { from: `${end.slice(0, 7)}-01`, to: end }
  }
  return { from: `${today.slice(0, 7)}-01`, to: today }
}

export const presetLabel = (preset, today) => ({
  hoy: 'Hoy', '7d': '7 días', mes: cap(monthName(today)), pasado: cap(monthName(addDaysStr(`${today.slice(0, 7)}-01`, -1))),
}[preset])

/** Error de un rango elegido a mano, o null. */
export function rangeError(from, to, today) {
  if (!from || !to) return 'Elegí las dos fechas'
  if (from > to) return 'La fecha de inicio va antes que la del final'
  if (to > today) return 'El rango no puede pasar de hoy'
  if (daySpan(from, to) > MAX_REPORT_DAYS) return `El rango va hasta ${MAX_REPORT_DAYS} días`
  return null
}

const dmy = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
export const rangeText = (from, to) => (from === to ? dmy(from) : `${dmy(from)} al ${dmy(to)}`)

/** "+12 % que noviembre a esta fecha" o "−5 % que los 7 días anteriores". */
export function compareText(totals, prevFrom, prevTo, preset) {
  const prev = totals?.prev_sales
  if (prev == null) return null
  if (!prev) return totals.sales ? 'Sin ventas en el período anterior' : null
  const pct = Math.round(((totals.sales - prev) / prev) * 100)
  const sign = pct > 0 ? '+' : pct < 0 ? '−' : ''
  const ref = preset === 'mes' ? `${monthName(prevFrom)} a esta fecha`
    : preset === 'pasado' ? monthName(prevFrom)
      : preset === 'hoy' ? 'ayer'
        : `del ${rangeText(prevFrom, prevTo)}`
  return { text: `${sign}${Math.abs(pct)} % que ${ref}`, up: pct >= 0 }
}

/** Minutos abiertos por hora del día en el rango, según el horario del club. */
export function openMinutesByHour(grid, from, to) {
  const hours = Array(24).fill(0)
  for (let d = from; d <= to; d = addDaysStr(d, 1)) {
    const w = dayWindow(grid?.[dayGridIndex(d)])
    if (!w) continue
    for (let t = w.start; t < w.end; t += 30) hours[Math.floor((t % 1440) / 60)] += Math.min(30, w.end - t)
  }
  return hours
}

const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : null)

/** Ocupación total, la franja de 4 h más llena y la de cada cancha. Sin horario cargado, null. */
export function occupancyStats(report, grid, courtCount) {
  const open = openMinutesByHour(grid, report.from, report.to)
  const openPerCourt = open.reduce((a, b) => a + b, 0)
  if (!openPerCourt || !courtCount) return null
  const booked = report.occupancy.hours
  const total = pct(report.occupancy.minutes, openPerCourt * courtCount)
  let peak = null
  for (let h = 0; h < 24; h++) {
    let b = 0; let o = 0
    for (let k = 0; k < 4; k++) { b += booked[(h + k) % 24]; o += open[(h + k) % 24] }
    if (!open[h] || !open[(h + 3) % 24]) continue
    const p = pct(b, o * courtCount)
    if (p != null && (!peak || p > peak.pct)) peak = { from: h, to: (h + 4) % 24, pct: p }
  }
  const courts = report.courts.filter((c) => c.id).map((c) => ({ ...c, pct: pct(c.minutes, openPerCourt) }))
  const byHour = booked.map((b, h) => pct(b, open[h] * courtCount))
  return { pct: total, peak, courts, openPerCourt, open, byHour }
}

export const peakText = (peak) => (peak ? `De ${peak.from} a ${peak.to || 24} h: ${peak.pct} %` : null)
export const hoursText = (min) => `${Math.round(min / 6) / 10} h`.replace('.', ',')

/** Lo que se ve debajo de la ganancia cuando hay productos sin costo cargado. */
export const profitNote = (totals) => (totals.no_cost_qty ? `${totals.no_cost_qty} ${totals.no_cost_qty === 1 ? 'unidad' : 'unidades'} sin costo cargado` : null)

export const moneyOrDash = (v) => (v == null ? '—' : formatMoney(v))

/** Alto de cada barra del gráfico de ventas por día, en % del día más alto. */
export function dayBars(days) {
  const max = Math.max(0, ...days.map((d) => d.courts + d.bar))
  return days.map((d) => ({ ...d, courtsPct: max ? (d.courts / max) * 100 : 0, barPct: max ? (d.bar / max) * 100 : 0 }))
}

export const fileName = (club, from, to) => `Reporte ${String(club ?? 'club').replace(/[^\p{L}\p{N} _.-]/gu, '').trim()} ${from} a ${to}.xlsx`
