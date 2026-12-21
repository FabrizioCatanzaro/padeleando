import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { LayoutGrid } from 'lucide-react'
import { api } from '../../utils/api'
import { formatMoney } from '../../utils/money'
import { groupBookings, cancelPreview, partirMisReservas, estadoMiReserva, pagoCorto } from '../../utils/bookings'
import { useToast } from '../../context/useToast'
import Btn from '../shared/Btn'
import MisTurnosFijos from './TurnosFijos/MisTurnosFijos'

const FILTERS = [{ id: 'proximas', label: 'Próximas' }, { id: 'historial', label: 'Historial' }]
const TONO = {
  green: 'text-green border-green/40 bg-green/10',
  premium: 'text-premium border-premium/40 bg-premium/10',
  danger: 'text-danger border-danger/40 bg-danger/10',
  dim: 'text-secondary border-border-strong bg-transparent',
}

// Reservas del jugador en su perfil: próximas e historial, con pago y cancelación
export default function MyBookingsView() {
  const { showToast } = useToast()
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [filter, setFilter]   = useState('proximas')

  useEffect(() => {
    let cancelled = false
    api.bookings.mine()
      .then((data) => { if (!cancelled) { setRows(data); setError(null) } })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  const listas = useMemo(() => partirMisReservas(groupBookings(rows)), [rows])

  async function cancel(groupId, reason) {
    const result = await api.bookings.cancelMine(groupId, { decision_reason: reason || undefined })
    setRows((rs) => rs.map((r) => (
      r.group_id === groupId
        ? { ...r, status: result.status, closed_by: 'me', decision_reason: result.decision_reason ?? null, decided_at: new Date().toISOString(),
            refund_amount: result.refund_amount ?? null, refund_status: result.refund_status ?? null }
        : r
    )))
    showToast(result.refund_amount > 0 ? `Reserva cancelada. Te devolvemos ${formatMoney(result.refund_amount)}.` : 'Reserva cancelada')
  }

  if (loading) return <p className="text-sm text-secondary">Cargando tus reservas…</p>
  if (error)   return <p className="text-sm text-danger">{error}</p>

  const list = listas[filter]

  return (
    <div className="flex flex-col gap-6">
      <MisTurnosFijos />
      <section aria-labelledby="mis-reservas" className="flex flex-col gap-3">
        <h3 id="mis-reservas" className="m-0 font-condensed font-bold text-[17px] text-white">Reservas</h3>
        <div role="tablist" aria-label="Reservas" className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)}
              className={`min-h-10 px-4 rounded-full border text-[14px] font-semibold cursor-pointer transition-colors ${
                filter === f.id ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'
              }`}>
              {f.label}{listas[f.id].length > 0 && <span className="ml-1.5 tabular-nums opacity-70">{listas[f.id].length}</span>}
            </button>
          ))}
        </div>

        {list.length === 0 && (
          <p className="m-0 text-[15px] text-secondary">
            {filter === 'proximas'
              ? <>No tenés turnos reservados. <Link to="/padeleros/clubes" className="text-brand font-semibold no-underline hover:underline">Buscá un club</Link></>
              : 'Todavía no hay reservas pasadas.'}
          </p>
        )}

        <ul className="list-none m-0 p-0 flex flex-col gap-3">
          {list.map((g) => <MyBookingCard key={g.group_id} g={g} onCancel={cancel} showToast={showToast} />)}
        </ul>
      </section>
    </div>
  )
}

function FechaBloque({ date, apagada }) {
  const d = new Date(`${date}T12:00:00`)
  const dia = d.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')
  const mes = d.toLocaleDateString('es-AR', { month: 'short' }).replace('.', '')
  return (
    <div className={`w-14 shrink-0 rounded-lg border border-border-mid bg-base py-1.5 text-center ${apagada ? 'opacity-60' : ''}`}>
      <span className="block text-[12px] font-semibold uppercase text-secondary">{dia}</span>
      <span className="block font-condensed font-black text-[26px] leading-none text-white tabular-nums">{d.getDate()}</span>
      <span className="block text-[12px] uppercase text-secondary">{mes}</span>
    </div>
  )
}

