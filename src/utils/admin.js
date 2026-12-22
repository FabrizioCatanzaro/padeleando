// Textos y reglas puras del panel de admin. Tests en test/admin.test.js.

const DAY = 86_400_000;

export function haceCuanto(date, now = Date.now()) {
  if (!date) return 'nunca'
  const diff = now - new Date(date).getTime()
  const min = Math.floor(diff / 60_000)
  if (min < 2) return 'ahora'
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `hace ${h} h`
  const d = Math.floor(h / 24)
  if (d === 1) return 'ayer'
  if (d < 7) return `hace ${d} días`
  if (d < 30) { const s = Math.floor(d / 7); return s === 1 ? 'hace 1 semana' : `hace ${s} semanas` }
  if (d < 365) { const m = Math.floor(d / 30); return m === 1 ? 'hace 1 mes' : `hace ${m} meses` }
  return new Date(date).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' })
}

export const diasDesde = (date, now = Date.now()) => (date ? Math.floor((now - new Date(date).getTime()) / DAY) : null)

export const fecha = (date) =>
  date ? new Date(date).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—'

export const fechaCorta = (date) => {
  if (!date) return '—'
  const s = String(date)
  const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T12:00:00-03:00`) : new Date(date)
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
}

export const pesos = (n) => `$ ${Math.round(Number(n) || 0).toLocaleString('es-AR')}`

export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`

// Ítems de "Para revisar", en el orden en que conviene resolverlos.
export function inboxItems(inbox, now = Date.now()) {
  if (!inbox) return []
  const out = []
  const { requests, claims, plan_requests: planes, refunds_failed: refunds = [], overdue = [] } = inbox
  if (requests?.count > 0) {
    const nuevas = requests.count - (requests.edits ?? 0)
    const partes = [nuevas > 0 && plural(nuevas, 'alta nueva', 'altas nuevas'), requests.edits > 0 && plural(requests.edits, 'edición', 'ediciones')].filter(Boolean)
    out.push({
      key: 'requests', tone: 'brand', to: '/admin/clubs/requests', action: 'Revisar',
      title: plural(requests.count, 'solicitud de club', 'solicitudes de club'),
      detail: `${partes.join(' y ')} · la más vieja, ${haceCuanto(requests.oldest, now)}`,
    })
  }
  if (claims?.count > 0) {
    out.push({
      key: 'claims', tone: 'brand', to: '/admin/clubs/claims', action: 'Revisar',
      title: plural(claims.count, 'reclamo de club', 'reclamos de club'),
      detail: claims.count === 1 && claims.club ? `Por ${claims.club} · ${haceCuanto(claims.oldest, now)}` : `El más viejo, ${haceCuanto(claims.oldest, now)}`,
    })
  }
  if (planes?.count > 0) {
    out.push({
      key: 'plan_requests', tone: 'brand', to: '/admin/clubs/plan', action: 'Contactar',
      title: plural(planes.count, 'pedido del plan Club', 'pedidos del plan Club'),
      detail: planes.count === 1 && planes.club ? `${planes.club} · ${haceCuanto(planes.oldest, now)}` : `El más viejo, ${haceCuanto(planes.oldest, now)}`,
    })
  }
  if (refunds.length > 0) {
    const total = refunds.reduce((a, r) => a + r.count, 0)
    out.push({
      key: 'refunds', tone: 'danger', to: `/view/${refunds[0].id}`, action: 'Ver',
      title: plural(total, 'reintegro fallido', 'reintegros fallidos'),
      detail: refunds.length === 1 ? `${refunds[0].name} · la cuenta del organizador no tenía saldo` : `En ${refunds.length} torneos`,
    })
  }
  if (overdue.length > 0) {
    const first = overdue[0]
    const dias = diasDesde(first.due_at, now)
    out.push({
      key: 'overdue', tone: 'warn', to: `/admin/tournaments?q=${encodeURIComponent(first.username)}`, action: 'Ver',
      title: plural(overdue.length, 'liquidación vencida', 'liquidaciones vencidas'),
      detail: overdue.length === 1
        ? `@${first.username} debe ${pesos(first.due)} desde hace ${plural(dias, 'día', 'días')} · no puede crear torneos`
        : `${pesos(overdue.reduce((a, s) => a + Number(s.due), 0))} en total`,
    })
  }
  return out
}

const FEED = {
  user:       (i) => ['creó su cuenta', i.name],
  tournament: (i) => ['creó el torneo', i.username ? `@${i.username}` : 'Alguien', i.name],
  club_new:   (i) => ['pidió dar de alta', i.username ? `@${i.username}` : 'Alguien', i.name],
  club_edit:  (i) => ['pidió editar', i.username ? `@${i.username}` : 'Alguien', i.name],
  club_claim: (i) => ['reclamó', i.username ? `@${i.username}` : 'Alguien', i.name],
}

// "Martina Ruiz creó su cuenta", "@sofib creó el torneo Suma 11".
export function feedLine(item) {
  const f = FEED[item.kind]
  if (!f) return null
  const [verbo, quien, que] = f(item)
  return { who: quien, text: que ? `${verbo} ${que}` : verbo }
}

export function userActivity(u) {
  if (u.groups_count > 0) {
    return {
      main: `Organiza ${plural(u.groups_count, 'categoría', 'categorías')}`,
      sub: [plural(u.tournaments_count, 'torneo', 'torneos'), u.clubs_count > 0 && plural(u.clubs_count, 'club', 'clubes')].filter(Boolean).join(' · '),
    }
  }
  if (u.playing_groups > 0) {
    return { main: `Juega en ${plural(u.playing_groups, 'categoría', 'categorías')}`, sub: u.friendlies_count > 0 ? plural(u.friendlies_count, 'amistoso', 'amistosos') : '' }
  }
  if (u.friendlies_count > 0) return { main: plural(u.friendlies_count, 'amistoso', 'amistosos'), sub: '' }
  if (u.clubs_count > 0) return { main: `Dueño de ${plural(u.clubs_count, 'club', 'clubes')}`, sub: '' }
  return { main: 'Sin actividad', sub: '' }
}

export function formatLabel(t) {
  if (t.format === 'copa') return t.copa_mode === 'zonas' ? 'Copa · grupos' : 'Copa · cuadro'
  if (t.format === 'americano') return 'Americano'
  return t.mode === 'pairs' ? 'Liga · parejas' : 'Liga'
}

// Estado del torneo para la lista: tono y texto.
export function tournamentState(t) {
  if (t.is_live) return { tone: 'live', label: 'En vivo' }
  if (t.status === 'finished') return { tone: 'off', label: 'Finalizado' }
  if (t.signup_open) {
    const cap = t.signup_capacity ? ` · ${t.registrations} de ${t.signup_capacity}` : t.registrations ? ` · ${t.registrations}` : ''
    return { tone: 'signup', label: `Inscripción${cap}` }
  }
  if (t.matches_played > 0) return { tone: 'on', label: 'En curso' }
  return { tone: 'off', label: 'Sin arrancar' }
}

export function settlementLabel(t) {
  if (t.settlement === 'paid') return { tone: 'off', label: 'Liquidado' }
  if (t.settlement === 'overdue') return { tone: 'danger', label: 'Liquidación vencida' }
  if (t.settlement === 'pending') return { tone: 'warn', label: 'Liquidación pendiente' }
  if (t.signup_online) return { tone: 'on', label: 'Online' }
  return null
}

export const SEGMENT_PLANS = [
  { value: 'free', label: 'Gratis' },
  { value: 'jugador_plus', label: 'Jugador+' },
  { value: 'organizador', label: 'Organizador' },
  { value: 'combo', label: 'Combo' },
  { value: 'club', label: 'Club' },
]

export const SEGMENT_ROLES = [
  { value: 'organizadores', label: 'Organizadores' },
  { value: 'jugadores', label: 'Jugadores' },
  { value: 'clubes', label: 'Dueños de club' },
  { value: 'inscripcion', label: 'Con inscripción abierta' },
]

const labelOf = (list, v) => list.find((x) => x.value === v)?.label ?? v

// A quién le llegó un envío del historial, con los envíos viejos incluidos.
export function broadcastAudience(b) {
  if (b.target === 'all') return `Todos · ${b.recipients}`
  if (b.target === 'free') return `Gratis · ${b.recipients}`
  if (b.target === 'premium') return `Con plan · ${b.recipients}`
  if (b.target === 'plan') return `${(b.segment?.plans ?? []).map((p) => labelOf(SEGMENT_PLANS, p)).join(', ')} · ${b.recipients}`
  if (b.target === 'role') return `${(b.segment?.roles ?? []).map((r) => labelOf(SEGMENT_ROLES, r)).join(', ')} · ${b.recipients}`
  if (b.recipients === 1 && b.target_user_name) return b.target_user_name
  return plural(b.recipients, 'persona', 'personas')
}

export function segmentBody(target, { plans = [], roles = [], users = [] } = {}) {
  if (target === 'plan') return { target, plans }
  if (target === 'role') return { target, roles }
  if (target === 'user') return { target, user_ids: users.map((u) => u.id) }
  return { target: 'all' }
}

export const segmentReady = (body) =>
  body.target === 'all' || (body.plans?.length ?? body.roles?.length ?? body.user_ids?.length ?? 0) > 0

const ACTIONS = {
  grant_plan:     (d) => `Otorgó ${d?.plan ?? 'un plan'}${d?.days ? ` por ${d.days} días` : d?.mercado_pago ? ' con Mercado Pago' : ''}`,
  extend_plan:    (d) => `Extendió el plan ${d?.days ?? ''} días`.replace('  ', ' '),
  revoke_plan:    (d) => `Revocó ${d?.plan ?? 'el plan'}`,
  set_gender:     () => 'Corrigió el género',
  allow_username: () => 'Habilitó el cambio de usuario',
  delete_user:    () => 'Borró la cuenta',
}

export const actionText = (a) => (ACTIONS[a.action] ?? (() => a.action))(a.detail)

const isoDay = (t) => new Date(t - 3 * 60 * 60 * 1000).toISOString().slice(0, 10)

/** Formulario del abono del plan Club: hoy por defecto y el monto sugerido. */
export function clubGrantForm(request, now = Date.now()) {
  return { billing_period: 'monthly', starts_at: isoDay(now), amount: String(request?.suggested_amount ?? '') }
}

export function clubGrantError(form, now = Date.now()) {
  if (!form.starts_at) return 'Elegí la fecha de inicio'
  if (form.starts_at > isoDay(now)) return 'La fecha de inicio no puede ser futura'
  if (!(Number(form.amount) > 0)) return 'Poné el monto del abono'
  const start = Date.parse(`${form.starts_at}T00:00:00-03:00`)
  const months = form.billing_period === 'annual' ? 12 : 1
  const end = new Date(start); end.setMonth(end.getMonth() + months)
  if (end.getTime() <= now) return 'Con esa fecha de inicio el período ya terminó'
  if (now - start > 366 * DAY) return 'La fecha de inicio es de hace más de un año'
  return null
}

/** "Prueba hasta el 21/1" o "Prueba terminada" para la cuenta del dueño. */
export function trialText(endsAt, now = Date.now()) {
  if (!endsAt) return 'Sin prueba'
  const t = new Date(endsAt)
  return t.getTime() > now ? `Prueba hasta el ${t.getDate()}/${t.getMonth() + 1}` : 'Prueba terminada'
}
