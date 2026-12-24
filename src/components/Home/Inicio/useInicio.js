import { useEffect, useState } from 'react'
import { api } from '../../../utils/api'
import { useGeolocation } from '../../../hooks/useGeolocation'
import { NOTIFS_CHANGED } from '../../../utils/notifText'

export const RADIUS_KM = 15
const MAX = 3

function companionReason(c) {
  if (c.juntos > 0) return `Jugaron ${c.juntos} ${c.juntos === 1 ? 'partido' : 'partidos'} juntos`
  return `Rival en ${c.rival} ${c.rival === 1 ? 'partido' : 'partidos'}`
}

// Primero con quien jugaste, después sugeridos de tus torneos y por último organizadores activos.
function buildToFollow(data, limit = MAX) {
  const out = []
  const seen = new Set()
  const add = (p, reason) => {
    if (!p.username || seen.has(p.username) || out.length >= limit) return
    seen.add(p.username)
    out.push({ username: p.username, name: p.name, avatar_url: p.avatar_url, reason })
  }
  for (const c of data.companions ?? []) if (!c.is_following) add(c, companionReason(c))
  for (const s of data.suggested ?? []) {
    add(s, [s.category, s.club_name ? `juega en ${s.club_name}` : `${s.shared} ${s.shared === 1 ? 'torneo' : 'torneos'} en común`].filter(Boolean).join(' · '))
  }
  for (const o of data.organizers ?? []) {
    if (!o.is_following) add(o, o.clubs?.[0] ? `Organiza en ${o.clubs[0]}` : `Organiza ${o.group_name}`)
  }
  return out
}

// Los amistosos abiertos, cerca si hay permiso. La lista general sale enseguida; `listo` espera
// la ubicación (1,5 s como mucho) para no mostrarla y cambiarla después por la cercana.
export function useParaSumarte() {
  const [geo] = useGeolocation()
  const [result, setResult] = useState({ key: null, rows: null })
  const [apuro, setApuro] = useState(false)
  const coords = geo.status === 'done' ? geo.coords : null
  const key = coords ? `${coords.lat},${coords.lon}` : 'all'
  const esperaGeo = !apuro && (!geo.checked || geo.status === 'loading')

  useEffect(() => {
    const id = setTimeout(() => setApuro(true), 1500)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    let cancelled = false
    const [lat, lon] = key === 'all' ? [] : key.split(',')
    api.friendlies.list({ lat, lon, radius_km: lat ? RADIUS_KM : null })
      .then((rows) => { if (!cancelled) setResult({ key, rows: rows.filter((m) => !m.viewer?.team) }) })
      .catch(() => { if (!cancelled) setResult({ key, rows: [] }) })
    return () => { cancelled = true }
  }, [key])

  return { result, listo: !esperaGeo && result.key === key && result.rows !== null }
}

// La pide Inicio junto con el resto, así la columna no empuja la publicidad al llegar.
export function useParaSeguir(activo) {
  const [people, setPeople] = useState(null)
  useEffect(() => {
    if (!activo) return undefined
    let cancelled = false
    api.padeleros.players()
      .then((d) => { if (!cancelled) setPeople(buildToFollow(d)) })
      .catch(() => { if (!cancelled) setPeople([]) })
    return () => { cancelled = true }
  }, [activo])
  return { people, listo: !activo || people !== null }
}

// Pedirlos también genera el aviso de los nuevos: la cabecera lo muestra sin esperar su intervalo.
export function useLogros(activo) {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!activo) return undefined
    let cancelled = false
    api.me.achievements()
      .then((d) => {
        if (d.unlocked?.length) window.dispatchEvent(new Event(NOTIFS_CHANGED))
        if (!cancelled) setData(d)
      })
      .catch(() => { if (!cancelled) setData({ items: [] }) })
    return () => { cancelled = true }
  }, [activo])
  return { data, listo: !activo || data !== null }
}
