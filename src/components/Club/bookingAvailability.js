import { isDark } from '../../utils/bookingPrice.js'

// Helpers puros de disponibilidad para las vistas de reserva; no tocan la red

const sameCourt = (b, courtId) => (courtId != null ? b.court_id === courtId : b.court_id == null)
const courtIdOf = (court) => (court && typeof court === 'object' ? court.id : court)

// Cancha sin luz a esa hora: no se reserva
export const isSlotDark = (court, slot) => !!court && typeof court === 'object' && isDark(court, slot.time)

// Solo "confirmed" bloquea un turno ({ date, time }); con la cancha entera, también la falta de luz
export function isSlotTaken(bookings, court, slot) {
  if (isSlotDark(court, slot)) return true
  const courtId = courtIdOf(court)
  return bookings.some((b) => (
    b.status === 'confirmed' && b.date === slot.date && b.start_time.slice(0, 5) === slot.time && sameCourt(b, courtId)
  ))
}

// Group_id de pendientes ajenas en estos turnos, para el aviso "muy solicitado" (no bloquea)
export function pendingGroupIdsFor(bookings, courtId, slots) {
  const keys = new Set(slots.map((s) => `${s.date} ${s.time}`))
  const ids = new Set()
  for (const b of bookings) {
    if (b.status === 'pending' && sameCourt(b, courtId) && keys.has(`${b.date} ${b.start_time.slice(0, 5)}`)) ids.add(b.group_id)
  }
  return ids
}

// Turnos libres seguidos desde startIndex, hasta el primer ocupado o el tope cap
export function maxConsecutiveFree(bookings, court, slots, startIndex, cap) {
  let n = 0
  for (let i = startIndex; i < slots.length && n < cap; i++) {
    if (isSlotTaken(bookings, court, slots[i])) break
    n++
  }
  return n
}

// La media hora es de un turno fijo (fila virtual de la API)
export function isSlotFixed(bookings, courtId, slot) {
  return bookings.some((b) => b.fixed && b.date === slot.date && b.start_time.slice(0, 5) === slot.time && sameCourt(b, courtId))
}
