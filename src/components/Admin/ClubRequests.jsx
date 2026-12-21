import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X, MapPin, TriangleAlert, ExternalLink } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { refreshSummary } from '../../hooks/useSummary'
import { scheduleLines, clubChanges } from '../Club/clubForm'
import { haceCuanto, plural } from '../../utils/admin'
import PlayerAvatar from '../shared/PlayerAvatar'
import { ZonaSelects } from '../shared/ZonaFiltro'
import { ubicacionDesdeMapa } from '../../utils/georef'
import { CARD, H2, BTN, BTN_PRIMARY, BTN_DANGER, INPUT, TABLE, TH, TD, Chip, FilterChips, Spinner, ErrorText } from './parts/ui'

const MapPreview = lazy(() => import('../shared/MapPreview'))
const MapPicker = lazy(() => import('../shared/MapPicker'))

const STATUS = [
  { value: 'pending', label: 'Pendientes' },
  { value: 'approved', label: 'Aprobadas' },
  { value: 'rejected', label: 'Rechazadas' },
]

export default function ClubRequests({ onChanged }) {
  const { showToast } = useToast()
  const [status, setStatus] = useState('pending')
  const [list, setList] = useState(null)
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => api.clubs.requests.list(status)
    .then((rows) => { setList(rows); setError(null); setSelected((s) => (rows.some((r) => r.id === s) ? s : rows[0]?.id ?? null)) })
    .catch((e) => setError(e.message)), [status])
  useEffect(() => { load() }, [load])

  async function respond(req, action, extra) {
    await api.clubs.requests.respond(req.id, action, extra)
    const okMsg = req.club_id ? 'Cambios aplicados al club' : 'Club creado desde la solicitud'
    showToast(action === 'approve' ? okMsg : 'Solicitud rechazada', action === 'approve' ? 'success' : 'info')
    await load()
    onChanged?.()
    refreshSummary()
  }

  const current = list?.find((r) => r.id === selected)
  return (
    <div className="flex flex-col lg:flex-row gap-5 items-start">
      <div className="w-full lg:w-80 lg:shrink-0 flex flex-col gap-2.5">
        <FilterChips label="Estado" value={status} onChange={(v) => { setList(null); setStatus(v) }} options={STATUS} />
        <ErrorText>{error}</ErrorText>
        {!list ? <Spinner minHeight="min-h-40" /> : list.length === 0 ? (
          <p className="m-0 py-6 font-sans text-[14px] text-secondary">{status === 'pending' ? 'No hay solicitudes pendientes.' : 'Sin solicitudes.'}</p>
        ) : list.map((r) => {
          const on = r.id === selected
          return (
            <button key={r.id} type="button" aria-pressed={on} onClick={() => setSelected(r.id)}
              className={`${CARD} text-left p-4 cursor-pointer transition-colors ${on ? 'border-brand! bg-brand/5' : 'hover:border-border-strong'}`}>
              <span className="flex items-center justify-between gap-2">
                <span className="font-sans text-[15px] font-bold text-white truncate">{r.name}</span>
                <Chip tone={r.club_id ? 'signup' : 'off'}>{r.club_id ? 'Edición' : 'Alta nueva'}</Chip>
              </span>
              {(r.proposed_data?.locality || r.owner_claim) && (
                <span className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  {r.proposed_data?.locality && <span className="font-sans text-[13px] text-content">{r.proposed_data.locality}, {r.proposed_data.province}</span>}
                  {r.owner_claim && <Chip tone="signup">Con reclamo</Chip>}
                </span>
              )}
              <span className="block font-sans text-[13px] text-secondary mt-1.5">Pedido por @{r.requester_username} · {haceCuanto(r.created_at)}</span>
              {r.similar_club && (
                <span className="flex items-center gap-1.5 font-sans text-[13px] text-premium mt-1.5"><TriangleAlert size={14} aria-hidden="true" />{similarText(r.similar_club, true)}</span>
              )}
            </button>
          )
        })}
      </div>
      {current && <Detalle key={current.id} req={current} onRespond={respond} />}
    </div>
  )
}

const SIMILAR_METERS = 300

function similarText(c, short = false) {
  const cerca = c.distance_m != null && c.distance_m <= SIMILAR_METERS
  if (short) return cerca ? `Hay un club a ${c.distance_m} m` : 'Hay un club con nombre parecido'
  return cerca ? `A ${c.distance_m} m está` : 'Ya existe'
}

const RELACION = { dueno: 'Dueño', encargado: 'Encargado' }

