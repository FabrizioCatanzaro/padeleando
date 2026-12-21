import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Loader2 } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { ubicacionDesdeMapa } from '../../utils/georef'
import { plural } from '../../utils/admin'
import { ZonaSelects } from '../shared/ZonaFiltro'
import { CARD, H2, TABLE, TH, TD, BTN, BTN_PRIMARY, Spinner, ErrorText } from './parts/ui'

const LOTE = 100
const EN_PARALELO = 4

async function completar(clubes, onAvance) {
  const items = []
  let fallidos = 0
  let hechos = 0
  const cola = [...clubes]
  async function trabajador() {
    while (cola.length) {
      const c = cola.shift()
      try {
        const u = await ubicacionDesdeMapa(c.lat, c.lon)
        if (u?.province_id && u.locality) items.push({ id: c.id, ...u })
        else fallidos += 1
      } catch { fallidos += 1 }
      hechos += 1
      onAvance(hechos)
    }
  }
  await Promise.all(Array.from({ length: EN_PARALELO }, trabajador))
  return { items, fallidos }
}

function Corregir({ club, onSaved, onCancel }) {
  const [zona, setZona] = useState({ province_id: club.province_id, province: club.province, locality: club.locality })
  const [busy, setBusy] = useState(false)
  async function guardar() {
    setBusy(true)
    try { await onSaved(zona) } finally { setBusy(false) }
  }
  return (
    <div className="flex flex-wrap items-end gap-2 pt-2">
      <div className="grid gap-2 sm:grid-cols-2 flex-1 min-w-64"><ZonaSelects zona={zona} onChange={setZona} /></div>
      <button type="button" className={BTN} onClick={onCancel}>Cancelar</button>
      <button type="button" className={BTN_PRIMARY} disabled={!zona?.locality || busy} onClick={guardar}>Guardar</button>
    </div>
  )
}

export default function ClubUbicaciones({ onChanged }) {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [avance, setAvance] = useState(null)
  const [editando, setEditando] = useState(null)

  const load = useCallback(() => api.admin.clubLocations()
    .then((d) => { setData(d); setError(null) }).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  async function completarTodo() {
    const lista = data.unlocated
    setAvance(0)
    try {
      const { items, fallidos } = await completar(lista, setAvance)
      let revisar = 0
      for (let i = 0; i < items.length; i += LOTE) {
        const r = await api.admin.saveClubLocations(items.slice(i, i + LOTE))
        revisar += r.review
      }
      showToast(`${plural(items.length, 'club completado', 'clubes completados')}, ${revisar} para revisar${fallidos ? `, ${fallidos} sin respuesta de Georef` : ''}`)
      await load()
      onChanged?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setAvance(null)
    }
  }

  async function confirmar(ids) {
    try {
      const r = await api.admin.confirmClubLocations(ids)
      showToast(ids ? 'Ubicación confirmada' : `${plural(r.confirmed, 'ubicación confirmada', 'ubicaciones confirmadas')}`)
      await load()
      onChanged?.()
    } catch (e) { setError(e.message) }
  }

  async function corregir(club, zona) {
    try {
      await api.admin.setClubLocation(club.id, zona)
      showToast('Ubicación corregida')
      setEditando(null)
      await load()
      onChanged?.()
    } catch (e) { setError(e.message) }
  }

  if (!data) return error ? <ErrorText>{error}</ErrorText> : <Spinner />

  return (
    <div className="flex flex-col gap-5">
      <ErrorText>{error}</ErrorText>
      {data.unlocated.length > 0 && (
        <section className={`${CARD} p-5 flex flex-wrap items-center gap-4`}>
          <span className="w-10 h-10 rounded-xl bg-surface-alt text-brand flex items-center justify-center shrink-0"><MapPin size={18} aria-hidden="true" /></span>
          <div className="flex-1 min-w-60">
            <h2 className={H2}>{plural(data.unlocated.length, 'club sin provincia ni localidad', 'clubes sin provincia ni localidad')}</h2>
            <p className="m-0 mt-1 font-sans text-[13px] text-secondary">Las buscamos en Georef con las coordenadas de cada club. Quedan para revisar las que no coinciden con la dirección.</p>
          </div>
          <button type="button" className={BTN_PRIMARY} disabled={avance != null} onClick={completarTodo}>
            {avance != null ? <><Loader2 size={15} className="animate-spin" aria-hidden="true" />{avance} de {data.unlocated.length}</> : 'Completar con Georef'}
          </button>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className={H2}>Ubicaciones a revisar <span className="font-sans text-[13px] font-normal text-secondary">· la localidad detectada no figura en la dirección</span></h2>
          {data.review.length > 0 && <button type="button" className={BTN} onClick={() => confirmar(null)}>Confirmar las {data.review.length} como están</button>}
        </div>
        <div className={`${CARD} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[760px]`}>
              <thead>
                <tr>
                  <th scope="col" className={TH} style={{ width: '24%' }}>Club</th>
                  <th scope="col" className={TH} style={{ width: '34%' }}>Dirección cargada</th>
                  <th scope="col" className={TH} style={{ width: '24%' }}>Detectada por el mapa</th>
                  <th scope="col" className={TH} style={{ width: '18%' }}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {data.review.length === 0 && (
                  <tr><td colSpan={4} className={`${TD} text-center text-secondary py-10`}>No hay ubicaciones para revisar.</td></tr>
                )}
                {data.review.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className={`${TD} text-left`}>
                      <Link to={`/club/${c.id}`} className="font-sans text-[14px] font-bold text-white no-underline hover:text-brand">{c.name}</Link>
                    </th>
                    <td className={`${TD} text-secondary`}>{c.location_name || 'Sin dirección'}</td>
                    <td className={TD}>
                      {editando === c.id
                        ? <Corregir club={c} onSaved={(z) => corregir(c, z)} onCancel={() => setEditando(null)} />
                        : <span className="font-bold text-premium">{[c.locality, c.province].filter(Boolean).join(', ')}</span>}
                    </td>
                    <td className={`${TD} text-right`}>
                      {editando !== c.id && (
                        <div className="inline-flex gap-1.5">
                          <button type="button" className={BTN} onClick={() => confirmar([c.id])}>Confirmar</button>
                          <button type="button" className={`${BTN} text-brand!`} onClick={() => setEditando(c.id)}>Corregir</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}
