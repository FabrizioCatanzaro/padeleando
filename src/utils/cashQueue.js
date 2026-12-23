let seq = 0

/** Id del cobro en este navegador; la API lo usa para no duplicarlo al reintentar. */
export function newClientId(now = Date.now()) {
  return `q-${now.toString(36)}-${(seq++).toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

/** Sin respuesta del servidor: fetch falló o el navegador sabe que no hay red. */
export function isNetworkError(err, online = true) {
  return err instanceof TypeError || (err?.status == null && online === false)
}

export const pendingOf = (items, sessionId) => items.filter((i) => !sessionId || i.body.session_id === sessionId)

/** Lo que suman en cada medio los cobros en cola, para mostrar la caja al día. */
export function queuedExpected(items, accountIds = []) {
  const out = {}
  const skip = new Set(accountIds)
  const add = (id, v) => { if (!skip.has(id)) out[id] = (out[id] ?? 0) + v }
  for (const i of items) {
    if (i.error) continue
    if (i.type === 'sale' || i.type === 'tab') i.body.payments.forEach((p) => add(p.method_id, p.amount))
    else add(i.body.method_id, (i.body.kind === 'out' ? -1 : 1) * i.body.amount)
  }
  return out
}

export function mergeExpected(expected = {}, extra = {}) {
  const out = { ...expected }
  for (const [k, v] of Object.entries(extra)) out[k] = (out[k] ?? 0) + v
  return out
}

/** Filas de la lista de movimientos para lo que está en cola: una por medio de pago. */
export function queuedRows(items) {
  const rows = []
  for (const i of [...items].reverse()) {
    const base = { queued: true, error: i.error ?? null, created_at: i.body.queued_at, queueId: i.id }
    if (i.type === 'sale' || i.type === 'tab') {
      i.body.payments.forEach((p, n) => rows.push({ ...base, id: `${i.id}-${n}`, kind: 'sale', ref_type: i.type === 'tab' ? 'tab' : 'sale', method_id: p.method_id, amount: p.amount, note: i.label }))
    } else {
      rows.push({ ...base, id: i.id, kind: i.body.kind, method_id: i.body.method_id, amount: i.body.amount, reason: i.body.reason, note: i.body.note })
    }
  }
  return rows
}

/** Cobros en cola de una cuenta del bar, como pagos para sumar a los que ya tiene. */
export function queuedTabPayments(items, tabId, methods = []) {
  const name = new Map(methods.map((m) => [m.id, m.name]))
  return items
    .filter((i) => i.type === 'tab' && i.body.tab_id === tabId)
    .flatMap((i) => i.body.payments.map((p, n) => ({
      id: `${i.id}-${n}`, queueId: i.id, queued: true, error: i.error ?? null,
      label: i.body.label ?? null, method_name: name.get(p.method_id) ?? 'Cobro', amount: p.amount,
    })))
}

/** La cuenta como queda con sus cobros en cola: lo que falta baja y cada parte cobrada figura paga. */
export function withQueuedPayments(tab, items, methods = []) {
  const queued = queuedTabPayments(items, tab.id, methods)
  const sum = queued.filter((p) => !p.error).reduce((a, p) => a + p.amount, 0)
  if (!queued.length) return tab
  return {
    ...tab, payments: [...(tab.payments ?? []), ...queued.filter((p) => !p.error)], queued,
    paid: tab.paid + sum, remaining: Math.max(0, tab.remaining - sum),
  }
}

export function queueBanner({ online, pending, errors, sending, where = 'caja' }) {
  if (where === 'bar' && !online && !pending) return { tone: 'premium', title: 'Sin conexión', text: 'Podés cobrar las cuentas: los cobros quedan en cola. Para abrir mesas o sumar consumos hace falta red.' }
  if (errors) return { tone: 'danger', title: `${errors === 1 ? 'Un cobro no se pudo mandar' : `${errors} cobros no se pudieron mandar`}`, text: 'Revisalos abajo: podés reintentar o descartarlos.' }
  if (!online && pending) return { tone: 'premium', title: `Sin conexión · ${pending === 1 ? '1 cobro' : `${pending} cobros`} en cola`, text: 'Se guardan acá y se mandan solos cuando vuelva la red.' }
  if (!online) return { tone: 'premium', title: 'Sin conexión', text: 'Podés vender y cargar ingresos o egresos: quedan en cola. Para abrir o cerrar la caja hace falta red.' }
  if (pending) return { tone: 'secondary', title: sending ? `Mandando ${pending === 1 ? '1 cobro' : `${pending} cobros`}…` : `${pending === 1 ? '1 cobro' : `${pending} cobros`} en cola`, text: 'Se mandan solos.' }
  return null
}
