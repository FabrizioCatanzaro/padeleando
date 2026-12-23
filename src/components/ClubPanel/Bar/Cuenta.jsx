import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ChefHat, Lightbulb, Pencil, Plus, Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { courtWhen, defaultNames, elapsed, lightCharge, payRegister, tabParts, tabSplit } from '../../../utils/tabs'
import { lineDetail, linePayload, productsFor } from '../../../utils/sale'
import { isNetworkError, newClientId, withQueuedPayments } from '../../../utils/cashQueue'
import { useToast } from '../../../context/useToast'
import { INPUT } from '../../ProfileEdit/fields'
import { SwitchRow } from '../../shared/Switch'
import Btn from '../../shared/Btn'
import Modal from '../../shared/Modal'
import ModalShell from '../Caja/ModalShell'
import Catalogo from '../Caja/Venta/Catalogo'
import Adicionales from '../Caja/Venta/Adicionales'
import ProductoLibre from '../Caja/Venta/ProductoLibre'
import { Stepper } from '../Caja/Venta/parts'
import { chip } from '../Caja/Venta/styles'
import ClientePicker from '../Caja/ClientePicker'
import { chargeError } from '../../../utils/customers'

const H = 'm-0 text-[12px] font-bold tracking-wider uppercase text-secondary'
const SELECT = `${INPUT} h-9 w-auto max-w-[9.5rem] py-0 text-[13px]`

