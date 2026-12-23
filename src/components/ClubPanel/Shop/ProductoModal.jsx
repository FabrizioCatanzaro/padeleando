import { useState } from 'react'
import { ImagePlus, Trash2, X } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import { productForm, productPayload, productError, marginText } from '../../../utils/clubShop'
import { INPUT } from '../../ProfileEdit/fields'
import { MoneyInput } from '../../Friendly/parts'
import { SwitchRow } from '../../shared/Switch'
import Btn from '../../shared/Btn'

const ACCEPT = 'image/jpeg,image/png,image/webp'
const chip = (on) => `min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`

// Alta o edición de un producto del catálogo: foto, categoría, precio, costo, stock y cajas donde se vende
export default function ProductoModal({ club, shop, product = null, onClose, onSaved }) {
  const { showToast } = useToast()
  const editing = !!product
  const registerIds = shop.registers.map((r) => r.id)
  const [form, setForm] = useState(() => productForm(product, { categoryId: shop.categories[0]?.id ?? null, registerIds }))
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(product?.photo_url ?? null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const margen = marginText(form.price, form.cost)

  function pick(e) {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f); setPreview(URL.createObjectURL(f))
  }

  async function removePhoto() {
    if (!editing || !product.photo_url) { setFile(null); setPreview(null); return }
    try {
      const p = await api.clubs.products.deletePhoto(club.id, product.id)
      setFile(null); setPreview(null); onSaved(p, { keepOpen: true })
    } catch (e) { setError(e.message) }
  }

  async function submit(e) {
    e.preventDefault()
    const err = productError(form, registerIds.length)
    if (err) { setError(err); return }
    setSaving(true); setError(null)
    try {
      let p = editing
        ? await api.clubs.products.update(club.id, product.id, productPayload(form))
        : await api.clubs.products.create(club.id, productPayload(form))
      if (file) p = await api.clubs.products.uploadPhoto(club.id, p.id, file)
      showToast(editing ? 'Producto guardado' : 'Producto agregado')
      onSaved(p)
    } catch (e2) { setError(e2.message) } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-center justify-center bg-photo-shade/75"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-labelledby="pm-title"
        className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto overflow-x-hidden bg-surface border border-border-mid rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id="pm-title" className="m-0 font-condensed font-bold text-[18px] text-white">{editing ? 'Editar producto' : 'Nuevo producto'}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="w-9 h-9 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white">
            <X size={16} />
          </button>
        </div>

        <div className="flex gap-4 items-start">
          <div className="shrink-0 flex flex-col items-center gap-1.5">
            <label className="w-24 h-24 rounded-xl border border-dashed border-border-strong bg-base overflow-hidden cursor-pointer flex flex-col items-center justify-center gap-1 text-secondary text-[12px] font-semibold hover:border-soft">
              {preview
                ? <img src={preview} alt="" width="96" height="96" className="w-full h-full object-cover" />
                : <><ImagePlus size={20} aria-hidden="true" />Foto<span className="font-normal">opcional</span></>}
              <input type="file" accept={ACCEPT} className="sr-only" onChange={pick} aria-label="Foto del producto" />
            </label>
            {preview && (
              <button type="button" onClick={removePhoto} className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[12px] text-danger cursor-pointer hover:underline">
                <Trash2 size={12} aria-hidden="true" /> Quitar
              </button>
            )}
          </div>
          <label className="flex-1 min-w-0 block">
            <span className="block text-[13px] text-soft mb-1.5">Nombre</span>
            <input className={INPUT} value={form.name} maxLength={60} placeholder="Ej: Gatorade naranja 500 ml"
              onChange={(e) => set({ name: e.target.value })} />
            <span className="block mt-1.5 text-[12px] text-secondary">Cada sabor o talle es un producto aparte.</span>
          </label>
        </div>

        <fieldset className="border-0 p-0 m-0 min-w-0">
          <legend className="text-[13px] text-soft mb-2">Categoría</legend>
          <div className="flex flex-wrap gap-1.5">
            {shop.categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={form.category_id === c.id} className={chip(form.category_id === c.id)}
                onClick={() => set({ category_id: c.id })}>{c.name}</button>
            ))}
            <button type="button" aria-pressed={!form.category_id} className={chip(!form.category_id)} onClick={() => set({ category_id: null })}>Sin categoría</button>
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <MoneyInput id="pm-precio" label="Precio de venta" value={form.price} onChange={(v) => set({ price: v })} />
          <MoneyInput id="pm-costo" label="Costo (opcional)" value={form.cost} onChange={(v) => set({ cost: v })} />
        </div>
        {margen && <p className={`m-0 -mt-2 text-[13px] ${margen.startsWith('Perdés') ? 'text-danger' : 'text-secondary'}`}>{margen}. Con el costo, Reportes muestra la ganancia.</p>}

        <div className="flex flex-col gap-3">
          <SwitchRow checked={form.track_stock} onChange={(v) => set({ track_stock: v })}
            title={form.track_stock ? 'Controla stock' : 'No controla stock'}
            hint={form.track_stock ? 'Cada venta descuenta una unidad.' : 'Para comidas o alquileres que no se cuentan.'} />
          {form.track_stock && (
            <div className="grid grid-cols-2 gap-3">
              {editing
                ? <div><span className="block text-[13px] text-soft mb-1.5">Stock</span><span className="flex items-center h-11 text-[15px] font-bold text-white">{product.stock_qty} u.</span></div>
                : <label className="block"><span className="block text-[13px] text-soft mb-1.5">Stock inicial</span>
                    <input className={INPUT} inputMode="numeric" value={form.stock_qty} placeholder="0"
                      onChange={(e) => set({ stock_qty: e.target.value.replace(/\D/g, '').slice(0, 5) })} /></label>}
              <label className="block"><span className="block text-[13px] text-soft mb-1.5">Avisar con menos de</span>
                <input className={INPUT} inputMode="numeric" value={form.stock_min} placeholder="Sin aviso"
                  onChange={(e) => set({ stock_min: e.target.value.replace(/\D/g, '').slice(0, 5) })} /></label>
            </div>
          )}
          {editing && form.track_stock && <p className="m-0 text-[12px] text-secondary">El stock cambia con las ventas, las compras y los ajustes.</p>}
        </div>

        {shop.registers.length > 1 && (
          <fieldset className="border-0 p-0 m-0 min-w-0">
            <legend className="text-[13px] text-soft mb-1">Se vende en</legend>
            <div className="flex flex-wrap gap-x-5">
              {shop.registers.map((r) => (
                <label key={r.id} className="flex items-center gap-2 min-h-11 text-[14px] text-content cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 accent-brand" checked={form.register_ids.includes(r.id)}
                    onChange={(e) => set({ register_ids: e.target.checked ? [...form.register_ids, r.id] : form.register_ids.filter((x) => x !== r.id) })} />
                  {r.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {editing && (
          <SwitchRow checked={form.active} onChange={(v) => set({ active: v })}
            title={form.active ? 'A la venta' : 'Archivado'} hint={form.active ? 'Aparece al vender.' : 'No aparece al vender. Su historial queda.'} />
        )}

        {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
        <div className="flex gap-2">
          <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
          <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving}>{editing ? 'Guardar' : 'Agregar producto'}</Btn>
        </div>
      </form>
    </div>
  )
}
