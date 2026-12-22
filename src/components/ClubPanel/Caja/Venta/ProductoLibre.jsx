import { useState } from 'react'
import { api } from '../../../../utils/api'
import { formatMoney } from '../../../../utils/money'
import { INPUT } from '../../../ProfileEdit/fields'
import { MoneyInput } from '../../../Friendly/parts'
import { SwitchRow } from '../../../shared/Switch'
import Btn from '../../../shared/Btn'
import ModalShell from '../ModalShell'
import { Stepper } from './parts'

// Algo que no está en el catálogo: nombre, precio y cantidad; opcionalmente queda guardado
export default function ProductoLibre({ club, canSave, kitchenToggle = false, addLabel = 'Agregar a la venta', onClose, onAdd }) {
  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [qty, setQty] = useState(1)
  const [guardar, setGuardar] = useState(false)
  const [cocina, setCocina] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const total = (Number(price) || 0) * qty
  const listo = name.trim() && Number(price) > 0

  async function submit(e) {
    e.preventDefault()
    if (!listo) return
    const base = { name: name.trim(), unit_price: Number(price), qty, unlisted: true, kitchen: kitchenToggle && cocina }
    if (!guardar) return onAdd(base)
    setSaving(true); setError(null)
    try {
      const p = await api.clubs.products.create(club.id, { name: base.name, price: base.unit_price, track_stock: false, register_ids: [] })
      onAdd({ ...base, product_id: p.id }, p)
    } catch (e2) { setError(e2.message); setSaving(false) }
  }

  return (
    <ModalShell title="Producto sin cargar" sub="Para algo que no está en el catálogo" onClose={onClose} onSubmit={submit}>
      <label className="block">
        <span className="block text-[12px] text-soft mb-1.5">Nombre</span>
        <input className={INPUT} maxLength={60} value={name} autoFocus placeholder="Ej: Hielo" onChange={(e) => setName(e.target.value)} />
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
        <MoneyInput id="libre-precio" label="Precio" value={price} onChange={setPrice} />
        <Stepper value={qty} onChange={setQty} />
      </div>
      {kitchenToggle && (
        <SwitchRow checked={cocina} onChange={setCocina} title={cocina ? 'Va a la cocina' : 'No va a la cocina'}
          hint={cocina ? 'Aparece en las comandas del bar.' : 'Se entrega en el mostrador.'} />
      )}
      {canSave && (
        <SwitchRow checked={guardar} onChange={setGuardar} title="Guardarlo en el catálogo"
          hint={guardar ? 'Aparece la próxima vez. Sin control de stock hasta que lo edites.' : 'Queda solo en esta venta.'} />
      )}
      <p className="m-0 text-[13px] text-secondary">No descuenta stock. En Reportes figura como «sin cargar», con quién lo agregó.</p>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex items-center justify-between rounded-xl border border-border-mid bg-base px-4 py-3">
        <span className="text-[14px] text-secondary">Total</span>
        <span className="font-condensed font-bold text-[22px] text-white tabular-nums">{formatMoney(total)}</span>
      </div>
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!listo}>{addLabel}</Btn>
      </div>
    </ModalShell>
  )
}
