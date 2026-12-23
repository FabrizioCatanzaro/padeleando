import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Mail, MessageCircle, Phone, Search } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { refreshSummary } from '../../hooks/useSummary'
import { haceCuanto, trialText } from '../../utils/admin'
import { CARD, H2, BTN, BTN_DANGER, BTN_PRIMARY, INPUT, Chip, FilterChips, Spinner, ErrorText } from './parts/ui'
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
          <p className="m-0 mt-1 font-sans text-[13px] text-secondary">{[req.locality, req.province].filter(Boolean).join(', ') || 'Sin ubicación'}{req.club_id ? ` · ${req.courts_active} canchas activas` : ' · todavía no tiene club en Padeleando'}</p>
          <div className="flex flex-wrap gap-2 mt-2">
            <Chip>{trialText(req.club_trial_ends_at)}</Chip>
            {req.subscription?.plan === 'club' && <Chip tone="signup">Plan Club hasta el {new Date(req.subscription.ends_at).toLocaleDateString('es-AR')}</Chip>}
            {!pending && ESTADO[req.status] && <Chip tone={ESTADO[req.status][1]}>{ESTADO[req.status][0]}</Chip>}
          </div>
        </div>
        {req.club_id && <Link to={`/club/${req.club_id}/panel`} className={`${BTN} px-2.5!`} aria-label={`Abrir el panel de ${req.club_name}`}><ExternalLink size={15} /></Link>}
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

      {pending && !req.club_id && (
        <div className="border-t border-border pt-4 flex flex-col gap-3">
          <p className="m-0 font-sans text-[14px] font-semibold text-white">Asignarle un club</p>
          <AsignarClub req={req} onDone={onDone} />
          <div className="flex justify-end">
            <button type="button" className={BTN_DANGER} disabled={busy} onClick={descartar}>Descartar</button>
          </div>
          <ErrorText>{error}</ErrorText>
        </div>
      )}

      {pending && req.club_id && (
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

// Busca un club sin dueño por nombre y se lo asigna a quien pidió el plan
function AsignarClub({ req, onDone }) {
  const [q, setQ] = useState(req.club_name ?? '')
  const [list, setList] = useState(null)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)

  const corto = q.trim().length < 2
  useEffect(() => {
    if (corto) return undefined
    let alive = true
    const t = setTimeout(() => {
      api.admin.clubs({ q: q.trim(), filter: 'sin_dueno' })
        .then((r) => { if (alive) setList(r.clubs.slice(0, 5)) }).catch((e) => { if (alive) setError(e.message) })
    }, 300)
    return () => { alive = false; clearTimeout(t) }
  }, [q, corto])

  async function asignar(club) {
    setBusy(club.id); setError(null)
    try { await api.admin.assignClubPlanRequest(req.id, club.id); await onDone(`${club.name} quedó a nombre de @${req.username}`) }
    catch (e) { setError(e.message); setBusy(null) }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <label className="relative block">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input className={`${INPUT} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar un club sin dueño" aria-label="Buscar un club sin dueño" />
      </label>
      {!corto && list && (list.length === 0 ? (
        <p className="m-0 font-sans text-[13px] text-secondary">No hay clubes sin dueño con ese nombre.</p>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
          {list.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-[10px] border border-border px-3 py-2">
              <span className="min-w-0 font-sans text-[14px]">
                <span className="block text-white font-semibold truncate">{c.name}</span>
                <span className="block text-[12px] text-muted truncate">{[c.locality, c.province].filter(Boolean).join(', ') || c.location_name || 'Sin ubicación'}</span>
              </span>
              <button type="button" className={BTN_PRIMARY} disabled={!!busy} onClick={() => asignar(c)}>{busy === c.id ? 'Asignando…' : 'Asignar'}</button>
            </li>
          ))}
        </ul>
      ))}
      <p className="m-0 font-sans text-[13px] text-muted">Si el club no está, crealo en <Link to="/admin/clubs" className="text-brand">Clubes</Link> y después asignalo acá. Al asignarlo empieza su prueba de 30 días.</p>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
