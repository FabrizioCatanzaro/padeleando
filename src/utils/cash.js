import { formatMoney } from './money.js'

export const IN_REASONS = { cambio: 'Cambio', aporte: 'Aporte', otro: 'Otro ingreso' }
export const OUT_REASONS = { gasto: 'Gasto', retiro: 'Retiro', cambio: 'Cambio para otra caja', proveedor: 'Pago a proveedor', otro: 'Otro egreso' }

const num = (s) => (s === '' || s == null ? null : Number(String(s).replace(/\D/g, '')))

/** Qué se lee en la fila de un movimiento. */
export function movementText(m) {
  if (m.kind === 'opening') return { title: 'Apertura', sub: 'Fondo inicial' }
  if (m.kind === 'sale') return { title: m.ref_type === 'tab' ? 'Cuenta' : 'Venta', sub: m.note ?? '' }
  if (m.kind === 'account') return { title: 'A cuenta corriente', sub: [m.customer_name, m.note].filter(Boolean).join(' · ') }
  if (m.kind === 'in' && m.reason === 'cuenta') return { title: 'Cobro de cuenta corriente', sub: m.note ?? '' }
  const r = (m.kind === 'in' ? IN_REASONS : OUT_REASONS)[m.reason] ?? (m.kind === 'in' ? 'Ingreso' : 'Egreso')
  return { title: r, sub: m.note ?? '' }
}

export const movementSign = (m) => (m.kind === 'out' ? -1 : 1)

/** "+$36.000", "−$15.000"; la apertura va sin signo. */
export function movementAmount(m) {
  if (m.kind === 'opening' || m.kind === 'account') return formatMoney(m.amount)
  return `${m.kind === 'out' ? '−' : '+'}${formatMoney(m.amount)}`
}

/** Medios que muestra la caja: los activos y los que tuvieron movimiento en el turno. */
export function cashMethods(methods, expected = {}) {
  return methods.filter((m) => m.active || expected[m.id] != null)
}

/** Vista previa del arqueo mientras se carga lo contado; mismo criterio que la API. */
export function closePreview({ methods, expected = {}, counted = {}, nextFloat = '' }) {
  const rows = methods.map((m) => {
    const exp = expected[m.id] ?? 0
    const c = num(counted[m.id])
    return { id: m.id, name: m.name, kind: m.kind, expected: exp, counted: c, diff: c == null ? null : c - exp }
  })
  const missing = rows.filter((r) => r.counted == null).length
  const totalExpected = rows.reduce((a, r) => a + r.expected, 0)
  const totalCounted = rows.reduce((a, r) => a + (r.counted ?? 0), 0)
  const cash = rows.find((r) => r.kind === 'cash')?.counted ?? 0
  const next = num(nextFloat) ?? 0
  return {
    rows, missing, totalExpected, totalCounted,
    hasDiff: rows.some((r) => r.diff != null && r.diff !== 0),
    difference: missing ? null : totalCounted - totalExpected,
    withdrawn: Math.max(0, cash - next),
    floatTooBig: next > cash && rows.find((r) => r.kind === 'cash')?.counted != null,
  }
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']

/** "hoy a las 09:02" o "el lun 20/12 a las 09:02". */
export function whenText(iso, now = new Date()) {
  const d = new Date(iso)
  const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  if (d.toDateString() === now.toDateString()) return `hoy a las ${hora}`
  return `el ${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} a las ${hora}`
}

export const timeText = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
