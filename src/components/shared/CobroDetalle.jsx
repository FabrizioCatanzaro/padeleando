import { useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { quote, priceForNet, rateFor, mpFee, mpRate, MP_PLAZOS } from '../../utils/commission'
import InfoTip from './InfoTip'

const PLAZO_KEY = 'padeleando:mp-plazo'
const pesos = (n) => `$${Math.round(n).toLocaleString('es-AR')}`
const tasa = (n) => `${(n * 100).toLocaleString('es-AR', { maximumFractionDigits: 2 })} %`

function leerPlazo() {
  try { return localStorage.getItem(PLAZO_KEY) ?? MP_PLAZOS[0].id } catch { return MP_PLAZOS[0].id }
}

function AyudaPadeleando({ organizerPlan, conEnlace }) {
  const { pct, min } = rateFor(organizerPlan)
  return (
    <InfoTip label="Comisión de Padeleando">
      <p className="m-0">Es el {tasa(pct)} del precio por jugador, con un mínimo de {pesos(min)}.</p>
      <p className="m-0"><b className="text-white">Se paga después.</b> La plata de cada inscripción entra completa a tu Mercado Pago. Al cerrar la inscripción te llega una liquidación con el total del torneo y tenés 7 días para pagarla.</p>
      <p className="m-0">Si vence, no podés crear torneos ni activar cobros por la app hasta pagarla. Los torneos en curso siguen.</p>
      {conEnlace && (
        <>
          <p className="m-0">En Cobros ves tu resumen financiero: deudas pendientes, lo cobrado y el estado de tu cuenta con Padeleando.</p>
          <a href="/torneos/cobros" target="_blank" rel="noopener" className="inline-flex items-center gap-1 self-start min-h-8 font-bold text-brand no-underline hover:underline">
            Abrir Cobros <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </>
      )}
    </InfoTip>
  )
}

function AyudaMercadoPago({ total }) {
  return (
    <InfoTip label="Comisión de Mercado Pago" width={330}>
      <p className="m-0">Mercado Pago la descuenta de cada cobro, según el plazo en que recibís la plata:</p>
      <table className="w-full border-collapse text-[12.5px] tabular-nums">
        <tbody>
          {MP_PLAZOS.map((p) => (
            <tr key={p.id} className="border-t border-border-strong">
              <th scope="row" className="py-1 text-left font-normal text-content">{p.label}</th>
              <td className="py-1 text-right text-soft">{tasa(p.pct)} + IVA</td>
              <td className="py-1 pl-3 text-right text-white">{pesos(mpFee(total, p.id))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="m-0"><b className="text-white">El plazo se cambia solo en la app de Mercado Pago:</b> Herramientas de cobro › Costos y cuotas › Checkout › Configurar todos los medios de pago y plazo de acreditación. Va de “Al instante” a “35 días”.</p>
      <p className="m-0 text-secondary">Es aproximada: la tasa cambia según tu provincia y puede haber retenciones.</p>
    </InfoTip>
  )
}

// Lo que pasa con la plata de cada jugador, por forma de pago. El desglose queda plegado.
export default function CobroDetalle({ perPlayer, sena = null, club = false, refundable = true, payer, organizerPlan, isOwner, onPrecio }) {
  const [plazo, setPlazo] = useState(leerPlazo)
  const [neto, setNeto] = useState('')
  if (!(perPlayer > 0)) return <span className="text-[13px] text-danger">Cargá un precio mayor a 0 para cobrar por la app.</span>

  const q = quote({ price: perPlayer, payer, organizerPlan })
  const s = sena > 0 ? quote({ price: sena, payer, organizerPlan }) : null
  const opciones = [
    { id: 'full', titulo: 'Paga todo', app: q.total, enClub: 0, base: q.base, fee: q.fee, mp: mpFee(q.total, plazo) },
    s && { id: 'deposit', titulo: 'Paga la seña', app: s.total, enClub: q.base - s.base, base: s.base, fee: s.fee, mp: mpFee(s.total, plazo) },
    club && { id: 'club', titulo: 'Paga en el club', app: 0, enClub: perPlayer, base: 0, fee: 0, mp: 0 },
  ].filter(Boolean).map((o) => ({ ...o, queda: o.base - (payer === 'organizer' ? o.fee : 0) - o.mp + o.enClub }))
  const conApp = opciones.filter((o) => o.app > 0)

  function elegirPlazo(id) {
    setPlazo(id)
    try { localStorage.setItem(PLAZO_KEY, id) } catch { /* sin almacenamiento, vale para esta visita */ }
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-surface-alt p-4">
      <div className="flex items-center justify-between gap-x-4 gap-y-2 flex-wrap">
        <span className="text-[14px] font-semibold text-white">Cuenta por jugador</span>
        <label className="flex items-center gap-2 text-[13px] text-secondary">
          Mercado Pago te paga
          <select value={plazo} onChange={(e) => elegirPlazo(e.target.value)}
            className="h-9 px-2 rounded-md bg-surface border border-border-mid text-content font-sans text-[13px] cursor-pointer outline-none focus:border-brand">
            {MP_PLAZOS.map((p) => <option key={p.id} value={p.id}>{p.id === '0' ? 'al instante' : `a los ${p.label}`}</option>)}
          </select>
          <AyudaMercadoPago total={q.total} />
        </label>
      </div>

      <ul className={`m-0 p-0 list-none grid gap-3 ${opciones.length > 1 ? '@md:grid-cols-2' : ''} ${opciones.length > 2 ? '@xl:grid-cols-3' : ''}`}>
        {opciones.map((o) => (
          <li key={o.id} className="rounded-xl bg-surface border border-border-mid p-4 flex flex-col gap-3">
            <span className="text-[13.5px] font-semibold text-soft">{o.titulo}</span>
            <span className="flex flex-col">
              <span className="text-[12.5px] text-secondary">Te queda, aprox.</span>
              <span className={`font-condensed font-bold text-[26px] leading-tight tabular-nums ${o.queda > 0 ? 'text-white' : 'text-danger'}`}>
                {o.queda > 0 ? pesos(o.queda) : 'Nada'}
              </span>
            </span>
            <dl className="m-0 pt-3 border-t border-border flex flex-col gap-1.5 text-[13px]">
              <span className="text-[12.5px] font-semibold text-soft">El jugador paga</span>
              <div className="flex justify-between gap-3"><dt className="text-secondary">Por la app</dt><dd className="m-0 text-content tabular-nums">{o.app ? pesos(o.app) : '—'}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-secondary">En el club</dt><dd className="m-0 text-content tabular-nums">{o.enClub ? pesos(o.enClub) : '—'}</dd></div>
            </dl>
            {o.id === 'deposit' && !refundable && <span className="text-[12.5px] text-secondary">Si cancela, la seña es tuya.</span>}
            {o.id === 'club' && <span className="text-[12.5px] text-secondary">Queda en espera hasta que te pague.</span>}
          </li>
        ))}
      </ul>

      <details className="group/calc">
        <summary className="inline-flex items-center gap-1.5 min-h-9 text-[13px] font-semibold text-brand cursor-pointer list-none [&::-webkit-details-marker]:hidden">
          Ver cómo se calcula
          <ChevronDown size={15} className="transition-transform group-open/calc:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        </summary>
        <div className="mt-3 flex flex-col gap-4">
          <table className="w-full border-collapse text-[13px] tabular-nums">
            <thead>
              <tr className="text-secondary">
                <th scope="col" className="pb-2 text-left font-normal"><span className="sr-only">Concepto</span></th>
                {conApp.map((o) => <th key={o.id} scope="col" className="pb-2 pl-3 text-right font-semibold text-soft">{o.titulo}</th>)}
              </tr>
            </thead>
            <tbody>
              {[
                ['Precio', (o) => pesos(o.base)],
                ...(payer === 'player' ? [['Cargo de servicio', (o) => `+ ${pesos(o.fee)}`, <InfoTip key="c" label="Cargo de servicio"><p className="m-0">Es la comisión de Padeleando sumada al precio. El jugador ve un solo total, sin este detalle.</p></InfoTip>]] : []),
                ['Paga el jugador', (o) => pesos(o.app), null, true],
                ['Comisión de Mercado Pago', (o) => `− ${pesos(o.mp)}`],
                ['Comisión de Padeleando', (o) => `− ${pesos(o.fee)}`, <AyudaPadeleando key="p" organizerPlan={organizerPlan} conEnlace={isOwner} />],
                ['Te queda por la app', (o) => pesos(o.app - o.mp - o.fee), null, true],
              ].map(([label, val, ayuda, fuerte]) => (
                <tr key={label} className="border-t border-border">
                  <th scope="row" className={`py-2 text-left font-normal ${fuerte ? 'text-white font-semibold' : 'text-secondary'}`}>
                    <span className="inline-flex items-center gap-0.5">{label}{ayuda}</span>
                  </th>
                  {conApp.map((o) => <td key={o.id} className={`py-2 pl-3 text-right ${fuerte ? 'text-white font-semibold' : 'text-soft'}`}>{val(o)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="m-0 text-[12.5px] text-secondary leading-relaxed max-w-[60ch]">
            La comisión de Padeleando se paga después, una vez por torneo. La de Mercado Pago es aproximada. Lo que te pagan en el club no tiene comisión.
          </p>

          <div className="flex flex-col gap-2 pt-4 border-t border-border">
            <span className="text-[13.5px] font-semibold text-white">¿Querés recibir un monto justo por jugador?</span>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-36">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[14px] text-secondary" aria-hidden="true">$</span>
                <input type="number" min="1" inputMode="numeric" aria-label="Lo que querés recibir por jugador"
                  value={neto} onChange={(e) => setNeto(e.target.value)} placeholder="Te queda"
                  className="h-10 w-full pl-7 pr-3 bg-surface border border-border-mid text-white font-sans text-[14px] rounded-lg outline-none focus:border-brand" />
              </div>
              <button type="button" disabled={!(Number(neto) > 0)}
                onClick={() => onPrecio(priceForNet(Number(neto), { payer, organizerPlan, mp: mpRate(plazo) }))}
                className="min-h-[40px] px-3.5 rounded-lg border border-border-strong bg-transparent text-[13px] font-semibold text-content hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer">
                Calcular el precio
              </button>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
