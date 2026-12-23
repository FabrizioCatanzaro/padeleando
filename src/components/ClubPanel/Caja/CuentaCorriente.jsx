import { useCallback, useEffect, useState } from 'react'
import { MessageCircle, Pencil, Plus, Users } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { customerMoveText, whatsappLink, whatsappSummary } from '../../../utils/customers'
import { whenText } from '../../../utils/cash'
import { useToast } from '../../../context/useToast'
import { INPUT } from '../../ProfileEdit/fields'
import { MoneyInput } from '../../Friendly/parts'
import { SwitchRow } from '../../shared/Switch'
import Btn from '../../shared/Btn'
import ModalShell from './ModalShell'
import { chip } from './Venta/styles'

const dia = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', timeZone: 'America/Argentina/Buenos_Aires' })

// Caja › Cuenta corriente: lo que deben los clientes, su historial y los pagos
export default function CuentaCorriente({ club, locked }) {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [sel, setSel] = useState(null)
  const [moves, setMoves] = useState(null)
  const [modal, setModal] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.customers.list(club.id).then((d) => { if (alive) setData(d) }).catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id])
  const cargarMoves = useCallback((cid) => {
    setMoves(null)
    api.clubs.customers.moves(club.id, cid).then(setMoves).catch(() => setMoves([]))
  }, [club.id])

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!data) return <div className="min-h-[40vh]" />

  const activos = data.customers.filter((c) => c.active)
  const conDeuda = activos.filter((c) => c.balance > 0)
  const actual = data.customers.find((c) => c.id === sel) ?? null
  const elegir = (c) => { setSel(c.id); cargarMoves(c.id) }
  function hecho(r, msg) {
    setData(r); setModal(null); showToast(msg)
    if (r.customer_id) elegir({ id: r.customer_id })
    else if (sel) cargarMoves(sel)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-[15px] text-content">
          {data.owed > 0 ? <>Te deben <b className="text-white text-[17px]">{formatMoney(data.owed)}</b> entre {conDeuda.length === 1 ? '1 cliente' : `${conDeuda.length} clientes`}.</> : 'Ningún cliente debe nada.'}
          {data.account_enabled && ' Se carga eligiendo «Cuenta corriente» al cobrar.'}
        </p>
        <Btn className="min-h-11" disabled={locked} onClick={() => setModal({ kind: 'cliente', customer: null })}><Plus size={15} aria-hidden="true" /> Cliente</Btn>
      </div>
      {!data.account_enabled && (
        <p className="m-0 rounded-xl border border-premium/50 bg-premium/10 px-4 py-3 text-[14px] text-content">
          Para cargar ventas y cuentas a un cliente, activá el medio de pago <b className="text-white">Cuenta corriente</b> en Configuración › Caja y bar.
        </p>
      )}

      {!activos.length ? (
        <div className="rounded-xl border border-dashed border-border-strong p-8 text-center flex flex-col items-center gap-3 max-w-[760px]">
          <Users size={28} className="text-dim" aria-hidden="true" />
          <p className="m-0 text-[15px] text-content">Todavía no hay clientes con cuenta corriente.</p>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px] items-start">
          <ul className="list-none m-0 p-0 flex flex-col rounded-xl border border-border-mid overflow-hidden min-w-0">
            {activos.map((c) => (
              <li key={c.id}>
                <button type="button" aria-pressed={sel === c.id} onClick={() => elegir(c)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 border-0 border-t border-border text-left cursor-pointer ${sel === c.id ? 'bg-brand/5 shadow-[inset_2px_0_0_var(--color-brand)]' : 'bg-surface hover:bg-surface-alt'}`}>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-semibold text-white truncate">{c.name}</span>
                    <span className="block text-[13px] text-secondary truncate">{[c.note, c.last_move && `último movimiento ${whenText(c.last_move)}`].filter(Boolean).join(' · ') || 'Sin movimientos'}</span>
                  </span>
                  <span className="text-right shrink-0">
                    <span className={`block text-[16px] font-bold tabular-nums ${c.balance > 0 ? 'text-white' : 'text-green'}`}>{c.balance > 0 ? formatMoney(c.balance) : 'Al día'}</span>
                    <span className="block text-[12px] text-secondary">{c.credit_limit ? `Límite ${formatMoney(c.credit_limit)}` : 'Sin límite'}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {actual ? (
            <aside aria-labelledby="cc-t" className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 id="cc-t" className="m-0 text-[17px] font-bold text-white truncate">{actual.name}</h2>
                  <p className="m-0 mt-0.5 text-[13px] text-secondary">{[actual.phone, actual.note].filter(Boolean).join(' · ') || 'Sin contacto'}</p>
                </div>
                <button type="button" aria-label={`Editar ${actual.name}`} disabled={locked} onClick={() => setModal({ kind: 'cliente', customer: actual })}
                  className="w-9 h-9 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white disabled:opacity-40"><Pencil size={14} /></button>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[14px] text-secondary">Debe</span>
                <span className="font-condensed font-bold text-[26px] text-white tabular-nums">{formatMoney(actual.balance)}</span>
              </div>
              {!moves ? <div className="h-20" /> : !moves.length ? <p className="m-0 text-[14px] text-secondary">Sin movimientos todavía.</p> : (
                <ul className="list-none m-0 p-0 max-h-80 overflow-y-auto">
                  {moves.map((m) => {
                    const t = customerMoveText(m)
                    return (
                      <li key={m.id} className="flex justify-between gap-3 py-2.5 border-b border-border text-[14px]">
                        <span className="min-w-0"><span className="text-white">{t.title}</span> <span className="text-secondary">· {whenText(m.created_at)}{m.by_name ? ` · ${m.by_name.split(' ')[0]}` : ''}</span></span>
                        <span className={`font-bold tabular-nums shrink-0 ${t.sign < 0 ? 'text-green' : 'text-white'}`}>{t.sign < 0 ? '−' : ''}{formatMoney(m.amount)}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
              <Btn variant="primary" className="min-h-12" disabled={locked || actual.balance <= 0} onClick={() => setModal({ kind: 'pago', customer: actual })}>Registrar un pago</Btn>
              {(() => {
                const link = moves && whatsappLink(actual.phone, whatsappSummary(actual, moves, club.name, dia))
                return link
                  ? <a href={link} target="_blank" rel="noopener noreferrer" className="min-h-11 rounded-lg border border-border-strong text-white text-[14px] font-semibold no-underline flex items-center justify-center gap-2 hover:border-soft"><MessageCircle size={15} aria-hidden="true" /> Mandar el resumen por WhatsApp</a>
                  : <p className="m-0 text-[13px] text-secondary text-center">{actual.phone ? '' : 'Cargá su WhatsApp para mandarle el resumen.'}</p>
              })()}
            </aside>
          ) : (
            <p className="m-0 text-[14px] text-secondary xl:pt-3">Elegí un cliente para ver su cuenta.</p>
          )}
        </div>
      )}

      {modal?.kind === 'cliente' && <ClienteModal club={club} customer={modal.customer} onClose={() => setModal(null)} onDone={(r) => hecho(r, modal.customer ? 'Cliente guardado' : 'Cliente creado')} />}
      {modal?.kind === 'pago' && <PagoModal club={club} data={data} customer={modal.customer} onClose={() => setModal(null)} onDone={(r) => hecho(r, 'Pago registrado')} />}
    </div>
  )
}

function ClienteModal({ club, customer, onClose, onDone }) {
  const [name, setName] = useState(customer?.name ?? '')
  const [phone, setPhone] = useState(customer?.phone ?? '')
  const [note, setNote] = useState(customer?.note ?? '')
  const [limit, setLimit] = useState(customer?.credit_limit ? String(customer.credit_limit) : '')
  const [active, setActive] = useState(customer?.active ?? true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    const body = { name, phone, note, credit_limit: limit === '' ? null : Number(limit), active }
    try { onDone(customer ? await api.clubs.customers.update(club.id, customer.id, body) : await api.clubs.customers.create(club.id, body)) } catch (e2) { setError(e2.message); setSaving(false) }
  }
  return (
    <ModalShell title={customer ? 'Editar cliente' : 'Nuevo cliente'} sub="Para cargarle ventas y cuentas y que pague después." onClose={onClose} onSubmit={submit}>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Nombre</span>
        <input className={INPUT} autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Diego Martínez" /></label>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">WhatsApp (opcional)</span>
        <input className={INPUT} inputMode="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Ej: 11 2503 1107" /></label>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Nota (opcional)</span>
        <input className={INPUT} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: turno fijo de los martes" /></label>
      <div>
        <MoneyInput id="cc-limite" label="Límite (vacío: sin límite)" value={limit} onChange={setLimit} />
      </div>
      {customer && (
        <SwitchRow checked={active} onChange={setActive} title={active ? 'Cuenta activa' : 'Cuenta cerrada'}
          hint={active ? 'Se le pueden cargar ventas y cuentas.' : 'No se le carga nada más. Su historial y su saldo quedan.'} />
      )}
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={!name.trim()}>Guardar</Btn>
      </div>
    </ModalShell>
  )
}

function PagoModal({ club, data, customer, onClose, onDone }) {
  const abiertas = data.registers.filter((r) => r.session_id)
  const [amount, setAmount] = useState(String(customer.balance))
  const [desde, setDesde] = useState(abiertas.length ? (abiertas.find((r) => r.is_main) ?? abiertas[0]).session_id : 'fuera')
  const [methodId, setMethodId] = useState(data.payment_methods.find((m) => m.kind === 'cash')?.id ?? data.payment_methods[0]?.id)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const monto = Number(amount) || 0
  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try { onDone(await api.clubs.customers.pay(club.id, customer.id, { amount: monto, session_id: desde === 'fuera' ? null : desde, method_id: methodId, note })) } catch (e2) { setError(e2.message); setSaving(false) }
  }
  return (
    <ModalShell title={`Pago de ${customer.name}`} sub={`Debe ${formatMoney(customer.balance)}`} onClose={onClose} onSubmit={submit}>
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Cuánto paga</span>
        <input className={`${INPUT} text-[17px] font-bold tabular-nums`} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 9))} /></label>
      <fieldset className="border-0 p-0 m-0 min-w-0">
        <legend className="text-[14px] font-semibold text-white mb-2">A dónde entra</legend>
        <div className="flex flex-wrap gap-1.5">
          {abiertas.map((r) => <button key={r.id} type="button" aria-pressed={desde === r.session_id} className={chip(desde === r.session_id)} onClick={() => setDesde(r.session_id)}>Caja {r.name}</button>)}
          <button type="button" aria-pressed={desde === 'fuera'} className={chip(desde === 'fuera')} onClick={() => setDesde('fuera')}>Por fuera de la caja</button>
        </div>
      </fieldset>
      {desde !== 'fuera' && (
        <fieldset className="border-0 p-0 m-0 min-w-0">
          <legend className="text-[14px] font-semibold text-white mb-2">Medio de pago</legend>
          <div className="flex flex-wrap gap-1.5">
            {data.payment_methods.map((m) => <button key={m.id} type="button" aria-pressed={methodId === m.id} className={chip(methodId === m.id)} onClick={() => setMethodId(m.id)}>{m.name}</button>)}
          </div>
        </fieldset>
      )}
      <label className="block"><span className="block text-[13px] text-soft mb-1.5">Nota (opcional)</span>
        <input className={INPUT} maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ej: pagó por transferencia al banco" /></label>
      <p className="m-0 text-[14px] text-content">{desde === 'fuera' ? 'Baja la deuda sin mover ninguna caja.' : 'Entra como ingreso a la caja elegida.'} Queda debiendo {formatMoney(Math.max(0, customer.balance - monto))}.</p>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving} disabled={monto <= 0 || monto > customer.balance}>Registrar pago · {formatMoney(monto)}</Btn>
      </div>
    </ModalShell>
  )
}
