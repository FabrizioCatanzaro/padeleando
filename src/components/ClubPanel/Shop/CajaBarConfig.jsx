import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import { shopForm, shopPayload, shopError } from '../../../utils/clubShop'
import { INPUT } from '../../ProfileEdit/fields'
import { MoneyInput } from '../../Friendly/parts'
import Switch, { SwitchRow } from '../../shared/Switch'
import SaveBar from '../SaveBar'
import { planLocked } from '../../../utils/clubPlan'
import { PlanLockNote } from '../PlanClub'

const CARD = 'rounded-xl border border-border-mid bg-surface p-5 flex flex-col gap-3 min-w-0'
const H = 'm-0 text-[12px] font-bold tracking-widest text-secondary'
const ROW = 'rounded-lg border border-border-mid bg-base p-3'
const ADD = 'self-start min-h-10 px-3.5 rounded-lg border border-dashed border-border-strong bg-transparent text-brand text-[14px] font-bold cursor-pointer inline-flex items-center gap-1.5'
const ICON = 'w-10 h-10 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white disabled:opacity-30 disabled:cursor-not-allowed'

const setAt = (list, i, patch) => list.map((x, j) => (j === i ? { ...x, ...patch } : x))
const without = (list, i) => list.filter((_, j) => j !== i)
const swap = (list, i, d) => {
  const next = [...list]
  ;[next[i], next[i + d]] = [next[i + d], next[i]]
  return next
}

