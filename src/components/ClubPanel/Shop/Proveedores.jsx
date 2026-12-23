import { useState } from 'react'
import { ChevronDown, Pencil, Plus } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { fmtDate } from '../../../utils/bookings'
import { ledgerText } from '../../../utils/purchases'
import { useToast } from '../../../context/useToast'
import { INPUT } from '../../ProfileEdit/fields'
import { SwitchRow } from '../../shared/Switch'
import Btn from '../../shared/Btn'
import ModalShell from '../Caja/ModalShell'
import { chip } from '../Caja/Venta/styles'

// Stock › Proveedores: lo que se le debe a cada uno, sus compras y pagos, y registrar un pago
export default function Proveedores({ club, stock, locked, onStock, onCompra }) {
  const [abierto, setAbierto] = useState(null)
  const [ledger, setLedger] = useState({})
  const [modal, setModal] = useState(null)
  const [verArchivados, setVerArchivados] = useState(false)
  const activos = stock.suppliers.filter((s) => s.active)
  const archivados = stock.suppliers.filter((s) => !s.active)

  function abrir(s) {
    const next = abierto === s.id ? null : s.id
    setAbierto(next)
    if (next) api.clubs.stock.ledger(club.id, s.id).then((l) => setLedger((x) => ({ ...x, [s.id]: l }))).catch(() => setLedger((x) => ({ ...x, [s.id]: [] })))
  }
  function hecho(r, sid) {
    onStock(r); setModal(null)
    if (sid) api.clubs.stock.ledger(club.id, sid).then((l) => setLedger((x) => ({ ...x, [sid]: l }))).catch(() => {})
  }

  return (
    <div className="flex flex-col gap-3 max-w-[760px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-[15px] text-content">{stock.owed > 0 ? <>Les debés <b className="text-white">{formatMoney(stock.owed)}</b> en total.</> : 'No le debés nada a ningún proveedor.'}</p>
        <Btn className="min-h-11" disabled={locked} onClick={() => setModal({ kind: 'proveedor', supplier: null })}><Plus size={15} aria-hidden="true" /> Proveedor</Btn>
      </div>
      {!activos.length && <p className="m-0 py-6 text-[15px] text-secondary">Todavía no cargaste proveedores. Los creás acá o al cargar una compra.</p>}
      <ul className="list-none m-0 p-0 flex flex-col gap-2">
        {activos.map((s) => {
          const on = abierto === s.id
          const rows = ledger[s.id]
          return (
            <li key={s.id} className={`rounded-xl border ${on ? 'border-brand/60' : 'border-border-mid'} bg-surface overflow-hidden`}>
              <button type="button" aria-expanded={on} onClick={() => abrir(s)} className="w-full flex items-center gap-3 p-3.5 bg-transparent border-0 text-left cursor-pointer">
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] font-bold text-white truncate">{s.name}</span>
                  <span className="block text-[13px] text-secondary truncate">{[s.contact, s.last_purchase && `última compra ${fmtDate(s.last_purchase)}`].filter(Boolean).join(' · ') || 'Sin compras'}</span>
                </span>
                {s.balance > 0
                  ? <span className="text-right"><span className="block text-[11px] font-bold tracking-wider text-premium">LE DEBÉS</span><span className="block text-[17px] font-bold text-white tabular-nums">{formatMoney(s.balance)}</span></span>
                  : <span className="text-[14px] font-bold text-green">Al día</span>}
                <ChevronDown size={16} className={`text-secondary transition-transform motion-reduce:transition-none ${on ? 'rotate-180' : ''}`} aria-hidden="true" />
              </button>
              {on && (
                <div className="px-3.5 pb-3.5 border-t border-border">
                  {!rows ? <div className="h-16" /> : !rows.length ? <p className="m-0 py-3 text-[14px] text-secondary">Sin compras ni pagos todavía.</p> : (
                    <ul className="list-none m-0 p-0">
                      {rows.map((r) => {
                        const t = ledgerText(r)
                        return (
                          <li key={`${r.kind}-${r.id}`} className="flex justify-between gap-3 py-2.5 border-b border-border text-[14px]">
                            <span className="min-w-0"><span className="text-white">{t.title}</span> <span className="text-secondary">· {fmtDate(r.date)}{t.sub ? ` · ${t.sub}` : ''}{r.by_name ? ` · ${r.by_name.split(' ')[0]}` : ''}</span></span>
                            <span className={`font-bold tabular-nums shrink-0 ${t.sign < 0 ? 'text-green' : t.sign > 0 ? 'text-white' : 'text-secondary'}`}>{t.sign < 0 ? '−' : ''}{formatMoney(r.amount)}</span>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  <div className="flex flex-wrap gap-2 pt-3">
                    <Btn variant="primary" className="flex-1 min-h-11" disabled={locked || s.balance <= 0} onClick={() => setModal({ kind: 'pago', supplier: s })}>Registrar un pago</Btn>
                    <Btn className="flex-1 min-h-11" disabled={locked} onClick={() => onCompra(s.id)}>Nueva compra</Btn>
                    <Btn className="min-h-11" disabled={locked} aria-label={`Editar ${s.name}`} onClick={() => setModal({ kind: 'proveedor', supplier: s })}><Pencil size={15} aria-hidden="true" /></Btn>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {archivados.length > 0 && (
        <div className="flex flex-col gap-2">
          <button type="button" aria-expanded={verArchivados} className={`${chip(verArchivados)} self-start`} onClick={() => setVerArchivados((v) => !v)}>Archivados · {archivados.length}</button>
          {verArchivados && (
            <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
              {archivados.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-border-mid px-3.5 py-2.5 opacity-80">
                  <span className="text-[14px] text-content truncate">{s.name}{s.balance > 0 ? ` · le debés ${formatMoney(s.balance)}` : ''}</span>
                  <Btn size="sm" className="min-h-10" disabled={locked} onClick={() => setModal({ kind: 'proveedor', supplier: s })}>Editar</Btn>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {modal?.kind === 'proveedor' && <ProveedorModal club={club} supplier={modal.supplier} onClose={() => setModal(null)} onDone={(r) => hecho(r)} />}
      {modal?.kind === 'pago' && <PagoModal club={club} stock={stock} supplier={modal.supplier} onClose={() => setModal(null)} onDone={(r) => hecho(r, modal.supplier.id)} />}
    </div>
  )
}

function ProveedorModal({ club, supplier, onClose, onDone }) {
  const { showToast } = useToast()
  const [name, setName] = useState(supplier?.name ?? '')
  const [contact, setContact] = useState(supplier?.contact ?? '')
  const [note, setNote] = useState(supplier?.note ?? '')
  const [active, setActive] = useState(supplier?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    const body = { name, contact, note, active }
    try {
      const r = supplier ? await api.clubs.stock.updateSupplier(club.id, supplier.id, body) : await api.clubs.stock.createSupplier(club.id, body)
      showToast(supplier ? 'Proveedor guardado' : 'Proveedor creado'); onDone(r)
    } catch (e2) { setError(e2.message); setSaving(false) }
  }
  return (
    <ModalShell title={supplier ? 'Editar proveedor' : 'Nuevo proveedor'} onClose={onClose} onSubmit={submit}>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Nombre</span>
        <input className={INPUT} autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Distribuidora Sur" /></label>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Contacto (opcional)</span>
        <input className={INPUT} maxLength={80} value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Teléfono, mail o nombre de quien atiende" /></label>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Nota (opcional)</span>
        <input className={INPUT} maxLength={160} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: entrega los martes" /></label>
      {supplier && (
        <SwitchRow checked={active} onChange={setActive} title={active ? 'Activo' : 'Archivado'}
          hint={active ? 'Aparece al cargar compras.' : 'No aparece al cargar compras. Su historial queda.'} />
      )}
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!name.trim()}>Guardar</Btn>
      </div>
    </ModalShell>
  )
}

function PagoModal({ club, stock, supplier, onClose, onDone }) {
  const { showToast } = useToast()
  const abiertas = stock.registers.filter((r) => r.session_id)
  const [amount, setAmount] = useState(String(supplier.balance))
  const [desde, setDesde] = useState(abiertas.length ? ((abiertas.find((r) => r.is_main) ?? abiertas[0]).session_id) : 'fuera')
  const [methodId, setMethodId] = useState(stock.payment_methods.find((m) => m.kind === 'cash')?.id ?? stock.payment_methods[0]?.id)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const monto = Number(amount) || 0
  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      const r = await api.clubs.stock.paySupplier(club.id, supplier.id, { amount: monto, session_id: desde === 'fuera' ? null : desde, method_id: methodId, note })
      showToast('Pago registrado'); onDone(r)
    } catch (e2) { setError(e2.message); setSaving(false) }
  }
  return (
    <ModalShell title={`Pago a ${supplier.name}`} sub={`Le debés ${formatMoney(supplier.balance)}`} onClose={onClose} onSubmit={submit}>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Cuánto le pagás</span>
        <input className={`${INPUT} text-[17px] font-bold tabular-nums`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 9))} /></label>
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className="text-[14px] font-semibold text-white mb-2">De dónde sale</legend>
        <div className="flex flex-wrap gap-1.5">
          {abiertas.map((r) => <button key={r.id} type="button" aria-pressed={desde === r.session_id} className={chip(desde === r.session_id)} onClick={() => setDesde(r.session_id)}>Caja {r.name}</button>)}
          <button type="button" aria-pressed={desde === 'fuera'} className={chip(desde === 'fuera')} onClick={() => setDesde('fuera')}>Por fuera de la caja</button>
        </div>
      </fieldset>
      {desde !== 'fuera' && (
        <label className="block"><span className="block text-[13px] text-soft mb-1.5">Medio de pago</span>
          <select className={INPUT} value={methodId} onChange={(e) => setMethodId(e.target.value)}>
            {stock.payment_methods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select></label>
      )}
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Nota (opcional)</span>
        <input className={INPUT} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: transferencia del banco" /></label>
      <p className="m-0 text-[14px] text-content">{desde === 'fuera' ? 'Baja la deuda sin mover ninguna caja.' : 'Sale como egreso de la caja elegida.'} Queda debiendo {formatMoney(Math.max(0, supplier.balance - monto))}.</p>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={monto <= 0 || monto > supplier.balance}>Registrar pago · {formatMoney(monto)}</Btn>
      </div>
    </ModalShell>
  )
}
