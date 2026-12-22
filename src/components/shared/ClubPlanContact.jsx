import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import { api } from '../../utils/api'
import { useAuth } from '../../context/useAuth'
import { whatsappConTexto } from '../../utils/contacto'
import { INPUT } from '../ProfileEdit/fields'
import Btn from './Btn'
import ModalShell from '../ClubPanel/Caja/ModalShell'

const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'long' })

// Pedido del plan Club desde la ventana de planes: con el club propio o, si no tiene, con el nombre del club
export default function ClubPlanContact({ onClose }) {
  const { user } = useAuth()
  const [state, setState] = useState(null)
  const [error, setError] = useState(null)
  const [clubId, setClubId] = useState('')
  const [form, setForm] = useState({ club_name: '', locality: '', phone: user?.whatsapp ?? '', note: '' })
  const [saving, setSaving] = useState(false)
  const [sent, setSent] = useState(null)

  useEffect(() => {
    if (!user) return undefined
    let alive = true
    api.me.clubPlan().then((s) => { if (alive) { setState(s); setClubId(s.clubs[0]?.id ?? '') } }).catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [user])

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const sinClub = state && !state.clubs.length
  const pedido = sent ?? state?.request
  const wa = whatsappConTexto(`Hola, quiero el plan Club para ${state?.clubs.find((c) => c.id === clubId)?.name ?? (form.club_name || 'mi club')}.`)

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      const body = sinClub ? { club_name: form.club_name, locality: form.locality, phone: form.phone, note: form.note } : { club_id: clubId, phone: form.phone, note: form.note }
      const r = await api.me.clubPlanRequest(body)
      setSent({ created_at: r.requested_at ?? new Date().toISOString(), club_name: sinClub ? form.club_name : state.clubs.find((c) => c.id === clubId)?.name })
    } catch (e2) { setError(e2.message) } finally { setSaving(false) }
  }

  const contenido = !user ? (
    <ModalShell title="Plan Club" sub="Para tu club en Padeleando" onClose={onClose} onSubmit={(e) => e.preventDefault()}>
      <p className="m-0 text-[15px] text-content leading-relaxed">Iniciá sesión con tu cuenta, o creá una, y pedinos el plan Club desde acá.</p>
      <Link to="/login" className="inline-flex items-center justify-center gap-2 min-h-12 w-full rounded-sm no-underline text-sm bg-brand text-base font-condensed font-bold tracking-widest hover:opacity-90">Iniciar sesión</Link>
    </ModalShell>
  ) : pedido ? (
    <ModalShell title="Ya lo pediste" sub={pedido.club_name ? `Plan Club para ${pedido.club_name}` : 'Plan Club'} onClose={onClose} onSubmit={(e) => { e.preventDefault(); onClose() }}>
      <p className="m-0 text-[15px] text-content leading-relaxed">Lo recibimos el {fecha(pedido.created_at)}. Te vamos a contactar para {sinClub ? 'cargar tu club, ' : ''}configurarlo y armar el abono.</p>
      <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 min-h-12 w-full rounded-sm no-underline text-sm border border-border-strong text-content hover:text-white"><MessageCircle size={16} aria-hidden="true" /> Escribinos por WhatsApp</a>
      <Btn type="submit" variant="primary" className="min-h-12">Listo</Btn>
    </ModalShell>
  ) : (
    <ModalShell title="Quiero el plan Club" sub="Te contactamos para configurar tu club y armar el abono." onClose={onClose} onSubmit={submit}>
      {!state ? <div className="min-h-40" /> : (
        <>
          {sinClub ? (
            <>
              <p className="m-0 text-[14px] text-content leading-relaxed">Si tu club todavía no está en Padeleando, lo cargamos juntos y te lo asignamos.</p>
              <label className="block">
                <span className="block text-[13px] text-soft mb-1.5">¿Cómo se llama tu club?</span>
                <input className={INPUT} maxLength={80} required value={form.club_name} onChange={set('club_name')} placeholder="Ej: Padel Norte" />
              </label>
              <label className="block">
                <span className="block text-[13px] text-soft mb-1.5">¿Dónde queda? (opcional)</span>
                <input className={INPUT} maxLength={80} value={form.locality} onChange={set('locality')} placeholder="Ej: Moreno, Buenos Aires" />
              </label>
            </>
          ) : state.clubs.length > 1 ? (
            <label className="block">
              <span className="block text-[13px] text-soft mb-1.5">¿Para qué club?</span>
              <select className={INPUT} value={clubId} onChange={(e) => setClubId(e.target.value)}>
                {state.clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
          ) : (
            <p className="m-0 text-[14px] text-content">Para <span className="text-white font-semibold">{state.clubs[0].name}</span>.</p>
          )}
          <label className="block">
            <span className="block text-[13px] text-soft mb-1.5">WhatsApp o teléfono</span>
            <input className={INPUT} inputMode="tel" maxLength={30} value={form.phone} onChange={set('phone')} placeholder="Ej: 11 2345 6789" />
          </label>
          <label className="block">
            <span className="block text-[13px] text-soft mb-1.5">Algo que quieras contarnos (opcional)</span>
            <textarea rows={3} maxLength={300} value={form.note} onChange={set('note')} placeholder="Ej: tenemos 4 canchas y un bar"
              className="w-full bg-base border border-border-mid text-white px-3 py-2.5 rounded-lg text-[15px] outline-none font-sans focus:border-brand" />
          </label>
          {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
          <div className="flex gap-2">
            <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
            <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={sinClub && !form.club_name.trim()}>Enviar pedido</Btn>
          </div>
          <a href={wa} target="_blank" rel="noreferrer" className="self-center text-[14px] text-secondary underline hover:text-white">O escribinos por WhatsApp</a>
        </>
      )}
    </ModalShell>
  )
  return createPortal(contenido, document.body)
}
