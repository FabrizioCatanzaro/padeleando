/** Partes iguales que suman el total: el resto de la división va a la primera. */
export function splitEqual(total, n) {
  const parts = Math.max(1, Math.min(20, n | 0))
  const base = Math.floor(total / parts)
  return Array.from({ length: parts }, (_, i) => base + (i === 0 ? total - base * parts : 0))
}

/** Partes de la cuenta con su estado: pagada si hay un cobro con ese nombre. */
export function tabParts(tab, names) {
  const shares = splitEqual(tab.total, names.length)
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
  const open = new Map(tabs.filter((t) => t.kind === 'table').map((t) => [t.table_number, t]))
  return Array.from({ length: n }, (_, i) => ({ number: i + 1, tab: open.get(i + 1) ?? null }))
}

/** La caja donde entra el cobro: la elegida si sigue abierta, si no la principal abierta, si no la primera abierta. */
export function payRegister(registers, chosen) {
  const open = registers.filter((r) => r.session_id)
  return open.find((r) => r.id === chosen) ?? open.find((r) => r.is_main) ?? open[0] ?? null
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
