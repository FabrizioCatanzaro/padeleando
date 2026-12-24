/** Partes iguales que suman el total: el resto de la división va a la primera. */
export function splitEqual(total, n) {
  const parts = Math.max(1, Math.min(20, n | 0))
  const base = Math.floor(total / parts)
  return Array.from({ length: parts }, (_, i) => base + (i === 0 ? total - base * parts : 0))
}

/** La división guardada, o la de siempre: una parte en la mesa, cuatro jugadores en la cancha. */
export function tabSplit(tab) {
  if (tab?.split?.names?.length) return { mode: tab.split.mode === 'items' ? 'items' : 'equal', names: tab.split.names }
  return { mode: 'equal', names: defaultNames(tab?.kind === 'court' ? 4 : 1) }
}

/** Lo que le toca a cada uno: partes iguales, o sus consumos más su parte de la cancha y de lo compartido. */
export function partShares(tab, { mode, names }) {
  if (mode !== 'items') return splitEqual(tab.total, names.length)
  const items = (tab.items ?? []).filter((i) => !i.voided_at)
  const own = names.map((n) => items.filter((i) => i.part === n).reduce((a, i) => a + i.line_total, 0))
  const shared = splitEqual(tab.total - own.reduce((a, b) => a + b, 0), names.length)
  return names.map((_, k) => own[k] + shared[k])
}

/** Partes de la cuenta con su estado: pagada si hay un cobro con ese nombre. */
export function tabParts(tab, split) {
  const names = Array.isArray(split) ? split : split.names
  const shares = Array.isArray(split) ? splitEqual(tab.total, names.length) : partShares(tab, split)
  const paidBy = new Map()
  for (const p of tab.payments ?? []) if (p.label) paidBy.set(p.label, (paidBy.get(p.label) ?? 0) + p.amount)
  let left = tab.remaining
  return names.map((label, i) => {
    const paid = paidBy.get(label) ?? 0
    const owed = Math.max(0, shares[i] - paid)
    const amount = Math.min(owed, left)
    left -= amount
    return { label, share: shares[i], paid, amount, done: owed === 0 || amount === 0 }
  })
}

export const defaultNames = (n, prev = []) => Array.from({ length: n }, (_, i) => prev[i] ?? `Jugador ${i + 1}`)

/** "12 min", "1 h 05". */
export function elapsed(iso, now = Date.now()) {
  const m = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000))
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}

/** Mesas del club: abiertas con su cuenta y libres. */
export function tableGrid(n, tabs) {
  const tables = tabs.filter((t) => t.kind === 'table')
  const open = new Map(tables.map((t) => [t.table_number, t]))
  const extras = tables.filter((t) => t.table_number > n).sort((a, b) => a.table_number - b.table_number)
  return [
    ...Array.from({ length: n }, (_, i) => ({ number: i + 1, tab: open.get(i + 1) ?? null })),
    ...extras.map((t) => ({ number: t.table_number, tab: t, extra: true })),
  ]
}

/** La caja donde entra el cobro: la elegida si sigue abierta, si no la principal abierta, si no la primera abierta. */
export function payRegister(registers, chosen) {
  const open = registers.filter((r) => r.session_id)
  return open.find((r) => r.id === chosen) ?? open.find((r) => r.is_main) ?? open[0] ?? null
}

/** "18:00 a 19:30" de una cuenta de cancha, en hora de Argentina. */
export function courtWhen(tab) {
  if (!tab?.starts_at) return null
  const t = (ms) => { const d = new Date(ms - 3 * 3600000); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}` }
  const start = Date.parse(tab.starts_at)
  return tab.court_minutes ? `${t(start)} a ${t(start + tab.court_minutes * 60000)}` : t(start)
}

/** El adicional de luz por las horas del turno, redondeado a $100. */
export const lightCharge = (fee, minutes) => (fee && minutes ? Math.round((fee * minutes) / 60 / 100) * 100 : 0)

/** Avisos del bar para el menú: comandas por entregar y cuentas que pidieron cobrar. */
export function barAvisos(bar) {
  const kitchen = new Set((bar?.kitchen ?? []).map((k) => k.tab_id)).size
  const asked = (bar?.tabs ?? []).filter((t) => t.asked_bill).length
  return { kitchen, asked }
}

/** "2 comandas y 1 cuenta para cobrar", o null sin avisos. */
export function avisosText({ kitchen = 0, asked = 0 } = {}) {
  const parts = []
  if (kitchen) parts.push(kitchen === 1 ? '1 comanda' : `${kitchen} comandas`)
  if (asked) parts.push(asked === 1 ? '1 cuenta para cobrar' : `${asked} cuentas para cobrar`)
  return parts.length ? parts.join(' y ') : null
}

/** Comandas agrupadas por cuenta, en el orden en que se pidieron. */
export function kitchenGroups(items) {
  const out = new Map()
  for (const i of items) {
    const g = out.get(i.tab_id) ?? { tab_id: i.tab_id, label: i.tab_label, items: [] }
    g.items.push(i)
    out.set(i.tab_id, g)
  }
  return [...out.values()]
}
