import { useState } from 'react'
import { api } from '../../utils/api'
import { formatMoney } from '../../utils/money'
import { clubGrantError, clubGrantForm } from '../../utils/admin'
import { BTN, BTN_PRIMARY, INPUT, ErrorText } from './parts/ui'

// Abono del plan Club cargado a mano: período, fecha de inicio y monto
export default function ClubGrantForm({ userId, suggested, courts, onDone, onCancel, extra = null }) {
  const [form, setForm] = useState(() => clubGrantForm({ suggested_amount: suggested }))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const err = clubGrantError(form)

  async function dar() {
    if (err) { setError(err); return }
    setBusy(true); setError(null)
    try {
      await api.admin.grantClubPlan(userId, { billing_period: form.billing_period, starts_at: form.starts_at, amount: Number(form.amount) })
      await onDone('Plan Club cargado')
    } catch (e) { setError(e.message); setBusy(false) }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <label className="font-sans text-[13px] text-secondary flex flex-col gap-1">Período
          <select className={INPUT} value={form.billing_period} onChange={(e) => setForm((f) => ({ ...f, billing_period: e.target.value }))}>
            <option value="monthly">Mensual</option>
            <option value="annual">Anual</option>
          </select>
        </label>
        <label className="font-sans text-[13px] text-secondary flex flex-col gap-1">Desde
          <input type="date" className={INPUT} value={form.starts_at} onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))} />
        </label>
        <label className="font-sans text-[13px] text-secondary flex flex-col gap-1">Monto
          <input inputMode="numeric" className={INPUT} value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value.replace(/\D/g, '').slice(0, 9) }))} />
        </label>
      </div>
      {suggested > 0 && <p className="m-0 font-sans text-[13px] text-muted">Sugerido: {formatMoney(suggested)} por mes{courts ? ` (${courts} canchas × el turno de 1 h de la más cara)` : ''}.</p>}
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap gap-2.5 justify-end">
        {extra}
        {onCancel && <button type="button" className={BTN} disabled={busy} onClick={onCancel}>Cancelar</button>}
        <button type="button" className={BTN_PRIMARY} disabled={busy || !!err} onClick={dar}>{busy ? 'Cargando…' : 'Dar el plan Club'}</button>
      </div>
    </div>
  )
}
