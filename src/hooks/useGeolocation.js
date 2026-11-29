import { useEffect, useState } from 'react'

function locate(setState) {
  if (!navigator.geolocation) { setState({ status: 'unsupported', coords: null, checked: true }); return }
  setState((s) => ({ ...s, status: 'loading', checked: true }))
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => setState({ status: 'done', coords: { lat: coords.latitude, lon: coords.longitude }, checked: true }),
    (err) => setState({ status: err.code === 1 ? 'denied' : 'error', coords: null, checked: true }),
    { maximumAge: 10 * 60 * 1000, timeout: 10000 },
  )
}

// Pide la ubicación al tocar; si el permiso ya estaba dado, la pide sola al montar.
// `checked` dice si ya se sabe si hay permiso: hasta entonces la ubicación puede llegar sola.
export function useGeolocation() {
  const [state, setState] = useState(() => ({ status: 'idle', coords: null, checked: !navigator.permissions?.query }))

  useEffect(() => {
    let cancelled = false
    const listo = () => { if (!cancelled) setState((s) => ({ ...s, checked: true })) }
    navigator.permissions?.query({ name: 'geolocation' })
      .then((r) => { if (cancelled) return; if (r.state === 'granted') locate(setState); else listo() })
      .catch(listo)
    return () => { cancelled = true }
  }, [])

  return [state, () => locate(setState)]
}
