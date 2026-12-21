import { refundOnCancel } from './bookingPolicy.js'
import { addMinutes } from '../components/Club/scheduleGrid.js'

// Helpers compartidos por ClubBookingManage y MyBookingsView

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

// Quién pidió o bloqueó el turno, y quién lo decidió
export function historial(g) {
  const lines = [`${g.created_by_name ? `Bloqueado por ${g.created_by_name}` : 'Pedido'} el ${fmtDateTime(g.created_at)}`]
  if (g.decided_at) {
    const accion = g.status === 'confirmed' ? 'Confirmado' : g.created_by_name ? 'Liberado' : 'Rechazado'
    const quien = g.decided_by_name ? ` por ${g.decided_by_name}` : g.payment_status === 'approved' ? ' por el pago online' : ''
    lines.push(`${accion}${quien} el ${fmtDateTime(g.decided_at)}`)
  }
  return lines
}
