import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { DAYS, dayGridIndex } from './scheduleGrid'

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const pad = (n) => String(n).padStart(2, '0')

// Celdas de un mes empezando el lunes; null rellena antes del día 1
function monthCells(key) {
  const [y, m] = key.split('-').map(Number)
  const first = `${key}-01`
  const days = new Date(y, m, 0).getDate()
  return [...Array(dayGridIndex(first)).fill(null), ...Array.from({ length: days }, (_, i) => `${key}-${pad(i + 1)}`)]
}

// Botón "Otra fecha" con un calendario: solo se eligen los días habilitados
export default function OtraFecha({ dates, selected, onSelect, isOpenDay }) {
  const allowed = useMemo(() => new Set(dates), [dates])
  const months = useMemo(() => [...new Set(dates.map((d) => d.slice(0, 7)))], [dates])
  const active = allowed.has(selected) && dates.indexOf(selected) >= 7
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState(() => (active ? selected : dates[7] ?? dates[0]).slice(0, 7))
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const mi = months.indexOf(month)
  const [y, m] = month.split('-').map(Number)
  const label = active
    ? `${DAYS[dayGridIndex(selected)].abbr} ${Number(selected.slice(8))}/${Number(selected.slice(5, 7))}`
    : 'Elegir'

  function toggle() {
    if (!open) setMonth((active ? selected : dates[7] ?? dates[0]).slice(0, 7))
    setOpen((o) => !o)
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button type="button" onClick={toggle} aria-expanded={open} aria-haspopup="dialog"
        className={`h-full min-h-[60px] flex items-center gap-2.5 px-3 rounded-[11px] border cursor-pointer text-left transition-colors ${
          active ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:text-white'
        }`}>
        <CalendarDays size={18} aria-hidden="true" />
        <span>
          <span className="block text-[12px] whitespace-nowrap">Otra fecha</span>
          <span className="block font-condensed font-black text-[15px] mt-0.5 whitespace-nowrap">{label}</span>
        </span>
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && <div aria-hidden="true" className="fixed inset-0 z-40 bg-photo-shade/60 sm:hidden" onClick={() => setOpen(false)} />}
      {open && (
        <div role="dialog" aria-label="Elegir fecha"
          className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-[calc(100%+8px)] sm:w-[300px] sm:rounded-xl border border-border-strong bg-surface-alt shadow-2xl shadow-photo-shade/60 p-4 pb-[calc(16px+env(safe-area-inset-bottom))] sm:pb-4">
          <div className="flex items-center justify-between mb-3">
            <button type="button" onClick={() => setMonth(months[mi - 1])} disabled={mi <= 0} aria-label="Mes anterior"
              className="w-9 h-9 rounded-lg border-0 bg-transparent text-content hover:text-white cursor-pointer flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed">
              <ChevronLeft size={18} />
            </button>
            <span className="font-condensed font-bold text-[15px] text-white">{MESES[m - 1]} {y}</span>
            <button type="button" onClick={() => setMonth(months[mi + 1])} disabled={mi >= months.length - 1} aria-label="Mes siguiente"
              className="w-9 h-9 rounded-lg border-0 bg-transparent text-content hover:text-white cursor-pointer flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center" role="grid">
            {DAYS.map((d) => <span key={d.key} className="text-[11px] text-dim py-1">{d.abbr.slice(0, 2)}</span>)}
            {monthCells(month).map((dt, i) => {
              if (!dt) return <span key={`e-${i}`} />
              const can = allowed.has(dt)
              const closed = can && isOpenDay && !isOpenDay(dt)
              const on = dt === selected
              return (
                <button key={dt} type="button" disabled={!can} aria-pressed={on}
                  aria-label={`${DAYS[dayGridIndex(dt)].label} ${Number(dt.slice(8))}${closed ? ', cerrado' : ''}`}
                  onClick={() => { onSelect(dt); setOpen(false) }}
                  className={`h-10 rounded-lg border-0 text-[14px] tabular-nums transition-colors ${
                    on ? 'bg-brand text-base font-bold cursor-pointer'
                      : !can ? 'bg-transparent text-dim/50 cursor-not-allowed'
                        : closed ? 'bg-transparent text-dim line-through cursor-pointer hover:bg-border-mid'
                          : 'bg-transparent text-white cursor-pointer hover:bg-border-mid'
                  }`}>
                  {Number(dt.slice(8))}
                </button>
              )
            })}
          </div>
          <p className="m-0 mt-3 text-[12px] text-secondary">Se puede reservar hasta el {Number(dates[dates.length - 1].slice(8))}/{Number(dates[dates.length - 1].slice(5, 7))}.</p>
        </div>
      )}
    </div>
  )
}
