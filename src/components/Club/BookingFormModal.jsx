import { useEffect, useState } from 'react'
import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Lightbulb, MessageCircle, Phone, X } from 'lucide-react'
import { api } from '../../utils/api'
import { useAuth } from '../../context/useAuth'
import { whatsappLink } from './clubForm'
import { slotRange, shortDayLabel } from './scheduleGrid'
import { priceForSlots } from '../../utils/bookingPrice'
import { payConfig, payOptions, bookingPlan, cancelUntil } from '../../utils/bookingPolicy'
import { formatMoney } from '../../utils/money'
import { INPUT } from '../ProfileEdit/fields'
import Btn from '../shared/Btn'
import { PagasConMercadoPago } from '../shared/MercadoPagoLogo'
import CourtGlyph from './CourtGlyph'

function fmtDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const label = new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}
const duracion = (min) => [Math.floor(min / 60) && `${Math.floor(min / 60)} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(' ')

const MODO = {
  full: { title: 'Pagar todo ahora', hint: () => 'Con Mercado Pago' },
  deposit: { title: 'Pagar una seña', hint: (p) => `${formatMoney(p.balance)} en el club` },
  club: { title: 'Pagar en el club', hint: () => 'Todo al llegar' },
}

// Qué pasa si cancela, según el plazo del club y cómo paga
function politica(mode, plan, hours, late) {
  if (mode === 'club') return 'Si no podés ir, cancelá desde Mis reservas para liberar el turno.'
  const conserva = plan.deposit != null ? 'el club conserva la seña' : 'el club conserva lo pagado'
  if (hours === 0) return `Podés cancelar con reintegro total hasta que empiece el turno.`
  if (late) return `Tu turno es en menos de ${hours} h: si cancelás, ${conserva}.`
  return `El club devuelve todo si cancelás hasta ${hours} h antes. Después, ${conserva}.`
}

// Reserva del jugador: forma de pago, datos de contacto y, si paga online, salto a Mercado Pago
export default function BookingFormModal({ club, courtId, courtName, date, slots, court, contested = false, onClose, onBooked }) {
  const { user } = useAuth()
  const [name, setName]       = useState(user?.name ?? '')
  const [contact, setContact] = useState(user?.whatsapp ?? '')
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState(null)
  const [done, setDone]       = useState(null)

  const price = court ? priceForSlots(court, club.price_bands, slots) : { total: null, with_light: false }
  const cfg = payConfig(club)
  const options = payOptions(cfg, { online: !!club.mp_connected && !!club.can_collect_online, hasPrice: price.total != null })
  const [mode, setMode] = useState(options[0])
  const plan = bookingPlan(mode, price.total, cfg)
  const until = cancelUntil(slots[0].date, slots[0].time, cfg.cancelHours)
  const [openedAt] = useState(() => Date.now())
  const late = openedAt >= new Date(until).getTime()
  const online = plan.status === 'awaiting_payment'

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const range = slotRange(slots, club.slot_minutes)
  const horario = `${range.start} a ${range.end} h${range.crossesTo ? ` (${shortDayLabel(range.crossesTo)})` : ''}`

  async function handleSubmit(e) {
    e.preventDefault()
    if (!name.trim())    { setError('Escribí tu nombre'); return }
    if (!contact.trim()) { setError('Escribí un teléfono o WhatsApp'); return }
    setError(null)
    setSaving(true)
    try {
      const res = await api.clubs.bookings.create(club.id, {
        court_id: courtId, date: slots[0].date, slots: slots.map((s) => s.time), pay: mode,
        guest_name: name.trim(), guest_contact: contact.trim(),
      })
      if (res.checkout_url) { window.location.assign(res.checkout_url); return }
      onBooked?.(res.bookings)
      setDone(res.status)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  const waMsg = encodeURIComponent(`Hola! Reservé${courtName ? ` la ${courtName}` : ' un turno'} en ${club.name} para el ${fmtDate(date)} de ${horario}.`)
  const waBase = whatsappLink(club.contact_whatsapp)
  const waHref = waBase ? `${waBase}?text=${waMsg}` : null
  const telHref = !waHref && club.contact_phone ? `tel:${club.contact_phone}` : null
  const submitLabel = online ? `Pagar ${formatMoney(plan.online)}` : cfg.autoConfirm ? 'Reservar' : 'Pedir el turno'

  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-center justify-center bg-photo-shade/75"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="bf-title"
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto overflow-x-hidden bg-surface border border-border-mid rounded-t-2xl sm:rounded-2xl pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          <h2 id="bf-title" className="m-0 font-condensed font-bold text-[18px] text-white">
            {done === 'confirmed' ? 'Turno reservado' : done ? 'Pedido enviado' : 'Confirmá tu reserva'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="w-9 h-9 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white">
            <X size={16} />
          </button>
        </div>

        <div className="mx-5 mt-4 rounded-xl border border-border-mid bg-base p-3.5 flex gap-3.5 items-center">
          {court && <CourtGlyph color={court.floorColor} wall={court.wallColor} className="w-8 h-14 shrink-0" />}
          <div className="min-w-0 flex-1">
            <div className="text-[12px] text-secondary truncate">{club.name}</div>
            {courtName && <div className="font-sans font-bold text-[15px] text-white truncate">{courtName}</div>}
            <div className="mt-1 flex flex-col gap-0.5 text-[13px] text-soft">
              <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} aria-hidden="true" />{fmtDate(date)}</span>
              <span className="inline-flex items-center gap-1.5"><Clock size={13} aria-hidden="true" />{horario} · {duracion(slots.length * club.slot_minutes)}</span>
            </div>
          </div>
          {price.total != null && (
            <div className="text-right shrink-0">
              <div className="font-condensed font-black text-[18px] text-white tabular-nums">{formatMoney(price.total)}</div>
              {price.with_light && <div className="inline-flex items-center gap-1 text-[11px] text-secondary"><Lightbulb size={11} aria-hidden="true" className="text-premium" />Con luz</div>}
            </div>
          )}
        </div>

        {done ? (
          <div className="px-5 py-5 flex flex-col gap-3">
            <p className="m-0 flex items-start gap-2 text-[14px] text-content leading-relaxed">
              <CheckCircle2 size={18} aria-hidden="true" className="text-brand shrink-0 mt-0.5" />
              {done === 'confirmed'
                ? 'Listo, el turno es tuyo. Lo pagás en el club.'
                : 'El club confirma tu pedido y te avisamos por la app.'}
            </p>
            {waHref && (
              <a href={waHref} target="_blank" rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-11 rounded-lg border border-border-strong text-white text-[14px] font-semibold no-underline hover:border-soft">
                <MessageCircle size={15} aria-hidden="true" /> Avisar al club por WhatsApp
              </a>
            )}
            {telHref && (
              <a href={telHref}
                className="inline-flex items-center justify-center gap-2 min-h-11 rounded-lg border border-border-strong text-white text-[14px] font-semibold no-underline hover:border-soft">
                <Phone size={15} aria-hidden="true" /> Llamar al club
              </a>
            )}
            <Btn variant="primary" full size="md" onClick={onClose}>Listo</Btn>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-5 py-5 flex flex-col gap-4">
            {options.length > 1 && (
              <fieldset className="border-0 p-0 m-0 min-w-0">
                <legend className="text-[12px] text-soft mb-2">Cómo querés pagar</legend>
                <div className="flex flex-col gap-2">
                  {options.map((m) => {
                    const p = bookingPlan(m, price.total, cfg)
                    const on = m === mode
                    return (
                      <label key={m} className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 cursor-pointer transition-colors ${on ? 'border-brand bg-brand/5' : 'border-border-mid hover:border-border-strong'}`}>
                        <input type="radio" name="bf-pay" value={m} checked={on} onChange={() => setMode(m)} className="accent-brand w-4 h-4" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-white">{MODO[m].title}</span>
                          <span className="block text-[12px] text-secondary">{MODO[m].hint(p)}</span>
                        </span>
                        <span className="font-condensed font-black text-[16px] text-white tabular-nums shrink-0">
                          {m === 'club' ? `${formatMoney(0)} ahora` : formatMoney(p.online)}
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            )}

            <p className="m-0 text-[13px] text-secondary leading-relaxed">
              <span className="text-white font-semibold">Cancelación.</span> {politica(mode, plan, cfg.cancelHours, late)}
            </p>

            {contested && !online && !cfg.autoConfirm && (
              <p role="note" className="m-0 flex items-start gap-2 rounded-lg border border-premium/40 bg-premium/10 px-3 py-2.5 text-[13px] text-premium leading-relaxed">
                <AlertTriangle size={16} aria-hidden="true" className="shrink-0 mt-0.5" />
                Otra persona también pidió este horario. El club decide a quién se lo confirma.
              </p>
            )}

            <label className="block">
              <span className="block text-[12px] text-soft mb-1.5">Tu nombre</span>
              <input className={INPUT} value={name} maxLength={60} autoComplete="name"
                onChange={(e) => setName(e.target.value)} placeholder="Nombre y apellido" />
            </label>
            <label className="block">
              <span className="block text-[12px] text-soft mb-1.5">Teléfono o WhatsApp</span>
              <input className={INPUT} value={contact} maxLength={40} inputMode="tel" autoComplete="tel"
                onChange={(e) => setContact(e.target.value)} placeholder="+54 9 11 ..." />
              <span className="block text-[12px] text-dim mt-1.5">El club te escribe acá si hace falta.</span>
            </label>

            {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}

            <div className="flex flex-col gap-2">
              <Btn type="submit" variant="primary" full size="md" loading={saving}>{submitLabel}</Btn>
              {online && (
                <div className="flex flex-col items-center gap-1.5">
                  <PagasConMercadoPago />
                  <span className="text-[12px] text-secondary">Te guardamos el turno 10 minutos mientras pagás.</span>
                </div>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
