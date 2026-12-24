// Cierres y horarios especiales del club; espejo de lib/clubClosures.js de la API
import { addDaysStr, dayGridIndex } from '../components/Club/scheduleGrid.js'

export const CLOSURE_MAX_DAYS = 120
export const REASONS = ['Feriado', 'Vacaciones', 'Mantenimiento']
const dm = (d) => `${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`

/** El cierre que cae en esa fecha, o null; si se pisan, el último cargado. */
export function closureOn(closures, date) {
  let found = null
  for (const c of closures ?? []) if (c.starts_on <= date && c.ends_on >= date) found = c
  return found
}

/** El horario semanal con los cierres de esa fecha y la anterior, para armar los turnos del día. */
export function gridWithClosures(grid, closures, date) {
  if (!grid || !closures?.length) return grid
  const out = [...grid]
  for (const d of [addDaysStr(date, -1), date]) {
    const c = closureOn(closures, d)
    if (!c) continue
    out[dayGridIndex(d)] = c.kind === 'closed' ? { ...out[dayGridIndex(d)], open: false } : { open: true, from: c.open_time, to: c.close_time }
  }
  return out
}

export const closureRange = (c) => (c.starts_on === c.ends_on ? dm(c.starts_on) : `${dm(c.starts_on)} al ${dm(c.ends_on)}`)
export const closureHours = (c) => (c.kind === 'closed' ? 'Cerrado' : `De ${c.open_time} a ${c.close_time}`)

/** "Cerrado por Navidad" o "Abre de 10:00 a 18:00 por Fin de año". */
export const closureNotice = (c) => (c.kind === 'closed' ? `Cerrado por ${c.reason}` : `Abre de ${c.open_time} a ${c.close_time} por ${c.reason}`)

/** Error del formulario, o null. La API repite la misma regla. */
export function closureFormError(f, today) {
  if (!f.starts_on || !f.ends_on) return 'Elegí las fechas'
  if (f.starts_on > f.ends_on) return 'La fecha de inicio va antes que la del final'
  if (f.ends_on < today) return 'Esas fechas ya pasaron'
  const span = Math.round((Date.parse(`${f.ends_on}T00:00:00Z`) - Date.parse(`${f.starts_on}T00:00:00Z`)) / 86400000) + 1
  if (span > CLOSURE_MAX_DAYS) return `Hasta ${CLOSURE_MAX_DAYS} días seguidos`
  if (f.kind === 'hours' && (!f.open_time || !f.close_time)) return 'Elegí a qué hora abre y a qué hora cierra'
  if (f.kind === 'hours' && f.open_time === f.close_time) return 'La apertura y el cierre no pueden ser iguales'
  if (!f.reason?.trim()) return 'Escribí el motivo'
  return null
}