// Cuenta de una mesa o una cancha: consumos, cocina, división y cobro en la caja
export default function Cuenta({ club, bar, tabId, tab: base, onTab, queue, locked, onBar, onBack }) {
  const { showToast } = useToast()
  const [error, setError] = useState(null)
  const [shop, setShop] = useState(null)
  const [modal, setModal] = useState(null)
  const [split, setSplit] = useState(null)
  const [regId, setRegId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editando, setEditando] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.bar.tab(club.id, tabId).then((t) => { if (alive) { onTab(t); setSplit(tabSplit(t)) } }).catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id, tabId, onTab])
  useEffect(() => {
    if (shop || !modal || (modal.kind !== 'catalogo' && modal.kind !== 'libre')) return undefined
    let alive = true
    api.clubs.shop(club.id).then((s) => { if (alive) setShop(s) }).catch((e) => showToast(e.message, 'error'))
    return () => { alive = false }
  }, [modal, shop, club.id, showToast])

  const productos = useMemo(() => productsFor(shop, null), [shop])
  const extrasCats = useMemo(() => new Set((shop?.categories ?? []).filter((c) => c.extras).map((c) => c.id)), [shop])

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!base || !split) return <div className="min-h-[60vh]" />
  const tab = withQueuedPayments(base, queue.items, bar.payment_methods)
  const red = queue.online

  const open = tab.status === 'open'
  const can = open && !locked
  const court = tab.kind === 'court'
  const reg = payRegister(bar.registers, regId)
  const abiertas = bar.registers.filter((r) => r.session_id)
  const partes = tabParts(tab, split)
  const porConsumo = split.mode === 'items' && split.names.length > 1
  const items = tab.items.filter((i) => !i.voided_at)
  const nItems = (id) => items.filter((i) => i.product_id === id).reduce((a, i) => a + i.qty, 0)
  const luz = court ? lightCharge(bar.light_fee, tab.court_minutes) : 0
  const conLuz = items.some((i) => !i.product_id && i.name === 'Luz')

  function aplicar(r, msg) {
    onBar(r.bar)
    if (r.tab) onTab(r.tab)
    if (msg) showToast(msg)
    return r
  }
  async function run(fn, msg) {
    setBusy(true)
    try { return aplicar(await fn(), msg) } catch (e) { showToast(e.message, 'error') } finally { setBusy(false) }
  }
  const sumar = (lines, msg) => run(() => api.clubs.bar.addItems(club.id, tab.id, lines.map(linePayload)), msg)
  function guardarSplit(next, rename = null) {
    setSplit(next)
    api.clubs.bar.update(club.id, tab.id, { split: next, ...(rename ? { rename } : {}) }).then((r) => aplicar(r)).catch((e) => showToast(e.message, 'error'))
  }
  function renombrar(i) {
    const names = split.names.map((x, k) => x.trim() || `Jugador ${k + 1}`)
    const from = editando?.i === i ? editando.from : null
    setEditando(null)
    guardarSplit({ ...split, names }, from && from !== names[i] ? { from, to: names[i] } : null)
  }

  function elegir(p) {
    if (extrasCats.has(p.category_id)) setModal({ kind: 'extras', product: p })
    else sumar([{ product_id: p.id, name: p.name, unit_price: Number(p.price), qty: 1 }], `${p.name} sumado`)
  }

  return (
    <div className="pb-6">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <button type="button" onClick={onBack} aria-label="Volver al bar" className="w-10 h-10 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white"><ArrowLeft size={17} /></button>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[12px] font-bold tracking-wider uppercase text-secondary">
            {open ? (tab.asked_bill ? 'Pidió la cuenta' : 'Abierta') : tab.status === 'closed' ? 'Cobrada' : 'Cerrada'} · {court && courtWhen(tab) ? `Turno ${courtWhen(tab)}` : elapsed(tab.opened_at)}
          </p>
          <h1 className="m-0 font-condensed font-bold text-[24px] text-white leading-tight flex items-center gap-2">
            {tab.label}
            {can && !court && <button type="button" aria-label="Cambiar el nombre" onClick={() => setModal({ kind: 'nombre' })} className="w-8 h-8 rounded-lg border-0 bg-transparent text-secondary cursor-pointer hover:text-white flex items-center justify-center"><Pencil size={15} /></button>}
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
        <section aria-labelledby="cta-consumos" className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="cta-consumos" className={H}>Consumos</h2>
            {can && (
              <div className="flex flex-wrap gap-2">
                <Btn size="sm" className="min-h-10" disabled={!red} onClick={() => setModal({ kind: 'catalogo' })}><Plus size={14} aria-hidden="true" /> Del catálogo</Btn>
                <Btn size="sm" className="min-h-10" disabled={!red} onClick={() => setModal({ kind: 'libre' })}><Plus size={14} aria-hidden="true" /> Sin cargar</Btn>
                {luz > 0 && !conLuz && (
                  <Btn size="sm" className="min-h-10" disabled={!red} onClick={() => sumar([{ name: 'Luz', unit_price: luz, qty: 1 }], 'Luz sumada')}><Lightbulb size={14} aria-hidden="true" /> Luz {formatMoney(luz)}</Btn>
                )}
              </div>
            )}
          </div>
          {porConsumo && <p className="m-0 -mt-1 text-[13px] text-secondary">Elegí de quién es cada consumo. Lo que queda en «Todos» se reparte en partes iguales.</p>}
          {!items.length ? <p className="m-0 py-4 text-[14px] text-secondary">Todavía no hay consumos.</p> : (
            <ul className="list-none m-0 p-0">
              {items.map((i) => (
                <li key={i.id} className="grid grid-cols-[2.25rem_minmax(0,1fr)_auto_auto] gap-x-2 items-start py-2.5 border-t border-border first:border-t-0">
                  <span className="text-[15px] font-bold text-secondary tabular-nums">{i.qty}×</span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-white">{i.name}</span>
                    {lineDetail(i) && <span className="block text-[13px] text-content">{lineDetail(i)}</span>}
                    <span className="flex flex-wrap gap-x-2 text-[12px] font-bold tracking-wide">
                      {i.kitchen === 'pending' && <span className="text-premium inline-flex items-center gap-1"><ChefHat size={12} aria-hidden="true" />en cocina</span>}
                      {i.unlisted && !(court && i.name === 'Luz') && <span className="text-premium">sin cargar</span>}
                    </span>
                    {porConsumo && (
                      <select className={`${SELECT} mt-1.5`} aria-label={`De quién es ${i.name}`} disabled={!can} value={split.names.includes(i.part) ? i.part : ''}
                        onChange={(e) => run(() => api.clubs.bar.setPart(club.id, tab.id, i.id, e.target.value || null))}>
                        <option value="">Todos</option>
                        {split.names.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    )}
                  </span>
                  <span className="text-[15px] font-bold text-white tabular-nums text-right">{formatMoney(i.line_total)}</span>
                  {can ? <button type="button" aria-label={`Quitar ${i.name}`} onClick={() => setModal({ kind: 'anular', item: i })} className="w-8 h-8 rounded-lg border-0 bg-transparent text-dim cursor-pointer hover:text-danger flex items-center justify-center"><Trash2 size={15} /></button> : <span />}
                </li>
              ))}
            </ul>
          )}
          {can && !items.length && !tab.payments.length && (
            <button type="button" className="self-start bg-transparent border-0 text-[13px] text-secondary underline cursor-pointer hover:text-white"
              onClick={() => run(() => api.clubs.bar.cancel(club.id, tab.id), `${tab.label} cerrada`).then((r) => { if (r) onBack() })}>
              {court ? 'Cerrar la cuenta sin cobrar' : 'Cerrar la mesa sin cobrar'}
            </button>
          )}
        </section>

        <aside className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-4 min-w-0">
          {court && <Fila label={tab.cancha > 0 ? 'Saldo de la cancha' : 'Cancha'} value={tab.cancha > 0 ? formatMoney(tab.cancha) : 'Pagada'} />}
          <Fila label="Consumos" value={formatMoney(tab.consumos)} />
          <div className="flex items-baseline justify-between border-t border-border pt-3">
            <span className="text-[15px] font-bold text-white">Total</span>
            <span className="font-condensed font-bold text-[30px] text-white tabular-nums">{formatMoney(tab.total)}</span>
          </div>
          {tab.payments.length > 0 && (
            <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
              {tab.payments.map((p) => (
                <li key={p.id} className="flex justify-between gap-3 text-[14px]">
                  <span className="text-content truncate">{p.label ? `${p.label} · ` : ''}{p.method_name}{p.queued && <span className="text-premium font-semibold"> · en cola</span>}</span>
                  <span className={`font-bold tabular-nums ${p.queued ? 'text-premium' : 'text-green'}`}>{formatMoney(p.amount)}</span>
                </li>
              ))}
            </ul>
          )}
          {open && (
            <>
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] text-secondary">Falta cobrar</span>
                <span className="font-condensed font-bold text-[22px] text-white tabular-nums">{formatMoney(tab.remaining)}</span>
              </div>
              {tab.remaining === 0 && tab.queued?.length > 0 && (
                <p className="m-0 text-[14px] text-premium">Cobrada sin conexión. La cuenta se cierra cuando se mande el cobro.</p>
              )}
              {can && (
                <SwitchRow checked={tab.asked_bill} onChange={(v) => run(() => api.clubs.bar.update(club.id, tab.id, { asked_bill: v }))}
                  title={tab.asked_bill ? 'Pidió la cuenta' : 'Todavía no pidió la cuenta'} hint={court ? "Se marca en la tarjeta de la cancha" : "Se marca en la tarjeta de la mesa"} />
              )}
              {tab.remaining > 0 && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[14px] font-semibold text-white">Dividir entre</span>
                    <Stepper size="sm" value={split.names.length} label="Cantidad de partes"
                      onChange={(n) => guardarSplit({ ...split, names: defaultNames(n, split.names) })} />
                  </div>
                  {split.names.length > 1 && (
                    <>
                      <div className="flex gap-1.5" role="group" aria-label="Cómo dividir">
                        <button type="button" aria-pressed={!porConsumo} className={chip(!porConsumo)} onClick={() => guardarSplit({ ...split, mode: 'equal' })}>Partes iguales</button>
                        <button type="button" aria-pressed={porConsumo} className={chip(porConsumo)} onClick={() => guardarSplit({ ...split, mode: 'items' })}>Por consumo</button>
                      </div>
                      <ul className="list-none m-0 p-0 flex flex-col gap-2">
                        {partes.map((p, i) => (
                          <li key={i} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 items-center">
                            <input className={`${INPUT} h-10`} aria-label={`Nombre de la parte ${i + 1}`} value={split.names[i]} maxLength={40} disabled={p.paid > 0 || !can}
                              onFocus={() => setEditando({ i, from: split.names[i] })}
                              onChange={(e) => setSplit({ ...split, names: split.names.map((x, k) => (k === i ? e.target.value : x)) })}
                              onBlur={() => renombrar(i)} />
                            {p.done ? <span className="text-[13px] font-bold text-green px-2">Pagó</span>
                              : <Btn size="sm" className="min-h-10" disabled={!can || !reg} onClick={() => setModal({ kind: 'cobro', amount: p.amount, label: p.label })}>Cobrar {formatMoney(p.amount)}</Btn>}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {abiertas.length > 1 && (
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Caja donde entra el cobro">
                      {abiertas.map((r) => <button key={r.id} type="button" aria-pressed={reg?.id === r.id} className={chip(reg?.id === r.id)} onClick={() => setRegId(r.id)}>{r.name}</button>)}
                    </div>
                  )}
                  <Btn variant="primary" className="min-h-13 text-[16px]" disabled={!can || !reg || busy} onClick={() => setModal({ kind: 'cobro', amount: tab.remaining, label: null })}>
                    Cobrar <span className="max-[420px]:hidden">lo que falta</span> {formatMoney(tab.remaining)}
                  </Btn>
                  <p className="m-0 -mt-2 text-[13px] text-secondary text-center">{reg ? `Cada cobro entra a la caja ${reg.name}` : 'Abrí una caja para cobrar'}</p>
                </>
              )}
            </>
          )}
        </aside>
      </div>

      {modal?.kind === 'catalogo' && (
        <ModalShell wide title={`Sumar a ${tab.label}`} sub="Tocá un producto para sumarlo." onClose={() => setModal(null)} onSubmit={(e) => { e.preventDefault(); setModal(null) }}>
          {!shop ? <div className="min-h-40" /> : (
            <Catalogo shop={shop} productos={productos} extrasCats={extrasCats} onPick={elegir} onLibre={() => setModal({ kind: 'libre' })} cuenta={nItems} countLabel="en la cuenta" />
          )}
          <Btn type="submit" variant="primary" className="min-h-12">Listo</Btn>
        </ModalShell>
      )}
      {modal?.kind === 'extras' && (
        <Adicionales addLabel="Sumar a la cuenta" product={modal.product} extras={shop?.extras ?? []} onClose={() => setModal({ kind: 'catalogo' })}
          onSave={(item) => { sumar([item], `${item.name} sumado`); setModal({ kind: 'catalogo' }) }} />
      )}
      {modal?.kind === 'libre' && (
        <ProductoLibre addLabel="Sumar a la cuenta" club={club} canSave={false} kitchenToggle={bar.kitchen_orders} onClose={() => setModal(null)}
          onAdd={(item) => { sumar([item], `${item.name} sumado`); setModal(null) }} />
      )}
      {modal?.kind === 'anular' && (
        <Modal title={`¿Quitar ${modal.item.name}?`} message={modal.item.product_id ? 'Vuelve al stock si el producto lo controla.' : 'Se quita de la cuenta.'} confirmText="Quitar" confirmDanger
          onCancel={() => setModal(null)} onConfirm={() => { setModal(null); run(() => api.clubs.bar.voidItem(club.id, tab.id, modal.item.id), 'Consumo quitado') }} />
      )}
      {modal?.kind === 'nombre' && (
        <Nombre tab={tab} onClose={() => setModal(null)} onSave={(name) => { setModal(null); run(() => api.clubs.bar.update(club.id, tab.id, { name }), 'Nombre guardado') }} />
      )}
      {modal?.kind === 'cobro' && reg && (
        <Cobro club={club} tab={tab} reg={reg} methods={bar.payment_methods} customers={bar.customers ?? []} onCustomers={(customers) => onBar({ ...bar, customers })}
          amount={modal.amount} label={modal.label} onClose={() => setModal(null)}
          onQueue={(entry) => { queue.enqueue(entry); setModal(null); showToast('Sin conexión: el cobro quedó en cola') }}
          onDone={(r) => { setModal(null); aplicar(r, r.closed ? `${tab.label} cobrada` : 'Cobro registrado'); if (r.closed) onBack() }} />
      )}
    </div>
  )
}

function Fila({ label, value }) {
  return <div className="flex justify-between text-[14px]"><span className="text-secondary">{label}</span><span className="text-white font-semibold tabular-nums">{value}</span></div>
}

function Nombre({ tab, onClose, onSave }) {
  const [name, setName] = useState(tab.name ?? '')
  return (
    <ModalShell title={`Nombre de la mesa ${tab.table_number}`} onClose={onClose} onSubmit={(e) => { e.preventDefault(); onSave(name) }}>
      <input className={INPUT} maxLength={40} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Carla" aria-label="Nombre" />
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12">Guardar</Btn>
      </div>
    </ModalShell>
  )
}

function Cobro({ club, tab, reg, methods, customers, onCustomers, amount, label, onClose, onDone, onQueue }) {
  const [method, setMethod] = useState(methods.find((m) => m.kind === 'cash')?.id ?? methods[0]?.id)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [clientId] = useState(newClientId)
  const [customer, setCustomer] = useState(null)
  const aCuenta = methods.find((m) => m.id === method)?.kind === 'account'
  const problema = aCuenta ? chargeError(customers.find((c) => c.id === customer), amount) : null
  async function submit(e) {
    e.preventDefault()
    if (problema) return setError(problema)
    setSaving(true); setError(null)
    const body = { session_id: reg.session_id, payments: [{ method_id: method, amount }], label, client_id: clientId, ...(aCuenta ? { customer_id: customer } : {}) }
    try {
      onDone(await api.clubs.bar.pay(club.id, tab.id, body))
    } catch (e2) {
      if (isNetworkError(e2, navigator.onLine)) {
        onQueue({ id: clientId, type: 'tab', label: `${tab.label}${label ? ` · ${label}` : ''}`, body: { ...body, tab_id: tab.id, queued_at: new Date().toISOString() } })
        return
      }
      setError(e2.message); setSaving(false)
    }
  }
  return (
    <ModalShell title={`Cobrar ${formatMoney(amount)}`} sub={`${tab.label}${label ? ` · ${label}` : ''} · caja ${reg.name}`} onClose={onClose} onSubmit={submit}>
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className={`${H} mb-2`}>Medio de pago</legend>
        <div className="flex flex-wrap gap-1.5">
          {methods.map((m) => <button key={m.id} type="button" aria-pressed={method === m.id} className={chip(method === m.id)} onClick={() => setMethod(m.id)}>{m.name}</button>)}
        </div>
      </fieldset>
      {aCuenta && <ClientePicker club={club} customers={customers} value={customer} amount={amount} onChange={setCustomer} onCustomers={onCustomers} />}
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!method || !!problema}>{aCuenta ? 'Cargar a la cuenta' : 'Cobrar'}</Btn>
      </div>
    </ModalShell>
  )
}
