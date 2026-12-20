import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Check, ChevronRight, Clock, Loader2 } from 'lucide-react'
import { api } from '../../utils/api'
import AdInline from '../shared/AdInline'
import AdRail from '../shared/AdRail'
import InfoTip from '../shared/InfoTip'
import MercadoPagoCard from '../shared/MercadoPagoCard'

const pesos = (n) => `$${Math.round(Number(n)).toLocaleString('es-AR')}`
const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
const inscripciones = (n) => `${n} ${n === 1 ? 'inscripción' : 'inscripciones'}`

const ESTADO = {
  ok:      { label: 'Al día', cls: 'text-green border-green/40', icon: Check },
  due:     { label: 'Con deuda', cls: 'text-premium border-premium/50', icon: Clock },
  overdue: { label: 'Deuda vencida', cls: 'text-danger border-danger/50', icon: AlertTriangle },
}

const TORNEO = {
  accruing: { label: 'Inscripción abierta', cls: 'text-cyan' },
  due:      { label: 'Por pagar', cls: 'text-premium' },
  overdue:  { label: 'Vencida', cls: 'text-danger' },
  paid:     { label: 'Pagada', cls: 'text-green' },
  none:     { label: 'Sin comisión', cls: 'text-secondary' },
}

function Dato({ label, valor, ayuda, detalle = null }) {
  return (
    <div className="px-4 py-3.5 bg-surface flex flex-col gap-1 min-w-0">
      <dt className="inline-flex items-center gap-0.5 font-sans text-[12.5px] text-secondary">{label}<InfoTip label={label}><p className="m-0">{ayuda}</p></InfoTip></dt>
      <dd className="m-0 font-sans font-bold text-[18px] text-white tabular-nums">{valor}</dd>
      {detalle && <dd className="m-0 font-sans text-[12px] text-secondary">{detalle}</dd>}
    </div>
  )
}

