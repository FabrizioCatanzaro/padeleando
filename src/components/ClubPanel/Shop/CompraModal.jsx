import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { arToday, purchaseError, purchaseLine, purchaseNote, purchasePayload, purchaseTotals } from '../../../utils/purchases'
import { INPUT } from '../../ProfileEdit/fields'
import Btn from '../../shared/Btn'
import ModalShell from '../Caja/ModalShell'

const LB = 'block text-[13px] text-soft mb-1.5'
const OPT = (on) => `flex gap-3 items-start rounded-xl border p-3.5 cursor-pointer ${on ? 'border-brand bg-brand/5' : 'border-border-mid bg-base'}`
const NUEVO = '__nuevo'

// Nueva compra: suma stock, actualiza el costo y la paga desde una caja o la deja como deuda con el proveedor
export default function CompraModal({ club, products, stock, supplierId: inicial = '', onStock, onClose, onDone }) {
  const today = arToday()
  const abiertas = stock.registers.filter((r) => r.session_id)
  const [supplierId, setSupplierId] = useState(inicial)
  const [creando, setCreando] = useState(false)
  const [nuevo, setNuevo] = useState('')
  const [date, setDate] = useState(today)
  const [lines, setLines] = useState([])
  const [mode, setMode] = useState(abiertas.length ? 'caja' : 'deuda')
  const [sessionId, setSessionId] = useState((abiertas.find((r) => r.is_main) ?? abiertas[0])?.session_id ?? null)
  const [methodId, setMethodId] = useState(stock.payment_methods.find((m) => m.kind === 'cash')?.id ?? stock.payment_methods[0]?.id ?? null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const activos = useMemo(() => products.filter((p) => p.active).sort((a, b) => a.name.localeCompare(b.name, 'es')), [products])
  const libres = activos.filter((p) => !lines.some((l) => l.product_id === p.id))
  const { total, units } = purchaseTotals(lines)
  const proveedor = stock.suppliers.find((s) => s.id === supplierId)
  const form = { supplierId, date, lines, mode, sessionId, methodId }
  const problema = purchaseError(form)
  const set = (i, patch) => setLines((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)))

  async function crearProveedor() {
    if (!nuevo.trim()) return
    setError(null)
    try {
      const r = await api.clubs.stock.createSupplier(club.id, { name: nuevo })
      onStock(r); setSupplierId(r.supplier_id); setNuevo(''); setCreando(false)
    } catch (e) { setError(e.message) }
  }
  async function submit(e) {
    e.preventDefault()
    if (problema) return setError(problema)
    setSaving(true); setError(null)
    try { onDone(await api.clubs.stock.purchase(club.id, purchasePayload(form))) } catch (e2) { setError(e2.message); setSaving(false) }
  }

  return (
    <ModalShell wide title="Nueva compra" sub="Suma stock y actualiza el costo de cada producto." onClose={onClose} onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className="block min-w-0">
          <span className={LB}>Proveedor</span>
          <select className={INPUT} value={creando ? NUEVO : supplierId} onChange={(e) => { const v = e.target.value; setCreando(v === NUEVO); setSupplierId(v === NUEVO ? '' : v) }}>
            <option value="">Sin proveedor</option>
            {stock.suppliers.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            <option value={NUEVO}>+ Nuevo proveedor</option>
          </select>
        </label>
        <label className="block min-w-0">
          <span className={LB}>Fecha</span>
          <input type="date" className={INPUT} max={today} value={date} onChange={(e) => setDate(e.target.value || today)} />
        </label>
      </div>
      {creando && (
        <div className="flex gap-2 items-end">
          <label className="block flex-1 min-w-0">
            <span className={LB}>Nombre del proveedor</span>
            <input className={INPUT} autoFocus maxLength={60} value={nuevo} onChange={(e) => setNuevo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); crearProveedor() } }} placeholder="Ej: Distribuidora Sur" />
          </label>
          <Btn type="button" className="min-h-11" disabled={!nuevo.trim()} onClick={crearProveedor}>Crear</Btn>
        </div>
      )}

      <section aria-labelledby="nc-items" className="flex flex-col gap-2">
        <h3 id="nc-items" className="m-0 text-[12px] font-bold tracking-wider uppercase text-secondary">Productos</h3>
        {lines.length > 0 && (
          <ul className="list-none m-0 p-0 flex flex-col rounded-xl border border-border-mid overflow-hidden">
            <li aria-hidden="true" className="hidden sm:flex items-center gap-2 px-3 py-2 bg-base text-[11px] font-bold tracking-wider uppercase text-secondary">
              <span className="flex-1">Producto</span><span className="w-20 text-right">Cantidad</span><span className="w-28 text-right">Costo c/u</span><span className="w-[6.5rem] text-right">Subtotal</span><span className="w-10" />
            </li>
            {lines.map((l, i) => {
              const sub = (Number(l.qty) || 0) * (Number(String(l.unit_cost).replace(/[$.\s]/g, '')) || 0)
              return (
                <li key={l.product_id} className="flex flex-wrap sm:flex-nowrap items-center gap-2 px-3 py-2.5 border-t border-border">
                  <span className="min-w-0 basis-full sm:basis-auto sm:flex-1">
                    <span className="block text-[15px] font-semibold text-white truncate">{l.name}</span>
                    {!l.track_stock && <span className="block text-[12px] text-secondary">No controla stock</span>}
                  </span>
                  <input className={`${INPUT} h-10 w-20! text-right tabular-nums`} inputMode="numeric" value={l.qty} onChange={(e) => set(i, { qty: e.target.value.replace(/\D/g, '').slice(0, 4) })} aria-label={`Cantidad de ${l.name}`} />
                  <input className={`${INPUT} h-10 w-28! text-right tabular-nums`} inputMode="numeric" placeholder="Costo c/u" value={l.unit_cost} onChange={(e) => set(i, { unit_cost: e.target.value.replace(/[^\d]/g, '').slice(0, 9) })} aria-label={`Costo de ${l.name}`} />
                  <span className="flex-1 sm:flex-none sm:w-[6.5rem] text-right text-[15px] font-bold text-white tabular-nums">{formatMoney(sub)}</span>
                  <button type="button" aria-label={`Quitar ${l.name}`} onClick={() => setLines((x) => x.filter((_, k) => k !== i))}
                    className="w-10 h-10 shrink-0 rounded-lg border-0 bg-transparent text-dim cursor-pointer hover:text-danger flex items-center justify-center"><Trash2 size={15} /></button>
                </li>
              )
            })}
            <li className="flex justify-between gap-3 px-3 py-3 border-t border-border-strong bg-base">
              <span className="text-[15px] font-bold text-white">Total</span>
              <span className="text-[14px] text-secondary">{units} u. · <b className="text-[16px] text-white tabular-nums">{formatMoney(total)}</b></span>
            </li>
          </ul>
        )}
        <label className="block">
          <span className="sr-only">Agregar producto</span>
          <select className={`${INPUT} border-dashed text-brand font-semibold`} value="" onChange={(e) => { const p = activos.find((x) => x.id === e.target.value); if (p) setLines((l) => [...l, purchaseLine(p)]) }} disabled={!libres.length}>
            <option value="">{libres.length ? '+ Agregar producto' : 'Ya agregaste todos los productos'}</option>
            {libres.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
      </section>

      <fieldset className="border-0 p-0 m-0 min-w-0 flex flex-col gap-2">
        <legend className="text-[14px] font-semibold text-white mb-2">Cómo la pagás</legend>
        <label className={OPT(mode === 'caja')}>
          <input type="radio" name="pago" className="w-[18px] h-[18px] mt-0.5 accent-brand" checked={mode === 'caja'} disabled={!abiertas.length} onChange={() => setMode('caja')} />
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-bold text-white">Ahora, desde una caja</span>
            <span className="block text-[13px] text-secondary">{abiertas.length ? 'Sale como egreso de la caja que elijas.' : 'No hay cajas abiertas.'}</span>
            {mode === 'caja' && (
              <span className="grid grid-cols-2 gap-2 mt-2.5">
                <select className={`${INPUT} h-10`} aria-label="Caja" value={sessionId ?? ''} onChange={(e) => setSessionId(e.target.value)}>
                  {abiertas.map((r) => <option key={r.id} value={r.session_id}>{r.name}</option>)}
                </select>
                <select className={`${INPUT} h-10`} aria-label="Medio de pago" value={methodId ?? ''} onChange={(e) => setMethodId(e.target.value)}>
                  {stock.payment_methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </span>
            )}
          </span>
        </label>
        <label className={OPT(mode === 'deuda')}>
          <input type="radio" name="pago" className="w-[18px] h-[18px] mt-0.5 accent-brand" checked={mode === 'deuda'} onChange={() => setMode('deuda')} />
          <span className="flex-1 min-w-0">
            <span className="block text-[15px] font-bold text-white">Queda como deuda</span>
            <span className="block text-[13px] text-secondary">
              {proveedor ? `Le deberías ${formatMoney(proveedor.balance + total)} a ${proveedor.name}.` : 'Elegí el proveedor para dejarla a cuenta.'}
            </span>
          </span>
        </label>
      </fieldset>

      {purchaseNote(lines) && <p className="m-0 text-[14px] text-content">{purchaseNote(lines)}</p>}
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!lines.length}>Guardar compra{total ? ` · ${formatMoney(total)}` : ''}</Btn>
      </div>
    </ModalShell>
  )
}
