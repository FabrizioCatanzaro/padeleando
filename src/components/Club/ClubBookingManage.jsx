import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { MessageCircle, Phone } from 'lucide-react'
import { api } from '../../utils/api'
import { whatsappLink } from './clubForm'
import { formatMoney } from '../../utils/money'
import { fmtDate, fmtDateTime, groupBookings } from '../../utils/bookings'
import { useToast } from '../../context/useToast'
import { useAuth } from '../../context/useAuth'
import Btn from '../shared/Btn'
import TurnosFijos from './TurnosFijos/TurnosFijos'

const FILTERS = [
  { id: 'pending',   label: 'PENDIENTES' },
  { id: 'confirmed', label: 'CONFIRMADAS' },
  { id: 'rejected',  label: 'RECHAZADAS' },
  { id: 'fixed',     label: 'TURNOS FIJOS' },
]

// Gestión del dueño: aprobar, rechazar y liberar; cada decisión se aplica al estado local
export default function ClubBookingManage({ club, onPendingCountChange }) {
  const { showToast } = useToast()
  const { user } = useAuth()
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [filter, setFilter]   = useState('pending')

  // loading arranca en true: no hace falta reiniciarlo
  useEffect(() => {
    let cancelled = false
    api.clubs.bookings.manage(club.id)
      .then((data) => { if (!cancelled) { setRows(data); setError(null) } })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [club.id])

  const byStatus = useMemo(() => {
    const groups = groupBookings(rows)
    const byKey = (g) => `${g.date} ${g.startTime}`
    return {
      pending:   groups.filter((g) => g.status === 'pending' || g.status === 'awaiting_payment').sort((a, b) => byKey(a).localeCompare(byKey(b))),
      confirmed: groups.filter((g) => g.status === 'confirmed').sort((a, b) => byKey(a).localeCompare(byKey(b))),
      rejected:  groups.filter((g) => g.status === 'rejected').sort((a, b) => (b.decided_at ?? '').localeCompare(a.decided_at ?? '')),
    }
  }, [rows])

  // Avisa a ClubProfileView el conteo de pendientes para actualizar el badge
  const pendingCount = byStatus.pending.length
  useEffect(() => {
    onPendingCountChange?.(pendingCount)
  }, [pendingCount, onPendingCountChange])

  async function markBalance(groupId) {
    const res = await api.clubs.bookings.markBalancePaid(club.id, groupId)
    setRows((rs) => rs.map((r) => (r.group_id === groupId ? { ...r, balance_paid_at: res.balance_paid_at, balance_paid_by_name: res.balance_paid_by_name } : r)))
    showToast('Saldo marcado como cobrado')
  }

  async function decide(groupId, status, decisionReason) {
    const result = await api.clubs.bookings.decide(club.id, groupId, { status, decision_reason: decisionReason })
    const bumped = new Set(result?.bumped_group_ids ?? [])
    const decidedAt = new Date().toISOString()
    const bumpedReason = 'El club confirmó otra reserva para este mismo horario.'
    setRows((rs) => rs.map((r) => (
      r.group_id === groupId
        ? { ...r, status, decision_reason: decisionReason ?? null, decided_at: decidedAt, decided_by_name: user?.name ?? null,
            refund_status: result?.refund_status ?? r.refund_status, refund_amount: result?.refund_amount ?? r.refund_amount }
        : bumped.has(r.group_id)
          ? { ...r, status: 'rejected', decision_reason: bumpedReason, decided_at: decidedAt, decided_by_name: user?.name ?? null }
          : r
    )))
    if (result?.refund_status === 'refund_failed') {
      showToast('El turno se liberó, pero Mercado Pago no hizo el reintegro. Devolvelo desde tu cuenta.', 'error', 7000)
      return
    }
    showToast(
      result?.refund_status === 'refunded' ? `Turno liberado. Se devolvieron ${formatMoney(result.refund_amount)}.` :
      status === 'confirmed' && bumped.size > 0
        ? `Turno confirmado. Se rechazaron ${bumped.size} solicitud${bumped.size === 1 ? '' : 'es'} pendiente${bumped.size === 1 ? '' : 's'} que se superponían, y se les avisó.`
        : status === 'confirmed' ? 'Turno confirmado' : 'Turno actualizado'
    )
  }

  if (loading) return <p className="text-xs font-mono text-dim">Cargando reservas...</p>
  if (error)   return <p className="text-xs font-mono text-danger">{error}</p>

  const list = byStatus[filter] ?? []

  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto pb-1 mb-3">
        {FILTERS.map((f) => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)}
            className={`shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-condensed font-bold tracking-wide border cursor-pointer transition-colors ${
              filter === f.id ? 'bg-brand text-base border-brand' : 'bg-transparent text-muted border-border-mid hover:text-white'
            }`}>
            {f.label}{byStatus[f.id]?.length > 0 ? ` (${byStatus[f.id].length})` : ''}
          </button>
        ))}
      </div>

      {filter === 'fixed' && <TurnosFijos club={club} />}

      {filter !== 'fixed' && list.length === 0 && (
        <p className="text-[12.5px] text-dim">
          No hay reservas {filter === 'pending' ? 'pendientes' : filter === 'confirmed' ? 'confirmadas' : 'rechazadas'}.
        </p>
      )}

      <div className="flex flex-col gap-2.5">
        {list.map((g) => (
          <BookingCard key={g.group_id} g={g} onDecide={decide} onBalance={markBalance} showToast={showToast} />
        ))}
      </div>
    </div>
  )
}

