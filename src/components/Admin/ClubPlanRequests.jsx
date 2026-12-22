import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Mail, MessageCircle, Phone } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { refreshSummary } from '../../hooks/useSummary'
import { haceCuanto, trialText } from '../../utils/admin'
import { CARD, H2, BTN, BTN_DANGER, Chip, FilterChips, Spinner, ErrorText } from './parts/ui'
import ClubGrantForm from './ClubGrantForm'

const STATUS = [{ value: 'pending', label: 'Pendientes' }, { value: 'todas', label: 'Todas' }]
const ESTADO = { done: ['Con plan', 'signup'], dismissed: ['Descartado', 'off'] }
const wa = (n) => `https://wa.me/${String(n).replace(/\D/g, '')}`

// Admin › Clubes › Plan Club: pedidos de los dueños y el abono cargado a mano
export default function ClubPlanRequests({ onChanged }) {
  const { showToast } = useToast()
  const [status, setStatus] = useState('pending')
  const [list, setList] = useState(null)
  const [error, setError] = useState(null)
  const load = useCallback(() => api.admin.clubPlanRequests(status)
    .then((rows) => { setList(rows); setError(null) }).catch((e) => setError(e.message)), [status])
  useEffect(() => { load() }, [load])

  async function after(msg) {
    showToast(msg)
    await load(); onChanged?.(); refreshSummary()
  }

  return (
    <div className="flex flex-col gap-4">
      <FilterChips label="Estado" value={status} onChange={(v) => { setList(null); setStatus(v) }} options={STATUS} />
      <ErrorText>{error}</ErrorText>
      {!list ? <Spinner minHeight="min-h-40" /> : list.length === 0 ? (
        <p className="m-0 py-6 font-sans text-[14px] text-secondary">{status === 'pending' ? 'No hay pedidos del plan Club.' : 'Sin pedidos.'}</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {list.map((r) => <Pedido key={r.id} req={r} onDone={after} />)}
        </div>
      )}
    </div>
  )
}

function Pedido({ req, onDone }) {
  const pending = req.status === 'pending'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const tel = req.phone || req.whatsapp

  async function descartar() {
    setBusy(true); setError(null)
    try { await api.admin.dismissClubPlanRequest(req.id); await onDone('Pedido descartado') } catch (e) { setError(e.message); setBusy(false) }
  }

  return (
    <article className={`${CARD} p-5 flex flex-col gap-4`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={`${H2} text-[17px]!`}>{req.club_name}</h2>
          <p className="m-0 mt-1 font-sans text-[13px] text-secondary">{[req.locality, req.province].filter(Boolean).join(', ') || 'Sin ubicación'} · {req.courts_active} canchas activas</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <Chip>{trialText(req.club_trial_ends_at)}</Chip>
            {req.subscription?.plan === 'club' && <Chip tone="signup">Plan Club hasta el {new Date(req.subscription.ends_at).toLocaleDateString('es-AR')}</Chip>}
            {!pending && ESTADO[req.status] && <Chip tone={ESTADO[req.status][1]}>{ESTADO[req.status][0]}</Chip>}
          </div>
        </div>
        <Link to={`/club/${req.club_id}/panel`} className={`${BTN} px-2.5!`} aria-label={`Abrir el panel de ${req.club_name}`}><ExternalLink size={15} /></Link>
      </div>

      <div className="font-sans text-[14px] text-content flex flex-col gap-1.5">
        <Link to={`/admin/users?u=${req.user_id}`} className="text-content no-underline hover:text-white"><span className="text-white font-semibold">{req.user_name}</span> · @{req.username}</Link>
        <span className="flex flex-wrap gap-2">
          {tel && <a href={wa(tel)} target="_blank" rel="noreferrer" className={BTN}><MessageCircle size={14} aria-hidden="true" />{tel}</a>}
          {req.phone && req.whatsapp && req.phone !== req.whatsapp && <a href={`tel:${req.whatsapp}`} className={BTN}><Phone size={14} aria-hidden="true" />{req.whatsapp}</a>}
          <a href={`mailto:${req.email}`} className={BTN}><Mail size={14} aria-hidden="true" />{req.email}</a>
        </span>
        {req.note && <span className="text-secondary italic">“{req.note}”</span>}
        <span className="text-[13px] text-muted">Pidió el plan {haceCuanto(req.created_at)}</span>
      </div>

      {pending && (
        <div className="border-t border-border pt-4 flex flex-col gap-3">
          <p className="m-0 font-sans text-[14px] font-semibold text-white">Cargar el abono</p>
          <ClubGrantForm userId={req.user_id} suggested={req.suggested_amount} courts={req.courts_active} onDone={onDone}
            extra={<button type="button" className={BTN_DANGER} disabled={busy} onClick={descartar}>Descartar</button>} />
          <ErrorText>{error}</ErrorText>
        </div>
      )}
    </article>
  )
}
