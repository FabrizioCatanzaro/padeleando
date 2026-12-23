import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { MoonStar, Plus, Repeat } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { formatMoney } from '../../utils/money'
import { courtFloorColor, courtWallColor, courtSummary } from '../../utils/clubProfile'
import { isDark } from '../../utils/bookingPrice'
import Btn from '../shared/Btn'
import { parseScheduleToGrid, businessDaySlots, businessToday, addDaysStr, dayGridIndex, DAYS } from '../Club/scheduleGrid'
import { closureOn, closureNotice } from '../../utils/clubClosures'
import OtraFecha from '../Club/OtraFecha'
import BookingManualBlockModal from '../Club/BookingManualBlockModal'
import TurnoFijoModal from '../Club/TurnosFijos/TurnoFijoModal'
import { fechaCorta } from '../Club/TurnosFijos/fijos'
import { agendaBlocks, agendaKpis, busyCells } from './agendaBlocks'
import ReservaDetalle from './ReservaDetalle'
import NuevaReservaModal from './NuevaReservaModal'

const Calendario = lazy(() => import('./Calendario/Calendario'))
const VISTAS = [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']]

const PANEL_HORIZON = 180
const KIND = {
  fijo: { tag: 'Fijo', cls: 'bg-cyan/12 border-cyan text-cyan', row: 'border-cyan/50 bg-cyan/5' },
  eventual: { tag: 'Eventual', cls: 'bg-border-mid border-border-strong text-secondary', row: 'border-border-mid bg-surface' },
  pendiente: { tag: 'Por confirmar', cls: 'bg-premium/5 border-dashed border-premium text-premium', row: 'border-dashed border-premium bg-transparent' },
  pagando: { tag: 'Pagando', cls: 'bg-brand/5 border-dashed border-brand text-brand', row: 'border-dashed border-brand bg-transparent' },
}
const nowKey = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
const largo = (date) => {
  const s = new Date(`${date}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

// Agenda del día para el dueño y los encargados de reservas
export default function Agenda({ club }) {
  const { showToast } = useToast()
  const grid = useMemo(() => parseScheduleToGrid(club.schedule), [club.schedule])
  const dates = useMemo(() => {
    const first = businessToday(grid)
    return Array.from({ length: PANEL_HORIZON }, (_, i) => addDaysStr(first, i))
  }, [grid])
  const [date, setDate] = useState(dates[0])
  const [reload, setReload] = useState(0)
  const [fetched, setFetched] = useState({ key: null, data: null, error: null })
  const [detalle, setDetalle] = useState(null)
  const [manual, setManual] = useState(null)
  const [nueva, setNueva] = useState(false)
  const [fijo, setFijo] = useState(false)
  const [now] = useState(nowKey)
  const [vista, setVista] = useState('dia')

  const fetchKey = `${date}|${reload}`
  useEffect(() => {
    let alive = true
    api.clubs.agenda(club.id, date)
      .then((data) => { if (alive) setFetched({ key: fetchKey, data, error: null }) })
      .catch((e) => { if (alive) setFetched({ key: fetchKey, data: null, error: e.message }) })
    return () => { alive = false }
  }, [club.id, date, fetchKey])
  const data = fetched.key?.startsWith(`${date}|`) ? fetched.data : null
  const refresh = () => setReload((n) => n + 1)

  const courts = useMemo(() => (club.courts_list ?? []).filter((c) => c.active).map((c) => ({
    ...c, displayName: c.name, floorColor: courtFloorColor(c), wallColor: courtWallColor(c), summary: courtSummary(c).join(' · '),
  })), [club.courts_list])
  const slots = useMemo(() => (grid ? businessDaySlots(grid, date, club.slot_minutes) : []), [grid, date, club.slot_minutes])
  const blocks = useMemo(() => (data ? agendaBlocks(data, slots) : []), [data, slots])
  const kpis = agendaKpis(blocks, courts.length, slots.length, data?.pending?.length ?? 0)
  const today = dates[0]
  const cierre = closureOn(club.closures, date)

  function openFree(court, i) {
    const busy = busyCells(blocks, court.id)
    const n = i + 1 < slots.length && !busy.has(i + 1) && !isDark(court, slots[i + 1].time) ? 2 : 1
    setManual({ court, slots: slots.slice(i, i + n) })
  }

  async function liberarAviso(a) {
    try {
      await api.clubs.fixedTurns.date(club.id, a.turn_id, a.date, 'release')
      showToast(`Se liberó el ${fechaCorta(a.date)} para otras reservas`)
      refresh()
    } catch (e) { showToast(e.message, 'error') }
  }

  async function confirmar(groupId) {
    try {
      await api.clubs.bookings.decide(club.id, groupId, { status: 'confirmed' })
      showToast('Turno confirmado')
      refresh()
    } catch (e) { showToast(e.message, 'error') }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div>
            <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Agenda</h1>
            {vista === 'dia' && <p className="m-0 mt-1 text-[14px] text-secondary">{date === today ? 'Hoy · ' : ''}{largo(date)}</p>}
          </div>
          <div role="group" aria-label="Vista" className="inline-flex rounded-full border border-border-strong p-0.5">
            {VISTAS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={vista === id} onClick={() => setVista(id)}
                className={`min-h-9 px-3.5 rounded-full border-0 text-[14px] font-semibold cursor-pointer ${vista === id ? 'bg-white text-base' : 'bg-transparent text-content hover:text-white'}`}>{label}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <Btn size="md" icon={Repeat} onClick={() => setFijo(true)}>Turno fijo</Btn>
          <Btn size="md" variant="primary" icon={Plus} onClick={() => setNueva(true)} disabled={!slots.length || !courts.length}>Nueva reserva</Btn>
        </div>
      </div>

      {vista !== 'dia' ? (
        <Suspense fallback={<div className="h-[420px] rounded-2xl bg-surface animate-pulse" aria-hidden="true" />}>
          <Calendario club={club} vista={vista} onDay={(d) => { setDate(dates.includes(d) ? d : dates[0]); setVista('dia') }} />
        </Suspense>
      ) : (<>
      <div className="flex gap-1.5 items-stretch min-w-0">
        <div role="tablist" aria-label="Día" className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0">
          {dates.slice(0, 7).map((dt, i) => {
            const on = dt === date
            return (
              <button key={dt} type="button" role="tab" aria-selected={on} onClick={() => setDate(dt)}
                className={`shrink-0 w-14 py-2 rounded-[11px] text-center cursor-pointer border transition-colors ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:text-white'}`}>
                <span className="block text-[12px]">{i === 0 ? 'Hoy' : DAYS[dayGridIndex(dt)].abbr}</span>
                <span className={`block font-condensed font-black text-[17px] mt-0.5 ${!on && closureOn(club.closures, dt)?.kind === 'closed' ? 'text-danger line-through' : ''}`}>{Number(dt.slice(8))}</span>
              </button>
            )
          })}
        </div>
        <div className="pb-1"><OtraFecha dates={dates} selected={date} onSelect={setDate} isOpenDay={(dt) => !grid || grid[dayGridIndex(dt)].open} /></div>
      </div>

      {cierre && (
        <p className={`m-0 rounded-lg border px-3.5 py-2.5 text-[14px] font-semibold ${cierre.kind === 'closed' ? 'border-danger/40 bg-danger/10 text-danger' : 'border-premium/40 bg-premium/10 text-premium'}`}>
          Día especial: {closureNotice(cierre)}. Los jugadores no pueden reservar fuera de ese horario.
        </p>
      )}

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 m-0">
        {[
          ['Turnos', kpis.turnos], ['Ocupación', `${kpis.ocupacion} %`], ['Por confirmar', kpis.porConfirmar], ['Cobrado por la app', formatMoney(kpis.cobrado)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border-mid bg-surface px-4 py-3">
            <dt className="text-[11px] font-mono tracking-widest text-muted uppercase">{k}</dt>
            <dd className="m-0 mt-1 font-condensed font-black text-[24px] text-white tabular-nums">{data ? v : '—'}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col xl:flex-row gap-5 items-start">
        <section aria-label="Turnos del día" className="flex-1 min-w-0 w-full">
          {fetched.error && fetched.key?.startsWith(`${date}|`) && <p role="alert" className="m-0 text-sm text-danger">{fetched.error}</p>}
          {!data && !fetched.error && <div className="h-[320px] rounded-xl bg-surface animate-pulse" aria-hidden="true" />}
          {data && !slots.length && <p className="m-0 text-sm text-secondary">El club está cerrado este día.</p>}
          {data && slots.length > 0 && (
            <>
              <div className="hidden lg:block">
                <Timeline courts={courts} slots={slots} blocks={blocks} now={now} onBlock={setDetalle} onFree={openFree} />
              </div>
              <div className="lg:hidden">
                <Lista blocks={blocks} courts={courts} onBlock={setDetalle} />
              </div>
              <Leyenda />
            </>
          )}
        </section>

        {data && (
          <aside className="w-full xl:w-[320px] shrink-0 flex flex-col gap-4">
            <section aria-labelledby="ag-pend" className="rounded-xl border border-border-mid bg-surface p-4">
              <h2 id="ag-pend" className="m-0 mb-3 text-[12px] font-mono tracking-widest text-muted">POR CONFIRMAR · {data.pending.length}</h2>
              {!data.pending.length && <p className="m-0 text-[13px] text-dim">No hay pedidos esperando.</p>}
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
                {data.pending.slice(0, 8).map((p) => (
                  <li key={p.group_id} className="rounded-lg border border-dashed border-premium/60 px-3 py-2.5">
                    <div className="text-[14px] font-bold text-white">{p.guest_name}{p.court_name ? ` · ${p.court_name}` : ''}</div>
                    <div className="text-[12px] text-secondary mt-0.5">{fechaCorta(p.date)} {p.start} a {p.end}{p.total != null ? ` · ${formatMoney(p.total)}` : ''}</div>
                    <div className="flex gap-2 mt-2">
                      <Btn size="sm" variant="primary" onClick={() => confirmar(p.group_id)}>Confirmar</Btn>
                      <Btn size="sm" onClick={() => { setDate(p.date); setDetalle({ pendingId: p.group_id }) }}>Ver</Btn>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            {data.avisos.length > 0 && (
              <section aria-labelledby="ag-avisos" className="rounded-xl border border-border-mid bg-surface p-4">
                <h2 id="ag-avisos" className="m-0 mb-3 text-[12px] font-mono tracking-widest text-muted">AVISOS DE FALTA</h2>
                <ul className="list-none m-0 p-0 flex flex-col gap-2.5">
                  {data.avisos.map((a) => (
                    <li key={`${a.turn_id}${a.date}`} className="rounded-lg border border-premium/40 bg-premium/10 px-3 py-2.5">
                      <div className="text-[14px] font-bold text-white">{a.who} no viene el {fechaCorta(a.date)}</div>
                      <div className="text-[12px] text-secondary mt-0.5">Turno fijo · {a.court_name} · {a.start} a {a.end}</div>
                      <Btn size="sm" className="mt-2" onClick={() => liberarAviso(a)}>Liberar ese turno</Btn>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        )}
      </div>

      </>)}

      {detalle && (
        <ReservaDetalle club={club} block={detalle.pendingId ? blocks.find((b) => b.id === detalle.pendingId) ?? null : detalle}
          pendingId={detalle.pendingId} onClose={() => setDetalle(null)} onChanged={() => { setDetalle(null); refresh() }} />
      )}
      {manual && (
        <BookingManualBlockModal club={club} courtId={manual.court.id} courtName={manual.court.name} date={manual.slots[0].date}
          slots={manual.slots} court={manual.court} onClose={() => setManual(null)} onBooked={() => refresh()} />
      )}
      {nueva && (
        <NuevaReservaModal courts={courts} slots={slots} blocks={blocks} now={now} onClose={() => setNueva(false)}
          onPick={(court, picked) => { setNueva(false); setManual({ court, slots: picked }) }} />
      )}
      {fijo && (
        <TurnoFijoModal club={club} today={today} onClose={() => setFijo(false)}
          onCreated={() => { setFijo(false); refresh(); showToast('Turno fijo creado') }} />
      )}
    </div>
  )
}

function Leyenda() {
  return (
    <div className="flex flex-wrap gap-3.5 mt-3 text-[12px] text-soft" aria-hidden="true">
      {Object.values(KIND).map((k) => (
        <span key={k.tag} className="inline-flex items-center gap-1.5"><span className={`w-3.5 h-3.5 rounded-sm border ${k.cls}`} />{k.tag}</span>
      ))}
      <span className="inline-flex items-center gap-1.5"><MoonStar size={13} />Sin luz</span>
    </div>
  )
}

// Escritorio: una fila por cancha y una columna por media hora
function Timeline({ courts, slots, blocks, now, onBlock, onFree }) {
  const pct = (i) => `${(i / slots.length) * 100}%`
  const pastCount = slots.filter((s) => `${s.date} ${s.time}` < now).length
  return (
    <div className="rounded-xl border border-border-mid bg-surface overflow-hidden">
      <div className="flex border-b border-border-mid">
        <div className="w-[190px] shrink-0 px-4 py-2.5 text-[12px] text-dim">Cancha</div>
        <div className="relative flex-1 h-9">
          {slots.map((s, i) => s.time.endsWith(':00') && (
            <span key={i} className={`absolute top-2.5 pl-1.5 text-[12px] ${s.nextDay && !slots[i - 1]?.nextDay ? 'text-brand' : 'text-secondary'}`} style={{ left: pct(i) }}>
              {s.time.slice(0, 2)}
            </span>
          ))}
        </div>
      </div>
      {courts.map((c) => {
        const own = blocks.filter((b) => b.court_id === c.id)
        const busy = busyCells(blocks, c.id)
        const darkFrom = slots.findIndex((s) => isDark(c, s.time))
        return (
          <div key={c.id} className="flex border-b border-border last:border-b-0">
            <div className="w-[190px] shrink-0 px-4 py-3 flex gap-2.5">
              <span aria-hidden="true" className="w-2 self-stretch rounded-sm border shrink-0" style={{ background: c.floorColor, borderColor: c.wallColor }} />
              <span className="min-w-0">
                <span className="block text-[14px] font-bold text-white truncate">{c.name}</span>
                <span className="block text-[11px] text-secondary leading-snug line-clamp-2">{c.summary}</span>
              </span>
            </div>
            <div className="relative flex-1 min-h-[68px]">
              {slots.map((s, i) => s.time.endsWith(':00') && <span key={i} aria-hidden="true" className="absolute inset-y-0 border-l border-border" style={{ left: pct(i) }} />)}
              {pastCount > 0 && <span aria-hidden="true" className="absolute inset-y-0 left-0" style={{ width: pct(pastCount), background: 'repeating-linear-gradient(135deg, transparent 0 6px, var(--color-surface-alt) 6px 12px)' }} />}
              {darkFrom >= 0 && (
                <span className="absolute inset-y-0 right-0 flex items-center gap-1 pl-2 text-[11px] text-dim border-l border-dashed border-border-strong" style={{ left: pct(darkFrom) }}>
                  <MoonStar size={12} aria-hidden="true" />Sin luz
                </span>
              )}
              {slots.map((s, i) => (busy.has(i) || i < pastCount || (darkFrom >= 0 && i >= darkFrom)) ? null : (
                <button key={i} type="button" onClick={() => onFree(c, i)} aria-label={`Reservar ${c.name} a las ${s.time}`}
                  className="absolute inset-y-0 border-0 bg-transparent cursor-pointer hover:bg-brand/10" style={{ left: pct(i), width: pct(1) }} />
              ))}
              {own.map((b) => (
                <button key={b.id} type="button" onClick={() => onBlock(b)}
                  className={`absolute top-1.5 bottom-1.5 rounded-md border px-2 py-1 text-left overflow-hidden cursor-pointer hover:brightness-125 ${KIND[b.kind].cls}`}
                  style={{ left: pct(b.from), width: `calc(${pct(b.span)} - 3px)` }}>
                  <span className="block text-[10px] font-bold tracking-wider uppercase truncate">{KIND[b.kind].tag}</span>
                  <span className="block text-[13px] font-bold text-white truncate">{b.who}</span>
                  <span className="block text-[11px] text-secondary truncate">{b.sub}</span>
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// Celular: los turnos del día en orden
function Lista({ blocks, courts, onBlock }) {
  if (!blocks.length) return <p className="m-0 text-sm text-secondary">No hay turnos este día.</p>
  const courtName = (id) => courts.find((c) => c.id === id)?.name ?? 'Sin cancha'
  return (
    <ul className="list-none m-0 p-0 flex flex-col gap-2">
      {blocks.map((b) => (
        <li key={b.id}>
          <button type="button" onClick={() => onBlock(b)}
            className={`w-full flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left cursor-pointer ${KIND[b.kind].row}`}>
            <span className="shrink-0 min-w-[3.75rem] pr-3 border-r border-border-mid text-center whitespace-nowrap tabular-nums">
              <span className="block font-condensed font-black text-[17px] leading-tight text-white">{b.start}</span>
              <span className="block text-[12px] text-secondary">{b.end}</span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-white truncate">{b.who}</span>
              <span className="block text-[13px] text-secondary truncate">{courtName(b.court_id)} · {b.sub}</span>
            </span>
            <span className={`shrink-0 text-[10px] font-bold tracking-wider uppercase rounded border px-1.5 py-0.5 ${KIND[b.kind].cls}`}>{KIND[b.kind].tag}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
