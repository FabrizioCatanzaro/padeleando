import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { api } from '../../../utils/api'
import { ADJUST_REASONS, adjustPreview } from '../../../utils/purchases'
import { INPUT } from '../../ProfileEdit/fields'
import Btn from '../../shared/Btn'
import ModalShell from '../Caja/ModalShell'
import { chip } from '../Caja/Venta/styles'

const BTN = 'w-12 h-12 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white'

// Ajuste manual del stock de un producto: cuánto sube o baja y por qué
export default function AjusteModal({ club, product, onClose, onDone }) {
  const [raw, setRaw] = useState('-1')
  const [reason, setReason] = useState('rotura')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const delta = Math.max(-9999, Math.min(9999, parseInt(raw.replace('−', '-'), 10) || 0))
  const prev = adjustPreview(product.stock_qty, delta)
  const step = (n) => setRaw(String(delta + n === 0 ? delta + 2 * n : delta + n))

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try { onDone(await api.clubs.stock.adjust(club.id, product.id, { delta, reason, note })) } catch (e2) { setError(e2.message); setSaving(false) }
  }

  return (
    <ModalShell title="Ajustar stock" sub={`${product.name} · hay ${product.stock_qty}`} onClose={onClose} onSubmit={submit}>
      <div className="flex items-center gap-2" role="group" aria-label="Cuánto cambia">
        <button type="button" className={BTN} aria-label="Restar uno" onClick={() => step(-1)}><Minus size={18} /></button>
        <input className={`${INPUT} h-12 text-center text-[18px] font-bold tabular-nums ${delta < 0 ? 'text-danger' : 'text-green'}`} inputMode="numeric" aria-label="Diferencia"
          value={raw} onChange={(e) => setRaw(e.target.value.replace(/[^\d−-]/g, '').slice(0, 5))} />
        <button type="button" className={BTN} aria-label="Sumar uno" onClick={() => step(1)}><Plus size={18} /></button>
      </div>
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className="text-[14px] font-semibold text-white mb-2">Motivo</legend>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(ADJUST_REASONS).map(([k, t]) => <button key={k} type="button" aria-pressed={reason === k} className={chip(reason === k)} onClick={() => setReason(k)}>{t}</button>)}
        </div>
      </fieldset>
      <label className="block">
        <span className="block text-[13px] text-soft mb-1.5">Nota {reason === 'otro' ? '' : '(opcional)'}</span>
        <input className={INPUT} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder={reason === 'conteo' ? 'Ej: conteo del cierre del domingo' : 'Ej: se cayó una caja'} />
      </label>
      <p className="m-0 text-[14px] text-content">Queda en <b className={prev.after < 0 ? 'text-danger' : 'text-white'}>{prev.after}</b>. Se guarda quién lo ajustó.</p>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!delta}>Guardar ajuste</Btn>
      </div>
    </ModalShell>
  )
}