// Torneos › Cobros: la cuenta del organizador con Padeleando y lo cobrado por la app en cada torneo.
export default function Cobros() {
  const [params, setParams] = useSearchParams()
  const [data, setData] = useState(null)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  const result = params.get('liquidacion')

  useEffect(() => {
    let cancelled = false
    const load = () => api.payments.summary().then((d) => { if (!cancelled) setData(d) }).catch((e) => { if (!cancelled) setError(e.message) })
    load()
    // El aviso del pago de Mercado Pago puede tardar unos segundos.
    const id = result && result !== 'error' ? setTimeout(load, 4000) : null
    return () => { cancelled = true; clearTimeout(id) }
  }, [result])

  async function pagar(s) {
    setBusy(s.id); setError(null)
    try { window.location.assign((await api.payments.settlementCheckout(s.id)).checkout_url) }
    catch (e) { setError(e.message); setBusy(null) }
  }

  if (error && !data) return <p role="alert" className="font-sans text-[13px] text-danger">{error}</p>
  if (!data) return <div className="min-h-screen flex justify-center pt-10"><Loader2 size={20} className="animate-spin text-muted" /></div>

  const estado = ESTADO[data.status]
  const Icono = estado.icon
  const pendientes = data.settlements.filter((s) => s.status === 'pending' && s.amount_due > 0)

  return (
    <AdRail>
      <div className="flex flex-col gap-5">
        {result && (
          <p role="status" className={`m-0 font-sans text-[13px] ${result === 'error' ? 'text-danger' : 'text-green'}`}>
            {result === 'error' ? 'El pago no se completó. Probá de nuevo.' : 'Pago recibido. Puede tardar unos segundos en aparecer como pagado.'}
            <button type="button" onClick={() => { params.delete('liquidacion'); setParams(params, { replace: true }) }}
              className="ml-2 bg-transparent border-0 p-0 text-muted underline cursor-pointer font-sans text-[12px]">Cerrar</button>
          </p>
        )}

        <section aria-labelledby="cobros-cuenta" className={`rounded-2xl border overflow-hidden bg-surface ${data.status === 'overdue' ? 'border-danger/50' : 'border-border-mid'}`}>
          <div className="p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h2 id="cobros-cuenta" className="m-0 font-sans font-bold text-[15px] text-white">Tu cuenta con Padeleando</h2>
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-sans text-[12px] font-bold ${estado.cls}`}>
                <Icono size={12} strokeWidth={2.6} aria-hidden="true" />{estado.label}
              </span>
            </div>
            <div>
              <span className="block font-sans font-extrabold text-[34px] leading-none text-white tabular-nums">{pesos(data.due)}</span>
              <span className="block mt-2 font-sans text-[13px] text-secondary">
                {data.status === 'ok' ? 'No tenés comisiones por pagar.'
                  : `Comisiones por pagar · ${data.status === 'overdue' ? 'venció' : 'vence'} el ${fecha(data.next_due_at)}`}
              </span>
            </div>
            {data.status === 'overdue' && (
              <p className="m-0 flex items-start gap-2 font-sans text-[13px] text-danger leading-snug">
                <AlertTriangle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                Hasta que pagues no podés crear torneos ni activar el cobro por la app. Los torneos en curso siguen funcionando.
              </p>
            )}
            {pendientes.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-xl bg-surface-alt px-3 py-2.5">
                <div className="flex-1 min-w-0">
                  <span className="block font-sans font-bold text-[13.5px] text-white truncate">{s.tournament_name}</span>
                  <span className={`block font-sans text-[12px] ${s.overdue ? 'text-danger' : 'text-secondary'}`}>
                    {inscripciones(s.registrations_count)} · {s.overdue ? 'venció' : 'vence'} el {fecha(s.due_at)}
                    {Number(s.credit_applied) > 0 ? ` · descuenta ${pesos(s.credit_applied)} a favor` : ''}
                  </span>
                </div>
                <button type="button" onClick={() => pagar(s)} disabled={busy === s.id}
                  className="shrink-0 min-h-10 px-3.5 rounded-lg border-0 bg-brand text-black font-sans font-extrabold text-[12.5px] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
                  {busy === s.id && <Loader2 size={14} className="animate-spin" />}Pagar {pesos(s.amount_due)}
                </button>
              </div>
            ))}
            {error && <p role="alert" className="m-0 font-sans text-[12.5px] text-danger">{error}</p>}
          </div>
          <dl className="m-0 grid grid-cols-2 sm:grid-cols-4 gap-px bg-border border-t border-border">
            <Dato label="Cobrado" valor={pesos(data.collected)} detalle={data.refunded > 0 ? `${pesos(data.refunded)} reintegrados` : null}
              ayuda="Todo lo que pagaron los jugadores por la app en tus torneos, sin los reintegros. Entró a tu Mercado Pago, antes de su comisión." />
            <Dato label="Por liquidar" valor={pesos(data.accruing)}
              ayuda="Comisión de los torneos con la inscripción abierta. Todavía no la debés: se suma a tu deuda cuando la inscripción cierra." />
            <Dato label="Ya pagado" valor={pesos(data.fees_paid)} ayuda="Comisiones que ya le pagaste a Padeleando." />
            <Dato label="Saldo a favor" valor={pesos(data.credit)}
              ayuda="Comisiones pagadas de inscripciones que después reintegraste. Se descuentan solas de tu próxima liquidación." />
          </dl>
        </section>

        <MercadoPagoCard connected={data.connected} back="/torneos/cobros" />

        <section aria-labelledby="cobros-torneos">
          <h2 id="cobros-torneos" className="m-0 mb-3 font-sans font-bold text-[15px] text-white">Por torneo</h2>
          {data.tournaments.length === 0 ? (
            <p className="m-0 p-4 rounded-2xl border border-dashed border-border-strong font-sans text-[13px] text-secondary leading-relaxed">
              Todavía no cobraste inscripciones por la app. Vinculá tu Mercado Pago y activá el cobro en Gestión › Inscripción de cada torneo.
            </p>
          ) : (
            <ul className="m-0 p-0 list-none rounded-2xl border border-border-mid bg-surface overflow-hidden">
              {data.tournaments.map((t, i) => (
                <li key={t.id} className={i > 0 ? 'border-t border-border' : ''}>
                  <Link to={`/cat/${t.group_id}/torneo/${t.id}?tab=registrations`} className="flex items-center gap-3 px-4 py-3.5 no-underline hover:bg-surface-alt transition-colors">
                    <span className="flex-1 min-w-0">
                      <span className="block font-sans font-bold text-[14px] text-white truncate">{t.name}</span>
                      <span className="block font-sans text-[12.5px] text-secondary">
                        {inscripciones(t.paid_count)} · cobraste {pesos(t.collected)}{t.refunded > 0 ? ` · reintegraste ${pesos(t.refunded)}` : ''}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-sans font-bold text-[13.5px] text-white tabular-nums">{pesos(t.fee)}</span>
                      <span className={`block font-sans text-[12px] font-semibold ${TORNEO[t.state].cls}`}>{TORNEO[t.state].label}</span>
                    </span>
                    <ChevronRight size={16} className="shrink-0 text-dim" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data.tournaments.length > 0 && <p className="m-0 mt-2 font-sans text-[12px] text-secondary">El importe de la derecha es la comisión de Padeleando.</p>}
        </section>
      </div>
      <AdInline />
    </AdRail>
  )
}
