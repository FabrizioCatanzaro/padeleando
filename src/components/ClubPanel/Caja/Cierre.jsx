import { useState } from 'react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { cashMethods, closePreview } from '../../../utils/cash'
import { MoneyInput } from '../../Friendly/parts'
import Btn from '../../shared/Btn'
import ModalShell from './ModalShell'

const COLS = 'grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.9fr)]'
const COLS_SM = 'sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,0.9fr)]'
const diffCls = (d) => (d == null ? 'text-secondary' : d === 0 ? 'text-green' : d < 0 ? 'text-danger' : 'text-premium')
const diffTxt = (d) => (d == null ? '—' : d === 0 ? '$0' : `${d < 0 ? '−' : '+'}${formatMoney(Math.abs(d))}`)

// Cerrar caja: contar cada medio, explicar la diferencia y dejar el fondo para la próxima
export default function Cierre({ club, register, methods, onClose, onDone }) {
  const s = register.session
  const lista = cashMethods(methods.filter((m) => m.kind !== 'account'), s.expected)
  const [counted, setCounted] = useState({})
  const [note, setNote] = useState('')
  const [fondo, setFondo] = useState(register.suggested_float ? String(register.suggested_float) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const p = closePreview({ methods: lista, expected: s.expected, counted, nextFloat: fondo })
  const listo = !p.missing && (!p.hasDiff || note.trim()) && !p.floatTooBig

  async function submit(e) {
    e.preventDefault()
    if (!listo) return
    setSaving(true); setError(null)
    try {
      const body = { counted: Object.fromEntries(lista.map((m) => [m.id, Number(counted[m.id] || 0)])), note, next_float: fondo === '' ? 0 : Number(fondo) }
      onDone(await api.clubs.cash.close(club.id, s.id, body), 'Caja cerrada')
    } catch (e2) { setError(e2.message); setSaving(false) }
  }

  return (
    <ModalShell wide title={`Cerrar ${register.name}`} sub={`Abierta por ${s.opened_by_name ?? 'alguien del club'} · ${s.movements.length} movimientos`} onClose={onClose} onSubmit={submit}>
      <p className="m-0 text-[14px] text-content leading-relaxed">Contá lo que hay en cada medio y cargalo. La caja lo compara con lo que espera.</p>
      <div className="rounded-xl border border-border-mid overflow-hidden">
        <div className={`hidden sm:grid ${COLS} gap-2 px-3 py-2.5 bg-base text-[11px] font-bold tracking-wider uppercase text-secondary`}>
          <span>Medio</span><span className="text-right">Espera</span><span>Contado</span><span className="text-right">Dif.</span>
        </div>
        {p.rows.map((r) => (
          <div key={r.id} className={`grid grid-cols-[minmax(0,1fr)_auto] ${COLS_SM} gap-x-3 gap-y-2 items-center px-3 py-3 sm:py-2 border-t border-border first:border-t-0 sm:first:border-t`}>
            <span className="min-w-0">
              <span className="block text-[15px] sm:text-[14px] font-semibold text-white truncate">{r.name}</span>
              <span className="block sm:hidden text-[13px] text-secondary tabular-nums">Espera {formatMoney(r.expected)}</span>
            </span>
            <span className="hidden sm:block text-right text-[14px] text-content tabular-nums">{formatMoney(r.expected)}</span>
            <span className="col-span-2 sm:col-span-1 row-start-2 sm:row-start-auto flex items-center bg-base border border-border-mid rounded-lg focus-within:border-brand">
              <span className="pl-3 sm:pl-2.5 text-muted text-[15px] sm:text-[14px]" aria-hidden="true">$</span>
              <input inputMode="numeric" aria-label={`${r.name} contado`} value={counted[r.id] ?? ''} placeholder="Cargar"
                onChange={(e) => setCounted((c) => ({ ...c, [r.id]: e.target.value.replace(/\D/g, '').slice(0, 9) }))}
                className="w-full min-w-0 bg-transparent border-0 text-white px-2 py-3 sm:py-2.5 font-sans text-[16px] sm:text-[15px] font-bold outline-none" />
            </span>
            <span className={`col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto text-right text-[14px] font-bold tabular-nums ${diffCls(r.diff)}`}>{diffTxt(r.diff)}</span>
          </div>
        ))}
        <div className={`grid grid-cols-[minmax(0,1fr)_auto] ${COLS_SM} gap-2 px-3 py-3 border-t border-border-strong bg-base text-[14px]`}>
          <span className="font-bold text-white">Total<span className="sm:hidden font-normal text-secondary"> · contado {formatMoney(p.totalCounted)} de {formatMoney(p.totalExpected)}</span></span>
          <span className="hidden sm:block text-right text-white font-semibold tabular-nums">{formatMoney(p.totalExpected)}</span>
          <span className="hidden sm:block text-white font-semibold tabular-nums pl-2.5">{formatMoney(p.totalCounted)}</span>
          <span className={`text-right font-bold tabular-nums ${p.missing ? 'text-secondary' : diffCls(p.difference)}`}>{p.missing ? `Faltan ${p.missing}` : diffTxt(p.difference)}</span>
        </div>
      </div>

      {p.hasDiff && (
        <label className="block">
          <span className="block text-[14px] font-semibold text-white mb-1.5">Por qué hay diferencia <span className="font-normal text-danger">· obligatorio</span></span>
          <textarea rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: faltó cambio en un vuelto"
            className="w-full bg-base border border-border-mid text-white px-3 py-2.5 rounded-lg text-[15px] outline-none font-sans focus:border-brand" />
        </label>
      )}

      <div className="rounded-xl border border-border-mid bg-base p-4 flex flex-col gap-3">
        <MoneyInput id="cierre-fondo" label="Queda de fondo para la próxima apertura" value={fondo} onChange={setFondo} />
        <div className="flex justify-between text-[14px]"><span className="text-secondary">Retirás en efectivo</span><span className="font-bold text-white tabular-nums">{formatMoney(p.withdrawn)}</span></div>
        {p.floatTooBig && <p className="m-0 text-[13px] text-danger">El fondo no puede ser mayor al efectivo contado.</p>}
      </div>

      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Volver</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!listo}>Cerrar caja</Btn>
      </div>
      <p className="m-0 -mt-2 text-[13px] text-secondary text-center">{p.missing ? 'Se habilita cuando cargues todos los medios.' : 'Queda registrado quién la cerró.'}</p>
    </ModalShell>
  )
}
