import { useState } from 'react'
import { CalendarOff, Plus, Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { arToday } from '../../../utils/purchases'
import { REASONS, closureFormError, closureHours, closureRange } from '../../../utils/clubClosures'
import { useToast } from '../../../context/useToast'
import { INPUT } from '../../ProfileEdit/fields'
import { TimePicker } from '../../Friendly/parts'
import ModalShell from '../../ClubPanel/Caja/ModalShell'
import Modal from '../../shared/Modal'
import Btn from '../../shared/Btn'

const chip = (on) => `min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`
const fecha = (d) => `${new Date(`${d}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '')} ${Number(d.slice(8, 10))}/${Number(d.slice(5, 7))}`

// Configuración › Días especiales: feriados, vacaciones o días con otro horario
export default function CierresEditor({ club, onChange }) {
  const { showToast } = useToast()
  const [list, setList] = useState(club.closures ?? [])
  const [nuevo, setNuevo] = useState(false)
  const [borrar, setBorrar] = useState(null)
  const [choques, setChoques] = useState(null)
  const set = (closures) => { setList(closures); onChange?.({ closures }) }

  async function quitar(c) {
    try { set((await api.clubs.closures.remove(club.id, c.id)).closures); showToast('Día especial borrado') }
    catch (e) { showToast(e.message, 'error') } finally { setBorrar(null) }
  }

  return (
    <section className="rounded-xl border border-border-mid bg-surface p-5 max-w-[880px] flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 basis-80 flex-1">
          <h2 className="m-0 text-[16px] font-bold text-white">Días especiales</h2>
          <p className="m-0 mt-1 text-[14px] text-secondary">Feriados, vacaciones o días con otro horario. Nadie puede reservar fuera de ese horario y los turnos fijos de esas fechas se saltean solos.</p>
        </div>
        <Btn variant="primary" icon={Plus} onClick={() => setNuevo(true)}>Agregar</Btn>
      </div>
      {!list.length ? (
        <p className="m-0 flex items-center gap-2 text-[14px] text-secondary"><CalendarOff size={16} aria-hidden="true" /> No hay días especiales cargados.</p>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-col">
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3 border-t border-border first:border-t-0">
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-white">{closureRange(c)} · {c.reason}</span>
                <span className={`block text-[13px] ${c.kind === 'closed' ? 'text-danger' : 'text-premium'}`}>{closureHours(c)}{c.starts_on !== c.ends_on ? ` · desde el ${fecha(c.starts_on)}` : ` · ${fecha(c.starts_on)}`}</span>
              </span>
              <button type="button" aria-label={`Borrar ${closureRange(c)} ${c.reason}`} onClick={() => setBorrar(c)}
                className="w-10 h-10 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-danger">
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {nuevo && <NuevoCierre club={club} onClose={() => setNuevo(false)} onDone={(r) => {
        set(r.closures); setNuevo(false)
        showToast(r.skipped_turns ? `Día especial guardado · ${r.skipped_turns} ${r.skipped_turns === 1 ? 'turno fijo salteado' : 'turnos fijos salteados'}` : 'Día especial guardado')
        if (r.conflicts.length) setChoques(r.conflicts)
      }} />}
      {borrar && <Modal title="¿Borrar este día especial?" message={`${closureRange(borrar)} · ${borrar.reason}. Los turnos fijos que había salteado vuelven a estar reservados.`} confirmText="Borrar" confirmDanger
        onCancel={() => setBorrar(null)} onConfirm={() => quitar(borrar)} />}
      {choques && (
        <ModalShell title="Hay reservas en esas fechas" sub="Quedan fuera del horario. Cancelalas desde Reservas si hace falta; el club decide." onClose={() => setChoques(null)} onSubmit={(e) => { e.preventDefault(); setChoques(null) }}>
          <ul className="list-none m-0 p-0 flex flex-col">
            {choques.map((b) => (
              <li key={b.group_id} className="py-2.5 border-t border-border first:border-t-0 text-[14px]">
                <span className="text-white font-semibold">{fecha(b.date)} · {b.start_time}</span>
                <span className="text-secondary"> · {b.court ? `${b.court} · ` : ''}{b.name}{b.status !== 'confirmed' ? ' · pendiente' : ''}</span>
              </li>
            ))}
          </ul>
          <Btn type="submit" variant="primary" className="min-h-12">Entendido</Btn>
        </ModalShell>
      )}
    </section>
  )
}

function NuevoCierre({ club, onClose, onDone }) {
  const today = arToday()
  const [f, setF] = useState({ starts_on: today, ends_on: today, kind: 'closed', open_time: '10:00', close_time: '18:00', reason: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const upd = (patch) => setF((x) => ({ ...x, ...patch }))
  const err = closureFormError(f, today)

  async function submit(e) {
    e.preventDefault()
    if (err) { setError(err); return }
    setSaving(true); setError(null)
    try { onDone(await api.clubs.closures.create(club.id, f)) } catch (e2) { setError(e2.message); setSaving(false) }
  }

  return (
    <ModalShell title="Nuevo día especial" sub="Un día o un rango de fechas." onClose={onClose} onSubmit={submit}>
      <div className="grid grid-cols-2 gap-3">
        <label className="block min-w-0"><span className="block text-[13px] text-soft mb-1.5">Desde</span>
          <input type="date" className={INPUT} min={today} value={f.starts_on} onChange={(e) => upd({ starts_on: e.target.value, ends_on: f.ends_on < e.target.value ? e.target.value : f.ends_on })} /></label>
        <label className="block min-w-0"><span className="block text-[13px] text-soft mb-1.5">Hasta</span>
          <input type="date" className={INPUT} min={f.starts_on || today} value={f.ends_on} onChange={(e) => upd({ ends_on: e.target.value })} /></label>
      </div>
      <fieldset className="m-0 p-0 border-0 flex flex-col gap-2">
        <legend className="mb-2 text-[13px] text-soft">Ese día el club</legend>
        <label className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 cursor-pointer ${f.kind === 'closed' ? 'border-brand bg-brand/5' : 'border-border-mid'}`}>
          <input type="radio" name="kind" checked={f.kind === 'closed'} onChange={() => upd({ kind: 'closed' })} className="accent-brand" />
          <span className="text-[14px] font-semibold text-white">Cierra todo el día</span>
        </label>
        <label className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 cursor-pointer ${f.kind === 'hours' ? 'border-brand bg-brand/5' : 'border-border-mid'}`}>
          <input type="radio" name="kind" checked={f.kind === 'hours'} onChange={() => upd({ kind: 'hours' })} className="accent-brand" />
          <span className="text-[14px] font-semibold text-white">Abre con otro horario</span>
        </label>
        {f.kind === 'hours' && (
          <div className="grid grid-cols-2 gap-3 mt-1">
            <div className="min-w-0"><span className="block text-[13px] text-soft mb-1.5">Abre</span><TimePicker id="cierre-abre" value={f.open_time} onChange={(v) => upd({ open_time: v })} /></div>
            <div className="min-w-0"><span className="block text-[13px] text-soft mb-1.5">Cierra</span><TimePicker id="cierre-cierra" value={f.close_time} onChange={(v) => upd({ close_time: v })} /></div>
          </div>
        )}
      </fieldset>
      <div>
        <span className="block text-[13px] text-soft mb-1.5">Motivo</span>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {REASONS.map((r) => <button key={r} type="button" className={chip(f.reason === r)} aria-pressed={f.reason === r} onClick={() => upd({ reason: r })}>{r}</button>)}
        </div>
        <input className={INPUT} maxLength={60} value={f.reason} onChange={(e) => upd({ reason: e.target.value })} placeholder="Ej: Navidad" aria-label="Motivo" />
        <span className="block mt-1.5 text-[12px] text-dim">Lo ven los jugadores al reservar.</span>
      </div>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving}>Guardar</Btn>
      </div>
    </ModalShell>
  )
}
