import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Package, Plus, ShoppingBag } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { stockState } from '../../../utils/clubShop'
import ProductoModal from './ProductoModal'
import AjusteModal from './AjusteModal'
import CompraModal from './CompraModal'
import Compras from './Compras'
import Proveedores from './Proveedores'
import { useToast } from '../../../context/useToast'
import { planLocked } from '../../../utils/clubPlan'
import { PlanLockNote } from '../PlanClub'

const chip = (on, tone = '') => `shrink-0 min-h-9 px-3.5 rounded-full border text-[13px] font-semibold cursor-pointer ${
  on ? 'bg-brand text-base border-brand' : `bg-transparent border-border-strong hover:border-soft ${tone || 'text-content'}`}`
const ESTADO = { out: { t: 'Sin stock', c: 'text-danger' }, low: { t: 'Stock bajo', c: 'text-premium' } }
const TH = 'px-3.5 py-3 text-[12px] font-bold tracking-wider uppercase text-secondary text-left bg-base border-b border-border-mid'
const TD = 'px-3.5 py-3 border-b border-border text-[14px] text-content align-middle'

// Panel › Stock: productos con ajustes, compras y proveedores
export default function Stock({ club }) {
  const [shop, setShop] = useState(null)
  const [error, setError] = useState(null)
  const [filtro, setFiltro] = useState('todos')
  const [editando, setEditando] = useState(undefined)
  const [stock, setStock] = useState(null)
  const [ajuste, setAjuste] = useState(null)
  const [compra, setCompra] = useState(null)
  const [params, setParams] = useSearchParams()
  const { showToast } = useToast()
  const sec = ['compras', 'proveedores'].includes(params.get('sec')) ? params.get('sec') : 'productos'
  const irA = (v) => setParams((p) => { const n = new URLSearchParams(p); if (v === 'productos') n.delete('sec'); else n.set('sec', v); return n }, { replace: true })
  const locked = planLocked(club)

  useEffect(() => {
    let alive = true
    api.clubs.shop(club.id).then((s) => { if (alive) setShop(s) }).catch((e) => { if (alive) setError(e.message) })
    api.clubs.stock.get(club.id).then((s) => { if (alive) setStock(s) }).catch(() => {})
    return () => { alive = false }
  }, [club.id])

  const catName = useMemo(() => new Map((shop?.categories ?? []).map((c) => [c.id, c.name])), [shop])

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!shop) return <div className="min-h-[60vh]" />

  const activos = shop.products.filter((p) => p.active)
  const bajos = activos.filter((p) => ['low', 'out'].includes(stockState(p)))
  const archivados = shop.products.filter((p) => !p.active)
  const lista = filtro === 'todos' ? activos
    : filtro === 'bajo' ? bajos
      : filtro === 'archivados' ? archivados
        : activos.filter((p) => (p.category_id ?? 'sin') === filtro)

  const merge = (rows) => setShop((s) => ({ ...s, products: s.products.map((p) => ({ ...p, ...(rows.find((r) => r.id === p.id) ?? {}) })) }))
  function compraHecha(r) {
    setStock(r); merge(r.products); setCompra(null)
    showToast('Compra guardada')
  }

  function guardado(p, { keepOpen = false } = {}) {
    setShop((s) => ({ ...s, products: s.products.some((x) => x.id === p.id) ? s.products.map((x) => (x.id === p.id ? p : x)) : [...s.products, p] }))
    if (!keepOpen) setEditando(undefined)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Stock</h1>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => setEditando(null)} disabled={locked}
            className="disabled:opacity-40 disabled:cursor-not-allowed min-h-11 px-4 rounded-lg border border-border-strong bg-transparent text-white text-[15px] font-semibold cursor-pointer inline-flex items-center gap-1.5 hover:border-soft">
            <Plus size={16} aria-hidden="true" /> Producto
          </button>
          <button type="button" onClick={() => setCompra('')} disabled={locked || !stock}
            className="disabled:opacity-40 disabled:cursor-not-allowed min-h-11 px-4 rounded-lg border-0 bg-brand text-base text-[15px] font-bold cursor-pointer inline-flex items-center gap-1.5">
            <ShoppingBag size={16} aria-hidden="true" /> Cargar compra
          </button>
        </div>
        <div role="tablist" aria-label="Stock" className="w-full flex gap-1 border-b border-border overflow-x-auto [scrollbar-width:none]">
          {[['productos', 'Productos'], ['compras', 'Compras'], ['proveedores', 'Proveedores']].map(([k, t]) => (
            <button key={k} type="button" role="tab" aria-selected={sec === k} onClick={() => irA(k)}
              className={`shrink-0 h-11 px-3 border-0 border-b-2 -mb-px bg-transparent text-[15px] cursor-pointer ${sec === k ? 'border-brand text-white font-bold' : 'border-transparent text-secondary font-semibold hover:text-white'}`}>
              {t}{k === 'proveedores' && stock?.owed > 0 ? <span className="ml-1.5 text-premium text-[13px]">{formatMoney(stock.owed)}</span> : null}
            </button>
          ))}
        </div>
      </div>

      {locked && <PlanLockNote>Sin el plan Club, el stock queda para ver: no se cargan productos, compras ni ajustes.</PlanLockNote>}
      {sec === 'compras' && (stock ? <Compras stock={stock} locked={locked} onCompra={setCompra} /> : <div className="min-h-40" />)}
      {sec === 'proveedores' && (stock ? <Proveedores club={club} stock={stock} locked={locked} onStock={setStock} onCompra={setCompra} /> : <div className="min-h-40" />)}
      {sec === 'productos' && <>
      <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button type="button" aria-pressed={filtro === 'todos'} className={chip(filtro === 'todos')} onClick={() => setFiltro('todos')}>Todos · {activos.length}</button>
        {bajos.length > 0 && <button type="button" aria-pressed={filtro === 'bajo'} className={chip(filtro === 'bajo', 'text-premium')} onClick={() => setFiltro('bajo')}>Bajo o sin stock · {bajos.length}</button>}
        {shop.categories.map((c) => (
          <button key={c.id} type="button" aria-pressed={filtro === c.id} className={chip(filtro === c.id)} onClick={() => setFiltro(c.id)}>{c.name}</button>
        ))}
        {activos.some((p) => !p.category_id) && <button type="button" aria-pressed={filtro === 'sin'} className={chip(filtro === 'sin')} onClick={() => setFiltro('sin')}>Sin categoría</button>}
        {archivados.length > 0 && <button type="button" aria-pressed={filtro === 'archivados'} className={chip(filtro === 'archivados')} onClick={() => setFiltro('archivados')}>Archivados · {archivados.length}</button>}
      </div>

      {shop.products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center flex flex-col items-center gap-3">
          <Package size={28} className="text-dim" aria-hidden="true" />
          <p className="m-0 text-[15px] text-content">Todavía no hay productos. Cargá lo que vendés en el bar y la tienda.</p>
          <button type="button" onClick={() => setEditando(null)} disabled={locked} className="disabled:opacity-40 min-h-11 px-4 rounded-lg border-0 bg-brand text-base text-[15px] font-bold cursor-pointer">Agregar el primero</button>
        </div>
      ) : lista.length === 0 ? (
        <p className="m-0 text-[15px] text-secondary">No hay productos acá.</p>
      ) : (
        <div className="relative overflow-x-auto rounded-xl border border-border-mid max-w-[1100px]">
          <table className="w-full min-w-[640px] border-separate border-spacing-0">
            <thead><tr>
              <th scope="col" className={TH}>Producto</th><th scope="col" className={TH}>Categoría</th>
              <th scope="col" className={`${TH} text-right`}>Precio</th><th scope="col" className={`${TH} text-right`}>Stock</th>
              <th scope="col" className={`${TH} text-right`}>Mínimo</th><th scope="col" className={TH}><span className="sr-only">Acciones</span></th>
            </tr></thead>
            <tbody>
              {lista.map((p) => {
                const est = ESTADO[stockState(p)]
                return (
                  <tr key={p.id} className={p.active ? '' : 'opacity-60'}>
                    <td className={TD}>
                      <span className="flex items-center gap-3">
                        <span className="w-9 h-9 shrink-0 rounded-lg bg-base border border-border-mid overflow-hidden flex items-center justify-center">
                          {p.photo_url ? <img src={p.photo_url} alt="" width="36" height="36" className="w-full h-full object-cover" /> : <Package size={15} className="text-dim" aria-hidden="true" />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-white font-semibold">{p.name}</span>
                          {est && <span className={`block text-[12px] ${est.c}`}>{est.t}</span>}
                          {!p.active && <span className="block text-[12px] text-secondary">Archivado</span>}
                        </span>
                      </span>
                    </td>
                    <td className={TD}>{catName.get(p.category_id) ?? <span className="text-secondary">Sin categoría</span>}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatMoney(p.price)}</td>
                    <td className={`${TD} text-right tabular-nums ${est ? `${est.c} font-bold` : 'text-white font-semibold'}`}>{p.track_stock ? p.stock_qty : <span className="text-secondary font-normal">No controla</span>}</td>
                    <td className={`${TD} text-right tabular-nums text-secondary`}>{p.track_stock && p.stock_min != null ? p.stock_min : '—'}</td>
                    <td className={`${TD} text-right whitespace-nowrap`}>
                      {p.track_stock && p.active && (
                        <button type="button" onClick={() => setAjuste(p)} disabled={locked} className="disabled:opacity-40 disabled:cursor-not-allowed min-h-9 px-3 mr-1.5 rounded-lg border border-border-strong bg-transparent text-white text-[13px] font-semibold cursor-pointer hover:border-soft">Ajustar</button>
                      )}
                      <button type="button" onClick={() => setEditando(p)} disabled={locked} className="disabled:opacity-40 disabled:cursor-not-allowed min-h-9 px-3 rounded-lg border border-border-strong bg-transparent text-white text-[13px] font-semibold cursor-pointer hover:border-soft">Editar</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      </>}

      {ajuste && (
        <AjusteModal club={club} product={ajuste} onClose={() => setAjuste(null)}
          onDone={(r) => { merge([r.product]); setAjuste(null); showToast(`${ajuste.name}: quedan ${r.product.stock_qty}`) }} />
      )}
      {compra != null && stock && (
        <CompraModal club={club} products={shop.products} stock={stock} supplierId={compra} onStock={setStock} onClose={() => setCompra(null)} onDone={compraHecha} />
      )}
      {editando !== undefined && (
        <ProductoModal club={club} shop={shop} product={editando} onClose={() => setEditando(undefined)} onSaved={guardado} />
      )}
    </div>
  )
}
