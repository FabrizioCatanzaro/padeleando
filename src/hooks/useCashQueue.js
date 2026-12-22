import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../utils/api'
import { isNetworkError } from '../utils/cashQueue'

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) ?? [] } catch { return [] } }
const write = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* sin almacenamiento */ } }
function send(clubId, i) {
  if (i.type === 'sale') return api.clubs.cash.sale(clubId, i.body)
  if (i.type === 'tab') return api.clubs.bar.pay(clubId, i.body.tab_id, i.body)
  return api.clubs.cash.movement(clubId, i.body)
}

// Cobros hechos sin red: quedan en localStorage y se mandan de a uno cuando vuelve la conexión
export default function useCashQueue(clubId, onState) {
  const key = `padeleando:cola-caja:${clubId}`
  const [items, setItems] = useState(() => read(key))
  const [online, setOnline] = useState(() => navigator.onLine !== false)
  const [sending, setSending] = useState(false)
  const busy = useRef(false)
  const stateRef = useRef(onState)
  useEffect(() => { stateRef.current = onState })

  const update = useCallback((fn) => {
    setItems((prev) => { const next = fn(prev); write(key, next); return next })
  }, [key])

  const flush = useCallback(async () => {
    if (busy.current) return
    busy.current = true; setSending(true)
    try {
      for (;;) {
        const next = read(key).find((i) => !i.error)
        if (!next) break
        try {
          const r = await send(clubId, next)
          update((l) => l.filter((i) => i.id !== next.id))
          setOnline(true)
          stateRef.current?.(r, next)
        } catch (err) {
          if (isNetworkError(err, navigator.onLine)) { setOnline(false); break }
          update((l) => l.map((i) => (i.id === next.id ? { ...i, error: err.message } : i)))
        }
      }
    } finally { busy.current = false; setSending(false) }
  }, [clubId, key, update])

  const enqueue = useCallback((entry) => { update((l) => [...l, entry]); setOnline(false) }, [update])
  const discard = useCallback((id) => update((l) => l.filter((i) => i.id !== id)), [update])
  const retry = useCallback((id) => { update((l) => l.map((i) => (i.id === id ? { ...i, error: null } : i))); setTimeout(flush, 0) }, [update, flush])

  const pending = items.filter((i) => !i.error).length
  useEffect(() => {
    const on = () => { setOnline(true); flush() }
    const off = () => setOnline(false)
    const vis = () => { if (document.visibilityState === 'visible') flush() }
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    document.addEventListener('visibilitychange', vis)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); document.removeEventListener('visibilitychange', vis) }
  }, [flush])
  useEffect(() => {
    if (!pending) return undefined
    const t = setTimeout(flush, 0)
    const iv = setInterval(flush, 10000)
    return () => { clearTimeout(t); clearInterval(iv) }
  }, [pending, flush])

  return { items, online, sending, pending, errors: items.length - pending, enqueue, discard, retry, setOnline }
}
