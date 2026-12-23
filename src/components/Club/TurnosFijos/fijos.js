import { addDaysStr } from '../scheduleGrid'

export const DIAS = [
  { n: 1, corto: 'Lun', plural: 'lunes' }, { n: 2, corto: 'Mar', plural: 'martes' }, { n: 3, corto: 'Mié', plural: 'miércoles' },
  { n: 4, corto: 'Jue', plural: 'jueves' }, { n: 5, corto: 'Vie', plural: 'viernes' }, { n: 6, corto: 'Sáb', plural: 'sábados' },
  { n: 7, corto: 'Dom', plural: 'domingos' },
]
export const HORAS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
export const HASTA = [
  { v: '', l: 'Sin fecha de fin' }, { v: 30, l: '1 mes' }, { v: 61, l: '2 meses' }, { v: 91, l: '3 meses' }, { v: 182, l: '6 meses' },
]

const isoDow = (d) => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w === 0 ? 7 : w }

/** Próximas n fechas de ese día de la semana desde hoy. */
export function proximas(weekday, today, n = 8) {
  const first = addDaysStr(today, (weekday - isoDow(today) + 7) % 7)
  return Array.from({ length: n }, (_, i) => addDaysStr(first, i * 7))
}

export const fechaCorta = (d) => `${DIAS[isoDow(d) - 1].corto.toLowerCase()} ${Number(d.slice(8))}/${Number(d.slice(5, 7))}`

export const finDe = (start, slots) => {
  const [h, m] = start.split(':').map(Number)
  const end = h * 60 + m + slots * 30
  return `${String(Math.floor(end / 60) % 24).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`
}

export const ESTADO = {
  activa: { texto: 'Reservada', cls: 'text-white' },
  salteada: { texto: 'Salteada', cls: 'text-dim line-through' },
  aviso: { texto: 'Avisó que no viene', cls: 'text-premium' },
  liberada: { texto: 'Liberada', cls: 'text-dim line-through' },
  cerrado: { texto: 'Club cerrado', cls: 'text-dim line-through' },
}
