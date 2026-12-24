// Texto plano para el aviso flotante; el panel y /notifications tienen el suyo.
import { textoCancha } from './cancha.js';
import { textoCuando, diaConMes } from './cuando.js';
import { ACHIEVEMENT_TEXT } from './achievements.js';

// Evento para que la cabecera busque los avisos sin esperar su intervalo.
export const NOTIFS_CHANGED = 'padeleando:avisos';

const actor = (n) => (n.actor_username ? `@${n.actor_username}` : n.actor_name ?? 'Alguien');
const grupo = (n) => n.group_name ?? 'una categoría';

/** "Fecha 3 (7ma Caballeros)": el torneo siempre con su categoría. */
export const torneoConCategoria = (n) => {
  const t = n.tournament_name ?? 'un torneo';
  return n.group_name ? `${t} (${n.group_name})` : t;
};
const torneo = torneoConCategoria;

/** Texto de los avisos de inscripción. Lo usan el aviso flotante, el panel y /notifications. */
export function registrationText(n) {
  if (n.type === 'registration_received') return `${actor(n)} se inscribió en ${torneo(n)}.`;
  if (n.type === 'registration_partner')  return `${actor(n)} te inscribió como su pareja en ${torneo(n)}.`;
  if (n.type === 'registration_decided') {
    if (n.title === 'approved') return `Tu inscripción a ${torneo(n)} fue aprobada. Ya tenés un lugar.`;
    if (n.title === 'waitlist') return `Tu inscripción a ${torneo(n)} quedó en lista de espera.`;
    if (n.title === 'cancelled') return `El organizador canceló las inscripciones de ${torneo(n)}. Si pagaste por la app, te devolvemos el pago.`;
    if (n.title === 'rejected') {
      const motivo = n.registration_reason?.trim() || 'Por motivos que definió el organizador.';
      return `Tu inscripción a ${torneo(n)} no fue aprobada. ${motivo}`;
    }
    return `Hay novedades de tu inscripción a ${torneo(n)}.`;
  }
  if (n.type === 'registration_refund_failed') return `No se pudo devolver un pago de ${torneo(n)}. Devolvelo desde tu Mercado Pago.`;
  return null;
}

export const isRegistrationNotif = (n) =>
  n?.type === 'registration_received' || n?.type === 'registration_decided' || n?.type === 'registration_partner'
  || n?.type === 'registration_refund_failed';

/** Destino del aviso de inscripción: el organizador va a la solapa INSCRIPCIONES. */
export function registrationHref(n) {
  if (!n?.group_id || !n?.tournament_id) return null;
  const base = `/cat/${n.group_id}/torneo/${n.tournament_id}`;
  return n.type === 'registration_received' || n.type === 'registration_refund_failed' ? `${base}?tab=registrations` : base;
}

export const isClaimNotif = (n) => n?.type === 'join_request_decided';
export const claimHref = (n) => (n?.tournament_id ? `/view/${n.tournament_id}` : null);

/** Respuesta del organizador a quien reclamó el lugar de un jugador. */
export function claimText(n) {
  const lugar = n.body ? `el lugar de ${n.body}` : 'un lugar';
  return n.title === 'accepted'
    ? `${actor(n)} aprobó tu solicitud: ${lugar} en ${torneo(n)} ya es tuyo. Sus partidos en la categoría suman a tu perfil.`
    : `${actor(n)} rechazó tu solicitud para ocupar ${lugar} en ${torneo(n)}.`;
}

export const isMatchNotif = (n) => n?.type === 'match_scheduled';
export const matchHref = (n) => (n?.tournament_id ? `/view/${n.tournament_id}` : null);

export const isAchievementNotif = (n) => n?.type === 'achievement_unlocked';
export const achievementHref = (username) => (username ? `/u/${username}/logros` : null);

/** Un logro con su regla, varios por nombre, o el total la primera vez. */
export function achievementText(n) {
  const d = (() => { try { return JSON.parse(n.body) ?? {}; } catch { return {}; } })();
  const logros = (d.keys ?? []).map((k) => ACHIEVEMENT_TEXT[k]).filter(Boolean);
  if (!logros.length) return 'Conseguiste un logro nuevo.';
  if (logros.length === 1) return `Conseguiste el logro ${logros[0].name}: ${logros[0].rule}.`;
  if (d.first) return `Ya tenés ${logros.length} logros por todo lo que hiciste en Padeleando.`;
  const nombres = logros.map((l) => l.name);
  return `Conseguiste ${logros.length} logros: ${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}.`;
}

const FASE = { dieciseisavos: 'los 16avos', octavos: 'los octavos', cuartos: 'los cuartos', semis: 'la semifinal', final: 'la final' };

