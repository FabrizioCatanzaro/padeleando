// Espejo de lib/bookingPrice.js de la API
const DAY = 1440
const EARLY_MORNING = 6 * 60

const hhmm = (v) => (typeof v === 'string' ? v.slice(0, 5) : null)
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

export const DIAS_SEMANA = [
  { n: 1, corto: 'Lu', largo: 'Lunes' }, { n: 2, corto: 'Ma', largo: 'Martes' }, { n: 3, corto: 'Mi', largo: 'Miércoles' },
  { n: 4, corto: 'Ju', largo: 'Jueves' }, { n: 5, corto: 'Vi', largo: 'Viernes' }, { n: 6, corto: 'Sá', largo: 'Sábado' },
  { n: 7, corto: 'Do', largo: 'Domingo' },
]

export function isoWeekday(date) {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay()
  return d === 0 ? 7 : d
}

export function bandApplies(band, courtId, date, time) {
  if (band.court_ids?.length && !band.court_ids.includes(courtId)) return false
  if (!band.days?.map(Number).includes(isoWeekday(date))) return false
  const m = toMin(time)
  const from = toMin(hhmm(band.start_time))
  const to = band.end_time ? toMin(hhmm(band.end_time)) : DAY
  return to > from ? m >= from && m < to : m >= from || m < to
}

export function isDark(court, time) {
  const from = hhmm(court?.no_light_from)
  if (!from) return false
  const m = toMin(time)
  return m >= toMin(from) || m < EARLY_MORNING
}

export function blockPrice(price30, price60, slots) {
  const p30 = price30 != null ? Number(price30) : null
  const p60 = price60 != null ? Number(price60) : null
  if (p30 == null && p60 == null) return null
  return Math.floor(slots / 2) * (p60 ?? p30 * 2) + (slots % 2) * (p30 ?? p60 / 2)
}

export function bookingPrice(court, bands, items) {
  const parts = []
  for (const it of items) {
    const band = (bands ?? []).find((b) => bandApplies(b, court.id, it.date, it.start_time)) ?? null
    const last = parts[parts.length - 1]
    if (last && last.band_id === (band?.id ?? null)) last.slots += 1
    else parts.push({ band_id: band?.id ?? null, from: it.start_time, slots: 1, with_light: !!band?.with_light, band })
  }
  let total = 0
  for (const p of parts) {
    const src = p.band ?? court
    p.amount = blockPrice(src.price_30, src.price_60, p.slots)
    if (p.amount == null) total = null
    else if (total != null) total += p.amount
    delete p.band
  }
  return { total, parts, with_light: parts.some((p) => p.with_light) }
}

// Turnos de la grilla ({ date, time }) al formato de la API
export const priceForSlots = (court, bands, slots) =>
  bookingPrice(court, bands, slots.map((s) => ({ date: s.date, start_time: s.time })))

// "Lun a Vie", "Sáb y Dom", "Lu, Mi, Vi"
export function diasTexto(days) {
  const ds = [...(days ?? [])].map(Number).sort((a, b) => a - b)
  if (ds.length === 7) return 'Todos los días'
  const nombre = (n) => DIAS_SEMANA[n - 1].largo.slice(0, 3)
  const seguidos = ds.every((d, i) => i === 0 || d === ds[i - 1] + 1)
  if (ds.length === 2) return `${nombre(ds[0])} y ${nombre(ds[1])}`
  if (seguidos && ds.length > 2) return `${nombre(ds[0])} a ${nombre(ds[ds.length - 1])}`
  return ds.map((d) => DIAS_SEMANA[d - 1].corto).join(', ')
}

// "desde 19 h", "de 8 a 12 h", "de 22 a 2 h"
export function horarioTexto(band) {
  const h = (t) => (t.endsWith(':00') ? String(Number(t.slice(0, 2))) : `${Number(t.slice(0, 2))}:${t.slice(3)}`)
  const from = hhmm(band.start_time)
  const to = hhmm(band.end_time)
  if (!to) return from === '00:00' ? 'todo el día' : `desde ${h(from)} h`
  return `de ${h(from)} a ${h(to)} h`
}
