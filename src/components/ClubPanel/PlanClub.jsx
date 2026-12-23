import { useState } from 'react'
import { Sparkles, Lock } from 'lucide-react'
import { api } from '../../utils/api'
import { planBanner } from '../../utils/clubPlan'
import { useToast } from '../../context/useToast'
import { INPUT } from '../ProfileEdit/fields'
import Btn from '../shared/Btn'
import ModalShell from './Caja/ModalShell'

const TONE = {
  brand: 'border-brand/40 bg-brand/5',
  premium: 'border-premium/50 bg-premium/10',
  danger: 'border-danger/50 bg-danger/10',
  ok: 'border-border-mid bg-surface',
}
const ICON = { brand: 'text-brand', premium: 'text-premium', danger: 'text-danger', ok: 'text-green' }

// Cartel del plan Club arriba del panel: días de prueba, plan vencido y el pedido
export function PlanBanner({ club, me, onRequested }) {
  const [pidiendo, setPidiendo] = useState(false)
  const b = planBanner(club.club_plan, { isOwner: club.is_owner, price: club.plan_price })
  if (!b) return null
  return (
    <div role="status" className={`rounded-xl border px-4 py-3 mb-5 flex flex-wrap gap-3 items-center ${TONE[b.tone]}`}>
      <Sparkles size={18} className={`shrink-0 ${ICON[b.tone]}`} aria-hidden="true" />
      <span className="min-w-0 flex-1 basis-60">
        <span className="block text-[15px] font-bold text-white">{b.title}</span>
        <span className="block text-[14px] text-content">{b.text}</span>
      </span>
      {b.canRequest && <Btn variant="primary" className="min-h-11" onClick={() => setPidiendo(true)}>Pedir el plan Club</Btn>}
      {pidiendo && <PedirPlan club={club} me={me} onClose={() => setPidiendo(false)} onDone={(r) => { setPidiendo(false); onRequested(r) }} />}
    </div>
  )
}

function PedirPlan({ club, me, onClose, onDone }) {
  const { showToast } = useToast()
  const [phone, setPhone] = useState(me?.whatsapp ?? '')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      const r = await api.clubs.planRequest(club.id, { phone, note })
      showToast('Pedido enviado: te vamos a contactar')
      onDone(r)
    } catch (e2) { setError(e2.message); setSaving(false) }
  }
  return (
    <ModalShell title="Pedir el plan Club" sub="Te contactamos para configurar tu club y el abono." onClose={onClose} onSubmit={submit}>
      <ul className="m-0 pl-5 text-[14px] text-content leading-relaxed">
        <li>Caja, bar y stock.</li>
        <li>Encargados con permisos por área.</li>
        <li>Cobro online de reservas y estadísticas de ocupación.</li>
        <li>Galería de 16 fotos, y Organizador y Jugador+ para tu cuenta.</li>
      </ul>
      <label className="block">
        <span className="block text-[13px] text-soft mb-1.5">WhatsApp o teléfono</span>
        <input className={INPUT} inputMode="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 11 2345 6789" />
      </label>
      <label className="block">
        <span className="block text-[13px] text-soft mb-1.5">Algo que quieras contarnos (opcional)</span>
        <textarea rows={3} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: mejor de tarde"
          className="w-full bg-base border border-border-mid text-white px-3 py-2.5 rounded-lg text-[15px] outline-none font-sans focus:border-brand" />
      </label>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving}>Enviar pedido</Btn>
      </div>
    </ModalShell>
  )
}

// Aviso dentro de un área paga cuando el club no tiene el plan
export function PlanLockNote({ children }) {
  return (
    <p className="m-0 mb-4 flex items-start gap-2 rounded-lg border border-border-mid bg-surface px-3.5 py-2.5 text-[14px] text-content">
      <Lock size={15} className="shrink-0 mt-0.5 text-secondary" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

// Encargado de un club sin plan: no entra a ninguna sección
export function StaffSinPlan({ club }) {
  return (
    <div className="max-w-lg mx-auto mt-16 text-center px-4">
      <Lock size={28} className="text-secondary mx-auto mb-3" aria-hidden="true" />
      <h1 className="m-0 font-condensed font-bold text-[22px] text-white">El panel de {club.name} está en pausa</h1>
      <p className="m-0 mt-2 text-[15px] text-content leading-relaxed">Los encargados son parte del plan Club. Cuando el dueño lo active, volvés a entrar con los mismos permisos.</p>
    </div>
  )
}
