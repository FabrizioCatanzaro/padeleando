import { payConfig } from '../../../utils/bookingPolicy'

/** Estado editable a partir del club; los nulos se resuelven como hoy cobra el club. */
export function reservasForm(club) {
  const cfg = payConfig(club)
  return {
    booking_horizon_days: club.booking_horizon_days ?? 14,
    booking_auto_confirm: cfg.autoConfirm,
    booking_pay_full: cfg.full,
    booking_pay_deposit: !!club.booking_pay_deposit,
    booking_deposit_type: club.booking_deposit_type ?? 'percent',
    booking_deposit_value: club.booking_deposit_value != null ? String(Math.round(club.booking_deposit_value)) : '30',
    booking_pay_club: cfg.club,
    booking_cancel_hours: cfg.cancelHours,
    booking_daily_mail: club.booking_daily_mail ?? true,
    booking_mail_each: !!club.booking_mail_each,
  }
}

/** Lo que viaja en PUT /clubs/:id. */
export function reservasPayload(f) {
  return {
    ...f,
    booking_deposit_value: f.booking_deposit_value === '' ? null : Number(f.booking_deposit_value),
  }
}

/** Mensaje si la configuración no se puede guardar. */
export function reservasError(f) {
  if (!f.booking_pay_full && !f.booking_pay_deposit && !f.booking_pay_club) return 'Dejá al menos una forma de pago en Reservas'
  if (f.booking_pay_deposit && !(Number(f.booking_deposit_value) > 0)) return 'Escribí el valor de la seña'
  if (f.booking_pay_deposit && f.booking_deposit_type === 'percent' && Number(f.booking_deposit_value) > 100) return 'La seña no puede superar el 100 %'
  return null
}
