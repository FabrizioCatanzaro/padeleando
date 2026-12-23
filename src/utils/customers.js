import { formatMoney } from './money.js'

// Cuenta corriente de clientes; reglas puras

/** Lo que le queda por cargar antes del límite; null sin límite. */
export const creditLeft = (c) => (c?.credit_limit == null ? null : Math.max(0, c.credit_limit - (c.balance ?? 0)))

/** Texto del cliente en el selector: "Diego · debe $46.000". */
export const customerOption = (c) => `${c.name}${c.balance > 0 ? ` · debe ${formatMoney(c.balance)}` : ''}`

/** Por qué no se puede cargar este monto a la cuenta del cliente, o null. */
export function chargeError(c, amount) {
  if (!c) return 'Elegí a qué cliente cargarlo'
  const left = creditLeft(c)
  if (left != null && amount > left) return `Supera el límite de ${c.name}: puede cargar hasta ${formatMoney(left)}`
  return null
}

/** ¿Algún medio elegido es cuenta corriente? */
export const usesAccount = (ids, methods) => ids.some((id) => methods.find((m) => m.id === id)?.kind === 'account')

/** Ítem de la cuenta del cliente: cargo o pago. */
export function customerMoveText(m) {
  if (m.kind === 'payment') return { title: m.register_name ? `Pago${m.method_name ? ` en ${m.method_name.toLowerCase()}` : ''} · ${m.register_name}` : 'Pago por fuera de la caja', sign: -1 }
  return { title: m.note || (m.ref_type === 'tab' ? 'Cuenta del bar' : 'Venta'), sign: 1 }
}

/** El resumen para mandar por WhatsApp: saldo y los últimos cargos y pagos. */
export function whatsappSummary(c, moves, club, fmtDay) {
  const lines = [`Hola ${c.name.split(' ')[0]}, te paso el resumen de tu cuenta en ${club}.`, '']
  for (const m of moves.slice(0, 8)) {
    const t = customerMoveText(m)
    lines.push(`${fmtDay(m.created_at)} · ${t.title}: ${t.sign < 0 ? '−' : ''}${formatMoney(m.amount)}`)
  }
  lines.push('', `Saldo: ${formatMoney(c.balance)}`)
  return lines.join('\n')
}

/** Link de WhatsApp al número del cliente (Argentina si no trae código) con el texto armado; null sin número. */
export function whatsappLink(phone, text) {
  let digits = String(phone ?? '').replace(/\D/g, '').replace(/^0+/, '')
  if (digits.length < 8) return null
  if (!digits.startsWith('549')) digits = digits.startsWith('54') ? `549${digits.slice(2)}` : `549${digits}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
