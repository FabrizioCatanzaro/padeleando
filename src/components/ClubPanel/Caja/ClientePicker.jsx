import { useState } from 'react'
import { api } from '../../../utils/api'
import { chargeError, creditLeft, customerOption } from '../../../utils/customers'
import { formatMoney } from '../../../utils/money'
import { INPUT } from '../../ProfileEdit/fields'
import Btn from '../../shared/Btn'

const NUEVO = '__nuevo'

// A qué cliente se carga lo que va a cuenta corriente; deja crear uno ahí mismo
export default function ClientePicker({ club, customers, value, amount, onChange, onCustomers }) {
  const [creando, setCreando] = useState(false)
  const [name, setName] = useState('')
  const [error, setError] = useState(null)
  const c = customers.find((x) => x.id === value) ?? null
  const problema = c ? chargeError(c, amount) : null

  async function crear() {
    if (!name.trim()) return
    setError(null)
    try {
      const r = await api.clubs.customers.create(club.id, { name })
      onCustomers(r.customers.filter((x) => x.active).map(({ id, name: n, credit_limit, balance }) => ({ id, name: n, credit_limit, balance })))
      onChange(r.customer_id); setCreando(false); setName('')
    } catch (e) { setError(e.message) }
  }

  return (
    <div className="rounded-xl border border-border-mid bg-base p-3.5 flex flex-col gap-2.5">
      <label className="block">
        <span className="block text-[13px] text-soft mb-1.5">Cliente de la cuenta corriente</span>
        <select className={INPUT} value={creando ? NUEVO : value ?? ''} onChange={(e) => { const v = e.target.value; setCreando(v === NUEVO); onChange(v === NUEVO || !v ? null : v) }}>
          <option value="">Elegí el cliente</option>
          {customers.map((x) => <option key={x.id} value={x.id}>{customerOption(x)}</option>)}
          <option value={NUEVO}>+ Nuevo cliente</option>
        </select>
      </label>
      {creando && (
        <div className="flex gap-2 items-end">
          <label className="block flex-1 min-w-0">
            <span className="block text-[13px] text-soft mb-1.5">Nombre</span>
            <input className={INPUT} autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Diego Martínez"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); crear() } }} />
          </label>
          <Btn type="button" className="min-h-11" disabled={!name.trim()} onClick={crear}>Crear</Btn>
        </div>
      )}
      {c && !problema && <p className="m-0 text-[13px] text-secondary">{creditLeft(c) == null ? `Queda debiendo ${formatMoney(c.balance + amount)}.` : `Queda debiendo ${formatMoney(c.balance + amount)} de ${formatMoney(c.credit_limit)}.`}</p>}
      {(problema || error) && <p role="alert" className="m-0 text-[13px] text-danger">{problema ?? error}</p>}
    </div>
  )
}
