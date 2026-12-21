// Zona de los filtros (provincia y localidad de Georef) y reglas puras del mapa.

export const ZONA_KEY = 'padeleando:zona'

export function distanciaKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180
  const dLat = rad(b.lat - a.lat)
  const dLon = rad(b.lon - a.lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Nombre de la localidad de Georef con el centroide más cerca del punto. */
export function localidadMasCercana(localidades, lat, lon) {
  let mejor = null
  for (const l of localidades ?? []) {
    const c = l?.centroide
    if (!l?.nombre || !Number.isFinite(c?.lat) || !Number.isFinite(c?.lon)) continue
    const d = distanciaKm({ lat, lon }, c)
    if (!mejor || d < mejor.d) mejor = { nombre: l.nombre, d }
  }
  return mejor?.nombre ?? null
}

/** "Merlo, Buenos Aires", o la provincia sola. */
export const placeLabel = (z) => (z?.province ? [z.locality, z.province].filter(Boolean).join(', ') : '')

/** Parámetros de la API para una zona. */
export const placeParams = (z) => (z?.province_id ? { province_id: z.province_id, locality: z.locality || null } : {})

export const sameZona = (a, b) => (a?.province_id ?? null) === (b?.province_id ?? null) && (a?.locality ?? null) === (b?.locality ?? null)

/** Lo guardado: una zona, "todo el país" o nada. */
export function leerZona(raw) {
  try {
    const v = JSON.parse(raw)
    if (v?.todo === true) return { todo: true }
    if (typeof v?.province_id === 'string' && /^\d{2}$/.test(v.province_id) && typeof v.province === 'string' && v.province) {
      return { province_id: v.province_id, province: v.province, locality: typeof v.locality === 'string' && v.locality ? v.locality : null }
    }
  } catch { /* sin zona guardada */ }
  return null
}

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

/** La zona del perfil (nombres) con el id de su provincia. */
export function zonaDePerfil(zone, provincias) {
  if (!zone?.province) return null
  const p = (provincias ?? []).find((x) => norm(x.nombre) === norm(zone.province))
  return p ? { province_id: p.id, province: p.nombre, locality: zone.locality || null } : null
}
