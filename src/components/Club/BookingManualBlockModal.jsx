import { useEffect, useState } from 'react'
import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Lightbulb, X } from 'lucide-react'
import { api } from '../../utils/api'
import { slotRange, shortDayLabel } from './scheduleGrid'
import { priceForSlots } from '../../utils/bookingPrice'
import { formatMoney } from '../../utils/money'
import { INPUT } from '../ProfileEdit/fields'
import Btn from '../shared/Btn'
import CourtGlyph from './CourtGlyph'

function fmtDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const label = new Date(y, m - 1, d).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}
const duracion = (min) => [Math.floor(min / 60) && `${Math.floor(min / 60)} h`, min % 60 && `${min % 60} min`].filter(Boolean).join(' ')

// Bloqueo manual del dueño o un encargado: datos opcionales, queda confirmado y rechaza las pendientes del horario
export default function BookingManualBlockModal({ club, courtId, courtName, date, slots, court, overlappingPendingCount = 0, onClose, onBooked }) {
  const [name, setName]       = useState('')
  const [contact, setContact] = useState('')
  const [saving, setSaving]   = useState(false)
  const [error, setError]     = useState(null)
  const [done, setDone]       = useState(false)

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const range = slotRange(slots, club.slot_minutes)
  const horario = `${range.start} a ${range.end} h${range.crossesTo ? ` (${shortDayLabel(range.crossesTo)})` : ''}`
  const price = court ? priceForSlots(court, club.price_bands, slots) : null

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const created = await api.clubs.bookings.createManual(club.id, {
        court_id: courtId, date: slots[0].date, slots: slots.map((s) => s.time),
        guest_name: name.trim() || undefined,
        guest_contact: contact.trim() || undefined,
      })
      setDone(true)
      onBooked?.(created)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-center justify-center bg-photo-shade/75"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="mb-title"
        className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto overflow-x-hidden bg-surface border border-border-mid rounded-t-2xl sm:rounded-2xl pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          <h2 id="mb-title" className="m-0 font-condensed font-bold text-[18px] text-white">
            {done ? 'Turno reservado' : 'Marcar como reservado'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="w-9 h-9 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white">
            <X size={16} />
          </button>
        </div>

        <div className="mx-5 mt-4 rounded-xl border border-border-mid bg-base p-3.5 flex gap-3.5 items-center">
          {court && <CourtGlyph color={court.floorColor} wall={court.wallColor} className="w-8 h-14 shrink-0" />}
          <div className="min-w-0 flex-1">
            {courtName && <div className="font-sans font-bold text-[15px] text-white truncate">{courtName}</div>}
            <div className="mt-1 flex flex-col gap-0.5 text-[13px] text-soft">
              <span className="inline-flex items-center gap-1.5"><CalendarDays size={13} aria-hidden="true" />{fmtDate(date)}</span>
              <span className="inline-flex items-center gap-1.5"><Clock size={13} aria-hidden="true" />{horario} · {duracion(slots.length * club.slot_minutes)}</span>
            </div>
          </div>
          {price?.total != null && (
            <div className="text-right shrink-0">
              <div className="font-condensed font-black text-[18px] text-white tabular-nums">{formatMoney(price.total)}</div>
              {price.with_light && <div className="inline-flex items-center gap-1 text-[11px] text-secondary"><Lightbulb size={11} aria-hidden="true" className="text-premium" />Con luz</div>}
            </div>
          )}
        </div>

        {done ? (
          <div className="px-5 py-5 flex flex-col gap-4">
            <p className="m-0 flex items-start gap-2 text-[14px] text-content leading-relaxed">
              <CheckCircle2 size={18} aria-hidden="true" className="text-brand shrink-0 mt-0.5" />
              Queda bloqueado en la grilla. Nadie lo puede reservar desde la app.
            </p>
            <Btn variant="primary" full size="md" onClick={onClose}>Listo</Btn>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-5 py-5 flex flex-col gap-4">
            <p className="m-0 text-[13px] text-secondary leading-relaxed">
              Para un turno que te pidieron por teléfono, WhatsApp o en el club. Se confirma al instante.
            </p>

            {overlappingPendingCount > 0 && (
              <p role="note" className="m-0 flex items-start gap-2 rounded-lg border border-premium/40 bg-premium/10 px-3 py-2.5 text-[13px] text-premium leading-relaxed">
                <AlertTriangle size={16} aria-hidden="true" className="shrink-0 mt-0.5" />
                {overlappingPendingCount === 1
                  ? 'Hay 1 pedido pendiente en este horario. Se rechaza y se le avisa.'
                  : `Hay ${overlappingPendingCount} pedidos pendientes en este horario. Se rechazan y se les avisa.`}
              </p>
            )}

            <label className="block">
              <span className="block text-[12px] text-soft mb-1.5">Nombre <span className="text-dim">(opcional)</span></span>
              <input className={INPUT} value={name} maxLength={60} autoComplete="off"
                onChange={(e) => setName(e.target.value)} placeholder="Quién juega" />
            </label>
            <label className="block">
              <span className="block text-[12px] text-soft mb-1.5">Teléfono o WhatsApp <span className="text-dim">(opcional)</span></span>
              <input className={INPUT} value={contact} maxLength={40} inputMode="tel" autoComplete="off"
                onChange={(e) => setContact(e.target.value)} placeholder="+54 9 11 ..." />
            </label>

            {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}

            <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <Btn type="button" size="md" onClick={onClose}>Cancelar</Btn>
              <Btn type="submit" variant="primary" size="md" loading={saving}>Marcar como reservado</Btn>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
