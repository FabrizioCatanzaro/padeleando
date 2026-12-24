import { useEffect, useMemo, useState } from 'react'
import { Search, Smartphone, UserPen } from 'lucide-react'
import { api } from '../../../utils/api'
import { arToday } from '../../../utils/purchases'
import { groupBookings, metodoReserva, pagoCorto } from '../../../utils/bookings'
import { listaReservas, LISTAS } from '../../../utils/reservasLista'
import { addDaysStr } from '../../Club/scheduleGrid'
import { useToast } from '../../../context/useToast'
import TurnosFijos from '../../Club/TurnosFijos/TurnosFijos'
import Btn from '../../shared/Btn'
import ReservaDetalle from '../ReservaDetalle'

const chip = (on) => `shrink-0 min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer inline-flex items-center gap-1.5 ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`
const ESTADO = {
  pending: ['Por confirmar', 'text-premium border-premium/60'],
  awaiting_payment: ['Pagando', 'text-brand border-brand/60'],
  confirmed: ['Confirmada', 'text-green border-green/50'],
  rejected: ['Rechazada', 'text-danger border-danger/50'],
}
const diaLargo = (d, today) => {
  const s = new Date(`${d}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  const t = s.charAt(0).toUpperCase() + s.slice(1)
  return d === today ? `Hoy · ${s}` : d === addDaysStr(today, 1) ? `Mañana · ${s}` : t
}

// Panel › Reservas: la lista para gestionar, con pendientes, buscador y el detalle de cada reserva
export default function Reservas({ club }) {
  const today = arToday()
  const { showToast } = useToast()
  const [lista, setLista] = useState('proximas')
  const [q, setQ] = useState('')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)
  const [detalle, setDetalle] = useState(null)
  const [busy, setBusy] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.bookings.manage(club.id, { from: addDaysStr(today, -30), to: addDaysStr(today, 90) })
      .then((r) => { if (alive) { setRows(r); setError(null) } })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id, reload, today])

  const groups = useMemo(() => groupBookings(rows ?? []), [rows])
  const { dias, counts, total } = useMemo(() => listaReservas(groups, { lista, q, today }), [groups, lista, q, today])
  const abierta = detalle ? groups.find((g) => g.group_id === detalle) : null

  async function confirmar(g) {
    setBusy(g.group_id)
    try { await api.clubs.bookings.decide(club.id, g.group_id, { status: 'confirmed' }); showToast(`Turno de ${g.guest_name} confirmado`); setReload((n) => n + 1) }
    catch (e) { showToast(e.message, 'error') } finally { setBusy(null) }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Reservas</h1>
          <p className="m-0 mt-1 text-[14px] text-secondary">Para ver los turnos por día y hora, usá la Agenda.</p>
        </div>
        {lista !== 'fijos' && (
          <label className="relative flex items-center w-full sm:w-72">
            <Search size={16} className="absolute left-3 text-dim pointer-events-none" aria-hidden="true" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre"
              className={`w-full h-11 rounded-lg border bg-surface text-white pl-9 pr-3 text-[14px] outline-none ${q ? 'border-brand' : 'border-border-mid focus:border-brand'}`} />
          </label>
        )}
      </div>

      <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] -mx-1 px-1" role="group" aria-label="Lista">
        {LISTAS.map(([id, label]) => (
          <button key={id} type="button" className={chip(lista === id)} aria-pressed={lista === id} onClick={() => setLista(id)}>
            {label}{counts[id] > 0 && <span className={lista === id ? '' : id === 'pendientes' ? 'text-premium' : 'text-secondary'}>{counts[id]}</span>}
          </button>
        ))}
      </div>

      {lista === 'fijos' ? <TurnosFijos club={club} /> : (
        <>
          {error && <p role="alert" className="m-0 text-sm text-danger">{error}</p>}
          {!rows && !error && <div className="h-[360px] rounded-2xl bg-surface animate-pulse" aria-hidden="true" />}
          {rows && !total && (
            <p className="m-0 rounded-2xl border border-border-mid bg-surface px-4 py-6 text-[14px] text-secondary text-center">
              {q.trim() ? `No hay reservas de «${q.trim()}» en esta lista.` : 'No hay reservas en esta lista.'}
            </p>
          )}
          {dias.map(([d, gs]) => (
            <section key={d} aria-label={diaLargo(d, today)} className="flex flex-col gap-2">
              <h2 className="m-0 text-[13px] font-bold tracking-wider uppercase text-secondary">{diaLargo(d, today)}</h2>
              <ul className="list-none m-0 p-0 rounded-2xl border border-border-mid bg-surface overflow-hidden">
                {gs.map((g) => <Fila key={g.group_id} g={g} busy={busy === g.group_id} onOpen={() => setDetalle(g.group_id)} onConfirm={() => confirmar(g)} />)}
              </ul>
            </section>
          ))}
          {rows && total > 0 && <p className="m-0 text-[12px] text-dim">Muestra del {addDaysStr(today, -30).split('-').reverse().slice(0, 2).join('/')} al {addDaysStr(today, 90).split('-').reverse().slice(0, 2).join('/')}.</p>}
        </>
      )}

      {abierta && <ReservaDetalle club={club} block={{ group: abierta }} onClose={() => setDetalle(null)} onChanged={() => setReload((n) => n + 1)} />}
    </div>
  )
}

function Fila({ g, busy, onOpen, onConfirm }) {
  const metodo = metodoReserva(g)
  const [estado, cls] = ESTADO[g.status] ?? ESTADO.confirmed
  const pago = pagoCorto(g)
  const Icono = metodo.app ? Smartphone : UserPen
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 border-t border-border first:border-t-0">
      <button type="button" onClick={onOpen} className="flex-[1_1_320px] min-w-0 bg-transparent border-0 p-0 text-left cursor-pointer flex items-center gap-3.5 group">
        <span className="w-[112px] shrink-0">
          <span className="block font-condensed font-bold text-[16px] text-white tabular-nums whitespace-nowrap">{g.startTime}–{g.endTime}</span>
          <span className="block text-[12px] text-secondary truncate">{g.court_name ?? 'Sin cancha'}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-white truncate group-hover:text-brand">{g.guest_name}{g.user_username && <span className="font-normal text-secondary"> · @{g.user_username}</span>}</span>
          <span className="flex items-center gap-1.5 text-[13px] text-secondary min-w-0">
            <Icono size={13} className={`shrink-0 ${metodo.app ? 'text-cyan' : 'text-soft'}`} aria-hidden="true" />
            <span className="shrink-0">{metodo.app ? 'App' : 'Manual'}</span>
            {pago && <span className="truncate">· {pago}</span>}
          </span>
          {g.status === 'pending' && g.other_pending_count > 0 && <span className="block text-[12px] text-premium">Hay {g.other_pending_count} pedido{g.other_pending_count === 1 ? '' : 's'} más para este horario</span>}
        </span>
      </button>
      <span className={`shrink-0 text-[11px] font-bold tracking-wider uppercase rounded border px-1.5 py-0.5 ${cls}`}>{estado}</span>
      {g.status === 'pending' && (
        <span className="shrink-0 flex gap-2">
          <Btn size="sm" variant="primary" className="min-h-10" loading={busy} onClick={onConfirm}>Confirmar</Btn>
          <Btn size="sm" className="min-h-10" onClick={onOpen}>Ver</Btn>
        </span>
      )}
    </li>
  )
}