// Quién pidió o bloqueó el turno, y quién lo decidió
function historial(g) {
  const lines = [`${g.created_by_name ? `Bloqueado por ${g.created_by_name}` : 'Pedido'} el ${fmtDateTime(g.created_at)}`]
  if (g.decided_at) {
    const accion = g.status === 'confirmed' ? 'Confirmado' : g.created_by_name ? 'Liberado' : 'Rechazado'
    const quien = g.decided_by_name ? ` por ${g.decided_by_name}` : g.payment_status === 'approved' ? ' por el pago online' : ''
    lines.push(`${accion}${quien} el ${fmtDateTime(g.decided_at)}`)
  }
  return lines
}

// Cómo pagó y qué falta cobrar
function PagoResumen({ g, onBalance, showToast }) {
  const [busy, setBusy] = useState(false)
  if (g.status === 'awaiting_payment') {
    return <p className="m-0 mt-2 text-[12px] text-premium">Pagando con Mercado Pago. El turno queda guardado hasta que pague o pasen 10 minutos.</p>
  }
  const total = g.totalPrice
  const paid = g.amount_paid ?? 0
  const saldo = g.pay_mode === 'club' ? total : g.balance_amount ?? (paid ? Math.max(0, (total ?? 0) - paid) : total)
  const linea = g.pay_mode === 'deposit' && paid ? `Seña por Mercado Pago ${formatMoney(paid)}`
    : paid ? `Pagado por Mercado Pago ${formatMoney(paid)}`
      : g.pay_mode === 'club' ? 'Paga en el club' : null
  async function mark() {
    setBusy(true)
    try { await onBalance(g.group_id) } catch (e) { showToast(e.message, 'error') } finally { setBusy(false) }
  }
  return (
    <div className="mt-2 rounded-md border border-border-mid px-2.5 py-2 text-[12px] text-secondary flex flex-col gap-1">
      {linea && <span>{linea}</span>}
      {g.status === 'confirmed' && saldo > 0 && (
        g.balance_paid_at
          ? <span className="text-green">Saldo de {formatMoney(saldo)} cobrado{g.balance_paid_by_name ? ` por ${g.balance_paid_by_name}` : ''} el {fmtDateTime(g.balance_paid_at)}</span>
          : (
            <span className="flex items-center justify-between gap-2 flex-wrap">
              <span>Saldo en el club <span className="text-white font-semibold">{formatMoney(saldo)}</span></span>
              <Btn size="sm" onClick={mark} loading={busy}>Marcar el saldo como cobrado</Btn>
            </span>
          )
      )}
      {g.refund_status === 'refunded' && <span>Se devolvieron {formatMoney(g.refund_amount)}.</span>}
      {g.refund_status === 'refund_failed' && <span className="text-danger">No se pudieron devolver {formatMoney(g.refund_amount)}. Hacelo desde tu cuenta de Mercado Pago.</span>}
    </div>
  )
}

