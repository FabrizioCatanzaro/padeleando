import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ChevronUp } from 'lucide-react'
import { api } from '../../../../utils/api'
import { formatMoney } from '../../../../utils/money'
import { addLine, productsFor, replaceLine, saleCount, saleTotal, salePayload, salePayments, setQty } from '../../../../utils/sale'
import { useToast } from '../../../../context/useToast'
import { isNetworkError, newClientId } from '../../../../utils/cashQueue'
import Btn from '../../../shared/Btn'
import Adicionales from './Adicionales'
import ProductoLibre from './ProductoLibre'
import Ticket from './Ticket'
import Catalogo from './Catalogo'

const salePayloadLabel = (lines) => lines.map((l) => `${l.qty} ${l.name}`).join(', ').slice(0, 120)
const readJSON = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) ?? fallback } catch { return fallback } }
const writeJSON = (store, key, v) => { try { store.setItem(key, JSON.stringify(v)) } catch { /* sin almacenamiento */ } }

// Venta de mostrador: catálogo de la caja a la izquierda, la venta y el cobro a la derecha
export default function Venta({ club, register, methods, customers = [], onCustomers, canSaveProducts, online, queued, onQueue, onOffline, onBack, onSold }) {
  const { showToast } = useToast()
  const ticketKey = `padeleando:venta:${register.id}`
  const hintsKey = `padeleando:quitar:${club.id}`
  const shopKey = `padeleando:catalogo:${club.id}`
  const [shop, setShop] = useState(null)
  const [error, setError] = useState(null)
  const [lines, setLines] = useState(() => readJSON(sessionStorage, ticketKey, []))
  const [pay, setPay] = useState(() => ({ method: methods.find((m) => m.kind === 'cash')?.id ?? methods[0]?.id, split: false }))
  const [modal, setModal] = useState(null)
  const [hoja, setHoja] = useState(false)
  const [charging, setCharging] = useState(false)
  const [saleError, setSaleError] = useState(null)
  const [ventas, setVentas] = useState(0)
  const [hints, setHints] = useState(() => readJSON(localStorage, hintsKey, {}))

  useEffect(() => {
    let alive = true
    api.clubs.shop(club.id)
      .then((s) => { if (alive) { setShop(s); writeJSON(localStorage, shopKey, s) } })
      .catch((e) => {
        if (!alive) return
        const cached = isNetworkError(e, navigator.onLine) && readJSON(localStorage, shopKey, null)
        if (cached) { setShop(cached); onOffline?.(false) } else setError(e.message)
      })
    return () => { alive = false }
  }, [club.id, shopKey, onOffline])
  useEffect(() => { writeJSON(sessionStorage, ticketKey, lines) }, [ticketKey, lines])

  const extrasCats = useMemo(() => new Set((shop?.categories ?? []).filter((c) => c.extras).map((c) => c.id)), [shop])
  const productos = useMemo(() => productsFor(shop, register.id), [shop, register.id])
  const total = saleTotal(lines)
  const byId = new Map(productos.map((p) => [p.id, p]))

  const cambiar = (fn) => { setLines(fn); setSaleError(null) }
  function tocar(p) {
    if (extrasCats.has(p.category_id)) setModal({ kind: 'extras', product: p })
    else cambiar((l) => addLine(l, { product_id: p.id, name: p.name, unit_price: Number(p.price) }))
  }
  function guardarHints(productId, removals) {
    if (!removals.length) return
    const next = { ...hints, [productId]: [...new Set([...(hints[productId] ?? []), ...removals])].slice(-8) }
    setHints(next); writeJSON(localStorage, hintsKey, next)
  }

  function limpiar() {
    setLines([]); setHoja(false); setVentas((n) => n + 1); setPay((p) => ({ ...p, split: false, method2: null, amount2: '', customer: null }))
  }
  function bajarStock(rows) {
    setShop((s) => {
      const st = new Map(rows.map((x) => [x.id, x.stock_qty]))
      const next = { ...s, products: s.products.map((p) => (st.has(p.id) ? { ...p, stock_qty: st.get(p.id) } : p)) }
      writeJSON(localStorage, shopKey, next)
      return next
    })
  }

  async function cobrar() {
    setCharging(true); setSaleError(null)
    const clientId = newClientId()
    const body = { ...salePayload(lines, { sessionId: register.session.id, payments: salePayments({ total, ...pay }) }), client_id: clientId, ...(pay.customer ? { customer_id: pay.customer } : {}) }
    const local = lines.filter((l) => byId.get(l.product_id)?.track_stock).map((l) => ({ id: l.product_id, qty: l.qty }))
    try {
      const r = await api.clubs.cash.sale(club.id, body)
      bajarStock(r.stock)
      limpiar()
      onSold(r)
      showToast(`Venta cobrada · ${formatMoney(r.sale.total)}`)
    } catch (e) {
      if (isNetworkError(e, navigator.onLine)) {
        onQueue({ id: clientId, type: 'sale', label: salePayloadLabel(lines), body: { ...body, queued_at: new Date().toISOString() } })
        const resta = new Map()
        local.forEach((x) => resta.set(x.id, (resta.get(x.id) ?? 0) + x.qty))
        bajarStock([...resta].map(([id, qty]) => ({ id, stock_qty: byId.get(id).stock_qty - qty })))
        limpiar()
        showToast('Sin conexión: la venta quedó en cola')
        return
      }
      setSaleError(e.message)
      if (e.data?.code === 'price_changed') api.clubs.shop(club.id).then(setShop).catch(() => {})
    } finally { setCharging(false) }
  }

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>

  const ticket = (
    <Ticket key={ventas} sheet={hoja} club={club} lines={lines} products={productos} methods={methods} customers={customers} onCustomers={onCustomers} pay={pay} setPay={setPay}
      onQty={(k, n) => cambiar((l) => setQty(l, k, n))}
      canEdit={(l) => l.product_id && byId.has(l.product_id) && extrasCats.has(byId.get(l.product_id).category_id)}
      onEdit={(l) => setModal({ kind: 'extras', product: byId.get(l.product_id), line: l })}
      onClear={() => { cambiar(() => []); setVentas((n) => n + 1) }} onCharge={cobrar} charging={charging} error={saleError} />
  )

  return (
    <div className="pb-24 lg:pb-0">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button type="button" onClick={onBack} aria-label="Volver a la caja" className="w-10 h-10 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white"><ArrowLeft size={17} /></button>
        <div className="min-w-0">
          <h1 className="m-0 font-condensed font-bold text-[24px] text-white leading-tight">Vender</h1>
          <p className="m-0 text-[14px] text-secondary">Caja {register.name}{!online && <span className="text-premium font-semibold"> · Sin conexión{queued ? `, ${queued} en cola` : ''}</span>}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        <div className="min-w-0 flex flex-col gap-3">
          <Catalogo shop={shop} productos={productos} extrasCats={extrasCats} onPick={tocar} onLibre={() => setModal({ kind: 'libre' })}
            cuenta={(id) => lines.filter((l) => l.product_id === id).reduce((a, l) => a + l.qty, 0)} />
        </div>

        <aside className="hidden lg:block sticky top-5 rounded-2xl border border-border-mid bg-surface p-4 max-h-[calc(100vh-40px)] overflow-y-auto">
          <h2 className="m-0 mb-3 text-[16px] font-bold text-white">Venta {lines.length > 0 && <span className="text-secondary font-semibold">· {saleCount(lines)}</span>}</h2>
          {ticket}
        </aside>
      </div>

      {lines.length > 0 && !hoja && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-40 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] bg-base/95 backdrop-blur border-t border-border">
          <Btn variant="primary" full className="min-h-13 text-[16px] justify-between! px-5" onClick={() => setHoja(true)}>
            <span className="inline-flex items-center gap-2"><ChevronUp size={17} aria-hidden="true" /> Ver venta · {saleCount(lines)}</span>
            <span className="tabular-nums">{formatMoney(total)}</span>
          </Btn>
        </div>
      )}
      {hoja && (
        <div className="lg:hidden fixed inset-0 z-900 flex items-end bg-photo-shade/75" onClick={(e) => { if (e.target === e.currentTarget) setHoja(false) }}>
          <section role="dialog" aria-modal="true" aria-label="Venta" className="w-full max-h-[92vh] overflow-y-auto bg-surface border-t border-border-mid rounded-t-2xl px-4 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="m-0 text-[17px] font-bold text-white">Venta · {saleCount(lines)}</h2>
              <Btn size="sm" onClick={() => setHoja(false)}>Seguir sumando</Btn>
            </div>
            {ticket}
          </section>
        </div>
      )}

      {modal?.kind === 'extras' && (
        <Adicionales product={modal.product} line={modal.line} extras={shop?.extras ?? []} removalHints={hints[modal.product.id] ?? []}
          onClose={() => setModal(null)}
          onRemove={() => { cambiar((l) => l.filter((x) => x.key !== modal.line.key)); setModal(null) }}
          onSave={(item) => {
            guardarHints(item.product_id, item.removals)
            cambiar((l) => (modal.line ? replaceLine(l, modal.line.key, item) : addLine(l, item)))
            setModal(null)
          }} />
      )}
      {modal?.kind === 'libre' && (
        <ProductoLibre club={club} canSave={canSaveProducts} kitchenToggle={!!shop?.bar?.kitchen_orders} onClose={() => setModal(null)}
          onAdd={(item, nuevo) => {
            if (nuevo) setShop((s) => ({ ...s, products: [...s.products, nuevo] }))
            cambiar((l) => addLine(l, item)); setModal(null)
          }} />
      )}
    </div>
  )
}
