import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X, Phone, ImageOff, ExternalLink } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { refreshSummary } from '../../hooks/useSummary'
import { haceCuanto } from '../../utils/admin'
import PlayerAvatar from '../shared/PlayerAvatar'
import { CARD, H2, BTN, BTN_PRIMARY, BTN_DANGER, INPUT, Chip, FilterChips, Spinner, ErrorText } from './parts/ui'

const STATUS = [
  { value: 'pending', label: 'Pendientes' },
  { value: 'approved', label: 'Aprobados' },
  { value: 'rejected', label: 'Rechazados' },
]
const RELATIONSHIP = { dueno: 'Dice ser el dueño', encargado: 'Dice ser encargado', otro: 'Otra relación' }

export default function ClubClaims({ onChanged }) {
  const { showToast } = useToast()
  const [status, setStatus] = useState('pending')
  const [list, setList] = useState(null)
  const [error, setError] = useState(null)

  const load = useCallback(() => api.clubs.claims.list(status)
    .then((rows) => { setList(rows); setError(null) }).catch((e) => setError(e.message)), [status])
  useEffect(() => { load() }, [load])

  async function respond(claim, action, reason) {
    await api.clubs.claims.respond(claim.id, action, reason)
    showToast(action === 'approve' ? 'Club asignado a quien lo reclamó' : 'Reclamo rechazado', action === 'approve' ? 'success' : 'info')
    await load()
    onChanged?.()
    refreshSummary()
  }

  return (
    <div className="flex flex-col gap-4">
      <FilterChips label="Estado" value={status} onChange={(v) => { setList(null); setStatus(v) }} options={STATUS} />
      <ErrorText>{error}</ErrorText>
      {!list ? <Spinner minHeight="min-h-40" /> : list.length === 0 ? (
        <p className="m-0 py-6 font-sans text-[14px] text-secondary">{status === 'pending' ? 'No hay reclamos pendientes.' : 'Sin reclamos.'}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((c) => <Reclamo key={c.id} claim={c} onRespond={respond} />)}
        </div>
      )}
    </div>
  )
}

function Foto({ url, label }) {
  if (!url) return (
    <div className="aspect-square rounded-xl bg-surface-alt border border-border grid place-items-center" role="img" aria-label={`${label}: sin foto`}>
      <ImageOff size={18} className="text-muted" aria-hidden="true" />
    </div>
  )
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block no-underline group">
      <img src={url} alt={label} loading="lazy" className="aspect-square w-full rounded-xl object-cover border border-border group-hover:opacity-80 transition-opacity" />
      <span className="block font-sans text-[12px] text-secondary mt-1">{label}</span>
    </a>
  )
}

function Reclamo({ claim, onRespond }) {
  const pending = claim.status === 'pending'
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  async function act(action) {
    setBusy(action); setError(null)
    try { await onRespond(claim, action, action === 'reject' ? reason.trim() : undefined) }
    catch (e) { setError(e.message) }
    finally { setBusy(null) }
  }

  return (
    <article className={`${CARD} p-5 flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`${H2} text-[17px]!`}>{claim.club_name}</h2>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Chip>{RELATIONSHIP[claim.relationship] ?? claim.relationship}</Chip>
            {!pending && <Chip tone={claim.status === 'approved' ? 'signup' : 'danger'}>{claim.status === 'approved' ? 'Aprobado' : 'Rechazado'}</Chip>}
          </div>
        </div>
        <Link to={`/club/${claim.club_id}`} className={`${BTN} px-2.5!`} aria-label={`Ver ${claim.club_name}`}><ExternalLink size={15} /></Link>
      </div>
      <div className="font-sans text-[14px] text-content flex flex-col gap-1.5">
        <Link to={`/admin/users?u=${claim.requester_id}`} className="inline-flex items-center gap-2 text-content no-underline hover:text-white">
          <PlayerAvatar name={claim.requester_name} src={claim.requester_avatar_url} size={24} />
          <span><span className="text-white font-semibold">{claim.full_name}</span> · @{claim.requester_username}</span>
        </Link>
        <span className="flex items-center gap-2"><Phone size={14} className="text-muted" aria-hidden="true" />{claim.phone}</span>
        {claim.note && <span className="text-secondary italic">“{claim.note}”</span>}
        <span className="text-[13px] text-muted">{haceCuanto(claim.created_at)}</span>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <Foto url={claim.photo_front_url} label="Frente" />
        <Foto url={claim.photo_proof_url} label="Vínculo" />
        <Foto url={claim.photo_social_url} label="Red social" />
      </div>
      {claim.status === 'rejected' && claim.rejection_reason && (
        <p className="m-0 font-sans text-[13px] text-danger">Motivo: {claim.rejection_reason}</p>
      )}
      {pending && (
        <div className="border-t border-border pt-4 flex flex-col gap-3">
          {rejecting && (
            <>
              <label htmlFor={`adm-claim-${claim.id}`} className="font-sans text-[14px] font-semibold text-white">Motivo del rechazo <span className="text-muted font-normal">(le llega a quien reclamó)</span></label>
              <textarea id={`adm-claim-${claim.id}`} autoFocus rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={`${INPUT} py-2.5 resize-y`}
                placeholder="Las fotos no muestran el club, no se pudo verificar el vínculo…" />
            </>
          )}
          <ErrorText>{error}</ErrorText>
          <div className="flex flex-wrap gap-2.5 justify-end">
            {rejecting ? (
              <>
                <button type="button" className={BTN} disabled={!!busy} onClick={() => { setRejecting(false); setReason('') }}>Volver</button>
                <button type="button" className={BTN_DANGER} disabled={!!busy || !reason.trim()} onClick={() => act('reject')}><X size={15} aria-hidden="true" />{busy ? 'Rechazando…' : 'Rechazar reclamo'}</button>
              </>
            ) : (
              <>
                <button type="button" className={BTN_DANGER} disabled={!!busy} onClick={() => setRejecting(true)}><X size={15} aria-hidden="true" />Rechazar</button>
                <button type="button" className={BTN_PRIMARY} disabled={!!busy} onClick={() => act('approve')}><Check size={15} aria-hidden="true" />{busy ? 'Aprobando…' : 'Darle el club'}</button>
              </>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
