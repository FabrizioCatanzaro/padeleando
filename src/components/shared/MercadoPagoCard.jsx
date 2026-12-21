import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Link2, Link2Off, RefreshCw, Check } from 'lucide-react'
import { api } from '../../utils/api'
import { connectMercadoPago } from '../../utils/mercadoPago'
import { MercadoPagoSimbolo } from './MercadoPagoLogo'

const LINK_BTN = 'inline-flex items-center gap-1.5 min-h-9 bg-transparent border-0 p-0 font-sans text-[12.5px] cursor-pointer disabled:opacity-50'

// Cuenta de Mercado Pago del dueño de la categoría. `back` es la página a la que se vuelve después de vincular.
export default function MercadoPagoCard({ isOwner = true, connected, ownerName = null, back, detalle = null, onChange, className = '' }) {
  const [params, setParams] = useSearchParams()
  const [mp, setMp] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const ref = useRef(null)
  const result = params.get('mp')
  const vinculado = mp?.connected ?? connected
  const cuenta = mp?.account?.email ?? mp?.account?.nickname ?? null

  useEffect(() => {
    if (!isOwner) return
    let cancelled = false
    api.payments.mp().then((d) => { if (!cancelled) setMp(d) }).catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [isOwner])

  useEffect(() => {
    if (result) ref.current?.scrollIntoView({ block: 'center' })
  }, [result])

  const avisoPagadas = mp?.paid_active > 0
    ? ` Tenés ${mp.paid_active} ${mp.paid_active === 1 ? 'inscripción pagada' : 'inscripciones pagadas'} en torneos sin terminar: la app no va a poder reintegrar lo que cobró esta cuenta y lo devolvés vos desde Mercado Pago.`
    : ''

  async function connect() {
    if (vinculado && !window.confirm(`Mercado Pago vincula la cuenta que tengas abierta en este navegador. Para usar otra, primero cerrá sesión en mercadopago.com.ar.${avisoPagadas} ¿Seguimos?`)) return
    setBusy(true); setError(null)
    try { await connectMercadoPago(back) }
    catch (e) { setError(e.message); setBusy(false) }
  }
  async function disconnect() {
    if (!window.confirm(`Se desvincula tu Mercado Pago y se apaga el cobro por la app en tus torneos sin terminar.${avisoPagadas} ¿Seguimos?`)) return
    setBusy(true); setError(null)
    try { await api.payments.disconnect(); setMp({ connected: false }); onChange?.() }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  const texto = !isOwner
    ? (vinculado ? `Los pagos por la app entran a la cuenta de ${ownerName ?? 'el dueño de la categoría'}.`
      : `Para cobrar por la app, ${ownerName ?? 'el dueño de la categoría'} tiene que vincular su cuenta.`)
    : vinculado ? (detalle ?? 'Activá el cobro en cada torneo desde Gestión › Inscripción.')
      : 'Vinculá tu cuenta: el jugador paga al anotarse y la plata entra directo a tu Mercado Pago.'

  return (
    <section ref={ref} id="cobros" aria-label="Cobros con Mercado Pago" className={`p-4 rounded-2xl bg-surface border border-border-mid flex flex-col gap-3 scroll-mt-40 ${className}`}>
      <div className="flex items-start gap-3">
        <MercadoPagoSimbolo />
        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="m-0 font-sans font-bold text-[15px] text-white">Cobros con Mercado Pago</h2>
            {vinculado != null && (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-sans text-[11.5px] font-bold ${vinculado ? 'text-green border-green/40' : 'text-secondary border-border-strong'}`}>
                {vinculado && <Check size={11} strokeWidth={3} aria-hidden="true" />}{vinculado ? 'Cuenta vinculada' : 'Sin vincular'}
              </span>
            )}
          </div>
          {isOwner && vinculado && (
            <p className="m-0 min-h-5 font-sans text-[13px] text-content break-all">{cuenta}</p>
          )}
          <p className="m-0 font-sans text-[12.5px] text-secondary leading-snug">{texto}</p>
        </div>
      </div>
      {isOwner && vinculado != null && (vinculado ? (
        <div className="flex items-center gap-5 flex-wrap pl-12">
          <button type="button" onClick={connect} disabled={busy} className={`${LINK_BTN} text-soft hover:text-white`}>
            <RefreshCw size={13} /> Cambiar cuenta
          </button>
          <button type="button" onClick={disconnect} disabled={busy} className={`${LINK_BTN} text-muted hover:text-danger`}>
            <Link2Off size={13} /> Desvincular
          </button>
        </div>
      ) : (
        <button type="button" onClick={connect} disabled={busy}
          className="min-h-11 px-4 rounded-lg border-0 bg-brand text-black font-sans font-extrabold text-[13px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 sm:self-start sm:ml-12">
          <Link2 size={15} /> Vincular Mercado Pago
        </button>
      ))}
      {result && isOwner && (
        <p role="status" className={`m-0 font-sans text-[12.5px] ${result === 'connected' ? 'text-green' : 'text-danger'}`}>
          {result === 'connected' ? 'Listo: tu Mercado Pago quedó vinculado.' : 'No se pudo vincular Mercado Pago. Probá de nuevo.'}
          <button type="button" onClick={() => { params.delete('mp'); setParams(params, { replace: true }) }}
            className="ml-2 bg-transparent border-0 p-0 text-muted underline cursor-pointer font-sans text-[12px]">Cerrar</button>
        </p>
      )}
      {error && <p role="alert" className="m-0 font-sans text-[12.5px] text-danger">{error}</p>}
    </section>
  )
}
