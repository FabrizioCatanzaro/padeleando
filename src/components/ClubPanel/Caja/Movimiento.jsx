import { useState } from 'react'
import { api } from '../../../utils/api'
import { IN_REASONS, OUT_REASONS } from '../../../utils/cash'
import { isNetworkError, newClientId } from '../../../utils/cashQueue'
import { INPUT } from '../../ProfileEdit/fields'
import { MoneyInput } from '../../Friendly/parts'
import Btn from '../../shared/Btn'
import ModalShell from './ModalShell'

const chip = (on) => `min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`

// Ingreso o egreso a mano: monto, medio, motivo y nota
export default function Movimiento({ club, register, kind, methods, onClose, onDone, onQueue }) {
  const reasons = kind === 'in' ? IN_REASONS : OUT_REASONS
  const activos = methods.filter((m) => m.active && m.kind !== 'account')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState(activos.find((m) => m.kind === 'cash')?.id ?? activos[0]?.id)
  const [reason, setReason] = useState(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [clientId] = useState(newClientId)

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    const body = { session_id: register.session.id, kind, amount: amount === '' ? 0 : Number(amount), method_id: method, reason, note, client_id: clientId }
    try {
      onDone(await api.clubs.cash.movement(club.id, body), kind === 'in' ? 'Ingreso registrado' : 'Egreso registrado')
    } catch (e2) {
      if (isNetworkError(e2, navigator.onLine) && reason && Number(amount) > 0) {
        onQueue({ id: clientId, type: 'movement', body: { ...body, note: note.trim() || null, queued_at: new Date().toISOString() } }, 'Sin conexión: quedó en cola')
        return
      }
      setError(e2.message); setSaving(false)
    }
  }

  return (
    <ModalShell title={kind === 'in' ? 'Ingreso' : 'Egreso'} sub={`Caja ${register.name}`} onClose={onClose} onSubmit={submit}>
      <MoneyInput id="mov-monto" label="Monto" value={amount} onChange={setAmount} />
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className="text-[13px] text-soft mb-2">Medio</legend>
        <div className="flex flex-wrap gap-1.5">
          {activos.map((m) => <button key={m.id} type="button" aria-pressed={method === m.id} className={chip(method === m.id)} onClick={() => setMethod(m.id)}>{m.name}</button>)}
        </div>
      </fieldset>
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className="text-[13px] text-soft mb-2">Motivo</legend>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(reasons).map(([k, label]) => <button key={k} type="button" aria-pressed={reason === k} className={chip(reason === k)} onClick={() => setReason(k)}>{label}</button>)}
        </div>
      </fieldset>
      <label className="block">
        <span className="block text-[13px] text-soft mb-1.5">Nota {reason === 'otro' ? '' : '(opcional)'}</span>
        <input className={INPUT} value={note} maxLength={120} placeholder={kind === 'in' ? 'Ej: cambio que trajo Fer' : 'Ej: compra de hielo'} onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving}>{kind === 'in' ? 'Registrar ingreso' : 'Registrar egreso'}</Btn>
      </div>
    </ModalShell>
  )
}
