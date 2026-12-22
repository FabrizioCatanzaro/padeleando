import { useEffect, useState } from 'react'
import { api } from '../../utils/api'

const EVENT = 'padeleando:bar-avisos'

/** El bar publica sus avisos al cambiar, así el menú no pide nada extra. */
export const publishBarAvisos = (avisos) => window.dispatchEvent(new CustomEvent(EVENT, { detail: avisos }))

// Avisos del bar para el menú del panel: se piden cada 30 s con la pestaña visible
export default function useBarAvisos(clubId, enabled) {
  const [data, setData] = useState(null)
  useEffect(() => {
    if (!enabled) return undefined
    let alive = true
    const load = () => {
      if (document.visibilityState !== 'visible') return
      api.clubs.bar.summary(clubId).then((d) => { if (alive) setData(d) }).catch(() => {})
    }
    const onPublish = (e) => setData((d) => ({ ...d, ...e.detail }))
    load()
    const t = setInterval(load, 30000)
    document.addEventListener('visibilitychange', load)
    window.addEventListener(EVENT, onPublish)
    return () => { alive = false; clearInterval(t); document.removeEventListener('visibilitychange', load); window.removeEventListener(EVENT, onPublish) }
  }, [clubId, enabled])
  return enabled ? data : null
}
