import { useState } from 'react'
import { Pencil, ShoppingCart } from 'lucide-react'
import { formatMoney } from '../../../../utils/money'
import { lineDetail, lineTotal, lineUnit, paymentError, quickAmounts, saleTotal, stockNote } from '../../../../utils/sale'
import { SwitchRow } from '../../../shared/Switch'
import Btn from '../../../shared/Btn'
import { chip, LEGEND } from './styles'
import { Stepper } from './parts'
import { chargeError } from '../../../../utils/customers'
import ClientePicker from '../ClientePicker'

const digits = (v) => v.replace(/\D/g, '').slice(0, 9)

function Money({ id, label, value, onChange }) {
  return (
    <label htmlFor={id} className="block min-w-0">
      <span className={`block ${LEGEND}`}>{label}</span>
      <span className="flex items-center bg-base border border-border-mid rounded-lg focus-within:border-brand">
        <span className="pl-3 text-muted text-[15px]" aria-hidden="true">$</span>
        <input id={id} inputMode="numeric" value={value} onChange={(e) => onChange(digits(e.target.value))}
          className="w-full min-w-0 bg-transparent border-0 text-white px-2 py-2.5 font-sans text-[16px] font-bold outline-none" />
      </span>
    </label>
  )
}

// Lista de la venta, medio de pago y cobro
export default function Ticket({ sheet = false, club, lines, products, methods, customers = [], onCustomers, pay, setPay, onQty, canEdit, onEdit, onClear, onCharge, charging, error }) {
  const [recibe, setRecibe] = useState('')
  const total = saleTotal(lines)
  const m = methods.find((x) => x.id === pay.method)
  const accIds = methods.filter((x) => x.kind === 'account').map((x) => x.id)
  const dos = Number(pay.amount2) || 0
  const aCuenta = (accIds.includes(pay.method) ? (pay.split ? total - dos : total) : 0) + (pay.split && accIds.includes(pay.method2) ? dos : 0)
  const errPago = paymentError({ total, ...pay }, accIds) || (aCuenta > 0 ? chargeError(customers.find((c) => c.id === pay.customer), aCuenta) : null)
  const vuelto = Number(recibe) - total
  const nota = stockNote(lines, products)
  const libres = lines.filter((l) => l.unlisted).length

  if (!lines.length) {
    return (
      <div className="flex flex-col items-center text-center gap-2 py-10 px-4">
        <ShoppingCart size={26} className="text-dim" aria-hidden="true" />
        <p className="m-0 text-[15px] font-semibold text-white">La venta está vacía</p>
        <p className="m-0 text-[14px] text-secondary">Tocá un producto para sumarlo.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ul className="list-none m-0 p-0 flex flex-col">
        {lines.map((l) => {
          const det = lineDetail(l)
          return (
            <li key={l.key} className="py-3 border-b border-border first:pt-0">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 items-start">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-white">{l.name}{l.unlisted && <span className="ml-1.5 align-middle text-[11px] font-bold tracking-wider uppercase text-premium">sin cargar</span>}</span>
                  <span className="block text-[13px] text-secondary">{formatMoney(lineUnit(l))} c/u</span>
                  {det && <span className="block text-[13px] text-content mt-0.5">{det}</span>}
                </span>
                <span className="text-[15px] font-bold text-white tabular-nums text-right">{formatMoney(lineTotal(l))}</span>
                <span className="col-span-2 flex items-center justify-between gap-2">
                  <Stepper size="sm" min={0} value={l.qty} onChange={(q) => onQty(l.key, q)} label={`Cantidad de ${l.name}`} />
                  {canEdit(l) && (
                    <button type="button" onClick={() => onEdit(l)} className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-lg border border-border-strong bg-transparent text-[13px] font-semibold text-content cursor-pointer hover:text-white">
                      <Pencil size={13} aria-hidden="true" /> Editar
                    </button>
                  )}
                </span>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex items-baseline justify-between">
        <span className="text-[15px] font-bold text-white">Total</span>
        <span className="font-condensed font-bold text-[30px] text-white tabular-nums">{formatMoney(total)}</span>
      </div>

      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={LEGEND}>Medio de pago</legend>
        <div className="flex flex-wrap gap-1.5">
          {methods.map((x) => <button key={x.id} type="button" aria-pressed={pay.method === x.id} className={chip(pay.method === x.id)} onClick={() => setPay((p) => ({ ...p, method: x.id }))}>{x.name}</button>)}
        </div>
      </fieldset>

      {m?.kind === 'cash' && !pay.split && (
        <div className="rounded-xl border border-border-mid bg-base p-3.5 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 items-end">
            <Money id="venta-recibe" label="Recibe" value={recibe} onChange={setRecibe} />
            <span className="text-right">
              <span className={`block ${LEGEND}`}>Vuelto</span>
              <span className={`block font-condensed font-bold text-[22px] tabular-nums ${recibe && vuelto < 0 ? 'text-danger' : 'text-white'}`}>{recibe ? (vuelto < 0 ? `Faltan ${formatMoney(-vuelto)}` : formatMoney(vuelto)) : '—'}</span>
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {quickAmounts(total).map((v, i) => <button key={v} type="button" className={chip(Number(recibe) === v)} onClick={() => setRecibe(String(v))}>{i === 0 ? 'Justo' : formatMoney(v)}</button>)}
          </div>
        </div>
      )}

      <SwitchRow checked={!!pay.split} onChange={(v) => setPay((p) => ({ ...p, split: v }))} title="Dividir en dos medios" hint={pay.split ? 'Cargá cuánto va por el segundo medio' : 'Una parte por cada medio'} />
      {pay.split && (
        <div className="rounded-xl border border-border-mid bg-base p-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Segundo medio">
            {methods.filter((x) => x.id !== pay.method).map((x) => <button key={x.id} type="button" aria-pressed={pay.method2 === x.id} className={chip(pay.method2 === x.id)} onClick={() => setPay((p) => ({ ...p, method2: x.id }))}>{x.name}</button>)}
          </div>
          <div className="grid grid-cols-2 gap-3 items-end">
            <Money id="venta-monto2" label="Por el segundo" value={pay.amount2 ?? ''} onChange={(v) => setPay((p) => ({ ...p, amount2: v }))} />
            <span className="text-right">
              <span className={`block ${LEGEND}`}>{m?.name ?? 'Primero'}</span>
              <span className="block font-condensed font-bold text-[22px] text-white tabular-nums">{formatMoney(Math.max(0, total - (Number(pay.amount2) || 0)))}</span>
            </span>
          </div>
        </div>
      )}

      {aCuenta > 0 && (
        <ClientePicker club={club} customers={customers} value={pay.customer ?? null} amount={aCuenta}
          onChange={(id) => setPay((p) => ({ ...p, customer: id }))} onCustomers={onCustomers} />
      )}

      <button type="button" onClick={onClear} className="self-center bg-transparent border-0 text-[13px] text-secondary underline cursor-pointer hover:text-white">Vaciar la venta</button>
      <div className={`flex flex-col gap-2 ${sheet ? 'sticky bottom-0 -mx-4 px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] bg-surface border-t border-border' : ''}`}>
        {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
        <Btn variant="primary" className="min-h-13 text-[16px]" loading={charging} disabled={!!errPago} onClick={onCharge}>Cobrar {formatMoney(total)}</Btn>
        {errPago && (pay.split || aCuenta > 0) && <p className="m-0 text-[13px] text-secondary text-center">{errPago}</p>}
        {(nota || libres > 0) && (
          <p className="m-0 text-[13px] text-secondary text-center">
            {nota}{nota && libres ? '. ' : ''}{libres ? `${libres === 1 ? 'Un producto sin cargar' : `${libres} productos sin cargar`} no mueve el stock.` : ''}
          </p>
        )}
      </div>
    </div>
  )
}
