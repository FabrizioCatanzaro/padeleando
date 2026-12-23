import { formatMoney } from './money.js'

let seq = 0
const nextKey = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`

export const lineUnit = (l) => l.unit_price + (l.extras ?? []).reduce((a, e) => a + e.price, 0)
export const lineTotal = (l) => lineUnit(l) * l.qty
export const saleTotal = (lines) => lines.reduce((a, l) => a + lineTotal(l), 0)
export const saleCount = (lines) => lines.reduce((a, l) => a + l.qty, 0)
const plain = (l) => !l.extras?.length && !l.removals?.length && !l.note

/** Productos que se venden en esa caja, activos, en el orden del catálogo. */
export function productsFor(shop, registerId) {
  return (shop?.products ?? []).filter((p) => p.active && (!p.register_ids?.length || p.register_ids.includes(registerId)))
}

/** Suma un producto: sin adicionales se agrupa con la misma línea, con adicionales va aparte. */
export function addLine(lines, item) {
  const line = { extras: [], removals: [], note: '', qty: 1, ...item }
  if (line.product_id && plain(line)) {
    const i = lines.findIndex((l) => l.product_id === line.product_id && plain(l) && !l.unlisted)
    if (i >= 0) return lines.map((l, n) => (n === i ? { ...l, qty: Math.min(99, l.qty + line.qty) } : l))
  }
  return [...lines, { ...line, key: nextKey() }]
}

export const setQty = (lines, key, qty) => (qty < 1 ? lines.filter((l) => l.key !== key) : lines.map((l) => (l.key === key ? { ...l, qty: Math.min(99, qty) } : l)))
export const replaceLine = (lines, key, next) => lines.map((l) => (l.key === key ? { ...l, ...next, key } : l))

/** "+ Huevo frito $800 · sin manteca · bien tostado" */
export function lineDetail(l) {
  const parts = [
    ...(l.extras ?? []).map((e) => `+ ${e.name} ${formatMoney(e.price)}`),
    ...(l.removals ?? []).map((r) => r.toLowerCase()),
    ...(l.note ? [l.note] : []),
  ]
  return parts.join(' · ')
}

/** "Sin manteca" desde lo que se escribió ("manteca", "sin manteca"). */
export function removalText(s) {
  const t = String(s ?? '').trim().replace(/\s+/g, ' ').replace(/^sin\s+/i, '')
  return t ? `Sin ${t.charAt(0).toLowerCase()}${t.slice(1)}`.slice(0, 30) : ''
}

/** Montos rápidos para "Recibe": el justo y los billetes redondos que lo superan. */
export function quickAmounts(total) {
  if (!total) return []
  const out = [total]
  for (const step of [1000, 5000, 10000, 20000]) {
    const v = Math.ceil(total / step) * step
    if (v > total && !out.includes(v)) out.push(v)
    if (out.length === 3) break
  }
  return out
}

/** Lo que el stock pierde con la venta, para el aviso bajo el botón de cobrar. */
export function stockNote(lines, products) {
  const byId = new Map(products.map((p) => [p.id, p]))
  const agg = new Map()
  for (const l of lines) {
    const p = byId.get(l.product_id)
    if (p?.track_stock) agg.set(p.id, { name: p.name, qty: (agg.get(p.id)?.qty ?? 0) + l.qty })
  }
  const list = [...agg.values()].map((x) => `${x.qty} ${x.name}`)
  if (!list.length) return ''
  return `Descuenta del stock: ${list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list.at(-1)}` : list[0]}`
}

/** Pagos de la venta: un medio por el total, o dos con el segundo a mano. */
export function salePayments({ total, method, split, method2, amount2 }) {
  if (!split) return [{ method_id: method, amount: total }]
  const b = Number(amount2) || 0
  return [{ method_id: method, amount: total - b }, { method_id: method2, amount: b }]
}

export function paymentError({ total, method, split, method2, amount2, customer }, accountIds = []) {
  if (!total) return 'La venta está vacía'
  if (!method) return 'Elegí el medio de pago'
  if ((accountIds.includes(method) || (split && accountIds.includes(method2))) && !customer) return 'Elegí a qué cliente cargarlo'
  if (!split) return null
  const b = Number(amount2) || 0
  if (!method2 || method2 === method) return 'Elegí un segundo medio distinto'
  if (b <= 0 || b >= total) return 'El segundo medio paga una parte del total'
  return null
}

/** Un producto como lo espera la API: del catálogo con sus adicionales, o sin cargar con su precio. */
export function linePayload(l) {
  return l.product_id
    ? { product_id: l.product_id, qty: l.qty, unlisted: !!l.unlisted, extras: (l.extras ?? []).map((e) => (e.id ? { id: e.id } : { name: e.name, price: e.price })), removals: l.removals ?? [], note: l.note || null, ...(l.part ? { part: l.part } : {}) }
    : { name: l.name, price: l.unit_price, qty: l.qty, note: l.note || null, ...(l.kitchen ? { kitchen: true } : {}), ...(l.part ? { part: l.part } : {}) }
}

export function salePayload(lines, { sessionId, payments }) {
  return {
    session_id: sessionId,
    total: saleTotal(lines),
    payments,
    items: lines.map(linePayload),
  }
}
