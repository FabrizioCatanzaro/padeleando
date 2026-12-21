import { depositAmount, CANCEL_HOURS_OPTIONS } from '../../../utils/bookingPolicy'
import { formatMoney } from '../../../utils/money'
import { MoneyInput } from '../../Friendly/parts'
import { SwitchRow } from '../../shared/Switch'
import { INPUT } from '../../ProfileEdit/fields'

const ANTICIPACION = [
  { days: 7, label: '1 semana' }, { days: 14, label: '2 semanas' }, { days: 21, label: '3 semanas' },
  { days: 30, label: '1 mes' }, { days: 60, label: '2 meses' }, { days: 90, label: '3 meses' },
]
const plazoTexto = (h) => (h === 0 ? 'Hasta que empieza el turno' : `${h} h antes del turno`)
const EJEMPLO = 66000

function Bloque({ title, children }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="m-0 text-[12px] font-mono tracking-widest text-muted">{title}</h3>
      {children}
    </section>
  )
}

// Confirmación, formas de pago, seña, anticipación y plazo de cancelación del club
export default function ReservasConfig({ club, form, onChange }) {
  const set = (patch) => onChange({ ...form, ...patch })
  const online = !!club.mp_connected && !!club.can_collect_online
  const sinMp = !club.mp_connected
    ? 'Vinculá Mercado Pago en el perfil del club para cobrar por la app.'
    : 'Cobrar por la app es parte del plan Club.'
  const sena = depositAmount(EJEMPLO, form.booking_deposit_type, form.booking_deposit_value)

  return (
    <div className="flex flex-col gap-6">
      <Bloque title="CONFIRMACIÓN">
        <SwitchRow checked={form.booking_auto_confirm} onChange={(v) => set({ booking_auto_confirm: v })}
          title="Confirmar automáticamente"
          hint={form.booking_auto_confirm
            ? 'Un turno libre queda confirmado al reservar. Una reserva pagada se confirma siempre.'
            : 'Aprobás cada pedido que se paga en el club. Una reserva pagada se confirma siempre.'} />
      </Bloque>

      <Bloque title="CÓMO PAGA EL JUGADOR">
        {!online && <p className="m-0 text-[13px] text-secondary">{sinMp}</p>}
        <SwitchRow checked={online && form.booking_pay_full} disabled={!online} onChange={(v) => set({ booking_pay_full: v })}
          title="Pago total por la app" hint="Paga todo con Mercado Pago al reservar." />
        <SwitchRow checked={online && form.booking_pay_deposit} disabled={!online} onChange={(v) => set({ booking_pay_deposit: v })}
          title="Seña por la app" hint="Paga una parte al reservar y el resto en el club." />
        {online && form.booking_pay_deposit && (
          <div className="rounded-lg border border-border-mid p-3 flex flex-col gap-3">
            <div role="radiogroup" aria-label="Cómo se calcula la seña" className="inline-flex self-start rounded-lg border border-border-strong p-0.5">
              {[{ v: 'percent', l: 'Porcentaje' }, { v: 'amount', l: 'Monto fijo' }].map((o) => (
                <button key={o.v} type="button" role="radio" aria-checked={form.booking_deposit_type === o.v}
                  onClick={() => set({ booking_deposit_type: o.v })}
                  className={`px-3 min-h-9 rounded-md border-0 text-[13px] font-semibold cursor-pointer ${form.booking_deposit_type === o.v ? 'bg-brand text-base' : 'bg-transparent text-content hover:text-white'}`}>
                  {o.l}
                </button>
              ))}
            </div>
            {form.booking_deposit_type === 'percent' ? (
              <label className="block max-w-[180px]">
                <span className="block text-[12px] text-soft mb-1.5">Porcentaje de la seña</span>
                <span className="flex items-center gap-2">
                  <input className={INPUT} inputMode="numeric" value={form.booking_deposit_value}
                    onChange={(e) => set({ booking_deposit_value: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
                  <span className="text-muted">%</span>
                </span>
              </label>
            ) : (
              <div className="max-w-[220px]">
                <MoneyInput id="rc-sena" label="Monto de la seña" value={form.booking_deposit_value}
                  onChange={(v) => set({ booking_deposit_value: v })} />
              </div>
            )}
            {sena != null && (
              <p className="m-0 text-[12px] text-secondary">Un turno de {formatMoney(EJEMPLO)} pide {formatMoney(sena)} de seña.</p>
            )}
          </div>
        )}
        <SwitchRow checked={form.booking_pay_club} onChange={(v) => set({ booking_pay_club: v })}
          title="Pagar en el club" hint="Reserva sin pagar nada por la app. Gratis en cualquier plan." />
        <p className="m-0 text-[12px] text-dim">Mientras paga, el turno queda guardado 10 minutos. Si no paga, se libera.</p>
      </Bloque>

      <Bloque title="ANTICIPACIÓN Y CANCELACIÓN">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="block text-[12px] text-soft mb-1.5">Se reserva con hasta</span>
            <select className={INPUT} value={form.booking_horizon_days} onChange={(e) => set({ booking_horizon_days: Number(e.target.value) })}>
              {ANTICIPACION.map((o) => <option key={o.days} value={o.days}>{o.label} de anticipación</option>)}
            </select>
          </label>
          <label className="block">
            <span className="block text-[12px] text-soft mb-1.5">Plazo para cancelar con reintegro</span>
            <select className={INPUT} value={form.booking_cancel_hours} onChange={(e) => set({ booking_cancel_hours: Number(e.target.value) })}>
              {CANCEL_HOURS_OPTIONS.map((h) => <option key={h} value={h}>{plazoTexto(h)}</option>)}
            </select>
          </label>
        </div>
        <ul className="m-0 mt-1 p-0 list-none flex flex-col gap-1 text-[13px] text-secondary">
          <li><span className="text-white">Antes del plazo:</span> se devuelve todo.</li>
          <li><span className="text-white">Después del plazo:</span> el club conserva la seña. Un pago total se devuelve menos la seña; sin seña configurada, el club conserva lo pagado.</li>
          <li><span className="text-white">Si cancela el club:</span> se devuelve todo, siempre.</li>
        </ul>
      </Bloque>

      <Bloque title="AVISOS POR MAIL">
        <SwitchRow checked={form.booking_daily_mail} onChange={(v) => set({ booking_daily_mail: v })}
          title="Agenda del día siguiente" hint="Todos los días a las 20 h, a vos y a los encargados de reservas." />
        <SwitchRow checked={form.booking_mail_each} onChange={(v) => set({ booking_mail_each: v })}
          title="Cada reserva nueva o cancelada" hint="Además del aviso en la app." />
        <p className="m-0 text-[12px] text-dim">El jugador con cuenta recibe un mail cuando su reserva se pide, se confirma, se paga, se rechaza o se cancela, y un recordatorio 24 h antes del turno. WhatsApp llega más adelante.</p>
      </Bloque>
    </div>
  )
}
