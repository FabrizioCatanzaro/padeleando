import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MessageCircle, Receipt, Repeat, X } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { useAuth } from '../../context/useAuth'
import { shopPerms } from '../../utils/clubShop'
import { planLocked } from '../../utils/clubPlan'
import { formatMoney } from '../../utils/money'
import { historial, fmtDateTime, metodoReserva, formaDePago } from '../../utils/bookings'
import { whatsappLink } from '../Club/clubForm'
import PlayerAvatar from '../shared/PlayerAvatar'
import Btn from '../shared/Btn'
import { fechaCorta } from '../Club/TurnosFijos/fijos'

const ESTADO = {
  pending: { label: 'POR CONFIRMAR', cls: 'text-premium border-premium' },
  confirmed: { label: 'CONFIRMADA', cls: 'text-green border-green' },
  awaiting_payment: { label: 'PAGANDO', cls: 'text-brand border-brand' },
  rejected: { label: 'RECHAZADA', cls: 'text-danger border-danger' },
}

function Dato({ k, children }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b border-border last:border-b-0">
      <dt className="text-[13px] text-secondary shrink-0">{k}</dt>
      <dd className="m-0 text-[14px] text-white text-right">{children}</dd>
    </div>
  )
}

// Ver la cuenta del turno en el bar, o abrirla antes de los 15 minutos
function CuentaCancha({ club, tab, body }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [, setParams] = useSearchParams()
  const [busy, setBusy] = useState(false)
  if (!shopPerms(club, user?.role === 'admin').caja) return null
  const ir = (id) => setParams({ tab: 'bar', cuenta: id })
  async function abrir() {
    setBusy(true)
    try { ir((await api.clubs.bar.openCourt(club.id, body)).tab.id) } catch (e) { showToast(e.message, 'error'); setBusy(false) }
  }
  return tab
    ? <Btn size="sm" onClick={() => ir(tab.id)}><Receipt size={14} aria-hidden="true" /> {tab.status === 'closed' ? 'Ver la cuenta cobrada' : 'Ver la cuenta en el bar'}</Btn>
    : <Btn size="sm" loading={busy} disabled={planLocked(club)} onClick={abrir}><Receipt size={14} aria-hidden="true" /> Abrir la cuenta en el bar</Btn>
}

// Detalle de una reserva o de una fecha de turno fijo, con sus acciones
export default function ReservaDetalle({ club, block, pendingId, onClose, onChanged }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-stretch sm:justify-end bg-photo-shade/60"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-label="Detalle de la reserva"
        className="w-full sm:w-[420px] max-h-[92vh] sm:max-h-none overflow-y-auto bg-surface border-t sm:border-t-0 sm:border-l border-border-mid rounded-t-2xl sm:rounded-none p-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="flex justify-end">
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="w-9 h-9 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white">
            <X size={16} />
          </button>
        </div>
        {!block && <div className="h-48" aria-busy="true">{pendingId ? null : <p className="text-sm text-secondary">No se encontró la reserva.</p>}</div>}
        {block?.fixed && <Fijo club={club} f={block.fixed} onChanged={onChanged} />}
        {block?.group && <Reserva club={club} g={block.group} onChanged={onChanged} />}
      </div>
    </div>
  )
}

function Fijo({ club, f, onChanged }) {
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)
  async function act(action) {
    setBusy(true)
    try {
      await api.clubs.fixedTurns.date(club.id, f.turn_id, f.date, action)
      showToast(action === 'release' ? 'Fecha liberada' : 'Fecha salteada')
      onChanged()
    } catch (e) { showToast(e.message, 'error'); setBusy(false) }
  }
  return (
    <div className="flex flex-col gap-4">
      <span className="self-start text-[11px] font-bold tracking-wider rounded border px-1.5 py-0.5 text-cyan border-cyan">TURNO FIJO</span>
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-full bg-cyan/15 border border-cyan/40 text-cyan flex items-center justify-center"><Repeat size={18} aria-hidden="true" /></span>
        <span>
          <span className="block text-[18px] font-bold text-white">{f.who}</span>
          {f.user_username && <Link to={`/u/${f.user_username}`} className="text-[13px] text-brand no-underline">@{f.user_username}</Link>}
        </span>
      </div>
      <dl className="m-0">
        <Dato k="Cuándo">{fechaCorta(f.date)} · {f.start} a {f.end}</Dato>
        <Dato k="Cancha">{f.court_name}</Dato>
        <Dato k="Cobro">En el club</Dato>
        {f.guest_contact && <Dato k="Contacto">{f.guest_contact}</Dato>}
      </dl>
      {f.state === 'aviso' && <p className="m-0 text-[13px] text-premium">Avisó que no viene esta fecha.</p>}
      {f.state === 'activa' && <CuentaCancha club={club} tab={f.tab} body={{ fixed_turn_id: f.turn_id, date: f.date }} />}
      <div className="flex gap-2 flex-wrap">
        {f.state === 'aviso'
          ? <Btn variant="primary" loading={busy} onClick={() => act('release')}>Liberar este turno</Btn>
          : <Btn loading={busy} onClick={() => act('skip')}>Saltear esta fecha</Btn>}
      </div>
      <p className="m-0 text-[12px] text-dim">Para cambiar el horario o el cliente, editá el turno desde Reservas › Turnos fijos.</p>
    </div>
  )
}