/** Partido programado, cambiado, postergado, fecha nueva o cancha asignada. */
export function matchText(n) {
  const d = (() => { try { return JSON.parse(n.body) ?? {}; } catch { return {}; } })();
  const donde = torneoConCategoria(n);
  const rival = d.rival ? ` contra ${d.rival}` : '';
  const cancha = textoCancha(d.court);
  const detalle = [textoCuando(d), cancha].filter(Boolean).join(' · ');
  const fase = d.phase === 'tercer' ? ' por el tercer puesto' : FASE[d.phase] ? ` de ${FASE[d.phase]}` : '';
  const partido = `Tu partido${fase}${rival} en ${donde}`;
  if (d.kind === 'cancha') return `Te toca jugar en ${/^cancha\b/i.test(cancha ?? '') ? `la ${cancha}` : cancha ?? 'tu cancha'}${rival}. ${donde}.`;
  if (d.kind === 'fecha') return `Se armó la fecha ${d.round} de ${donde}. Jugás${rival}${d.date ? `, desde el ${diaConMes(d.date)}` : ''}.`;
  if (d.kind === 'postergado') return `${partido} se postergó.`;
  if (d.kind === 'cambio') return detalle ? `${partido} cambió: ${detalle}.` : `${partido} quedó sin día, hora ni cancha.`;
  return `${partido} ya está programado: ${detalle}.`;
}

const REMINDER_TEXT = {
  cargar:    (w) => `Falta cargar el resultado del amistoso${w}`,
  responder: (w) => `Te toca revisar el resultado del amistoso${w}`,
  segundo:   (w) => `El amistoso${w} sigue sin resultado. A los 30 días vence y no suma`,
};

const FRIENDLY_TEXT = {
  friendly_added:     (a, w) => `${a} te sumó a un amistoso${w}`,
  friendly_joined:    (a, w) => `${a} se sumó a tu amistoso${w}`,
  friendly_left:      (a, w) => `${a} dejó tu amistoso${w}`,
  friendly_removed:   (a, w) => `${a} te quitó del amistoso${w}`,
  friendly_full:      (a, w) => `El amistoso${w} ya tiene los 4 jugadores`,
  friendly_updated:   (a, w) => `${a} cambió el horario o la cancha del amistoso${w}`,
  friendly_proposal:  (a, w) => `${a} cargó un resultado del amistoso${w}. Revisalo para que sume`,
  friendly_confirmed: (a, w) => `Se confirmó el resultado del amistoso${w}`,
  friendly_cancelled: (a, w) => `${a} canceló el amistoso${w}`,
  friendly_reminder:  (a, w, n) => (REMINDER_TEXT[n?.body] ?? REMINDER_TEXT.cargar)(w),
};

export const isFriendlyNotif = (n) => Boolean(n?.type && FRIENDLY_TEXT[n.type]);
export const friendlyHref = (n) => (n?.entity_id ? `/amistoso/${n.entity_id}` : null);

/** "del 20/11 19:00 en Pádel Norte", con lo que haya. */
function friendlyWhen(n) {
  const d = n.friendly_date ? String(n.friendly_date).slice(0, 10) : null;
  const fecha = d ? `${d.slice(8, 10)}/${d.slice(5, 7)}` : null;
  const hora = n.friendly_time ? String(n.friendly_time).slice(0, 5) : null;
  const cuando = [fecha, hora].filter(Boolean).join(' ');
  return `${cuando ? ` del ${cuando}` : ''}${n.friendly_club_name ? ` en ${n.friendly_club_name}` : ''}`;
}

export function friendlyText(n) {
  const fn = FRIENDLY_TEXT[n?.type];
  return fn ? fn(actor(n), friendlyWhen(n), n) : null;
}

