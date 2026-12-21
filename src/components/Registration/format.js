// Formatos compartidos por las pantallas de inscripción.

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** '2026-11-13T23:00:00Z' → 'jue 13/11, 20:00' (hora local del navegador). */
export function fmtCierre(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${DIAS[d.getDay()]} ${dd}/${mm}, ${hh}:${mi}`;
}

/** Cupo para mostrar: en la unidad que eligió el organizador. */
export function cupoTexto(signup) {
  const cap = signup?.capacity_players;
  if (cap == null) return null;
  const used = signup.used_players ?? 0;
  if (signup.capacity_unit === 'player') return { used, cap, texto: `${used} de ${cap} jugadores` };
  const u = Math.ceil(used / 2), c = Math.floor(cap / 2);
  return { used: u, cap: c, texto: `${u} de ${c} parejas` };
}

/** Etiqueta de disponibilidad para el jugador: sin números (Fabri 2026-11-09). */
export const DISPONIBILIDAD = {
  open: { label: 'HAY CUPOS',     texto: 'Hay cupos',     color: 'text-green border-green/40 bg-green/10' },
  few:  { label: 'ÚLTIMOS CUPOS', texto: 'Últimos cupos', color: 'text-amber-300 border-amber-500/45 bg-amber-500/15' },
  full: { label: 'CUPO COMPLETO', texto: 'Cupo completo', color: 'text-cyan border-cyan/40 bg-cyan/10' },
};

/** $21.200 */
export const pesos = (n) => `$${Math.round(Number(n)).toLocaleString('es-AR')}`;

/** Lo que paga online cada tipo de inscripción, o null si el torneo no cobra por la app. */
export const montoOnline = (signup, kind) => (signup?.online ? signup.online_quote?.[kind] ?? null : null);

/** Formas de pago que ofrece el torneo para esta inscripción. La primera queda elegida. */
export function opcionesDePago(quote) {
  if (!quote) return [];
  return [
    quote.deposit && { id: 'deposit', titulo: 'Pagar la seña', monto: quote.deposit.total, detalle: `Los ${pesos(quote.deposit.balance)} que faltan los pagás en el club.` },
    { id: 'full', titulo: 'Pagar todo ahora', monto: quote.total, detalle: 'No te queda nada por pagar.' },
    quote.club != null && { id: 'club', titulo: 'Pagar en el club', monto: quote.club, detalle: 'Quedás en lista de espera. El organizador te suma cuando recibe el pago.' },
  ].filter(Boolean);
}

/** ¿La seña queda para el organizador si cancela el jugador? Espejo de keepsDeposit en la API. */
export const pierdeSena = (r) =>
  r.payment_status === 'approved' && Number(r.balance_amount) > 0 && r.deposit_refundable === false && r.status !== 'waitlist';

/** Lo que se paga en el club: el saldo de la seña o el precio entero. null si no hay nada por fuera de la app. */
export function montoClub(r) {
  if (r.pay_at_club) return Number(r.price_amount);
  return r.payment_status === 'approved' && Number(r.balance_amount) > 0 ? Number(r.balance_amount) : null;
}

/** hh:mm de la reserva de pago. */
export function fmtHoraLimite(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const ESTADO_META = {
  awaiting_payment: { label: 'Falta el pago', color: 'text-amber-300 border-amber-500/45 bg-amber-500/15' },
  pending:   { label: 'Pendiente',      color: 'text-amber-300 border-amber-500/45 bg-amber-500/15' },
  approved:  { label: 'Aprobada',       color: 'text-green border-green/40 bg-green/10' },
  waitlist:  { label: 'En espera',      color: 'text-cyan border-cyan/40 bg-cyan/10' },
  rejected:  { label: 'Rechazada',      color: 'text-danger border-danger/40 bg-danger/10' },
  cancelled: { label: 'Cancelada',      color: 'text-muted border-border-strong bg-surface-alt' },
};