function Reserva({ club, g, onChanged }) {
  const { showToast } = useToast()
  const [busy, setBusy] = useState(null)
  const [motivo, setMotivo] = useState(null)
  const estado = ESTADO[g.status] ?? ESTADO.confirmed
  const paid = g.amount_paid ?? 0
  const saldo = g.pay_mode === 'club' || !g.pay_mode ? g.totalPrice : g.balance_amount ?? 0
  const wa = g.guest_contact ? whatsappLink(g.guest_contact) : null
  const metodo = metodoReserva(g)

  async function run(key, fn, ok) {
    setBusy(key)
    try { await fn(); showToast(ok); onChanged() } catch (e) { showToast(e.message, 'error'); setBusy(null) }
  }
  const decide = (status, reason) => run(status, () => api.clubs.bookings.decide(club.id, g.group_id, { status, decision_reason: reason }), status === 'confirmed' ? 'Turno confirmado' : 'Turno actualizado')

  return (
    <div className="flex flex-col gap-4">
      <span className={`self-start text-[11px] font-bold tracking-wider rounded border px-1.5 py-0.5 ${estado.cls}`}>{estado.label}</span>
      <div className="flex items-center gap-3">
        <PlayerAvatar name={g.guest_name} src={g.user_avatar_url} size={44} />
        <span className="min-w-0 flex-1">
          <span className="block text-[18px] font-bold text-white truncate">{g.guest_name}</span>
          <span className="block text-[13px] text-secondary">
            {g.user_username ? <Link to={`/u/${g.user_username}`} className="text-brand no-underline">@{g.user_username}</Link> : g.created_by_name ? 'Cargada por el club' : 'Sin cuenta'}
          </span>
        </span>
        {wa && (
          <a href={wa} target="_blank" rel="noreferrer" className="shrink-0 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-border-strong text-white text-[13px] font-semibold no-underline">
            <MessageCircle size={14} aria-hidden="true" /> WhatsApp
          </a>
        )}
      </div>

      <dl className="m-0">
        <Dato k="Cuándo">{fechaCorta(g.date)} · {g.startTime} a {g.endTime}</Dato>
        <Dato k="Cancha">{g.court_name ?? 'Sin cancha'}</Dato>
        {g.totalPrice != null && <Dato k="Precio">{formatMoney(g.totalPrice)}</Dato>}
        <Dato k="Reserva"><span className={metodo.app ? 'text-cyan' : 'text-white'}>{metodo.texto}</span></Dato>
      </dl>

      <section aria-labelledby="rd-pago" className="rounded-xl border border-border-mid p-3.5 flex flex-col gap-2">
        <h3 id="rd-pago" className="m-0 text-[11px] font-mono tracking-widest text-muted">PAGO</h3>
        <div className="flex justify-between gap-3 text-[14px]"><span className="text-secondary">Forma de pago</span><span className="text-white text-right">{formaDePago(g)}</span></div>
        {g.pay_mode === 'deposit' && g.deposit_amount != null && (
          <div className="flex justify-between gap-3 text-[14px]"><span className="text-secondary">Seña</span><span className={`text-right font-semibold ${paid > 0 ? 'text-green' : 'text-premium'}`}>{formatMoney(g.deposit_amount)} · {paid > 0 ? 'pagada' : 'sin pagar'}</span></div>
        )}
        {paid > 0 && <div className="flex justify-between gap-3 text-[14px]"><span className="text-secondary">Pagado por Mercado Pago</span><span className="text-white font-semibold">{formatMoney(paid)}</span></div>}
        {g.status === 'confirmed' && saldo > 0 && (
          g.balance_paid_at
            ? <p className="m-0 text-[13px] text-green">Saldo de {formatMoney(saldo)} cobrado{g.balance_paid_by_name ? ` por ${g.balance_paid_by_name}` : ''} el {fmtDateTime(g.balance_paid_at)}</p>
            : (
              <>
                <div className="flex justify-between text-[14px]"><span className="text-content">Saldo en el club</span><span className="text-white font-semibold">{formatMoney(saldo)}</span></div>
                <Btn size="sm" loading={busy === 'saldo'} onClick={() => run('saldo', () => api.clubs.bookings.markBalancePaid(club.id, g.group_id), 'Saldo marcado como cobrado')}>Marcar el saldo como cobrado</Btn>
              </>
            )
        )}
        {g.status === 'confirmed' && <CuentaCancha club={club} tab={g.tab} body={{ booking_group_id: g.group_id }} />}
        {g.refund_status === 'refund_failed' && <p className="m-0 text-[13px] text-danger">No se pudieron devolver {formatMoney(g.refund_amount)}. Hacelo desde tu cuenta de Mercado Pago.</p>}
      </section>

      {paid > 0 && (
        <section aria-labelledby="rd-canc">
          <h3 id="rd-canc" className="m-0 mb-1.5 text-[11px] font-mono tracking-widest text-muted">CANCELACIÓN</h3>
          <p className="m-0 text-[13px] text-secondary leading-relaxed">
            {g.cancel_until && new Date(g.cancel_until) > new Date()
              ? `Si ${g.guest_name} cancela antes del ${fmtDateTime(g.cancel_until)}, se le devuelve todo.`
              : `Ya pasó el plazo: si ${g.guest_name} cancela, el club conserva la seña.`}
            {' '}Si cancela el club, se le devuelve todo.
          </p>
        </section>
      )}

      <section aria-labelledby="rd-hist">
        <h3 id="rd-hist" className="m-0 mb-1.5 text-[11px] font-mono tracking-widest text-muted">HISTORIAL</h3>
        <ol className="m-0 p-0 list-none flex flex-col">
          {historial(g).map((l) => (
            <li key={l} className="relative pl-5 pb-2 last:pb-0 text-[13px] text-content before:absolute before:left-1 before:top-1.5 before:w-2 before:h-2 before:rounded-full before:bg-border-strong after:absolute after:left-[7px] after:top-4 after:bottom-0 after:w-px after:bg-border-mid last:after:hidden">{l}</li>
          ))}
        </ol>
      </section>

      {g.status === 'awaiting_payment' && <p className="m-0 text-[13px] text-secondary">Está pagando con Mercado Pago. Si no paga en 10 minutos, el turno se libera.</p>}

      {motivo !== null ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="rd-motivo" className="text-[12px] text-soft">{g.status === 'confirmed' ? 'Motivo para liberar el turno' : 'Motivo del rechazo'}</label>
          <textarea id="rd-motivo" rows={2} maxLength={200} value={motivo} onChange={(e) => setMotivo(e.target.value)}
            className="w-full bg-base border border-border-mid text-white px-3 py-2 rounded-lg text-sm outline-none font-sans" placeholder="Ej: el club cerró por lluvia" />
          {paid > 0 && <p className="m-0 text-[12px] text-secondary">Se le devuelven {formatMoney(paid)} por Mercado Pago.</p>}
          <div className="flex gap-2">
            <Btn variant="danger" loading={busy === 'rejected'} disabled={!motivo.trim()} onClick={() => decide('rejected', motivo.trim())}>
              {g.status === 'confirmed' ? 'Liberar turno' : 'Rechazar'}
            </Btn>
            <Btn onClick={() => setMotivo(null)}>Volver</Btn>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 flex-wrap">
          {g.status === 'pending' && <Btn variant="primary" loading={busy === 'confirmed'} onClick={() => decide('confirmed')}>Confirmar reserva</Btn>}
          {g.status === 'pending' && <Btn variant="danger" onClick={() => setMotivo('')}>{paid > 0 ? 'Rechazar y devolver' : 'Rechazar'}</Btn>}
          {g.status === 'confirmed' && <Btn variant="danger" onClick={() => setMotivo('')}>Liberar turno</Btn>}
        </div>
      )}
    </div>
  )
}
