import { useEffect, useState } from 'react'
import { useSummary } from './useSummary'
import { fetchProvincias } from '../utils/georef'
import { ZONA_KEY, leerZona, zonaDePerfil } from '../utils/ubicacion'

function leer() {
  try { return leerZona(localStorage.getItem(ZONA_KEY)) } catch { return null }
}

// Zona de los filtros: la última elegida o, si no hay, la del perfil. Compartida entre listas.
export function useZona() {
  const summary = useSummary()
  const [guardada, setGuardada] = useState(leer)
  const [perfil, setPerfil] = useState(null)
  const zone = summary?.zone ?? null

  useEffect(() => {
    if (!zone) return
    let cancelled = false
    fetchProvincias()
      .then((list) => { if (!cancelled) setPerfil(zonaDePerfil(zone, list)) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [zone])

  function setZona(z) {
    const v = z?.province_id ? { province_id: z.province_id, province: z.province, locality: z.locality || null } : { todo: true }
    setGuardada(v)
    try { localStorage.setItem(ZONA_KEY, JSON.stringify(v)) } catch { /* sin almacenamiento */ }
  }

  const zona = guardada ? (guardada.todo ? null : guardada) : perfil
  return { zona, setZona, perfilZona: perfil }
}
