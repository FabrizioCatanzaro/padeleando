// Textos y cuentas compartidos por la credencial de Resumen y la pestaña Organizador.

export const FORMAT_NAME = { liga: 'Liga', americano: 'Americano', copa: 'Copa' }

const MONTH_YEAR = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' })

/** '2026-04-09T…' → 'abril de 2026' */
export function sinceText(iso) {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : MONTH_YEAR.format(d)
}

/** Formatos usados, de más a menos, sin los que están en cero. */
export function formatList(formatos = {}) {
  return Object.entries(formatos)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([id, n]) => ({ id, label: FORMAT_NAME[id] ?? id, n }))
}

/** "18 propios · 4 como coorganizador", o null si son todos de un tipo. */
export function roleSplit(o) {
  if (!o?.coorganizados) return null
  if (!o.propios) return `${o.coorganizados} como coorganizador`
  return `${o.propios} propios · ${o.coorganizados} como coorganizador`
}

export const STATUS_META = {
  finished: { label: 'FINALIZADO', color: 'text-green' },
  active:   { label: 'EN CURSO',   color: 'text-brand' },
  stale:    { label: 'SIN TERMINAR', color: 'text-muted' },
}
