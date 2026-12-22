// Compras, proveedores y ajustes de stock del club; reglas puras
export const ADJUST_REASONS = { rotura: 'Rotura', vencimiento: 'Vencimiento', consumo: 'Consumo del club', conteo: 'Conteo', otro: 'Otro' }

/** Hoy en Argentina, AAAA-MM-DD. */
export const arToday = (now = Date.now()) => new Date(now - 3 * 3600000).toISOString().slice(0, 10)

const num = (v) => {
  if (v === '' || v == null) return null
  const n = Number(String(v).replace(/[$.\s]/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

/** Una línea nueva de la compra, con el costo que tenía el producto. */
export const purchaseLine = (p) => ({ product_id: p.id, name: p.name, qty: '1', unit_cost: p.cost != null ? String(Math.round(p.cost)) : '', track_stock: !!p.track_stock })

/** Total y unidades de la compra, contando solo las líneas completas. */
export function purchaseTotals(lines) {
  let total = 0
  let units = 0
  for (const l of lines) {
    const q = num(l.qty)
    const c = num(l.unit_cost)
    if (q > 0) units += q
    if (q > 0 && c != null) total += q * c
  }
  return { total: Math.round(total), units }
}

/** El primer problema que impide guardar la compra, en palabras del usuario. */
export function purchaseError({ supplierId, lines, mode, sessionId, methodId }) {
  if (!lines.length) return 'Agregá al menos un producto'
  for (const l of lines) {
    const q = num(l.qty)
    if (!Number.isInteger(q) || q < 1) return `Revisá la cantidad de ${l.name}`
    if (num(l.unit_cost) == null || num(l.unit_cost) < 0) return `Poné el costo de ${l.name}`
  }
  if (mode === 'deuda' && !supplierId) return 'Para dejarla como deuda, elegí el proveedor'
  if (mode === 'caja' && !sessionId) return 'Abrí una caja para pagar desde ahí, o dejala como deuda'
  if (mode === 'caja' && !methodId) return 'Elegí el medio de pago'
  return null
}

export function purchasePayload({ supplierId, date, lines, mode, sessionId, methodId, note }) {
  return {
    supplier_id: supplierId || null, date, note: note?.trim() || null,
    items: lines.map((l) => ({ product_id: l.product_id, qty: num(l.qty), unit_cost: num(l.unit_cost) })),
    pay: mode === 'caja' ? { session_id: sessionId, method_id: methodId } : null,
  }
}

/** "Se suman 72 unidades al stock y se actualiza el costo de cada producto." */
export function purchaseNote(lines) {
  const units = lines.filter((l) => l.track_stock).reduce((a, l) => a + (num(l.qty) > 0 ? num(l.qty) : 0), 0)
  if (!lines.length) return null
  const costo = lines.length === 1 ? 'se actualiza su costo' : 'se actualiza el costo de cada producto'
  return units ? `Al guardar se ${units === 1 ? 'suma 1 unidad' : `suman ${units} unidades`} al stock y ${costo}.` : `Al guardar ${costo}. Estos productos no controlan stock.`
}

/** Lo que queda después del ajuste, y el texto de la diferencia: "+3", "−2". */
export function adjustPreview(stock, delta) {
  const d = Number(delta) || 0
  return { after: stock + d, label: d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0' }
}

/** Ítem de la cuenta de un proveedor: compra (a cuenta o pagada) o pago. */
export function ledgerText(r) {
  if (r.kind === 'payment') return { title: r.register_name ? `Pago desde ${r.register_name}` : 'Pago por fuera de la caja', sign: -1 }
  const units = r.units ? `${r.units} u.` : ''
  if (r.on_credit) return { title: 'Compra a cuenta', sub: units, sign: 1 }
  return { title: 'Compra pagada', sub: [units, r.register_name && `desde ${r.register_name}`].filter(Boolean).join(' · '), sign: 0 }
}
