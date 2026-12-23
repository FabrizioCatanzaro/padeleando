import { useEffect, useMemo, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { api } from '../../../utils/api'
import { arToday } from '../../../utils/purchases'
import { groupBookings } from '../../../utils/bookings'
import { closureNotice, closureOn } from '../../../utils/clubClosures'
import { calendarItems, dayCounts, filterItems, hourRange, layoutDay, matchesName, monthDates, monthTitle, placement, weekDates, weekTitle } from '../../../utils/reservasCal'
import { addDaysStr, DAYS, dayGridIndex, parseScheduleToGrid } from '../../Club/scheduleGrid'
import TurnosFijos from '../../Club/TurnosFijos/TurnosFijos'
import ReservaDetalle from '../ReservaDetalle'

const HOUR_PX = 56
const FILTERS = [['all', 'Todas'], ['pending', 'Pendientes'], ['confirmed', 'Confirmadas'], ['rejected', 'Rechazadas'], ['fixed', 'Turnos fijos']]
const TONE = {
  pending: 'bg-premium/15 border-premium/50 text-premium',
  confirmed: 'bg-green/10 border-green/35 text-green',
  fixed: 'bg-cyan/10 border-cyan/35 text-cyan',
  rejected: 'bg-danger/10 border-danger/35 text-danger',
}
const chip = (on) => `shrink-0 min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer inline-flex items-center gap-1.5 ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`
const navBtn = 'w-10 h-10 shrink-0 rounded-full border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white'
const largo = (d) => { const s = new Date(`${d}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }); return s.charAt(0).toUpperCase() + s.slice(1) }

// Panel › Reservas: semana por día y hora o el mes, buscador por nombre y el detalle de cada reserva
export default function Reservas({ club }) {
  const today = arToday()
  const [vista, setVista] = useState('semana')
  const [anchor, setAnchor] = useState(today)
  const [day, setDay] = useState(today)
  const [filter, setFilter] = useState('all')
  const [q, setQ] = useState('')
  const [reload, setReload] = useState(0)
  const [fetched, setFetched] = useState({ key: null, data: null, error: null })
  const [pendientes, setPendientes] = useState([])
  const [detalle, setDetalle] = useState(null)
  const grid = useMemo(() => parseScheduleToGrid(club.schedule), [club.schedule])

  const dates = useMemo(() => (vista === 'mes' ? monthDates(anchor) : weekDates(anchor)), [vista, anchor])
  const key = `${dates[0]}|${dates.at(-1)}|${reload}`
  useEffect(() => {
    let alive = true
    api.clubs.bookings.calendar(club.id, dates[0], dates.at(-1))
      .then((data) => { if (alive) setFetched({ key, data, error: null }) })
      .catch((e) => { if (alive) setFetched({ key, data: null, error: e.message }) })
    return () => { alive = false }
  }, [club.id, dates, key])
  useEffect(() => {
    let alive = true
    api.clubs.bookings.manage(club.id)
      .then((rows) => { if (alive) setPendientes(groupBookings(rows).filter((g) => g.status === 'pending' && g.date >= today)) })
      .catch(() => {})
    return () => { alive = false }
  }, [club.id, reload, today])

  const data = fetched.data
  const items = useMemo(() => calendarItems(data), [data])
  const shown = useMemo(() => filterItems(items, filter), [items, filter])
  const hits = q.trim() ? shown.filter((i) => matchesName(i, q)).length : null
  const loading = fetched.key !== key

  const mover = (n) => setAnchor((a) => (vista === 'mes' ? `${addDaysStr(`${a.slice(0, 7)}-01`, n > 0 ? 40 : -1).slice(0, 7)}-01` : addDaysStr(a, 7 * n)))
  const abrir = (item) => setDetalle({ id: item.id, item })
  const block = detalle ? (() => {
    const it = items.find((i) => i.id === detalle.id) ?? detalle.item
    return it.fixed ? { fixed: it.fixed } : { group: it.group }
  })() : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 font-condensed font-bold text-[24px] text-white mr-1">Reservas</h1>
        <div role="group" aria-label="Vista" className="inline-flex rounded-full border border-border-strong p-0.5">
          {[['semana', 'Semana'], ['mes', 'Mes']].map(([id, label]) => (
            <button key={id} type="button" aria-pressed={vista === id} onClick={() => { setVista(id); setAnchor(day) }}
              className={`min-h-9 px-3.5 rounded-full border-0 text-[14px] font-semibold cursor-pointer ${vista === id ? 'bg-white text-base' : 'bg-transparent text-content hover:text-white'}`}>{label}</button>
          ))}
        </div>
        {filter !== 'fixed' && (
          <div className="flex items-center gap-1.5">
            <button type="button" className={navBtn} aria-label={vista === 'mes' ? 'Mes anterior' : 'Semana anterior'} onClick={() => mover(-1)}><ChevronLeft size={16} /></button>
            <span className="min-w-[150px] text-center text-[15px] font-bold text-white">{vista === 'mes' ? monthTitle(anchor) : weekTitle(dates)}</span>
            <button type="button" className={navBtn} aria-label={vista === 'mes' ? 'Mes siguiente' : 'Semana siguiente'} onClick={() => mover(1)}><ChevronRight size={16} /></button>
            <button type="button" className={chip(false)} onClick={() => { setAnchor(today); setDay(today) }}>Hoy</button>
          </div>
        )}
        <label className="relative flex items-center w-full sm:w-72 sm:ml-auto">
          <Search size={16} className="absolute left-3 text-dim pointer-events-none" aria-hidden="true" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre"
            className={`w-full h-11 rounded-lg border bg-surface text-white pl-9 pr-3 text-[14px] outline-none ${q ? 'border-brand' : 'border-border-mid focus:border-brand'}`} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" className={chip(filter === id)} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label}{id === 'pending' && pendientes.length > 0 && <span className={filter === id ? '' : 'text-premium'}>{pendientes.length}</span>}
          </button>
        ))}
        {hits != null && filter !== 'fixed' && <span className="ml-auto text-[13px] text-secondary">{hits === 1 ? '1 reserva' : `${hits} reservas`} de «{q.trim()}» en estas fechas</span>}
      </div>

      {pendientes.length > 0 && filter !== 'fixed' && (
        <div className="rounded-xl border border-premium/40 bg-premium/5 px-3.5 py-3 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-bold text-premium mr-1">Por confirmar</span>
          {pendientes.slice(0, 6).map((g) => (
            <button key={g.group_id} type="button" onClick={() => { abrir({ id: g.group_id, group: g }); setAnchor(g.date); setDay(g.date) }}
              className="min-h-9 px-3 rounded-full border border-premium/40 bg-transparent text-[13px] text-white cursor-pointer hover:border-premium">
              {new Date(`${g.date}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric' })} · {g.startTime} · {g.guest_name}
            </button>
          ))}
          {pendientes.length > 6 && <span className="text-[13px] text-secondary">y {pendientes.length - 6} más</span>}
        </div>
      )}

      {filter === 'fixed' ? <TurnosFijos club={club} /> : (
        <>
          {fetched.error && <p role="alert" className="m-0 text-sm text-danger">{fetched.error}</p>}
          {!data ? <div className="h-[420px] rounded-2xl bg-surface animate-pulse" aria-hidden="true" /> : (
            <div className={`transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
              {vista === 'semana'
                ? <Semana dates={dates} items={shown} grid={grid} club={club} q={q} today={today} onOpen={abrir} />
                : <Mes dates={dates} anchor={anchor} items={shown} club={club} q={q} today={today} day={day} setDay={setDay} onOpen={abrir} onWeek={(d) => { setVista('semana'); setAnchor(d); setDay(d) }} />}
            </div>
          )}
          <div className="flex flex-wrap gap-4 text-[12px] text-secondary">
            <span className="text-premium">■ pendiente</span><span className="text-green">■ confirmada</span><span className="text-cyan">■ turno fijo</span>
            <span className="text-danger">▨ cerrado</span><span>Tocá un turno para ver cómo se reservó, el pago y su historial</span>
          </div>
        </>
      )}

      {detalle && block && (
        <ReservaDetalle club={club} block={block} onClose={() => setDetalle(null)} onChanged={() => setReload((n) => n + 1)} />
      )}
    </div>
  )
}

function Turno({ it, q, onOpen, style, compact }) {
  const dim = q.trim() && !matchesName(it, q)
  return (
    <button type="button" onClick={() => onOpen(it)} style={style} title={`${it.start} a ${it.end} · ${it.court ?? ''} · ${it.who}`}
      className={`${style ? 'absolute' : 'w-full'} rounded-lg border px-2 py-1 text-left cursor-pointer overflow-hidden hover:brightness-125 ${TONE[it.kind] ?? TONE.confirmed} ${dim ? 'opacity-35' : ''}`}>
      <span className="block text-[12px] font-bold leading-tight truncate">{it.start}{compact ? '' : ` · ${it.court ?? ''}`}</span>
      <span className="block text-[12px] text-white leading-tight truncate">{it.who}</span>
    </button>
  )
}

function Semana({ dates, items, grid, club, q, today, onOpen }) {
  const range = useMemo(() => hourRange(grid, dates, items), [grid, dates, items])
  const hours = Array.from({ length: range.to - range.from }, (_, i) => range.from + i)
  const height = hours.length * HOUR_PX
  const byDay = useMemo(() => new Map(dates.map((d) => [d, layoutDay(items.filter((i) => i.date === d))])), [dates, items])
  const counts = dayCounts(items)
  return (
    <section aria-label="Semana" className="rounded-2xl border border-border-mid bg-surface overflow-x-auto">
      <div className="min-w-[760px] grid grid-cols-[52px_repeat(7,minmax(0,1fr))]">
        <div className="border-b border-border-mid" />
        {dates.map((d) => {
          const c = counts.get(d)
          const cierre = closureOn(club.closures, d)
          const hoy = d === today
          return (
            <div key={d} className={`px-2 py-2.5 border-b border-l border-border-mid ${hoy ? 'bg-brand/5' : ''}`}>
              <div className="text-[12px] font-bold tracking-wider uppercase text-secondary">{DAYS[dayGridIndex(d)].abbr}</div>
              <div className={`font-condensed font-bold text-[19px] leading-tight ${hoy ? 'text-brand' : 'text-white'}`}>{Number(d.slice(8))}</div>
              <div className={`text-[12px] truncate ${cierre ? (cierre.kind === 'closed' ? 'text-danger' : 'text-premium') : c?.pending ? 'text-premium' : 'text-secondary'}`}>
                {cierre ? (cierre.kind === 'closed' ? cierre.reason : `${cierre.open_time} a ${cierre.close_time}`) : c ? `${c.total} ${c.total === 1 ? 'turno' : 'turnos'}${c.pending ? ` · ${c.pending} pend.` : ''}` : hoy ? 'Hoy' : 'Sin turnos'}
              </div>
            </div>
          )
        })}
        <div className="relative" style={{ height }}>
          {hours.map((h, i) => <div key={h} className="absolute right-2 text-[11px] text-dim" style={{ top: i * HOUR_PX + 3 }}>{h} h</div>)}
        </div>
        {dates.map((d) => {
          const cierre = closureOn(club.closures, d)
          return (
            <div key={d} className={`relative border-l border-border-mid ${d === today ? 'bg-brand/[0.03]' : ''}`} style={{ height }}>
              {hours.map((h, i) => <div key={h} className="absolute inset-x-0 border-t border-border" style={{ top: i * HOUR_PX }} />)}
              {cierre?.kind === 'closed' && (
                <div className="absolute inset-0 flex items-center justify-center bg-[repeating-linear-gradient(135deg,rgba(240,74,74,0.08)_0_10px,transparent_10px_20px)]">
                  <span className="px-2 text-center text-[13px] font-bold text-danger">Cerrado · {cierre.reason}</span>
                </div>
              )}
              {byDay.get(d).map((it) => {
                const p = placement(it, range, HOUR_PX)
                const w = 100 / it.lanes
                return <Turno key={it.id} it={it} q={q} onOpen={onOpen} compact={it.lanes > 1}
                  style={{ top: p.top + 1, height: p.height, left: `calc(${it.lane * w}% + 3px)`, width: `calc(${w}% - 6px)` }} />
              })}
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Mes({ dates, anchor, items, club, q, today, day, setDay, onOpen, onWeek }) {
  const counts = dayCounts(items)
  const delDia = items.filter((i) => i.date === day)
  const cierre = closureOn(club.closures, day)
  const mes = anchor.slice(0, 7)
  return (
    <div className="flex flex-wrap gap-4 items-start">
      <section aria-label={monthTitle(anchor)} className="flex-[999_1_540px] min-w-0 rounded-2xl border border-border-mid bg-surface p-3 sm:p-4">
        <div className="grid grid-cols-7 gap-1.5">
          {DAYS.map((d) => <div key={d.key} className="px-1.5 pb-1 text-[12px] font-bold tracking-wider uppercase text-secondary">{d.abbr}</div>)}
          {dates.map((d) => {
            const c = counts.get(d)
            const cz = closureOn(club.closures, d)
            const sel = d === day
            const match = q.trim() ? items.filter((i) => i.date === d && matchesName(i, q)).length : 0
            return (
              <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={sel}
                className={`min-h-[84px] rounded-xl border p-2 text-left flex flex-col gap-0.5 cursor-pointer ${sel ? 'border-brand bg-brand/5' : 'border-border bg-base hover:border-border-strong'} ${d.slice(0, 7) === mes ? '' : 'opacity-40'}`}>
                <span className={`text-[13px] font-bold ${d === today ? 'text-brand' : 'text-white'}`}>{Number(d.slice(8))}</span>
                {cz && <span className={`text-[11px] font-bold truncate ${cz.kind === 'closed' ? 'text-danger' : 'text-premium'}`}>{cz.kind === 'closed' ? `Cerrado` : `${cz.open_time}–${cz.close_time}`}</span>}
                {c && <span className="text-[12px] text-content">{c.total} {c.total === 1 ? 'turno' : 'turnos'}</span>}
                {c?.pending > 0 && <span className="text-[12px] font-bold text-premium">{c.pending} pend.</span>}
                {match > 0 && <span className="text-[12px] font-bold text-brand">{match} «{q.trim()}»</span>}
              </button>
            )
          })}
        </div>
      </section>
      <aside aria-label={largo(day)} className="flex-[1_1_320px] min-w-0 rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="m-0 text-[16px] font-bold text-white">{largo(day)}</h2>
            <p className="m-0 text-[13px] text-secondary">{delDia.length ? `${delDia.length} ${delDia.length === 1 ? 'turno' : 'turnos'}` : 'Sin turnos'}</p>
          </div>
          <button type="button" onClick={() => onWeek(day)} className="shrink-0 inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-border-strong bg-transparent text-[13px] font-semibold text-content cursor-pointer hover:text-white">
            <CalendarDays size={14} aria-hidden="true" /> Ver la semana
          </button>
        </div>
        {cierre && <p className={`m-0 text-[13px] font-semibold ${cierre.kind === 'closed' ? 'text-danger' : 'text-premium'}`}>{closureNotice(cierre)}</p>}
        {delDia.map((it) => <Turno key={it.id} it={it} q={q} onOpen={onOpen} />)}
      </aside>
    </div>
  )
}
