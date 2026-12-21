import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, Search, Navigation } from 'lucide-react'
import { api } from '../../utils/api'
import { useGeolocation } from '../../hooks/useGeolocation'
import { useZona } from '../../hooks/useZona'
import { placeLabel, placeParams } from '../../utils/ubicacion'
import { whatsappLink } from '../Club/clubForm'
import courtBg from '../../assets/padelcourt.webp'
import ClubLogo from '../shared/ClubLogo'
import ZonaFiltro from '../shared/ZonaFiltro'
import { Spinner, SECTION_TITLE, FIELD } from './parts'
import AdRail from '../shared/AdRail'
import AdInline from '../shared/AdInline'

const cld = (src, w) => (src?.includes('/upload/') ? src.replace('/upload/', `/upload/f_auto,q_auto,w_${w},c_limit/`) : src)

function courtsText(c) {
  const n = c.active_courts || c.courts
  return n ? `${n} ${n === 1 ? 'cancha' : 'canchas'}` : null
}

const solicitarHref = (nombre) => `/clubes/solicitar${nombre ? `?nombre=${encodeURIComponent(nombre)}` : ''}`

function ClubCard({ c }) {
  const navigate = useNavigate()
  const wa = !c.bookable && whatsappLink(c.contact_whatsapp)
  const img = cld(c.header_url, 640) || courtBg
  return (
    <div className="flex flex-col rounded-2xl border border-border-mid bg-surface overflow-hidden">
      <Link to={`/club/${c.id}`} className="relative block h-28 bg-surface-alt overflow-hidden">
        <img src={img} alt="" width={640} height={224} loading="lazy" className={`w-full h-full object-cover ${c.header_url ? 'opacity-85' : 'opacity-40'}`} />
        {!c.header_url && (
          <span className="absolute inset-0 flex items-center justify-center"><ClubLogo name={c.name} src={c.photo_url} size={56} /></span>
        )}
        {c.distance_km != null && (
          <span className="absolute top-2.5 right-2.5 font-sans text-[11px] font-bold text-white bg-black/60 rounded-full px-2.5 py-0.5">
            a {Number(c.distance_km).toLocaleString('es-AR', { maximumFractionDigits: 1 })} km
          </span>
        )}
      </Link>
      <div className="flex flex-col flex-1 gap-2.5 p-3.5">
        <div className="min-w-0">
          <Link to={`/club/${c.id}`} className="block font-sans font-bold text-[15px] text-white truncate no-underline hover:text-brand">{c.name}</Link>
          <span className="block font-sans text-[12px] text-secondary truncate mt-0.5">{[c.locality || c.location_name, courtsText(c)].filter(Boolean).join(' · ')}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className={`font-sans text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${c.bookable ? 'text-cyan border-cyan/40' : 'text-secondary border-border-strong'}`}>
            {c.bookable ? 'Reservas online' : 'Sin reservas online'}
          </span>
          {c.open_friendlies > 0 && (
            <span className="font-sans text-[10.5px] font-bold px-2 py-0.5 rounded-full border text-brand border-brand/40">
              {c.open_friendlies} {c.open_friendlies === 1 ? 'partido abierto' : 'partidos abiertos'}
            </span>
          )}
        </div>
        <div className="flex gap-2 mt-auto pt-1">
          {c.bookable && (
            <button type="button" onClick={() => navigate(`/club/${c.id}?tab=reservar`)}
              className="flex-1 h-10 rounded-lg border-0 bg-brand text-black font-sans text-[12px] font-extrabold cursor-pointer">Reservar</button>
          )}
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer"
              className="flex-1 h-10 rounded-lg border border-border-strong bg-surface-alt text-white font-sans text-[12px] font-extrabold inline-flex items-center justify-center no-underline">Contactar</a>
          )}
          <Link to={`/club/${c.id}`} className="flex-1 h-10 rounded-lg border border-border-strong text-content font-sans text-[12px] font-bold inline-flex items-center justify-center no-underline hover:text-white">Ver club</Link>
        </div>
      </div>
    </div>
  )
}

function SinResultados({ q, zona, onTodoPais }) {
  return (
    <div className="flex flex-col items-center text-center gap-2.5 px-5 py-7 rounded-2xl border border-border-mid bg-surface">
      <span className="w-12 h-12 rounded-xl bg-surface-alt text-brand flex items-center justify-center"><MapPin size={22} aria-hidden="true" /></span>
      <p className="m-0 font-sans text-[16px] font-extrabold text-white">No encontramos “{q}”</p>
      <p className="m-0 max-w-md font-sans text-[13px] text-secondary leading-relaxed">
        {zona ? `Buscamos en ${placeLabel(zona)}. Probá en todo el país o pedí que lo sumemos.` : 'Pedí que lo sumemos: lo revisamos y te avisamos.'}
      </p>
      <Link to={solicitarHref(q)} className="mt-1 w-full max-w-xs h-11 rounded-xl bg-brand text-black font-sans text-[14px] font-extrabold inline-flex items-center justify-center no-underline">Solicitar “{q}”</Link>
      {zona && <button type="button" onClick={onTodoPais} className="min-h-11 bg-transparent border-0 font-sans text-[13px] font-bold text-brand cursor-pointer hover:underline">Buscar en todo el país</button>}
    </div>
  )
}