function Detalle({ req, onRespond }) {
  const d = req.proposed_data ?? {}
  const isEdit = !!req.club_id
  const pending = req.status === 'pending'
  const before = req.previous_data ?? req.current_data ?? {}
  const changes = isEdit ? clubChanges(before, { ...d, name: req.name }) : []
  const [override, setOverride] = useState(null)
  const [zona, setZona] = useState(d.province_id ? { province_id: d.province_id, province: d.province, department: d.department ?? null, locality: d.locality } : null)
  const [picking, setPicking] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  const lat = override?.lat ?? d.lat
  const lon = override?.lon ?? d.lon
  const hasPin = lat != null && lon != null
  const oldLat = req.current_data?.lat
  const moved = isEdit && hasPin && oldLat != null && (Math.abs(oldLat - lat) > 1e-6 || Math.abs((req.current_data?.lon ?? 0) - lon) > 1e-6)

  async function act(action, assignOwner = false) {
    setBusy(assignOwner ? 'owner' : action); setError(null)
    const place = zona?.province_id && zona.locality ? { province_id: zona.province_id, province: zona.province, department: zona.department ?? null, locality: zona.locality } : {}
    try {
      await onRespond(req, action, action === 'approve'
        ? { ...(override ?? {}), ...place, ...(assignOwner ? { assign_owner: true } : {}) }
        : { rejection_reason: reason.trim() || undefined })
    } catch (e) { setError(e.message) }
    finally { setBusy(null) }
  }

  function onMapPicked(la, lo, name) {
    setOverride({ lat: la, lon: lo, location_name: name || d.location_name })
    setPicking(false)
    ubicacionDesdeMapa(la, lo).then((u) => { if (u?.province_id) setZona(u) }).catch(() => {})
  }

  const claim = req.owner_claim

  const fields = isEdit ? [] : [
    ['Ubicación', d.location_name], ['Teléfono', d.contact_phone], ['WhatsApp', d.contact_whatsapp],
    ['Canchas', d.courts], ['Horarios', scheduleLines(d.schedule).join(' · ')],
    ['Redes', (d.social_links ?? []).filter((s) => s.url).map((s) => `${s.platform}: ${s.url}`).join(' · ')],
  ].filter(([, v]) => v != null && v !== '')

  return (
    <section className={`${CARD} flex-1 min-w-0 w-full p-5 sm:p-6 flex flex-col gap-5`} aria-labelledby="adm-req">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="adm-req" className={`${H2} text-[19px]!`}>{req.name}</h2>
          <p className="m-0 mt-1.5 font-sans text-[14px] text-secondary flex flex-wrap items-center gap-1.5">
            {isEdit ? 'Edición' : 'Alta'} pedida por
            <Link to={`/admin/users?u=${req.requester_id}`} className="inline-flex items-center gap-1.5 text-brand no-underline hover:underline">
              <PlayerAvatar name={req.requester_name} src={req.requester_avatar_url} size={20} />@{req.requester_username}
            </Link>
            · {haceCuanto(req.created_at)}
          </p>
        </div>
        {(req.club_id || req.created_club_id) && (
          <Link to={`/club/${req.club_id ?? req.created_club_id}`} className={BTN}><ExternalLink size={15} aria-hidden="true" />Ver club</Link>
        )}
      </div>

      {req.similar_club && (
        <p className="m-0 flex items-center gap-2 font-sans text-[14px] text-premium">
          <TriangleAlert size={16} aria-hidden="true" />{similarText(req.similar_club)} <Link to={`/club/${req.similar_club.id}`} className="text-premium underline">{req.similar_club.name}</Link>. Revisá que no sea el mismo club.
        </p>
      )}

      {isEdit ? (
        changes.length === 0 ? <p className="m-0 font-sans text-[14px] text-secondary">No hay cambios respecto del club actual.</p> : (
          <div className="overflow-x-auto border border-border rounded-xl">
            <table className={`${TABLE} min-w-[480px]`}>
              <thead><tr><th scope="col" className={TH} style={{ width: '20%' }}>Dato</th><th scope="col" className={TH} style={{ width: '40%' }}>Hoy</th><th scope="col" className={TH} style={{ width: '40%' }}>Propuesto</th></tr></thead>
              <tbody>
                {changes.map((c) => (
                  <tr key={c.label}>
                    <th scope="row" className={`${TD} text-left font-semibold text-white`}>{c.label}</th>
                    <td className={`${TD} text-secondary line-through`}>{c.before || '—'}</td>
                    <td className={`${TD} text-green font-semibold`}>{c.after || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 font-sans text-[14px]">
          {fields.map(([k, v]) => <div key={k} className="contents"><dt className="text-secondary">{k}</dt><dd className="m-0 text-white break-words">{v}</dd></div>)}
          {req.status === 'rejected' && req.rejection_reason && <div className="contents"><dt className="text-secondary">Motivo</dt><dd className="m-0 text-danger">{req.rejection_reason}</dd></div>}
        </dl>
      )}

      {pending && (
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 min-w-0 rounded-xl overflow-hidden border border-border">
            {hasPin ? <Suspense fallback={<div className="h-[200px]" />}><MapPreview lat={lat} lon={lon} height={200} /></Suspense>
              : <div className="h-[200px] grid place-items-center bg-surface-alt font-sans text-[14px] text-danger px-4 text-center">Sin ubicación. Marcala antes de aprobar.</div>}
          </div>
          <div className="sm:w-56 flex flex-col gap-2.5 justify-center font-sans text-[14px] text-content">
            {override && <span className="text-brand font-semibold">Ubicación corregida por vos</span>}
            {moved && !override && <span>La ubicación cambia respecto de la actual.</span>}
            {d.location_name && <span className="flex items-start gap-1.5"><MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />{override?.location_name ?? d.location_name}</span>}
            <button type="button" className={`${BTN} self-start`} onClick={() => setPicking(true)}><MapPin size={15} aria-hidden="true" />{hasPin ? 'Corregir en el mapa' : 'Marcar en el mapa'}</button>
          </div>
        </div>
      )}
      {picking && (
        <Suspense fallback={null}>
          <MapPicker initialLat={lat} initialLon={lon} onClose={() => setPicking(false)}
            onConfirm={onMapPicked} />
        </Suspense>
      )}

      {pending && !isEdit && (
        <div className="grid gap-3 sm:grid-cols-2">
          <ZonaSelects labels zona={zona} onChange={(z) => setZona(z ? { ...z, department: z.province_id === zona?.province_id ? zona?.department ?? null : null } : null)} />
        </div>
      )}

      {claim && (
        <div className="flex flex-col gap-3">
          <p className="m-0 font-sans text-[14px] text-content">
            <b className="text-white">Reclamo de dueño:</b> {RELACION[claim.relationship] ?? claim.relationship} · {claim.phone}{claim.note ? ` · ${claim.note}` : ''}
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {[['photo_front_url', 'Frente del club'], ['photo_proof_url', 'Vínculo'], ['photo_social_url', 'Red del club']].map(([k, l]) => (
              <a key={k} href={claim[k]} target="_blank" rel="noopener noreferrer" className="flex flex-col gap-1.5 no-underline">
                <img src={claim[k]?.replace('/upload/', '/upload/f_auto,q_auto,w_320,c_fill,h_200/')} alt={l} width={320} height={200} loading="lazy" className="w-full aspect-[16/10] object-cover rounded-lg border border-border-strong" />
                <span className="font-sans text-[12px] text-secondary">{l}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {pending && (
        <div className="border-t border-border pt-5 flex flex-col gap-3">
          <label htmlFor="adm-reason" className="font-sans text-[14px] font-semibold text-white">Motivo si la rechazás <span className="text-muted font-normal">(opcional, le llega a quien la pidió)</span></label>
          <textarea id="adm-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} className={`${INPUT} py-2.5 resize-y`} />
          <ErrorText>{error}</ErrorText>
          <div className="flex flex-wrap gap-2.5 justify-end">
            <button type="button" className={BTN_DANGER} disabled={!!busy} onClick={() => act('reject')}><X size={15} aria-hidden="true" />{busy === 'reject' ? 'Rechazando…' : 'Rechazar'}</button>
            {claim ? (
              <>
                <button type="button" className={BTN} disabled={!!busy || !hasPin || !zona?.locality} onClick={() => act('approve')}>
                  {busy === 'approve' ? 'Aprobando…' : 'Aprobar sin dueño'}
                </button>
                <button type="button" className={BTN_PRIMARY} disabled={!!busy || !hasPin || !zona?.locality} onClick={() => act('approve', true)}>
                  <Check size={15} aria-hidden="true" />{busy === 'owner' ? 'Aprobando…' : 'Aprobar y asignar dueño'}
                </button>
              </>
            ) : (
              <button type="button" className={BTN_PRIMARY} disabled={!!busy || (!isEdit && (!hasPin || !zona?.locality))} onClick={() => act('approve')}>
                <Check size={15} aria-hidden="true" />{busy === 'approve' ? 'Aprobando…' : isEdit ? `Aprobar ${plural(changes.length, 'cambio', 'cambios')}` : 'Aprobar el alta'}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
