import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Minus, Plus, X } from 'lucide-react'
import { api } from '../../../utils/api'
import { priceForSlots } from '../../../utils/bookingPrice'
import { formatMoney } from '../../../utils/money'
import { INPUT } from '../../ProfileEdit/fields'
import Btn from '../../shared/Btn'
import PlayerAvatar from '../../shared/PlayerAvatar'
import { addDaysStr } from '../scheduleGrid'
import { DIAS, HORAS, HASTA, proximas, fechaCorta, finDe } from './fijos'

const chip = (on) => `min-h-9 px-3 rounded-full text-[13px] font-semibold cursor-pointer border transition-colors ${
  on ? 'bg-cyan/15 text-cyan border-cyan' : 'bg-transparent text-content border-border-strong hover:border-soft'}`

// Alta o edición de un turno fijo: cliente, cancha, día y horario, vigencia, y las próximas fechas con sus choques
export default function TurnoFijoModal({ club, today, turn = null, onClose, onCreated }) {
  const courts = useMemo(() => (club.courts_list ?? []).filter((c) => c.active), [club.courts_list])
  const editing = !!turn
  const started = editing && turn.starts_on < today
  const [conCuenta, setConCuenta] = useState(editing ? !!turn.user_id : true)
  const [identifier, setIdentifier] = useState(turn?.user_username ? `@${turn.user_username}` : '')
  const [name, setName] = useState(turn?.guest_name ?? '')
  const [contact, setContact] = useState(turn?.guest_contact ?? '')
  const [courtId, setCourtId] = useState(turn?.court_id ?? courts[0]?.id ?? '')
  const [weekday, setWeekday] = useState(turn?.weekday ?? 1)
  const [start, setStart] = useState(turn?.start_time ?? '19:00')
  const [slots, setSlots] = useState(turn?.slots ?? 3)
  const [desde, setDesde] = useState(() => (editing && !started ? turn.starts_on : proximas(turn?.weekday ?? 1, today, 1)[0]))
  const [hasta, setHasta] = useState(turn?.ends_on ? 'keep' : '')
  const [skips, setSkips] = useState([])
  const [preview, setPreview] = useState({ key: null, data: null, error: null })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const fechasDesde = [...new Set([...(editing && !started && turn.weekday === weekday ? [turn.starts_on] : []), ...proximas(weekday, today)])]
  const body = {
    court_id: courtId, weekday, start_time: start, slots,
    ...(started ? {} : { starts_on: desde }),
    ends_on: hasta === 'keep' ? turn.ends_on : hasta ? addDaysStr(desde, Number(hasta)) : null,
    user_identifier: conCuenta ? identifier.trim() || undefined : editing ? '' : undefined,
    guest_name: conCuenta ? name.trim() || (editing ? '' : undefined) : name.trim(),
    guest_contact: conCuenta ? (editing ? '' : undefined) : contact.trim() || (editing ? '' : undefined),
  }
  const key = JSON.stringify(body)
  const listo = !!courtId && (conCuenta ? identifier.trim().length > 2 : name.trim().length > 0)

  useEffect(() => {
    if (!listo) return
    const t = setTimeout(() => {
      const b = JSON.parse(key)
      const pedido = editing ? api.clubs.fixedTurns.update(club.id, turn.id, { ...b, preview: true }) : api.clubs.fixedTurns.preview(club.id, b)
      pedido
        .then((data) => setPreview({ key, data, error: null }))
        .catch((e) => setPreview({ key, data: null, error: e.message }))
    }, 400)
    return () => clearTimeout(t)
  }, [club.id, key, listo, editing, turn?.id])

  const data = preview.key === key ? preview.data : null
  const prevError = preview.key === key ? preview.error : null
  const conflicts = new Map((data?.conflicts ?? []).map((c) => [c.date, c]))
  const pendientes = [...conflicts.keys()].filter((d) => !skips.includes(d))
  const court = courts.find((c) => c.id === courtId)
  const precio = court && data?.dates?.[0]
    ? priceForSlots(court, club.price_bands, Array.from({ length: slots }, (_, i) => ({ date: data.dates[0], time: finDe(start, i) })))
    : null

  function pickDay(n) {
    setWeekday(n)
    setDesde(proximas(n, today, 1)[0])
    setSkips([])
  }
  const toggleSkip = (d) => setSkips((s) => (s.includes(d) ? s.filter((x) => x !== d) : [...s, d]))

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      if (editing) await api.clubs.fixedTurns.update(club.id, turn.id, { ...body, skip_dates: skips })
      else await api.clubs.fixedTurns.create(club.id, { ...body, skip_dates: skips })
      onCreated()
    } catch (err) {
      setError(err.message); setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-center justify-center bg-photo-shade/75"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="tf-title"
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overflow-x-hidden bg-surface border border-border-mid rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="tf-title" className="m-0 font-condensed font-bold text-[18px] text-white">{editing ? 'Editar turno fijo' : 'Nuevo turno fijo'}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="w-9 h-9 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white">
            <X size={16} />
          </button>
        </div>

        <fieldset className="border-0 p-0 m-0 min-w-0 flex flex-col gap-3">
          <legend className="text-[12px] text-soft mb-2">Cliente</legend>
          <div role="radiogroup" className="inline-flex self-start rounded-lg border border-border-strong p-0.5">
            {[{ v: true, l: 'Con cuenta' }, { v: false, l: 'Sin cuenta' }].map((o) => (
              <button key={o.l} type="button" role="radio" aria-checked={conCuenta === o.v} onClick={() => setConCuenta(o.v)}
                className={`px-3 min-h-9 rounded-md border-0 text-[13px] font-semibold cursor-pointer ${conCuenta === o.v ? 'bg-brand text-base' : 'bg-transparent text-content hover:text-white'}`}>
                {o.l}
              </button>
            ))}
          </div>
          {conCuenta ? (
            <>
              <label className="block">
                <span className="block text-[12px] text-soft mb-1.5">Usuario o email</span>
                <input className={INPUT} value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="@usuario o mail@ejemplo.com" autoComplete="off" />
              </label>
              {data?.user && (
                <div className="flex items-center gap-2.5 text-[13px] text-secondary">
                  <PlayerAvatar name={data.user.name} src={data.user.avatar_url} size={28} />
                  <span><span className="text-white font-semibold">{data.user.name}</span> · @{data.user.username} · lo ve en Mis reservas</span>
                </div>
              )}
              <label className="block">
                <span className="block text-[12px] text-soft mb-1.5">Nombre en la agenda <span className="text-dim">(opcional)</span></span>
                <input className={INPUT} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Ej: Grupo Canning" />
              </label>
            </>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="block text-[12px] text-soft mb-1.5">Nombre</span>
                <input className={INPUT} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Ej: Los de Martín" />
              </label>
              <label className="block">
                <span className="block text-[12px] text-soft mb-1.5">Teléfono <span className="text-dim">(opcional)</span></span>
                <input className={INPUT} value={contact} maxLength={40} inputMode="tel" onChange={(e) => setContact(e.target.value)} placeholder="+54 9 11 ..." />
              </label>
            </div>
          )}
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="block text-[12px] text-soft mb-1.5">Cancha</span>
            <select className={INPUT} value={courtId} onChange={(e) => { setCourtId(e.target.value); setSkips([]) }}>
              {courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-[12px] text-soft mb-1.5">Empieza</span>
            <select className={INPUT} value={start} onChange={(e) => { setStart(e.target.value); setSkips([]) }}>
              {HORAS.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          </label>
          <div>
            <span className="block text-[12px] text-soft mb-1.5">Duración</span>
            <div className="flex items-center justify-between h-11 rounded-lg border border-border-mid px-1.5">
              <button type="button" aria-label="Restar media hora" disabled={slots <= 1} onClick={() => { setSlots(slots - 1); setSkips([]) }}
                className="w-8 h-8 rounded-md border-0 bg-border-mid text-white cursor-pointer flex items-center justify-center disabled:opacity-35"><Minus size={14} /></button>
              <span className="text-[14px] text-white font-semibold">{slots * 30} min</span>
              <button type="button" aria-label="Sumar media hora" disabled={slots >= 8} onClick={() => { setSlots(slots + 1); setSkips([]) }}
                className="w-8 h-8 rounded-md border-0 bg-border-mid text-white cursor-pointer flex items-center justify-center disabled:opacity-35"><Plus size={14} /></button>
            </div>
          </div>
        </div>

        <fieldset className="border-0 p-0 m-0 min-w-0">
          <legend className="text-[12px] text-soft mb-2">Todos los</legend>
          <div className="flex flex-wrap gap-1.5">
            {DIAS.map((d) => <button key={d.n} type="button" aria-pressed={weekday === d.n} onClick={() => pickDay(d.n)} className={chip(weekday === d.n)}>{d.corto}</button>)}
          </div>
        </fieldset>

        <div className="grid gap-3 sm:grid-cols-2">
          {started ? (
            <p className="m-0 self-end text-[13px] text-secondary">Los cambios rigen desde hoy. Las fechas que ya pasaron no cambian.</p>
          ) : (
          <label className="block">
            <span className="block text-[12px] text-soft mb-1.5">Desde</span>
            <select className={INPUT} value={desde} onChange={(e) => { setDesde(e.target.value); setSkips([]) }}>
              {fechasDesde.map((d) => <option key={d} value={d}>{fechaCorta(d)}</option>)}
            </select>
          </label>
          )}
          <label className="block">
            <span className="block text-[12px] text-soft mb-1.5">Hasta</span>
            <select className={INPUT} value={hasta} onChange={(e) => setHasta(e.target.value)}>
              {turn?.ends_on && <option value="keep">Hasta el {fechaCorta(turn.ends_on)}</option>}
              {HASTA.map((o) => <option key={o.l} value={o.v}>{o.l}</option>)}
            </select>
          </label>
        </div>

        {precio?.total != null && (
          <p className="m-0 text-[13px] text-secondary">
            <span className="text-white font-semibold">{formatMoney(precio.total)} por turno</span> · se cobra en el club{precio.with_light ? ' · con luz' : ''}
          </p>
        )}

        {listo && (
          <section aria-labelledby="tf-fechas">
            <h3 id="tf-fechas" className="m-0 mb-2 text-[12px] font-mono tracking-widest text-muted">PRÓXIMAS FECHAS</h3>
            {prevError && <p role="alert" className="m-0 text-[13px] text-danger">{prevError}</p>}
            {!data && !prevError && <div className="h-24" aria-busy="true" />}
            {data && (
              <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
                {[...new Set([...data.dates, ...conflicts.keys()])].sort().map((d) => {
                  const c = conflicts.get(d)
                  const salteada = skips.includes(d)
                  return (
                    <li key={d} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${c && !salteada ? 'bg-premium/10 border border-premium/40' : 'border border-border-mid'}`}>
                      <span className={`w-20 text-[13px] font-semibold ${salteada ? 'text-dim line-through' : 'text-white'}`}>{fechaCorta(d)}</span>
                      <span className={`flex-1 min-w-0 text-[12px] truncate ${c && !salteada ? 'text-premium' : 'text-secondary'}`}>
                        {salteada ? 'Salteada' : c ? `Choca con la reserva de ${c.who}` : 'Libre'}
                      </span>
                      <button type="button" onClick={() => toggleSkip(d)}
                        className="shrink-0 bg-transparent border-0 p-0 text-[13px] font-semibold text-brand cursor-pointer hover:underline">
                        {salteada ? 'Volver a sumar' : 'Saltear'}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {pendientes.length > 0 && (
              <p className="m-0 mt-2 flex items-start gap-1.5 text-[12px] text-premium">
                <AlertTriangle size={14} aria-hidden="true" className="shrink-0 mt-px" />
                {pendientes.length === 1 ? 'Hay una fecha que choca con una reserva. Salteala para crear el turno.' : `Hay ${pendientes.length} fechas que chocan con reservas. Salteálas para crear el turno.`}
              </p>
            )}
          </section>
        )}

        {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <Btn type="button" size="md" onClick={onClose}>Cancelar</Btn>
          <Btn type="submit" variant="primary" size="md" loading={saving} disabled={!data || pendientes.length > 0}>{editing ? 'Guardar cambios' : 'Crear turno fijo'}</Btn>
        </div>
      </form>
    </div>
  )
}