// Configuración › Caja y bar: cajas, medios de pago, bar, adicionales y categorías, con una sola barra de guardado
export default function CajaBarConfig({ club }) {
  const { showToast } = useToast()
  const [form, setForm] = useState(null)
  const [saved, setSaved] = useState('')
  const [loadError, setLoadError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.shop(club.id)
      .then((shop) => { if (!alive) return; const f = shopForm(shop); setForm(f); setSaved(JSON.stringify(f)) })
      .catch((e) => { if (alive) setLoadError(e.message) })
    return () => { alive = false }
  }, [club.id])

  if (loadError) return <p className="m-0 text-sm text-danger">{loadError}</p>
  if (!form) return <div className="min-h-[60vh]" />

  const dirty = JSON.stringify(form) !== saved
  const set = (key, value) => setForm((f) => ({ ...f, [key]: typeof value === 'function' ? value(f[key]) : value }))

  async function save() {
    const err = shopError(form)
    if (err) { setError(err); return }
    setSaving(true); setError(null)
    try {
      const shop = await api.clubs.shopConfig(club.id, shopPayload(form))
      const f = shopForm(shop)
      setForm(f); setSaved(JSON.stringify(f))
      showToast('Caja y bar guardados')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }

  const locked = planLocked(club)
  return (
    <div className="flex flex-col max-w-[980px]">
      {locked && <PlanLockNote>Sin el plan Club, la configuración de caja y bar queda para ver.</PlanLockNote>}
      <fieldset disabled={locked} className="contents border-0 p-0 m-0 min-w-0">
      <div className="grid gap-4 lg:grid-cols-2 items-start">
        <section aria-labelledby="cb-cajas" className={CARD}>
          <h2 id="cb-cajas" className={H}>CAJAS</h2>
          {form.registers.map((r, i) => (
            <div key={r.id ?? `n${i}`} className={`${ROW} flex flex-col gap-2.5`}>
              <div className="flex gap-2">
                <input className={INPUT} aria-label="Nombre de la caja" placeholder="Nombre de la caja" maxLength={40}
                  value={r.name} onChange={(e) => set('registers', (l) => setAt(l, i, { name: e.target.value }))} />
                <button type="button" className={ICON} aria-label={`Quitar la caja ${r.name}`} disabled={form.registers.length === 1}
                  onClick={() => set('registers', (l) => without(l, i))}><Trash2 size={15} /></button>
              </div>
              <input className={INPUT} aria-label="Qué se cobra en esta caja" placeholder="Qué se cobra acá (opcional)" maxLength={80}
                value={r.description} onChange={(e) => set('registers', (l) => setAt(l, i, { description: e.target.value }))} />
              <div className="grid grid-cols-2 gap-3 items-end">
                <MoneyInput id={`cb-fondo-${i}`} label="Fondo al abrir" value={r.opening_float}
                  onChange={(v) => set('registers', (l) => setAt(l, i, { opening_float: v }))} />
                <label className="flex items-center gap-2 min-h-11 text-[14px] text-content cursor-pointer">
                  <input type="radio" name="cb-principal" checked={r.is_main} className="w-4 h-4 accent-brand"
                    onChange={() => set('registers', (l) => l.map((x, j) => ({ ...x, is_main: j === i })))} />
                  Caja principal
                </label>
              </div>
            </div>
          ))}
          {form.registers.length < 10 && (
            <button type="button" className={ADD} onClick={() => set('registers', (l) => [...l, { id: null, name: '', description: '', opening_float: '', is_main: false }])}>
              <Plus size={15} aria-hidden="true" /> Nueva caja
            </button>
          )}
          <p className="m-0 text-[13px] text-secondary leading-relaxed">Cada caja se abre y se cierra por separado. Los cobros de canchas entran en la principal.</p>
        </section>

        <section aria-labelledby="cb-medios" className={CARD}>
          <h2 id="cb-medios" className={H}>MEDIOS DE PAGO</h2>
          {form.payment_methods.map((m, i) => (
            <div key={m.id ?? `n${i}`} className={`${ROW} flex items-center gap-3`}>
              {m.kind === 'other'
                ? <input className={INPUT} aria-label="Nombre del medio de pago" placeholder="Ej: Cuenta DNI" maxLength={30}
                    value={m.name} onChange={(e) => set('payment_methods', (l) => setAt(l, i, { name: e.target.value }))} />
                : <span id={`cb-m-${i}`} className="flex-1 text-[15px] font-semibold text-white">
                    {m.name}{m.kind === 'cash' && <span className="text-[12px] font-normal text-secondary"> · siempre activo</span>}
                  </span>}
              <Switch checked={m.active} disabled={m.kind === 'cash'} labelledBy={m.kind === 'other' ? undefined : `cb-m-${i}`}
                label={m.kind === 'other' ? `Usar ${m.name || 'este medio'}` : undefined}
                onChange={(v) => set('payment_methods', (l) => setAt(l, i, { active: v }))} />
              {m.kind === 'other' && (
                <button type="button" className={ICON} aria-label={`Quitar ${m.name || 'este medio'}`}
                  onClick={() => set('payment_methods', (l) => without(l, i))}><Trash2 size={15} /></button>
              )}
            </div>
          ))}
          {form.payment_methods.filter((m) => m.kind === 'other').length < 5 && (
            <button type="button" className={ADD} onClick={() => set('payment_methods', (l) => [...l, { id: null, kind: 'other', name: '', active: true }])}>
              <Plus size={15} aria-hidden="true" /> Otro medio
            </button>
          )}
        </section>

        <section aria-labelledby="cb-bar" className={CARD}>
          <h2 id="cb-bar" className={H}>BAR</h2>
          <div className={`${ROW} flex items-center gap-3`}>
            <label htmlFor="cb-mesas" className="flex-1 text-[15px] font-semibold text-white">Cantidad de mesas</label>
            <input id="cb-mesas" type="text" inputMode="numeric" className={`${INPUT.replace('w-full ', '')} w-20 text-center`} value={form.bar.tables}
              onChange={(e) => set('bar', (b) => ({ ...b, tables: e.target.value.replace(/\D/g, '').slice(0, 2) }))} />
          </div>
          <SwitchRow checked={form.bar.court_tabs} onChange={(v) => set('bar', (b) => ({ ...b, court_tabs: v }))}
            title="Cuenta de cada cancha" hint="Se abre sola 15 minutos antes del turno, con el saldo de la cancha." />
          <SwitchRow checked={form.bar.kitchen_orders} onChange={(v) => set('bar', (b) => ({ ...b, kitchen_orders: v }))}
            title="Comandas para la cocina" hint="Lo de las categorías con Cocina queda en una lista hasta que se entrega, en mesas, canchas y mostrador." />
        </section>

        <section aria-labelledby="cb-adic" className={CARD}>
          <h2 id="cb-adic" className={H}>ADICIONALES DE COMIDAS</h2>
          <p className="m-0 text-[13px] text-secondary leading-relaxed">Se ofrecen al vender productos de las categorías con adicionales. Al vender también se suma uno nuevo.</p>
          {form.extras.map((x, i) => (
            <div key={x.id ?? `n${i}`} className="grid grid-cols-[minmax(0,1fr)_120px_40px] gap-2 items-end">
              <label className="block min-w-0">
                <span className="block text-[12px] text-soft mb-1.5">Adicional</span>
                <input className={INPUT} placeholder="Ej: Huevo frito" maxLength={40} value={x.name}
                  onChange={(e) => set('extras', (l) => setAt(l, i, { name: e.target.value }))} />
              </label>
              <MoneyInput id={`cb-ad-${i}`} label="Precio" value={x.price} onChange={(v) => set('extras', (l) => setAt(l, i, { price: v }))} />
              <button type="button" className={`${ICON} mb-0.5`} aria-label={`Quitar ${x.name || 'el adicional'}`}
                onClick={() => set('extras', (l) => without(l, i))}><Trash2 size={15} /></button>
            </div>
          ))}
          <button type="button" className={ADD} onClick={() => set('extras', (l) => [...l, { id: null, name: '', price: '' }])}>
            <Plus size={15} aria-hidden="true" /> Agregar adicional
          </button>
        </section>

        <section aria-labelledby="cb-cat" className={`${CARD} lg:col-span-2`}>
          <h2 id="cb-cat" className={H}>CATEGORÍAS DE PRODUCTOS</h2>
          <div className="flex flex-col gap-2">
            {form.categories.map((c, i) => (
              <div key={c.id ?? `n${i}`} className={`${ROW} flex flex-wrap items-center gap-2`}>
                <input className={`${INPUT} flex-1 min-w-[150px]`} aria-label="Nombre de la categoría" placeholder="Nombre" maxLength={30} value={c.name}
                  onChange={(e) => set('categories', (l) => setAt(l, i, { name: e.target.value }))} />
                <span className="flex items-center gap-2 shrink-0 text-[13px] text-content">
                  <Switch checked={c.extras} label={`Adicionales en ${c.name || 'esta categoría'}`}
                    onChange={(v) => set('categories', (l) => setAt(l, i, { extras: v }))} />
                  <span aria-hidden="true">Adicionales</span>
                </span>
                <span className="flex items-center gap-2 shrink-0 text-[13px] text-content">
                  <Switch checked={c.kitchen} label={`${c.name || 'Esta categoría'} va a la cocina`}
                    onChange={(v) => set('categories', (l) => setAt(l, i, { kitchen: v }))} />
                  <span aria-hidden="true">Cocina</span>
                </span>
                <span className="mr-auto" aria-hidden="true" />
                <button type="button" className={ICON} aria-label="Subir" disabled={i === 0} onClick={() => set('categories', (l) => swap(l, i, -1))}><ChevronUp size={16} /></button>
                <button type="button" className={ICON} aria-label="Bajar" disabled={i === form.categories.length - 1} onClick={() => set('categories', (l) => swap(l, i, 1))}><ChevronDown size={16} /></button>
                <button type="button" className={ICON} aria-label={`Quitar ${c.name || 'la categoría'}`} onClick={() => set('categories', (l) => without(l, i))}><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
          <button type="button" className={ADD} onClick={() => set('categories', (l) => [...l, { id: null, name: '', extras: false, kitchen: false }])}>
            <Plus size={15} aria-hidden="true" /> Nueva categoría
          </button>
          <p className="m-0 text-[13px] text-secondary">El orden es el que aparece al vender. Con Cocina encendida, lo que se vende de esa categoría llega a las comandas. Si quitás una categoría, sus productos quedan sin categoría.</p>
        </section>
      </div>

      </fieldset>
      {!locked && <SaveBar dirty={dirty} saving={saving} error={error} onSave={save} onDiscard={() => { setForm(JSON.parse(saved)); setError(null) }} />}
    </div>
  )
}