function BookingCard({ g, onDecide, onBalance, showToast }) {
  const [busy, setBusy]           = useState(false)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason]       = useState('')

  async function confirm() {
    setBusy(true)
    try { await onDecide(g.group_id, 'confirmed', null) }
    catch (e) { showToast(e.message, 'error') }
    finally { setBusy(false) }
  }

  async function submitReject() {
    if (!reason.trim()) return
    setBusy(true)
    try {
      await onDecide(g.group_id, 'rejected', reason.trim())
      setRejecting(false)
    } catch (e) { showToast(e.message, 'error') }
    finally { setBusy(false) }
  }

  // Si reservó un usuario logueado, el link usa su @username y no el guest_name
  const waHref  = g.guest_contact ? whatsappLink(g.guest_contact) : ''
  const telHref = g.guest_contact ? `tel:${g.guest_contact.replace(/[^\d+]/g, '')}` : null

  return (
    <div className="border border-border-mid rounded-lg px-3.5 py-3">
      <div className="text-[13px] text-white font-sans">
        {fmtDate(g.date)} · {g.startTime} – {g.endTime} hs
      </div>
      <div className="text-[11px] font-mono text-dim mt-0.5">
        {g.court_name ? `${g.court_name} · ` : ''}{g.slotCount} {g.slotCount === 1 ? 'turno' : 'turnos'}
        {g.totalPrice != null ? ` · ${formatMoney(g.totalPrice)}` : ''}
      </div>
      <div className="text-[12px] text-muted font-sans mt-1.5 flex items-center gap-1.5 flex-wrap">
        {g.user_id && g.user_username ? (
          <Link to={`/u/${g.user_username}`} className="text-brand hover:underline font-semibold">{g.guest_name}</Link>
        ) : (
          <span>{g.guest_name}</span>
        )}
        {g.guest_contact && (
          <>
            <span className="opacity-40">·</span>
            {waHref ? (
              <a href={waHref} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
                <MessageCircle size={12} /> {g.guest_contact}
              </a>
            ) : telHref ? (
              <a href={telHref} className="inline-flex items-center gap-1 text-brand hover:underline">
                <Phone size={12} /> {g.guest_contact}
              </a>
            ) : (
              <span>{g.guest_contact}</span>
            )}
          </>
        )}
      </div>
      <ul className="list-none m-0 p-0 mt-1.5 flex flex-col gap-0.5 text-[12px] text-secondary">
        {historial(g).map((l) => <li key={l}>{l}</li>)}
      </ul>
      {(g.pay_mode || g.amount_paid || g.refund_status) && <PagoResumen g={g} onBalance={onBalance} showToast={showToast} />}

      {g.status === 'rejected' && g.decision_reason && (
        <div className="text-[11px] font-mono text-dim mt-1.5">Motivo: {g.decision_reason}</div>
      )}

      {g.status === 'pending' && g.other_pending_count > 0 && (
        <div className="border border-premium/40 bg-premium/10 rounded-md px-2.5 py-2 mt-2.5">
          <p className="text-[11px] font-mono text-premium leading-relaxed">
            ⚠ Hay {g.other_pending_count} solicitud{g.other_pending_count === 1 ? '' : 'es'} más pendiente{g.other_pending_count === 1 ? '' : 's'} para este mismo horario. Si confirmás ésta, las demás se rechazan automáticamente y se les avisa a quienes reservaron.
          </p>
        </div>
      )}

      {g.status === 'pending' && !rejecting && (
        <div className="flex gap-2 mt-3">
          <Btn variant="primary" size="sm" onClick={confirm} loading={busy}>CONFIRMAR</Btn>
          <Btn variant="danger" size="sm" onClick={() => setRejecting(true)}>RECHAZAR</Btn>
        </div>
      )}

      {g.status === 'confirmed' && !rejecting && (
        <div className="flex gap-2 mt-3">
          <Btn variant="danger" size="sm" onClick={() => setRejecting(true)}>LIBERAR TURNO</Btn>
        </div>
      )}

      {rejecting && (
        <div className="mt-3">
          <label className="block text-[10px] font-mono tracking-widest text-muted mb-1.5">
            {g.status === 'confirmed' ? 'MOTIVO DE LA LIBERACIÓN (*)' : 'MOTIVO DEL RECHAZO (*)'}
          </label>
          {g.amount_paid > 0 && (
            <p className="m-0 mb-2 text-[12px] text-secondary">Se le devuelven {formatMoney(g.amount_paid)} por Mercado Pago.</p>
          )}
          <textarea
            className="w-full bg-surface border border-border-mid text-white px-3 py-2 rounded-sm text-sm outline-none font-sans"
            rows={2} value={reason} maxLength={200}
            onChange={(e) => setReason(e.target.value)}
            placeholder={g.status === 'confirmed' ? 'Ej: el club canceló por lluvia' : 'Ej: el horario ya no está disponible'}
          />
          <div className="flex gap-2 mt-2">
            <Btn variant="primary" size="sm" onClick={submitReject} loading={busy} disabled={!reason.trim()}>
              {g.status === 'confirmed' ? 'CONFIRMAR LIBERACIÓN' : 'CONFIRMAR RECHAZO'}
            </Btn>
            <Btn size="sm" onClick={() => { setRejecting(false); setReason('') }}>CANCELAR</Btn>
          </div>
        </div>
      )}
    </div>
  )
}
