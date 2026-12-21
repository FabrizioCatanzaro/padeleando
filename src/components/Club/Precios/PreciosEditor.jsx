import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Lightbulb, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import { formatMoney } from '../../../utils/money'
import { DIAS_SEMANA, diasTexto, horarioTexto, priceForSlots } from '../../../utils/bookingPrice'
import { MoneyInput } from '../../Friendly/parts'
import { courtFloorColor, courtWallColor } from '../../../utils/clubProfile'
import CourtGlyph from '../CourtGlyph'
import Switch from '../../shared/Switch'
import Btn from '../../shared/Btn'

const HORAS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`)
const SELECT = 'w-full bg-surface border border-border-mid text-white px-2.5 py-2.5 rounded-sm text-[14px] outline-none font-sans'
const CHIP = 'min-h-9 px-3 rounded-full text-[13px] font-semibold cursor-pointer border transition-colors'
const chipCls = (on) => `${CHIP} ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`

const nuevaFranja = () => ({ days: [1, 2, 3, 4, 5], start_time: '19:00', end_time: '', court_ids: [], price_30: '', price_60: '', with_light: true })
const aBorrador = (b) => ({ ...b, end_time: b.end_time ?? '', price_30: b.price_30 != null ? String(Math.round(b.price_30)) : '', price_60: b.price_60 != null ? String(Math.round(b.price_60)) : '' })
const aFranja = (d, i) => ({
  ...d, id: d.id ?? `nueva-${i}`, end_time: d.end_time || null,
  price_30: d.price_30 === '' ? null : Number(d.price_30), price_60: d.price_60 === '' ? null : Number(d.price_60),
})
const canchasTexto = (ids, courts) => {
  if (!ids?.length) return 'Todas'
  const nombres = courts.filter((c) => ids.includes(c.id)).map((c) => c.name)
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}` : nombres[0] ?? 'Todas'
}
const precio = (v) => (v != null ? formatMoney(v) : '—')
const montoTexto = (v) => (v != null ? String(Math.round(v)) : '')
const preciosDe = (courts) => Object.fromEntries(courts.map((c) => [c.id, { price_30: montoTexto(c.price_30), price_60: montoTexto(c.price_60) }]))
const aMonto = (v) => (v === '' ? null : Number(v))

