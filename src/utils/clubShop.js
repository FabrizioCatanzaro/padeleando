import { formatMoney } from './money.js'

const str = (n) => (n == null ? '' : String(Math.round(Number(n))))
const num = (s) => (s === '' || s == null ? null : Number(String(s).replace(/\D/g, '')))
const trim = (s) => (s ?? '').trim()
const repetido = (list) => {
  const seen = new Set()
  for (const it of list) {
    const k = trim(it.name).toLocaleLowerCase('es')
    if (k && seen.has(k)) return trim(it.name)
    seen.add(k)
  }
  return null
}

/** Quién ve y edita cada parte: el dueño y el admin todo; el encargado por permiso. */
export function shopPerms(club, isAdmin = false) {
  const perms = club?.viewer_perms ?? []
  const all = isAdmin || club?.is_owner
  const has = (p) => all || perms.includes(p)
  return { caja: has('caja'), stock: has('stock') || has('config'), config: has('config'), any: has('caja') || has('stock') || has('config') }
}

export function shopForm(shop) {
  return {
    registers: shop.registers.map((r) => ({ id: r.id, name: r.name, description: r.description ?? '', opening_float: str(r.opening_float), is_main: r.is_main })),
    payment_methods: shop.payment_methods.map((m) => ({ id: m.id, kind: m.kind, name: m.name, active: m.active })),
    categories: shop.categories.map((c) => ({ id: c.id, name: c.name, extras: c.extras, kitchen: !!c.kitchen })),
    extras: shop.extras.map((e) => ({ id: e.id, name: e.name, price: str(e.price) })),
    bar: { tables: String(shop.bar.tables), court_tabs: shop.bar.court_tabs, kitchen_orders: shop.bar.kitchen_orders },
  }
}

export function shopPayload(form) {
  return {
    registers: form.registers.map((r) => ({ id: r.id, name: trim(r.name), description: trim(r.description) || null, opening_float: num(r.opening_float) ?? 0, is_main: r.is_main })),
    payment_methods: form.payment_methods.map((m) => ({ id: m.id, kind: m.kind, name: trim(m.name), active: m.active })),
    categories: form.categories.map((c) => ({ id: c.id, name: trim(c.name), extras: c.extras, kitchen: c.kitchen })),
    extras: form.extras.map((e) => ({ id: e.id, name: trim(e.name), price: num(e.price) })),
    bar: { tables: Number(form.bar.tables || 0), court_tabs: form.bar.court_tabs, kitchen_orders: form.bar.kitchen_orders },
  }
}

/** El primer problema que le impide guardar, en palabras del usuario. */
export function shopError(form) {
  if (!form.registers.length) return 'El club necesita al menos una caja'
  if (form.registers.some((r) => !trim(r.name))) return 'Cada caja necesita un nombre'
  if (form.payment_methods.some((m) => m.kind === 'other' && !trim(m.name))) return 'Cada medio de pago necesita un nombre'
  if (form.categories.some((c) => !trim(c.name))) return 'Cada categoría necesita un nombre'
  if (form.extras.some((e) => !trim(e.name))) return 'Cada adicional necesita un nombre'
  if (form.extras.some((e) => num(e.price) == null)) return 'Cada adicional necesita un precio'
  const t = Number(form.bar.tables || 0)
  if (!Number.isInteger(t) || t < 0 || t > 50) return 'Las mesas van de 0 a 50'
  for (const [list, que] of [[form.registers, 'cajas'], [form.payment_methods, 'medios de pago'], [form.categories, 'categorías'], [form.extras, 'adicionales']]) {
    const d = repetido(list)
    if (d) return `Hay dos ${que} con el nombre "${d}"`
  }
  return null
}

export function productForm(p, { categoryId = null, registerIds = [] } = {}) {
  return {
    name: p?.name ?? '',
    category_id: p ? p.category_id : categoryId,
    price: str(p?.price),
    cost: str(p?.cost),
    track_stock: p ? p.track_stock : true,
    stock_qty: p ? String(p.stock_qty) : '',
    stock_min: p?.stock_min != null ? String(p.stock_min) : '',
    register_ids: p?.register_ids?.length ? p.register_ids : registerIds,
    active: p ? p.active : true,
  }
}

export function productPayload(form) {
  return {
    name: trim(form.name), category_id: form.category_id, price: num(form.price), cost: num(form.cost),
    track_stock: form.track_stock, stock_qty: form.track_stock ? num(form.stock_qty) ?? 0 : 0,
    stock_min: form.track_stock ? num(form.stock_min) : null, register_ids: form.register_ids, active: form.active,
  }
}

export function productError(form, registerCount = 1) {
  if (!trim(form.name)) return 'Poné el nombre del producto'
  if (num(form.price) == null) return 'Poné el precio de venta'
  if (registerCount > 1 && !form.register_ids.length) return 'Elegí en qué caja se vende'
  return null
}

/** "Ganás $1.200 por unidad" cuando hay costo; si se pierde, lo dice. */
export function marginText(price, cost) {
  const p = num(price)
  const c = num(cost)
  if (p == null || c == null) return null
  const d = p - c
  return d >= 0 ? `Ganás ${formatMoney(d)} por unidad` : `Perdés ${formatMoney(-d)} por unidad`
}

/** none: no controla · out: sin stock · low: por debajo del mínimo · ok */
export function stockState(p) {
  if (!p.track_stock) return 'none'
  if (p.stock_qty <= 0) return 'out'
  if (p.stock_min != null && p.stock_qty < p.stock_min) return 'low'
  return 'ok'
}