export function SolicitarClubLink({ className = '' }) {
  return (
    <Link to={solicitarHref()} className={`h-10 px-3.5 rounded-lg border border-border-strong bg-surface-alt text-white font-sans text-[13px] font-extrabold inline-flex items-center gap-1.5 no-underline hover:border-soft ${className}`}>
      <span aria-hidden="true" className="text-brand text-[16px] leading-none">+</span>Solicitar club
    </Link>
  )
}

export default function Clubes() {
  const [geo, locate] = useGeolocation()
  const { zona, setZona, perfilZona } = useZona()
  const [nearChoice, setNearChoice] = useState(null)
  const [q, setQ] = useState('')
  const [debounced, setDebounced] = useState('')
  const [result, setResult] = useState({ key: null, rows: null })

  useEffect(() => {
    const id = setTimeout(() => setDebounced(q.trim()), 300)
    return () => clearTimeout(id)
  }, [q])

  const near = nearChoice ?? !zona
  const useNear = near && !debounced && geo.status === 'done'
  const place = near ? null : zona
  const key = JSON.stringify(useNear ? { near: [geo.coords.lat, geo.coords.lon] } : { q: debounced, ...placeParams(place) })

  useEffect(() => {
    let cancelled = false
    const k = JSON.parse(key)
    const req = k.near ? api.clubs.nearbyStats(...k.near) : api.clubs.browse(k.q, k)
    req.then((rows) => { if (!cancelled) setResult({ key, rows }) })
      .catch(() => { if (!cancelled) setResult({ key, rows: [] }) })
    return () => { cancelled = true }
  }, [key])

  function toggleNear() {
    const next = !near
    setNearChoice(next)
    if (next && geo.status !== 'done') locate()
  }

  function elegirZona(z) {
    setZona(z)
    setNearChoice(false)
  }

  const rows = result.key === key ? result.rows : null
  const waitingGeo = near && !debounced && geo.status === 'loading'
  const titulo = useNear ? 'CLUBES A MENOS DE 20 KM' : place ? `CLUBES EN ${placeLabel(place).toUpperCase()}` : debounced ? 'RESULTADOS' : 'CLUBES'

  return (
    <AdRail>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <ZonaFiltro zona={zona} onChange={elegirZona} perfilZona={perfilZona} off={near} inline pill="h-11 sm:h-10 rounded-lg" />
            <button type="button" aria-pressed={near} onClick={toggleNear}
              className={`h-11 sm:h-10 px-3.5 rounded-lg font-sans text-[12.5px] font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${near ? 'border border-brand/50 bg-brand/10 text-brand' : 'border border-border-mid bg-surface text-content hover:text-white'}`}>
              <Navigation size={14} aria-hidden="true" />Cerca
            </button>
            <label className="relative w-full sm:w-auto sm:flex-1 sm:min-w-52 sm:max-w-80">
              <span className="sr-only">Buscar club</span>
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar club"
                className={`${FIELD} w-full h-11 sm:h-10 pl-9 pr-3 text-white placeholder:text-muted`} />
            </label>
          </div>
          {near && !debounced && geo.status === 'idle' && (
            <button type="button" onClick={locate} className="self-start bg-transparent border-0 p-0 font-sans text-[12.5px] font-bold text-brand cursor-pointer hover:underline">Usar mi ubicación</button>
          )}
          {near && !debounced && geo.status === 'denied' && <span className="font-sans text-[12px] text-secondary">Sin permiso de ubicación: mostramos todos.</span>}
          {!near && zona && perfilZona && zona.province_id === perfilZona.province_id && zona.locality === perfilZona.locality && (
            <p className="m-0 font-sans text-[12px] text-secondary">Mostramos tu zona según tu perfil. <button type="button" onClick={() => elegirZona(null)} className="bg-transparent border-0 p-0 font-sans text-[12px] font-bold text-brand cursor-pointer hover:underline">Ver todo el país</button></p>
          )}
        </div>
        <section aria-labelledby="pd-clubes">
          <h2 id="pd-clubes" className={`${SECTION_TITLE} mb-3`}>{titulo}{rows?.length ? ` · ${rows.length}` : ''}</h2>
          {(rows === null || waitingGeo) && <Spinner />}
          {rows?.length === 0 && !waitingGeo && (debounced
            ? <SinResultados q={debounced} zona={place} onTodoPais={() => elegirZona(null)} />
            : <p className="m-0 font-sans text-[13px] text-secondary">{useNear ? 'No hay clubes en un radio de 20 km.' : 'Todavía no hay clubes en esta zona.'}</p>)}
          {rows?.length > 0 && !waitingGeo && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{rows.map((c) => <ClubCard key={c.id} c={c} />)}</div>
          )}
        </section>
        {rows !== null && !waitingGeo && !(rows.length === 0 && debounced) && (
          <div className="flex flex-wrap items-center gap-3.5 px-5 py-4 rounded-2xl border border-dashed border-border-strong">
            <div className="flex-1 min-w-60">
              <p className="m-0 font-sans text-[14px] font-bold text-white">¿No encontrás tu club?</p>
              <p className="m-0 mt-0.5 font-sans text-[12.5px] text-secondary">Mandanos los datos y lo sumamos. Si sos el dueño, podés reclamarlo en el mismo paso.</p>
            </div>
            <Link to={solicitarHref(debounced)} className="h-11 px-4 rounded-xl bg-brand text-black font-sans text-[13px] font-extrabold inline-flex items-center no-underline">Solicitar club</Link>
          </div>
        )}
        {rows !== null && !waitingGeo && <AdInline className="mt-4" />}
      </div>
    </AdRail>
  )
}