// Precio de cada cancha, franjas y adicional de luz; con saveRef los guarda la barra de la página
export default function PreciosEditor({ club, courts, onSaved, saveRef }) {
  const { showToast } = useToast()
  const [bands, setBands] = useState(() => (club.price_bands ?? []).map(aBorrador))
  const [base, setBase] = useState(() => preciosDe(courts))
  const [lightFee, setLightFee] = useState(club.light_fee != null ? String(Math.round(club.light_fee)) : '')
  const [editing, setEditing] = useState(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const change = (fn) => { setBands(fn); setDirty(true) }
  const move = (i, d) => change((bs) => {
    const next = [...bs]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    return next
  })
  const remove = (i) => { change((bs) => bs.filter((_, j) => j !== i)); setEditing(null) }
  const add = () => { change((bs) => [...bs, nuevaFranja()]); setEditing(bands.length) }

  useEffect(() => {
    if (!saveRef) return
    saveRef.current = dirty ? () => save({ rethrow: true }) : null
    return () => { saveRef.current = null }
  })

  async function save({ rethrow = false } = {}) {
    setSaving(true); setError(null)
    try {
      const court_prices = courts.map((c) => ({ id: c.id, price_30: aMonto(base[c.id]?.price_30 ?? ''), price_60: aMonto(base[c.id]?.price_60 ?? '') }))
      const body = { bands: bands.map(aFranja), light_fee: lightFee === '' ? null : Number(lightFee), court_prices }
      const res = await api.clubs.pricing.save(club.id, body)
      const nuevos = new Map((res.court_prices ?? []).map((c) => [c.id, c]))
      const courts_list = (club.courts_list ?? []).map((c) => (nuevos.has(c.id) ? { ...c, ...nuevos.get(c.id) } : c))
      setBands(res.price_bands.map(aBorrador)); setLightFee(res.light_fee != null ? String(Math.round(res.light_fee)) : '')
      setBase(preciosDe(courts_list.filter((c) => courts.some((x) => x.id === c.id))))
      setDirty(false); setEditing(null)
      onSaved?.({ price_bands: res.price_bands, light_fee: res.light_fee, courts_list })
      if (!saveRef) showToast('Precios guardados')
    } catch (e) {
      setError(e.message)
      if (rethrow) throw e
    } finally {
      setSaving(false)
    }
  }

  const conBase = courts.map((c) => ({ ...c, price_30: aMonto(base[c.id]?.price_30 ?? ''), price_60: aMonto(base[c.id]?.price_60 ?? '') }))
  const setPrecio = (id, k, v) => { setBase((b) => ({ ...b, [id]: { ...b[id], [k]: v } })); setDirty(true) }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="pr-base">
        <h3 id="pr-base" className="m-0 font-condensed font-bold text-[14px] text-white">Precio de cada cancha</h3>
        <p className="m-0 mt-1 text-[13px] text-secondary leading-relaxed">
          Vale en cualquier horario sin franja. Sin precio, el turno queda a consultar. El de 60 min no tiene que ser el doble del de 30.
        </p>
        <ul className="list-none m-0 mt-3 p-0 flex flex-col gap-2">
          {courts.map((c) => (
            <li key={c.id} className="rounded-lg border border-border-mid bg-base px-3.5 py-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px_150px] sm:items-end">
              <span className="flex items-center gap-2.5 min-w-0 sm:pb-2.5">
                <CourtGlyph color={courtFloorColor(c)} wall={courtWallColor(c)} className="w-4 h-7 shrink-0" />
                <span className="text-[14px] font-bold text-white truncate">{c.name}</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:contents">
                <MoneyInput id={`cp-30-${c.id}`} label="Turno de 30 min" value={base[c.id]?.price_30 ?? ''} onChange={(v) => setPrecio(c.id, 'price_30', v)} />
                <MoneyInput id={`cp-60-${c.id}`} label="Turno de 60 min" value={base[c.id]?.price_60 ?? ''} onChange={(v) => setPrecio(c.id, 'price_60', v)} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="pr-franjas" className="border-t border-border-mid pt-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <h3 id="pr-franjas" className="m-0 font-condensed font-bold text-[14px] text-white">Franjas</h3>
            <p className="m-0 mt-1 text-[13px] text-secondary leading-relaxed">
              Un precio propio por día y horario. Fuera de las franjas vale el precio de cada cancha. Si dos franjas se pisan, vale la de más arriba.
            </p>
          </div>
          <button type="button" onClick={add}
            className="inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-lg border border-border-strong bg-transparent text-white text-[13px] font-semibold cursor-pointer hover:border-soft">
            <Plus size={15} aria-hidden="true" /> Agregar franja
          </button>
        </div>

        {bands.length === 0 && (
          <p className="m-0 mt-3 text-[13px] text-dim">Sin franjas: todos los turnos usan el precio de la cancha.</p>
        )}
        <ol className="list-none m-0 mt-3 p-0 flex flex-col gap-2">
          {bands.map((b, i) => (
            <li key={b.id ?? `n-${i}`} className={`rounded-lg border ${editing === i ? 'border-brand' : 'border-border-mid'} bg-base`}>
              <div className="flex items-center gap-3 px-3.5 py-3">
                <div className="min-w-0 flex-1">
                  <div className="font-sans font-bold text-[14px] text-white">{diasTexto(b.days)} · {horarioTexto(b)}</div>
                  <div className="text-[12px] text-secondary mt-0.5 flex flex-wrap gap-x-2">
                    <span>Canchas: {canchasTexto(b.court_ids, courts)}</span>
                    <span className="tabular-nums">30 min {precio(b.price_30 === '' ? null : b.price_30)} · 60 min {precio(b.price_60 === '' ? null : b.price_60)}</span>
                    <span className="inline-flex items-center gap-1">{b.with_light && <Lightbulb size={12} aria-hidden="true" className="text-premium" />}{b.with_light ? 'Con luz' : 'Sin luz'}</span>
                  </div>
                </div>
                <div className="flex items-center shrink-0">
                  <IconBtn label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ChevronUp size={16} /></IconBtn>
                  <IconBtn label="Bajar" disabled={i === bands.length - 1} onClick={() => move(i, 1)}><ChevronDown size={16} /></IconBtn>
                  <IconBtn label="Editar" onClick={() => setEditing(editing === i ? null : i)}><Pencil size={15} /></IconBtn>
                  <IconBtn label="Borrar" onClick={() => remove(i)}><Trash2 size={15} /></IconBtn>
                </div>
              </div>
              {editing === i && (
                <FranjaForm band={b} courts={courts} onChange={(nb) => change((bs) => bs.map((x, j) => (j === i ? nb : x)))} />
              )}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="pr-luz" className="border-t border-border-mid pt-5">
        <h3 id="pr-luz" className="m-0 font-condensed font-bold text-[14px] text-white">Adicional de luz</h3>
        <p className="m-0 mt-1 text-[13px] text-secondary leading-relaxed">
          Para un turno sin luz que la termina usando. Lo sumás al cobrar en el club.
        </p>
        <div className="mt-3 max-w-[220px]">
          <MoneyInput id="pr-luz-monto" label="Por hora" value={lightFee} onChange={(v) => { setLightFee(v); setDirty(true) }} />
        </div>
      </section>

      <Probador courts={conBase} bands={bands.map(aFranja)} />

      {(!saveRef || error) && (
        <div className="flex items-center gap-3 flex-wrap border-t border-border-mid pt-4">
          {!saveRef && <Btn variant="primary" onClick={() => save()} disabled={!dirty || saving}>{saving ? 'Guardando…' : 'Guardar precios'}</Btn>}
          {!saveRef && <span className="text-[13px] text-secondary">{dirty ? 'Cambios sin guardar' : 'Todo guardado'}</span>}
          {error && <span role="alert" className="text-[13px] text-danger">{error}</span>}
        </div>
      )}
    </div>
  )
}

function IconBtn({ label, onClick, disabled, children }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className="w-9 h-9 flex items-center justify-center bg-transparent border-0 text-muted hover:text-white cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed">
      {children}
    </button>
  )
}

function FranjaForm({ band, courts, onChange }) {
  const set = (patch) => onChange({ ...band, ...patch })
  const toggleDay = (n) => set({ days: band.days.includes(n) ? band.days.filter((d) => d !== n) : [...band.days, n].sort() })
  const toggleCourt = (id) => set({ court_ids: band.court_ids.includes(id) ? band.court_ids.filter((c) => c !== id) : [...band.court_ids, id] })
  return (
    <div className="border-t border-border-mid px-3.5 py-4 grid gap-4 sm:grid-cols-2">
      <fieldset className="sm:col-span-2 border-0 p-0 m-0 min-w-0">
        <legend className="text-[12px] text-soft mb-1.5">Días</legend>
        <div className="flex flex-wrap gap-1.5">
          {DIAS_SEMANA.map((d) => (
            <button key={d.n} type="button" aria-pressed={band.days.includes(d.n)} aria-label={d.largo}
              onClick={() => toggleDay(d.n)} className={chipCls(band.days.includes(d.n))}>{d.corto}</button>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="block text-[12px] text-soft mb-1.5">Desde</span>
        <select className={SELECT} value={band.start_time} onChange={(e) => set({ start_time: e.target.value })}>
          {HORAS.map((h) => <option key={h} value={h}>{h} h</option>)}
        </select>
      </label>
      <label className="block">
        <span className="block text-[12px] text-soft mb-1.5">Hasta</span>
        <select className={SELECT} value={band.end_time} onChange={(e) => set({ end_time: e.target.value })}>
          <option value="">El cierre del club</option>
          {HORAS.filter((h) => h !== band.start_time).map((h) => <option key={h} value={h}>{h} h{h < band.start_time ? ' (día siguiente)' : ''}</option>)}
        </select>
      </label>
      {courts.length > 1 && (
        <fieldset className="sm:col-span-2 border-0 p-0 m-0 min-w-0">
          <legend className="text-[12px] text-soft mb-1.5">Canchas</legend>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={!band.court_ids.length} onClick={() => set({ court_ids: [] })} className={chipCls(!band.court_ids.length)}>Todas</button>
            {courts.map((c) => (
              <button key={c.id} type="button" aria-pressed={band.court_ids.includes(c.id)}
                onClick={() => toggleCourt(c.id)} className={chipCls(band.court_ids.includes(c.id))}>{c.name}</button>
            ))}
          </div>
        </fieldset>
      )}
      <MoneyInput id={`fr-30-${band.id}`} label="Turno de 30 min" value={band.price_30} onChange={(v) => set({ price_30: v })} />
      <MoneyInput id={`fr-60-${band.id}`} label="Turno de 60 min" value={band.price_60} onChange={(v) => set({ price_60: v })} />
      <div className="sm:col-span-2 flex items-center justify-between gap-3">
        <span className="min-w-0">
          <span id={`fr-luz-${band.id}`} className="block text-[14px] text-white font-semibold">{band.with_light ? 'Con luz' : 'Sin luz'}</span>
          <span className="block text-[12px] text-secondary">La grilla y el detalle de la reserva lo muestran.</span>
        </span>
        <Switch checked={band.with_light} onChange={(v) => set({ with_light: v })} labelledBy={`fr-luz-${band.id}`} />
      </div>
    </div>
  )
}

const DURACIONES = [{ n: 2, label: '60 min' }, { n: 3, label: '90 min' }, { n: 4, label: '120 min' }]

// Calcula un turno con las franjas sin guardar, para revisar antes
function Probador({ courts, bands }) {
  const [courtId, setCourtId] = useState(courts[0]?.id ?? '')
  const [day, setDay] = useState(1)
  const [time, setTime] = useState('20:00')
  const [n, setN] = useState(3)
  const court = courts.find((c) => c.id === courtId) ?? courts[0]
  const result = useMemo(() => {
    if (!court) return null
    const base = new Date(Date.UTC(2026, 0, 4 + day))
    const items = Array.from({ length: n }, (_, i) => {
      const m = Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) + i * 30
      const d = new Date(base.getTime() + Math.floor(m / 1440) * 86400000)
      return { date: d.toISOString().slice(0, 10), time: `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}` }
    })
    return priceForSlots(court, bands, items)
  }, [court, bands, day, time, n])
  if (!court) return null

  const detalle = result?.parts.map((p) => {
    const band = bands.find((b) => b.id === p.band_id)
    return `${precio(p.amount)} ${band ? `franja "${diasTexto(band.days)} ${horarioTexto(band)}"` : 'precio de la cancha'}`
  }).join(' + ')

  return (
    <section aria-labelledby="pr-prueba" className="border-t border-border-mid pt-5">
      <h3 id="pr-prueba" className="m-0 font-condensed font-bold text-[14px] text-white">Probá un precio</h3>
      <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <select aria-label="Cancha" className={SELECT} value={court.id} onChange={(e) => setCourtId(e.target.value)}>
          {courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Día" className={SELECT} value={day} onChange={(e) => setDay(Number(e.target.value))}>
          {DIAS_SEMANA.map((d) => <option key={d.n} value={d.n}>{d.largo}</option>)}
        </select>
        <select aria-label="Hora" className={SELECT} value={time} onChange={(e) => setTime(e.target.value)}>
          {HORAS.map((h) => <option key={h} value={h}>{h} h</option>)}
        </select>
        <select aria-label="Duración" className={SELECT} value={n} onChange={(e) => setN(Number(e.target.value))}>
          {DURACIONES.map((d) => <option key={d.n} value={d.n}>{d.label}</option>)}
        </select>
      </div>
      <p className="m-0 mt-3 text-[13px] text-secondary leading-relaxed">
        <span className="font-condensed font-black text-[20px] text-white tabular-nums mr-2">{result?.total != null ? formatMoney(result.total) : 'A consultar'}</span>
        {result?.total != null && detalle}{result?.with_light && ', con luz'}
      </p>
    </section>
  )
}
