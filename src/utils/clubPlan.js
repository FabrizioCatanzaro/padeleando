import { formatMoney } from './money.js'

const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })

/** Sin plan Club activo: caja, bar, stock, encargados y estadísticas quedan para ver. */
export const planLocked = (club) => !!club?.club_plan?.enabled && !club.club_plan.active

/** Cartel del panel según el plan del club y quién mira. */
export function planBanner(plan, { isOwner = false, price = null, now = Date.now() } = {}) {
  if (!plan?.enabled) return null
  if (plan.via === 'plan') {
    if (!isOwner || !plan.plan_ends_at) return null
    const dias = Math.ceil((new Date(plan.plan_ends_at).getTime() - now) / 86_400_000)
    const abono = plan.plan_amount ? `Abono de ${formatMoney(plan.plan_amount)} por ${plan.plan_billing === 'annual' ? 'año' : 'mes'}` : 'Abono'
    return {
      tone: dias <= 7 ? 'premium' : 'ok',
      title: 'Plan Club activo',
      text: `${abono}${plan.plan_starts_at ? ` desde el ${fecha(plan.plan_starts_at)}` : ''} · vence el ${fecha(plan.plan_ends_at)}${dias <= 7 ? '. Te vamos a contactar para renovarlo.' : ''}`,
      canRequest: false,
    }
  }
  const pedido = plan.requested_at ? 'Ya pediste el plan: te vamos a contactar.' : null
  const abono = price ? ` El abono de tu club sería de ${formatMoney(price)} por mes.` : ''
  if (plan.via === 'trial') {
    const d = plan.trial_days_left
    return {
      tone: d <= 7 ? 'premium' : 'brand',
      title: d === 1 ? 'Tu prueba del plan Club termina mañana' : `Plan Club de prueba · te quedan ${d} días`,
      text: pedido ?? `Hasta el ${fecha(plan.trial_ends_at)} tenés caja, bar, stock, encargados y estadísticas.${isOwner ? abono : ''}`,
      canRequest: isOwner && !plan.requested_at,
    }
  }
  return {
    tone: 'danger',
    title: plan.trial_ends_at ? 'Terminó tu prueba del plan Club' : 'Tu club no tiene el plan Club',
    text: pedido ?? `Podés ver la caja, los cierres y el stock y cerrar una caja abierta, pero no cargar nada nuevo.${isOwner ? abono : ''}`,
    canRequest: isOwner && !plan.requested_at,
  }
}