function MyBookingCard({ g, onCancel, showToast }) {
  const [busy, setBusy]             = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [reason, setReason]         = useState('')
  const estado = estadoMiReserva(g)
  const activa = ['Confirmada', 'Por confirmar', 'Falta pagar'].includes(estado.label)
  const pago = pagoCorto(g)

  async function submitCancel() {
    setBusy(true)
    try {
      await onCancel(g.group_id, reason.trim())
      setCancelling(false)
    } catch (e) { showToast(e.message, 'error') }
    finally { setBusy(false) }
  }

  return (
    <li className="rounded-xl border border-border-mid bg-surface p-3.5">
      <div className="flex gap-3.5">
        <FechaBloque date={g.date} apagada={!activa} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="font-condensed font-black text-[21px] leading-tight text-white tabular-nums whitespace-nowrap">{g.startTime} – {g.endTime}</span>
            <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${TONO[estado.tone]}`}>{estado.label}</span>
          </div>
          <Link to={`/club/${g.club_id}`} className="mt-1.5 flex items-center gap-2 min-w-0 no-underline group">
            {g.club_photo_url
              ? <img src={g.club_photo_url} alt="" width="22" height="22" className="w-[22px] h-[22px] rounded object-contain bg-base shrink-0" />
              : <span className="w-[22px] h-[22px] rounded bg-brand/10 flex items-center justify-center text-brand shrink-0"><LayoutGrid size={12} /></span>}
            <span className="text-[15px] font-semibold text-white truncate group-hover:text-brand">{g.club_name}</span>
          </Link>
          <p className="m-0 mt-1 text-[14px] text-secondary">{[g.court_name, pago].filter(Boolean).join(' · ')}</p>
          {g.refund_status === 'refunded' && <p className="m-0 mt-1 text-[14px] text-green">Te devolvimos {formatMoney(g.refund_amount)}.</p>}
          {g.refund_status === 'refund_failed' && <p className="m-0 mt-1 text-[14px] text-danger">El reintegro de {formatMoney(g.refund_amount)} quedó pendiente. Escribile al club.</p>}
          {g.status === 'rejected' && g.closed_by !== 'me' && g.decision_reason && (
            <p className="m-0 mt-1 text-[14px] text-secondary">Motivo: {g.decision_reason}</p>
          )}
        </div>
      </div>

      {activa && !cancelling && (
        <div className="flex gap-2 mt-3.5 pt-3.5 border-t border-border-mid">
          {g.status === 'awaiting_payment' && g.checkout_url && (
            <a href={g.checkout_url} className="flex-1 inline-flex items-center justify-center min-h-11 rounded-sm bg-brand text-base text-[14px] font-condensed font-bold tracking-widest no-underline">PAGAR</a>
          )}
          <Btn variant="danger" className={`min-h-11 ${g.status === 'awaiting_payment' ? '' : 'flex-1 sm:flex-none'}`} onClick={() => setCancelling(true)}>
            {g.status === 'awaiting_payment' ? 'Soltar el turno' : g.status === 'pending' ? 'Cancelar pedido' : 'Cancelar reserva'}
          </Btn>
        </div>
      )}

      {cancelling && (
        <div className="mt-3.5 pt-3.5 border-t border-border-mid flex flex-col gap-2.5">
          {cancelPreview(g) && <p className="m-0 text-[14px] text-premium leading-snug">{cancelPreview(g)}</p>}
          <label className="block">
            <span className="block text-[13px] text-soft mb-1.5">Motivo (opcional)</span>
            <textarea
              className="w-full bg-base border border-border-mid text-white px-3 py-2.5 rounded-sm text-[15px] outline-none font-sans"
              rows={2} value={reason} maxLength={200}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej: cambié de planes"
            />
          </label>
          <div className="flex gap-2">
            <Btn variant="danger" className="flex-1 sm:flex-none min-h-11" onClick={submitCancel} loading={busy}>Confirmar cancelación</Btn>
            <Btn className="min-h-11" onClick={() => { setCancelling(false); setReason('') }}>Volver</Btn>
          </div>
        </div>
      )}
    </li>
  )
}
