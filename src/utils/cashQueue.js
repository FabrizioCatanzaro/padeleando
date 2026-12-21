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
export function queuedExpected(items) {
  const out = {}
  const add = (id, v) => { out[id] = (out[id] ?? 0) + v }
  for (const i of items) {
    if (i.error) continue
    if (i.type === 'sale') i.body.payments.forEach((p) => add(p.method_id, p.amount))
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
    if (i.type === 'sale') {
      i.body.payments.forEach((p, n) => rows.push({ ...base, id: `${i.id}-${n}`, kind: 'sale', method_id: p.method_id, amount: p.amount, note: i.label }))
    } else {
      rows.push({ ...base, id: i.id, kind: i.body.kind, method_id: i.body.method_id, amount: i.body.amount, reason: i.body.reason, note: i.body.note })
    }
  }
  return rows
}

export function queueBanner({ online, pending, errors, sending }) {
  if (errors) return { tone: 'danger', title: `${errors === 1 ? 'Un cobro no se pudo mandar' : `${errors} cobros no se pudieron mandar`}`, text: 'Revisalos abajo: podés reintentar o descartarlos.' }
  if (!online && pending) return { tone: 'premium', title: `Sin conexión · ${pending === 1 ? '1 cobro' : `${pending} cobros`} en cola`, text: 'Se guardan acá y se mandan solos cuando vuelva la red.' }
  if (!online) return { tone: 'premium', title: 'Sin conexión', text: 'Podés vender y cargar ingresos o egresos: quedan en cola. Para abrir o cerrar la caja hace falta red.' }
  if (pending) return { tone: 'secondary', title: sending ? `Mandando ${pending === 1 ? '1 cobro' : `${pending} cobros`}…` : `${pending === 1 ? '1 cobro' : `${pending} cobros`} en cola`, text: 'Se mandan solos.' }
  return null
}
