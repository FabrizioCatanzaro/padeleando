import { useEffect, useMemo, useState } from 'react'
import { CalendarRange, Download } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { arToday } from '../../../utils/purchases'
import { parseScheduleToGrid } from '../../Club/scheduleGrid'
import { compareText, dayBars, fileName, hoursText, occupancyStats, peakText, presetLabel, presetRange, profitNote, rangeError, rangeText } from '../../../utils/reports'
import { useToast } from '../../../context/useToast'
import { planLocked } from '../../../utils/clubPlan'
import { INPUT } from '../../ProfileEdit/fields'
import { PlanLockNote } from '../PlanClub'
import Btn from '../../shared/Btn'

const PRESETS = ['hoy', '7d', 'mes', 'pasado']
const chip = (on) => `shrink-0 min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer inline-flex items-center gap-1.5 ${
  on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`
const BOX = 'rounded-2xl border border-border-mid bg-surface p-4 sm:p-5 min-w-0'
const K = 'text-[12px] font-bold tracking-wider uppercase text-secondary'
const BIG = 'block mt-1.5 font-condensed font-bold text-[22px] sm:text-[24px] text-white tabular-nums'
const SUB = 'block mt-1 text-[13px] text-secondary'
const H2 = 'm-0 text-[16px] font-bold text-white'

function Barra({ label, value, pct, tone = 'bg-brand' }) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex justify-between gap-3 text-[14px]"><span className="text-content truncate">{label}</span><span className="text-white font-bold tabular-nums shrink-0">{value}</span></div>
      <div className="h-1.5 rounded-full bg-surface-alt mt-1.5"><div className={`h-1.5 rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, pct ?? 0))}%` }} /></div>
    </div>
  )
}

// Panel › Reportes: ventas, medios de pago, productos, canchas y caja del rango elegido
export default function Reportes({ club }) {
  const today = arToday()
  const { showToast } = useToast()
  const [preset, setPreset] = useState('mes')
  const [custom, setCustom] = useState(null)
  const [draft, setDraft] = useState({ from: `${today.slice(0, 7)}-01`, to: today })
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [todos, setTodos] = useState(false)
  const [exportando, setExportando] = useState(false)
  const locked = planLocked(club)
  const range = preset === 'custom' && custom ? custom : presetRange(preset === 'custom' ? 'mes' : preset, today)
  const key = `${range.from}|${range.to}`

  useEffect(() => {
    if (locked) return
    let alive = true
    setError(null)
    api.clubs.reports(club.id, range).then((d) => { if (alive) setData(d) }).catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id, key, locked]) // eslint-disable-line react-hooks/exhaustive-deps

  const grid = useMemo(() => parseScheduleToGrid(club.schedule), [club.schedule])
  const courtCount = (club.courts_list ?? []).filter((c) => c.active).length
  const listo = data && `${data.from}|${data.to}` === key
  const stats = useMemo(() => (data ? occupancyStats(data, grid, courtCount) : null), [data, grid, courtCount])

  if (locked) return (<><h1 className="m-0 mb-4 font-condensed font-bold text-[24px] text-white">Reportes</h1><PlanLockNote>Los reportes son del plan Club.</PlanLockNote></>)

  const errRango = rangeError(draft.from, draft.to, today)
  async function exportar() {
    setExportando(true)
    try {
      const [{ default: write }, { reportSheets }, full] = await Promise.all([
        import('write-excel-file/browser'), import('../../../utils/reportExcel'), api.clubs.reports(club.id, { ...range, detail: 1 }),
      ])
      await write(reportSheets(full, { club: club.name, stats: occupancyStats(full, grid, courtCount) }), { worker: false }).toFile(fileName(club.name, full.from, full.to))
    } catch (e) { showToast(e.message || 'No se pudo armar el Excel', 'error') } finally { setExportando(false) }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <h1 className="m-0 font-condensed font-bold text-[24px] text-white mr-2">Reportes</h1>
        <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] -mx-1 px-1 order-3 w-full sm:order-none sm:w-auto" role="group" aria-label="Período">
          {PRESETS.map((p) => (
            <button key={p} type="button" className={chip(preset === p)} aria-pressed={preset === p} onClick={() => setPreset(p)}>{presetLabel(p, today)}</button>
          ))}
          <button type="button" className={chip(preset === 'custom')} aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>
            <CalendarRange size={15} aria-hidden="true" />Elegir fechas
          </button>
        </div>
        <Btn className="ml-auto" icon={Download} loading={exportando} disabled={!listo} onClick={exportar}>Exportar a Excel</Btn>
      </div>

      {preset === 'custom' && (
        <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (!errRango) setCustom({ ...draft }) }}>
          <label className="flex flex-col gap-1.5 text-[13px] text-secondary">Desde
            <input type="date" className={`${INPUT} w-44!`} max={today} value={draft.from} onChange={(e) => setDraft((d) => ({ ...d, from: e.target.value }))} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] text-secondary">Hasta
            <input type="date" className={`${INPUT} w-44!`} max={today} value={draft.to} onChange={(e) => setDraft((d) => ({ ...d, to: e.target.value }))} />
          </label>
          <Btn type="submit" variant="primary" disabled={!!errRango}>Ver</Btn>
          {errRango && <p className="m-0 w-full text-[13px] text-danger">{errRango}</p>}
        </form>
      )}

      {error && <p className="m-0 text-sm text-danger">{error}</p>}
      {!data ? <div className="min-h-[60vh]" /> : (
        <div className={`flex flex-col gap-4 transition-opacity ${listo ? '' : 'opacity-50'}`} aria-busy={!listo}>
          <Contenido data={data} stats={stats} preset={preset} todos={todos} setTodos={setTodos} />
        </div>
      )}
    </div>
  )
}