const BY_TYPE = {
  registration_received: registrationText,
  registration_partner:  registrationText,
  registration_decided:  registrationText,
  registration_refund_failed: registrationText,
  commission_due:     (n) => `Tenés comisiones por pagar de ${n.body ?? 'un torneo'}. Pagalas en Torneos › Cobros.`,
  follow:             (n) => `${actor(n)} te empezó a seguir`,
  invitation:         (n) => `${actor(n)} te invitó a unirte a ${grupo(n)}${n.player_name ? ` como ${n.player_name}` : ''}`,
  join_request:       (n) => `${actor(n)} solicitó unirse a ${torneoConCategoria(n)}`,
  join_request_decided: claimText,
  match_scheduled:    matchText,
  achievement_unlocked: achievementText,
  collab_invite:      (n) => `${actor(n)} te invitó a co-organizar ${grupo(n)}`,
  club_staff_invite:  (n) => `${actor(n)} te invitó a ser encargado de ${n.body ?? 'un club'}`,
  club_staff_joined:  (n) => `${actor(n)} ahora es encargado de tu club: ${n.body ?? ''}`.trim(),
  club_trial_ending:  (n) => clubPlanText(n),
  club_plan_request:  (n) => clubPlanText(n),
  club_plan_granted:  (n) => clubPlanText(n),
  ownership_transfer: (n) => `${actor(n)} quiere transferirte ${grupo(n)}`,
  ownership_received: (n) => `Ahora sos el dueño de ${grupo(n)}`,
  player_unlinked:    (n) => `${actor(n)} te desvinculó de ${grupo(n)}`,
  new_tournament:     (n) => `${actor(n)} creó ${n.tournament_name ?? 'un torneo'} en ${grupo(n)}`,
  club_tournament_signup: (n) => `Abrió la inscripción de ${n.tournament_name ?? 'un torneo'} en ${n.body ?? 'un club que seguís'}`,
  club_request:       ()  => 'Novedades sobre tu solicitud de club',
  club_claim:         (n) => n.body ?? 'Novedades sobre tu reclamo de club',
  premium_claim:      ()  => 'Tenés un código premium para reclamar',
  admin_message:      (n) => n.body ?? 'Mensaje del equipo',
  booking_decided:    (n) => n.body ?? 'Novedades sobre tu turno',
  booking_requested:  (n) => n.body ?? 'Nueva solicitud de turno',
  fixed_turn_created: (n) => n.body ?? 'Tenés un turno fijo nuevo',
  fixed_turn_absence: (n) => n.body ?? 'Un turno fijo avisó que no viene',
  booking_cancelled:  (n) => n.body ?? 'Se canceló una reserva',
  ...Object.fromEntries(Object.keys(FRIENDLY_TEXT).map((t) => [t, friendlyText])),
};

const MAX = 120;
const clip = (s) => (s.length > MAX ? `${s.slice(0, MAX - 1).trimEnd()}…` : s);

export function notifTitle(n) {
  if (n?.type === 'admin_message') return n.title ?? 'Mensaje del equipo';
  if (n?.type === 'registration_received') return 'Inscripción nueva';
  if (n?.type === 'registration_partner')  return 'Te inscribieron';
  if (n?.type === 'registration_decided')  return 'Tu inscripción';
  if (n?.type === 'registration_refund_failed') return 'Reintegro pendiente';
  if (n?.type === 'commission_due') return 'Comisiones por pagar';
  if (isFriendlyNotif(n)) return 'Amistoso';
  if (isMatchNotif(n)) return 'Tu partido';
  if (isAchievementNotif(n)) return 'Logros';
  if (isClaimNotif(n)) return n.title === 'accepted' ? 'Solicitud aprobada' : 'Solicitud rechazada';
  return 'Notificación nueva';
}

/** Prueba por terminar, pedido del plan (al admin) y plan cargado. */
export function clubPlanText(n) {
  if (n.type === 'club_trial_ending') return n.body === '1' ? 'Tu prueba del plan Club termina mañana. Pedí el plan desde el panel del club.' : 'Tu prueba del plan Club termina en menos de una semana. Pedí el plan desde el panel del club.'
  if (n.type === 'club_plan_request') return `${actor(n)} pidió el plan Club para ${n.body ?? 'su club'}`
  if (n.type === 'club_plan_price') {
    const d = (() => { try { return JSON.parse(n.body) } catch { return {} } })()
    const $ = (v) => `$${Number(v ?? 0).toLocaleString('es-AR')}`
    return `Cambiaron las canchas o los precios de ${d.club ?? 'un club'}: su abono pasa de ${$(d.from)} a ${$(d.to)} al renovarlo.`
  }
  return `Ya tenés el plan Club ${n.body === 'annual' ? 'anual' : 'mensual'}. Caja, bar, stock y encargados quedan activos.`
}

export function clubPlanHref(n) {
  if (n.type === 'club_plan_request') return '/admin/clubs/plan'
  if (n.type === 'club_plan_price') return n.entity_id ? `/admin/users?u=${n.entity_id}` : '/admin/users'
  return n.entity_id ? `/club/${n.entity_id}/panel` : null
}

export function notifSummary(n) {
  if (!n) return '';
  const fn = BY_TYPE[n.type];
  return clip(fn ? fn(n) : 'Tenés una notificación nueva');
}

// Avisos para quien gestiona el club van al panel; los del jugador, al club
const PANEL_TYPES = new Set(['booking_requested', 'booking_cancelled', 'fixed_turn_absence'])
export const bookingNotifHref = (n) => (PANEL_TYPES.has(n.type) ? `/club/${n.entity_id}/panel` : `/club/${n.entity_id}?tab=reservar`)
