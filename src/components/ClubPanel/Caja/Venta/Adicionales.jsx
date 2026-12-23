import { useState } from 'react'
import { Plus } from 'lucide-react'
import { formatMoney } from '../../../../utils/money'
import { lineUnit, removalText } from '../../../../utils/sale'
import { INPUT } from '../../../ProfileEdit/fields'
import Btn from '../../../shared/Btn'
import ModalShell from '../ModalShell'
import { chip, LEGEND } from './styles'
import { Stepper } from './parts'

const onlyDigits = (v) => v.replace(/\D/g, '').slice(0, 7)

// Comida con adicionales que suman, cosas que se quitan sin cambiar el precio y nota para la cocina
export default function Adicionales({ product, extras, line, removalHints = [], addLabel = 'Agregar a la venta', onClose, onSave, onRemove }) {
  const [sel, setSel] = useState(line?.extras ?? [])
  const [removals, setRemovals] = useState(line?.removals ?? [])
  const [note, setNote] = useState(line?.note ?? '')
  const [qty, setQty] = useState(line?.qty ?? 1)
  const [otro, setOtro] = useState({ name: '', price: '' })
  const [quitar, setQuitar] = useState('')
  const custom = sel.filter((e) => !e.id)
  const hints = [...new Set([...removalHints, ...removals])]
  const draft = { unit_price: Number(product.price), extras: sel }
  const has = (e) => sel.some((x) => (e.id ? x.id === e.id : !x.id && x.name === e.name))
  const toggle = (e) => setSel((s) => (has(e) ? s.filter((x) => (e.id ? x.id !== e.id : x.id || x.name !== e.name)) : [...s, e]))

  function sumarOtro() {
    const name = otro.name.trim()
    if (!name || !Number(otro.price)) return
    if (!has({ name })) setSel((s) => [...s, { id: null, name, price: Number(otro.price) }])
    setOtro({ name: '', price: '' })
  }
  function sumarQuitar() {
    const t = removalText(quitar)
    if (t && !removals.includes(t)) setRemovals((r) => [...r, t])
    setQuitar('')
  }
  function submit(e) {
    e.preventDefault()
    onSave({ product_id: product.id, name: product.name, unit_price: Number(product.price), extras: sel, removals, note: note.trim(), qty })
  }
  const enter = (fn) => (e) => { if (e.key === 'Enter') { e.preventDefault(); fn() } }

  return (
    <ModalShell title={product.name} sub={`Precio base ${formatMoney(product.price)}`} onClose={onClose} onSubmit={submit}>
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={LEGEND}>Agregar</legend>
        <div className="flex flex-wrap gap-1.5">
          {[...extras, ...custom].map((e) => (
            <button key={e.id ?? `c-${e.name}`} type="button" aria-pressed={has(e)} className={chip(has(e))} onClick={() => toggle(e)}>
              {e.name} <span className={has(e) ? 'font-bold' : 'text-secondary'}>+{formatMoney(e.price)}</span>
            </button>
          ))}
        </div>
        <div className="mt-2.5 grid grid-cols-[minmax(0,1fr)_7.5rem_auto] gap-2">
          <input className={INPUT} aria-label="Otro adicional" placeholder="Otro adicional" maxLength={40} value={otro.name}
            onChange={(e) => setOtro((o) => ({ ...o, name: e.target.value }))} onKeyDown={enter(sumarOtro)} />
          <span className="flex items-center bg-base border border-border-mid rounded-sm focus-within:border-border-strong min-w-0">
            <span className="pl-2.5 text-muted text-[14px]" aria-hidden="true">$</span>
            <input inputMode="numeric" aria-label="Precio del adicional" placeholder="Precio" value={otro.price}
              onChange={(e) => setOtro((o) => ({ ...o, price: onlyDigits(e.target.value) }))} onKeyDown={enter(sumarOtro)}
              className="w-full min-w-0 bg-transparent border-0 text-white px-2 py-2.5 font-sans text-[14px] outline-none" />
          </span>
          <Btn type="button" className="min-h-11" onClick={sumarOtro} disabled={!otro.name.trim() || !Number(otro.price)}><Plus size={15} aria-hidden="true" /> Sumar</Btn>
        </div>
      </fieldset>

      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={LEGEND}>Quitar</legend>
        {hints.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2.5">
            {hints.map((r) => {
              const on = removals.includes(r)
              return <button key={r} type="button" aria-pressed={on} className={chip(on)} onClick={() => setRemovals((x) => (on ? x.filter((y) => y !== r) : [...x, r]))}>{r}</button>
            })}
          </div>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input className={INPUT} aria-label="Qué se quita" placeholder="Ej: manteca" maxLength={30} value={quitar} onChange={(e) => setQuitar(e.target.value)} onKeyDown={enter(sumarQuitar)} />
          <Btn type="button" className="min-h-11" onClick={sumarQuitar} disabled={!quitar.trim()}><Plus size={15} aria-hidden="true" /> Quitar</Btn>
        </div>
        <p className="m-0 mt-1.5 text-[13px] text-secondary">Quitar algo no cambia el precio.</p>
      </fieldset>

      <label className="block">
        <span className={`block ${LEGEND}`}>Nota para la cocina</span>
        <input className={INPUT} maxLength={120} placeholder="Ej: bien tostado" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border-mid bg-base px-4 py-3">
        <Stepper value={qty} onChange={setQty} />
        <span className="text-right min-w-0">
          {sel.length > 0 && <span className="block text-[13px] text-secondary truncate">{formatMoney(product.price)} + {sel.map((e) => e.name.toLowerCase()).join(', ')}</span>}
          <span className="block font-condensed font-bold text-[22px] text-white tabular-nums">{formatMoney(lineUnit(draft) * qty)}</span>
        </span>
      </div>

      <div className="flex gap-2">
        {line ? <Btn type="button" variant="danger" className="flex-1 min-h-12" onClick={onRemove}>Quitar de la venta</Btn>
          : <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>}
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12">{line ? 'Guardar' : addLabel}</Btn>
      </div>
    </ModalShell>
  )
}