function Contenido({ data, stats, preset, todos, setTodos }) {
  const t = data.totals
  const cmp = compareText(t, data.prev_from, data.prev_to, preset)
  const bars = dayBars(data.days)
  const step = bars.length > 16 ? Math.ceil(bars.length / 16) : 1
  const productos = todos ? data.products : data.products.slice(0, 6)
  const maxMetodo = Math.max(1, ...data.methods.map((m) => m.amount))
  const fijos = data.occupancy.turns ? Math.round((data.occupancy.fixed_turns / data.occupancy.turns) * 100) : 0
  const maxCancha = Math.max(1, ...data.courts.map((c) => c.revenue))
  const nota = profitNote(t)

  return (
    <>
      <p className="m-0 -mt-1 text-[13px] text-secondary">Del {rangeText(data.from, data.to)}. Las ventas se cuentan al cobrarse; las reservas, el día del turno.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        <div className={`${BOX} col-span-2 sm:col-span-1 border-brand/30! bg-brand/5!`}>
          <span className={`${K} text-brand!`}>Ventas</span>
          <span className={BIG}>{formatMoney(t.sales)}</span>
          {cmp && <span className={`${SUB} ${typeof cmp === 'object' ? (cmp.up ? 'text-green!' : 'text-danger!') : ''}`}>{typeof cmp === 'object' ? cmp.text : cmp}</span>}
        </div>
        <div className={BOX}><span className={K}>Canchas</span><span className={BIG}>{formatMoney(t.courts)}</span><span className={SUB}>{data.occupancy.turns} {data.occupancy.turns === 1 ? 'turno' : 'turnos'}</span></div>
        <div className={BOX}><span className={K}>Bar y tienda</span><span className={BIG}>{formatMoney(t.bar)}</span><span className={SUB}>Ganancia {formatMoney(t.profit)}{nota && <span className="block text-[12px] text-dim">{nota}</span>}</span></div>
        <div className={BOX}>
          <span className={K}>Ocupación</span>
          <span className={BIG}>{stats?.pct != null ? `${stats.pct} %` : hoursText(data.occupancy.minutes)}</span>
          <span className={SUB}>{stats ? peakText(stats.peak) ?? 'Horas de cancha ocupadas' : 'Cargá el horario del club para ver el %'}</span>
        </div>
        <div className={BOX}>
          <span className={K}>Diferencias de caja</span>
          <span className={`${BIG} ${data.cash.difference < 0 ? 'text-danger!' : ''}`}>{data.cash.difference < 0 ? '−' : ''}{formatMoney(Math.abs(data.cash.difference))}</span>
          <span className={SUB}>{data.cash.closed ? `En ${data.cash.with_difference} de ${data.cash.closed} ${data.cash.closed === 1 ? 'cierre' : 'cierres'}` : 'Sin cierres en estas fechas'}</span>
        </div>
      </div>

      <section className={BOX} aria-labelledby="rv-dia">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h2 id="rv-dia" className={H2}>Ventas por día</h2>
          <span className="inline-flex items-center gap-1.5 text-[13px] text-content"><span className="w-2.5 h-2.5 rounded-sm bg-brand" />Canchas</span>
          <span className="inline-flex items-center gap-1.5 text-[13px] text-content"><span className="w-2.5 h-2.5 rounded-sm bg-chart-2" />Bar y tienda</span>
        </div>
        {t.sales ? (
          <>
            <div className="mt-4 h-44 flex items-end gap-[3px] sm:gap-1.5 border-b border-border-strong" aria-hidden="true">
              {bars.map((d) => (
                <div key={d.date} className="flex-1 min-w-0 h-full flex flex-col justify-end" title={`${rangeText(d.date, d.date)} · Canchas ${formatMoney(d.courts)} · Bar ${formatMoney(d.bar)}`}>
                  <div className="bg-chart-2 rounded-t-[3px]" style={{ height: `${d.barPct}%` }} />
                  <div className={`bg-brand ${d.barPct ? '' : 'rounded-t-[3px]'}`} style={{ height: `${d.courtsPct}%` }} />
                </div>
              ))}
            </div>
            <div className="flex gap-[3px] sm:gap-1.5 mt-1.5" aria-hidden="true">
              {bars.map((d, i) => <span key={d.date} className="flex-1 min-w-0 text-center text-[11px] text-secondary tabular-nums">{i % step === 0 ? Number(d.date.slice(8, 10)) : ''}</span>)}
            </div>
            <table className="sr-only">
              <caption>Ventas por día</caption>
              <thead><tr><th scope="col">Día</th><th scope="col">Canchas</th><th scope="col">Bar y tienda</th></tr></thead>
              <tbody>{data.days.filter((d) => d.courts || d.bar).map((d) => <tr key={d.date}><td>{rangeText(d.date, d.date)}</td><td>{formatMoney(d.courts)}</td><td>{formatMoney(d.bar)}</td></tr>)}</tbody>
            </table>
          </>
        ) : <p className="m-0 mt-3 text-[14px] text-secondary">No hubo ventas en estas fechas.</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className={BOX} aria-labelledby="rv-medios">
          <h2 id="rv-medios" className={`${H2} mb-3.5`}>Por medio de pago</h2>
          {data.methods.length ? data.methods.map((m) => <Barra key={m.key} label={m.name} value={formatMoney(m.amount)} pct={(m.amount / maxMetodo) * 100} />)
            : <p className="m-0 text-[14px] text-secondary">Sin cobros.</p>}
        </section>

        <section className={BOX} aria-labelledby="rv-prod">
          <h2 id="rv-prod" className={`${H2} mb-1.5`}>Productos más vendidos</h2>
          {data.products.length ? (
            <>
              <table className="w-full border-collapse text-[14px] table-fixed">
                <thead><tr className="text-[12px] font-bold tracking-wider uppercase text-secondary">
                  <th scope="col" className="text-left py-2 border-b border-border-mid w-[56%]">Producto</th>
                  <th scope="col" className="text-right py-2 border-b border-border-mid">Unid.</th>
                  <th scope="col" className="text-right py-2 border-b border-border-mid w-[30%]">Total</th>
                </tr></thead>
                <tbody>{productos.map((p) => (
                  <tr key={p.key}>
                    <td className="py-2 border-b border-border text-white truncate">{p.name}{p.unlisted && <span className="ml-1.5 text-[12px] text-premium">sin cargar</span>}</td>
                    <td className="py-2 border-b border-border text-right tabular-nums text-content">{p.qty}</td>
                    <td className="py-2 border-b border-border text-right tabular-nums text-content">{formatMoney(p.total)}</td>
                  </tr>
                ))}</tbody>
              </table>
              {data.products.length > 6 && (
                <button type="button" className="mt-2.5 bg-transparent border-0 p-0 text-[14px] font-semibold text-brand cursor-pointer" onClick={() => setTodos(!todos)}>
                  {todos ? 'Ver menos' : `Ver los ${data.products.length}`}
                </button>
              )}
            </>
          ) : <p className="m-0 mt-2 text-[14px] text-secondary">No se vendieron productos.</p>}
        </section>

        <section className={BOX} aria-labelledby="rv-canchas">
          <h2 id="rv-canchas" className={`${H2} mb-3.5`}>Canchas</h2>
          {data.courts.length ? data.courts.map((c) => {
            const occ = stats?.courts.find((x) => x.id === c.id)?.pct
            return <Barra key={c.id ?? 'none'} tone="bg-chart-2" label={`${c.name}${occ != null ? ` · ${occ === 0 && c.minutes ? '<1' : occ} %` : ''}`} value={formatMoney(c.revenue)} pct={occ ?? (c.revenue / maxCancha) * 100} />
          }) : <p className="m-0 text-[14px] text-secondary">Sin canchas activas.</p>}
          {data.occupancy.turns > 0 && <p className="m-0 mt-3 text-[13px] text-secondary">Turnos fijos: {fijos} % de los turnos</p>}
          <p className="m-0 mt-1 text-[12px] text-dim">{stats ? 'El % es la ocupación; el monto, lo cobrado.' : 'El monto es lo cobrado por cancha.'}</p>
        </section>
      </div>
    </>
  )
}
