// Provincias y localidades de Argentina desde la API Georef del Estado (datos.gob.ar).

import { localidadMasCercana } from './ubicacion.js'

const BASE = 'https://apis.datos.gob.ar/georef/api'
const cache = new Map()

function get(path) {
  if (!cache.has(path)) {
    const p = fetch(`${BASE}${path}`).then((r) => {
      if (!r.ok) throw new Error(`Georef ${r.status}`)
      return r.json()
    })
    p.catch(() => cache.delete(path))
    cache.set(path, p)
  }
  return cache.get(path)
}

const SMALL = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el'])

// Algunas versiones de Georef devuelven los nombres en mayúsculas.
export function prettyName(name) {
  const v = String(name ?? '').trim()
  if (v !== v.toUpperCase()) return v
  return v.toLowerCase().split(' ').map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')
}

/** [{ id, nombre }] ordenadas por nombre. */
export async function fetchProvincias() {
  const d = await get('/provincias?campos=id,nombre&max=30&orden=nombre')
  return (d.provincias ?? []).map((p) => ({ id: p.id, nombre: prettyName(p.nombre) }))
}

/** Nombres de localidades de una provincia, sin repetidos y ordenados. */
export async function fetchLocalidades(provinciaId) {
  const d = await get(`/localidades?provincia=${encodeURIComponent(provinciaId)}&campos=nombre&max=5000&orden=nombre`)
  return [...new Set((d.localidades ?? []).map((l) => prettyName(l.nombre)))]
}

/** Provincia y partido del punto, y la localidad de ese partido con el centro más cercano. */
export async function ubicacionDesdeMapa(lat, lon) {
  const d = await get(`/ubicacion?lat=${lat}&lon=${lon}`)
  const u = d.ubicacion
  if (!u?.provincia?.id) return null
  const base = {
    province_id: u.provincia.id,
    province: prettyName(u.provincia.nombre),
    department: u.departamento?.nombre ? prettyName(u.departamento.nombre) : null,
  }
  const campos = 'campos=nombre,centroide&max=1000'
  let lista = u.departamento?.id ? (await get(`/localidades?departamento=${u.departamento.id}&${campos}`)).localidades ?? [] : []
  if (!lista.length) lista = (await get(`/localidades?provincia=${u.provincia.id}&${campos}`)).localidades ?? []
  const nombre = localidadMasCercana(lista, lat, lon)
  return { ...base, locality: nombre ? prettyName(nombre) : null }
}
