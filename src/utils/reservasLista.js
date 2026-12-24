// Panel › Reservas en lista: qué entra en cada lista, el orden y los grupos por día
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const LISTAS = [['proximas', 'Próximas'], ['pendientes', 'Pendientes'], ['confirmadas', 'Confirmadas'], ['rechazadas', 'Rechazadas'], ['pasadas', 'Pasadas'], ['fijos', 'Turnos fijos']]

const REGLA = {
  proximas: (g, t) => g.date >= t && g.status !== 'rejected',
  pendientes: (g, t) => g.date >= t && (g.status === 'pending' || g.status === 'awaiting_payment'),
  confirmadas: (g, t) => g.date >= t && g.status === 'confirmed',
  rechazadas: (g) => g.status === 'rejected',
  pasadas: (g, t) => g.date < t && g.status !== 'rejected',
}
const key = (g) => `${g.date} ${g.startTime}`

/** Reservas de una lista con el buscador, agrupadas por día; las pasadas y rechazadas de la más nueva a la más vieja. */
export function listaReservas(groups, { lista, q = '', today }) {
  const counts = { pendientes: groups.filter((g) => REGLA.pendientes(g, today)).length }
  const regla = REGLA[lista]
  if (!regla) return { dias: [], counts, total: 0 }
  const needle = norm(q.trim())
  const desc = lista === 'pasadas' || lista === 'rechazadas'
  const list = groups.filter((g) => regla(g, today) && (!needle || norm(g.guest_name).includes(needle)))
    .sort((a, b) => (desc ? key(b).localeCompare(key(a)) : key(a).localeCompare(key(b))))
  const dias = []
  for (const g of list) {
    const last = dias[dias.length - 1]
    if (last && last[0] === g.date) last[1].push(g)
    else dias.push([g.date, [g]])
  }
  return { dias, counts, total: list.length }
}
