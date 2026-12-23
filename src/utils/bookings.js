import { refundOnCancel } from './bookingPolicy.js'
import { addMinutes } from '../components/Club/scheduleGrid.js'

// Helpers de las reservas: la solapa Reservas del panel, la agenda y Mis reservas

export function fmtDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const label = new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

// Fecha y hora en que se hizo o decidió la solicitud (no el día del turno)
export function fmtDateTime(iso) {
  if (!iso) return null
  const label = new Date(iso).toLocaleString('es-AR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

// Agrupa las filas por group_id; club_id, club_name y club_photo_url solo vienen en /bookings/mine
export function groupBookings(rows) {
  const map = new Map()
  for (const r of rows) {
    if (!map.has(r.group_id)) {
      map.set(r.group_id, {
        group_id: r.group_id,
        status: r.status,
        club_id: r.club_id,
        club_name: r.club_name,
        club_photo_url: r.club_photo_url,
        court_id: r.court_id ?? null,
        court_name: r.court_name,
        date: r.date,
        guest_name: r.guest_name,
        guest_contact: r.guest_contact,
        user_id: r.user_id,
        user_username: r.user_username,
        user_avatar_url: r.user_avatar_url ?? null,
        decision_reason: r.decision_reason,
        decided_at: r.decided_at,
        created_at: r.created_at,
        created_by_name: r.created_by_name ?? null,
        decided_by_name: r.decided_by_name ?? null,
        payment_status: r.payment_status ?? null,
        pay_mode: r.pay_mode ?? null,
        online_amount: r.online_amount != null ? Number(r.online_amount) : null,
        deposit_amount: r.deposit_amount != null ? Number(r.deposit_amount) : null,
        balance_amount: r.balance_amount != null ? Number(r.balance_amount) : null,
        amount_paid: r.amount_paid != null ? Number(r.amount_paid) : null,
        hold_until: r.hold_until ?? null,
        cancel_until: r.cancel_until ?? null,
        checkout_url: r.checkout_url ?? null,
        refund_amount: r.refund_amount != null ? Number(r.refund_amount) : null,
        refund_status: r.refund_status ?? null,
        balance_paid_at: r.balance_paid_at ?? null,
        balance_paid_by_name: r.balance_paid_by_name ?? null,
        other_pending_count: r.other_pending_count ?? 0,
        closed_by: r.closed_by ?? null,
        tab: r.tab ?? null,
        slots: [],
        totalPrice: 0,
        hasPrice: false,
      })
    }
    const g = map.get(r.group_id)
    g.slots.push({ date: r.date, start_time: r.start_time.slice(0, 5), duration_minutes: r.duration_minutes })
    if (r.price != null) { g.totalPrice += Number(r.price); g.hasPrice = true }
  }
  return Array.from(map.values()).map((g) => {
    const sorted = [...g.slots].sort((a, b) => `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`))
    const last = sorted[sorted.length - 1]
    return {
      ...g,
      date: sorted[0].date,
      startTime: sorted[0].start_time,
      endTime: addMinutes(last.start_time, last.duration_minutes),
      slotCount: sorted.length,
      totalPrice: g.hasPrice ? g.totalPrice : null,
    }
  })
}

// Qué pasa con la plata si el jugador cancela ahora
export function cancelPreview(g, now = new Date()) {
  if (g.status === 'awaiting_payment') return 'Todavía no pagaste: si lo soltás, el turno queda libre.'
  const paid = g.amount_paid ?? 0
  if (!paid) return null
  const { refund, kept, late } = refundOnCancel({ by: 'player', paid, deposit: g.deposit_amount, cancelUntil: g.cancel_until, now })
  if (!late) {
    const until = g.cancel_until ? new Date(g.cancel_until) : null
    const cuando = until ? ` hasta el ${until.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'numeric' })} a las ${until.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}` : ''
    return `Cancelás con reintegro total${cuando}.`
  }
  return refund > 0
    ? `Ya pasó el plazo: si cancelás, el club conserva ${formatPesos(kept)} y te devolvemos ${formatPesos(refund)}.`
    : `Ya pasó el plazo: si cancelás, el club conserva lo que pagaste.`
}

// "Seña pagada $19.800 · pagás en el club $46.200"
export function pagoTexto(g) {
  const paid = g.amount_paid ?? 0
  if (g.status === 'awaiting_payment') return 'Falta pagar para confirmar el turno'
  if (g.pay_mode === 'deposit' && paid) return `Seña pagada ${formatPesos(paid)} · pagás en el club ${formatPesos(g.balance_amount ?? 0)}`
  if (paid) return `Pagaste por la app ${formatPesos(paid)}`
  if (g.pay_mode === 'club') return 'Pagás en el club'
  return null
}

const formatPesos = (n) => `$${Math.round(Number(n)).toLocaleString('es-AR')}`

/** Cómo entró la reserva: a mano por el club o por la app. */
export function metodoReserva(g) {
  if (g.created_by_name) return { app: false, texto: `Manual · cargada por ${g.created_by_name}` }
  return { app: true, texto: g.user_username ? `Por la app · con la cuenta @${g.user_username}` : 'Por la app · sin cuenta' }
}

/** Forma de pago elegida al reservar. */
export function formaDePago(g) {
  if (g.pay_mode === 'full') return 'Pago total por la app'
  if (g.pay_mode === 'deposit') return 'Seña por la app y el resto en el club'
  return 'En el club'
}

// Quién pidió o cargó el turno, el pago, quién lo decidió, el saldo y las devoluciones
export function historial(g) {
  const lines = [g.created_by_name ? `Cargada a mano por ${g.created_by_name} el ${fmtDateTime(g.created_at)}` : `Pedida por la app el ${fmtDateTime(g.created_at)}`]
  const paid = g.amount_paid ?? 0
  if (paid > 0) lines.push(`${g.pay_mode === 'deposit' ? 'Pagó la seña' : 'Pagó'} ${formatPesos(paid)} por Mercado Pago`)
  if (g.decided_at) {
    const accion = g.status === 'confirmed' ? 'Confirmada' : g.created_by_name ? 'Liberada' : 'Rechazada'
    const quien = g.decided_by_name ? ` por ${g.decided_by_name}` : g.payment_status === 'approved' && g.status === 'confirmed' ? ' sola por el pago' : ''
    lines.push(`${accion}${quien} el ${fmtDateTime(g.decided_at)}${g.status === 'rejected' && g.decision_reason ? `: «${g.decision_reason}»` : ''}`)
  } else if (g.status === 'confirmed' && !g.created_by_name) {
    lines.push('Confirmada automáticamente')
  }
  if (g.balance_paid_at) lines.push(`Saldo cobrado${g.balance_paid_by_name ? ` por ${g.balance_paid_by_name}` : ''} el ${fmtDateTime(g.balance_paid_at)}`)
  if (g.refund_status === 'refunded') lines.push(`Se devolvieron ${formatPesos(g.refund_amount)}`)
  if (g.refund_status === 'refund_failed') lines.push(`No se pudieron devolver ${formatPesos(g.refund_amount)}`)
  return lines
}

const pad2 = (n) => String(n).padStart(2, '0')
const hoyYHora = (now) => [`${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`, `${pad2(now.getHours())}:${pad2(now.getMinutes())}`]

// El turno ya terminó (un fin menor que el inicio cae al día siguiente)
export function yaPaso(g, now = new Date()) {
  const [hoy, hora] = hoyYHora(now)
  if (g.date !== hoy) return g.date < hoy
  return g.endTime > g.startTime && g.endTime <= hora
}

// Próximas en orden de fecha; el resto, de la más nueva a la más vieja
export function partirMisReservas(groups, now = new Date()) {
  const key = (g) => `${g.date} ${g.startTime}`
  const activa = (g) => ['pending', 'awaiting_payment', 'confirmed'].includes(g.status) && !yaPaso(g, now)
  return {
    proximas: groups.filter(activa).sort((a, b) => key(a).localeCompare(key(b))),
    historial: groups.filter((g) => !activa(g)).sort((a, b) => key(b).localeCompare(key(a))),
  }
}

// Estado corto de la tarjeta del jugador
export function estadoMiReserva(g, now = new Date()) {
  if (g.status === 'rejected') {
    if (g.closed_by === 'me') return { label: 'Cancelaste', tone: 'dim' }
    if (g.closed_by === 'club') return { label: 'Rechazada', tone: 'danger' }
    return { label: 'Cancelada', tone: 'dim' }
  }
  const paso = yaPaso(g, now)
  if (g.status === 'confirmed') return paso ? { label: 'Jugada', tone: 'dim' } : { label: 'Confirmada', tone: 'green' }
  if (paso) return { label: 'Sin respuesta', tone: 'dim' }
  if (g.status === 'awaiting_payment') return { label: 'Falta pagar', tone: 'premium' }
  return { label: 'Por confirmar', tone: 'premium' }
}

// Una línea de pago: "Seña $19.800 · resto en el club $46.200"
export function pagoCorto(g, now = new Date()) {
  const paid = g.amount_paid ?? 0
  if (g.status === 'awaiting_payment') return g.online_amount ? `A pagar ${formatPesos(g.online_amount)}` : null
  if (g.pay_mode === 'deposit' && paid) return `Seña ${formatPesos(paid)} · resto en el club ${formatPesos(g.balance_amount ?? 0)}`
  if (paid) return `Pagado ${formatPesos(paid)}`
  if (g.totalPrice == null) return null
  return g.status === 'rejected' || yaPaso(g, now) ? formatPesos(g.totalPrice) : `${formatPesos(g.totalPrice)} · se paga en el club`
}
