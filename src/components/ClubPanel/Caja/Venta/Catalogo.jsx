import { useState } from 'react'
import { Package, Plus, Search } from 'lucide-react'
import { formatMoney } from '../../../../utils/money'
import { clubPhotoUrl } from '../../../../utils/clubPhotos'
import { stockState } from '../../../../utils/clubShop'
import { chip } from './styles'

function tileSub(p, conAdicionales) {
  const st = stockState(p)
  if (st === 'out') return { t: 'Sin stock', c: 'text-danger' }
  if (p.track_stock) return { t: `Quedan ${p.stock_qty}`, c: st === 'low' ? 'text-premium' : 'text-secondary' }
  if (conAdicionales) return { t: 'Con adicionales', c: 'text-secondary' }
  return { t: '', c: '' }
}

// Buscador, categorías y fichas de productos; lo usan la venta de mostrador y las cuentas del bar
export default function Catalogo({ shop, productos, extrasCats, cuenta = () => 0, onPick, onLibre, countLabel = 'en la venta' }) {
  const [cat, setCat] = useState('todo')
  const [q, setQ] = useState('')
  const cats = (shop?.categories ?? []).filter((c) => productos.some((p) => p.category_id === c.id))
  const busca = q.trim().toLowerCase()
  const visibles = productos.filter((p) => (cat === 'todo' || p.category_id === cat) && (!busca || p.name.toLowerCase().includes(busca)))

  return (
    <>
      <label className="flex items-center gap-2 bg-surface border border-border-mid rounded-xl px-3.5 focus-within:border-brand">
        <Search size={16} className="text-muted shrink-0" aria-hidden="true" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto" aria-label="Buscar producto"
          className="w-full min-w-0 h-11 bg-transparent border-0 text-white font-sans text-[15px] outline-none" />
      </label>
      <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]" role="group" aria-label="Categorías">
        {[{ id: 'todo', name: 'Todo' }, ...cats].map((c) => <button key={c.id} type="button" aria-pressed={cat === c.id} className={`shrink-0 ${chip(cat === c.id)}`} onClick={() => setCat(c.id)}>{c.name}</button>)}
      </div>

      {!shop ? <div className="min-h-[50vh]" /> : (
        <ul className="list-none m-0 p-0 grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-2.5">
          {visibles.map((p) => {
            const sub = tileSub(p, extrasCats.has(p.category_id))
            const enVenta = cuenta(p.id)
            return (
              <li key={p.id}>
                <button type="button" onClick={() => onPick(p)}
                  className={`relative w-full h-full min-h-[132px] text-left rounded-xl border bg-surface p-3 flex flex-col gap-2 cursor-pointer hover:border-soft ${enVenta ? 'border-brand' : 'border-border-mid'} ${sub.t === 'Sin stock' ? 'opacity-60' : ''}`}>
                  <span className="w-11 h-11 rounded-lg bg-base border border-border overflow-hidden flex items-center justify-center shrink-0">
                    {p.photo_url ? <img src={clubPhotoUrl(p.photo_url, { w: 88 })} alt="" width="44" height="44" loading="lazy" className="w-full h-full object-cover" /> : <Package size={17} className="text-dim" aria-hidden="true" />}
                  </span>
                  <span className="text-[14px] font-semibold text-white leading-snug line-clamp-2">{p.name}</span>
                  <span className="mt-auto flex items-end justify-between gap-2">
                    <span className={`text-[12px] ${sub.c}`}>{sub.t}</span>
                    <span className="text-[15px] font-bold text-white tabular-nums">{formatMoney(p.price)}</span>
                  </span>
                  {enVenta > 0 && <span className="absolute top-2 right-2 min-w-6 h-6 px-1.5 rounded-full bg-brand text-base text-[12px] font-bold flex items-center justify-center" aria-label={`${enVenta} ${countLabel}`}>{enVenta}</span>}
                </button>
              </li>
            )
          })}
          <li>
            <button type="button" onClick={onLibre}
              className="w-full h-full min-h-[132px] text-left rounded-xl border border-dashed border-border-strong bg-transparent p-3 flex flex-col gap-2 cursor-pointer hover:border-soft">
              <span className="w-11 h-11 rounded-lg border border-border-strong flex items-center justify-center text-brand"><Plus size={18} aria-hidden="true" /></span>
              <span className="text-[14px] font-semibold text-white">Producto sin cargar</span>
              <span className="mt-auto text-[12px] text-secondary">Nombre, precio y cantidad</span>
            </button>
          </li>
        </ul>
      )}
      {shop && !visibles.length && busca && <p className="m-0 text-[14px] text-secondary">No hay productos con «{q.trim()}». Cargalo como producto sin cargar.</p>}
    </>
  )
}
