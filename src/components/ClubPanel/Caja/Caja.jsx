import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, CloudOff, Lock, LockOpen, Package, Receipt, RotateCw, ShoppingCart, Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { cashMethods, movementAmount, movementText, timeText, whenText } from '../../../utils/cash'
import { useToast } from '../../../context/useToast'
import { useAuth } from '../../../context/useAuth'
import { shopPerms } from '../../../utils/clubShop'
import { mergeExpected, pendingOf, queueBanner, queuedExpected, queuedRows } from '../../../utils/cashQueue'
import useCashQueue from '../../../hooks/useCashQueue'
import { planLocked } from '../../../utils/clubPlan'
import { PlanLockNote } from '../PlanClub'
import Btn from '../../shared/Btn'
import AbrirCaja from './AbrirCaja'
import Movimiento from './Movimiento'
import Cierre from './Cierre'
import Historial from './Historial'
import CuentaCorriente from './CuentaCorriente'

const Venta = lazy(() => import('./Venta/Venta'))

const chip = (on) => `shrink-0 min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer inline-flex items-center gap-2 ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`
const pick = (r) => ({ registers: r.registers, payment_methods: r.payment_methods, low_stock: r.low_stock, open_tabs: r.open_tabs ?? [], customers: r.customers ?? [] })
const TONE = { danger: 'border-danger/50 bg-danger/10', premium: 'border-premium/50 bg-premium/10', secondary: 'border-border-mid bg-surface' }
const tabCls = (on) => `shrink-0 px-1 h-11 border-0 border-b-2 bg-transparent text-[14px] cursor-pointer ${on ? 'border-brand text-white font-bold' : 'border-transparent text-secondary font-semibold'}`

// Panel › Caja: turno de cada caja, movimientos y arqueo
export default function Caja({ club }) {
  const { showToast } = useToast()
  const { user } = useAuth()
  const [cash, setCash] = useState(null)
  const [error, setError] = useState(null)
  const [regId, setRegId] = useState(null)
  const [params, setParams] = useSearchParams()
  const [vista, setVista] = useState(() => (params.get('vender') ? 'vender' : 'hoy'))
  const [modal, setModal] = useState(null)
  const queue = useCashQueue(club.id, (r) => { if (r.registers) setCash(pick(r)); else api.clubs.cash.get(club.id).then((c) => setCash(pick(c))).catch(() => {}) })

  useEffect(() => {
    let alive = true
    api.clubs.cash.get(club.id).then((c) => { if (alive) setCash(c) }).catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id])

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!cash) return <div className="min-h-[60vh]" />

  const reg = cash.registers.find((r) => r.id === regId) ?? cash.registers.find((r) => r.session) ?? cash.registers[0]
  const s = reg?.session
  const enCola = s ? pendingOf(queue.items, s.id) : []
  const cuentaIds = cash.payment_methods.filter((m) => m.kind === 'account').map((m) => m.id)
  const esperado = s ? mergeExpected(s.expected, queuedExpected(enCola, cuentaIds)) : {}
  const metodos = s ? cashMethods(cash.payment_methods, esperado).filter((m) => m.kind !== 'account' || esperado[m.id]) : []
  const total = Object.values(esperado).reduce((a, n) => a + n, 0)
  const movimientos = s ? [...queuedRows(enCola), ...[...s.movements, ...(s.account ?? []).map((a) => ({ ...a, kind: 'account' }))].sort((a, b) => (a.created_at < b.created_at ? 1 : -1))] : []
  const nombre = new Map(cash.payment_methods.map((m) => [m.id, m.name]))
  const hecho = (c, msg) => { if (c) setCash(pick(c)); setModal(null); showToast(msg) }
  const encolar = (entry, msg) => { queue.enqueue(entry); setModal(null); showToast(msg) }
  const banner = queueBanner({ online: queue.online, pending: queue.pending, errors: queue.errors, sending: queue.sending })
  const colaPendiente = enCola.filter((i) => !i.error).length
  const locked = planLocked(club)

  if (vista === 'vender' && s && !locked) {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <Venta club={club} register={reg} methods={cash.payment_methods.filter((m) => m.active)} customers={cash.customers ?? []} onCustomers={(customers) => setCash((c) => ({ ...c, customers }))}
          canSaveProducts={shopPerms(club, user?.role === 'admin').stock} online={queue.online} queued={enCola.length}
          onQueue={queue.enqueue} onOffline={queue.setOnline}
          onBack={() => { setVista('hoy'); if (params.get('vender')) setParams({ tab: 'caja' }, { replace: true }) }} onSold={(r) => setCash(pick(r))} />
      </Suspense>
    )
  }

  return (
    <div className={s && vista === 'hoy' && !locked ? 'pb-24 sm:pb-0' : ''}>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Caja</h1>
          <p className="m-0 mt-1 text-[14px] text-secondary">
            {s ? <>Abierta por {s.opened_by_name ?? 'alguien del club'} {whenText(s.opened_at)}</> : 'Cerrada'}
          </p>
        </div>
        {s && vista === 'hoy' && (
          <div className="grid grid-cols-3 gap-2 w-full sm:flex sm:w-auto">
            <Btn className="min-h-11 px-2!" disabled={locked} onClick={() => setModal('in')}><ArrowDownLeft size={16} aria-hidden="true" /> Ingreso</Btn>
            <Btn className="min-h-11 px-2!" disabled={locked} onClick={() => setModal('out')}><ArrowUpRight size={16} aria-hidden="true" /> Egreso</Btn>
            <Btn className="min-h-11 px-2!" disabled={!queue.online || colaPendiente > 0} onClick={() => setModal('close')}><Lock size={16} aria-hidden="true" /> Cerrar<span className="hidden sm:inline">&nbsp;caja</span></Btn>
            <Btn variant="primary" className="max-sm:hidden min-h-11" disabled={locked} onClick={() => setVista('vender')}><ShoppingCart size={16} aria-hidden="true" /> Vender</Btn>
          </div>
        )}
      </div>

      {locked && <PlanLockNote>Sin el plan Club, la caja queda para ver: podés revisar los cierres y cerrar la caja abierta, pero no cargar movimientos ni vender.</PlanLockNote>}
      {banner && (
        <div role="status" className={`rounded-xl border px-4 py-3 mb-4 flex gap-3 items-start ${TONE[banner.tone]}`}>
          <CloudOff size={18} className={`shrink-0 mt-0.5 ${banner.tone === 'danger' ? 'text-danger' : banner.tone === 'premium' ? 'text-premium' : 'text-secondary'}`} aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[15px] font-bold text-white">{banner.title}</span>
            <span className="block text-[14px] text-content">{banner.text}</span>
            {s && colaPendiente > 0 && <span className="block text-[13px] text-secondary mt-1">Para cerrar la caja, esperá a que se manden.</span>}
          </span>
        </div>
      )}

      {cash.registers.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-1 mb-3 [scrollbar-width:none]" role="group" aria-label="Cajas">
          {cash.registers.map((r) => (
            <button key={r.id} type="button" aria-pressed={r.id === reg.id} className={chip(r.id === reg.id)} onClick={() => setRegId(r.id)}>
              <span className={`w-2 h-2 rounded-full ${r.session ? 'bg-green' : 'bg-dim'}`} aria-hidden="true" />
              {r.name}<span className="sr-only">{r.session ? ' (abierta)' : ' (cerrada)'}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-5 border-b border-border mb-5 overflow-x-auto [scrollbar-width:none]">
        <button type="button" className={tabCls(vista === 'hoy')} aria-pressed={vista === 'hoy'} onClick={() => setVista('hoy')}>Turno actual</button>
        <button type="button" className={tabCls(vista === 'cuenta')} aria-pressed={vista === 'cuenta'} onClick={() => setVista('cuenta')}>Cuenta corriente</button>
        <button type="button" className={tabCls(vista === 'historial')} aria-pressed={vista === 'historial'} onClick={() => setVista('historial')}>Cierres anteriores</button>
      </div>

      {vista === 'cuenta' ? <CuentaCorriente club={club} locked={locked} /> : vista === 'historial' ? <Historial club={club} register={reg} names={nombre} /> : !s ? (
        <div className="rounded-2xl border border-border-mid bg-surface p-6 sm:p-8 max-w-xl">
          <span className="w-12 h-12 rounded-xl bg-base border border-border-strong flex items-center justify-center text-brand mb-4"><LockOpen size={22} aria-hidden="true" /></span>
          <h2 className="m-0 font-condensed font-bold text-[20px] text-white">{reg.name} está cerrada</h2>
          <p className="m-0 mt-2 text-[15px] text-content leading-relaxed">Abrila para registrar ingresos, egresos y, más adelante, las ventas del bar.</p>
          {reg.suggested_float > 0 && <p className="m-0 mt-2 text-[14px] text-secondary">Quedó un fondo de {formatMoney(reg.suggested_float)} del último cierre.</p>}
          <Btn variant="primary" className="mt-5 min-h-12 w-full sm:w-auto" disabled={!queue.online || locked} onClick={() => setModal('open')}>Abrir caja</Btn>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px] items-start">
          <div className="min-w-0 flex flex-col gap-5">
            <div className="grid grid-cols-2 md:grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2.5">
              <div className="col-span-2 md:col-span-1 rounded-xl border border-brand/40 bg-brand/5 p-4">
                <span className="block text-[12px] font-bold tracking-wider uppercase text-secondary">Total en caja</span>
                <span className="block mt-1 font-condensed font-bold text-[28px] text-white tabular-nums">{formatMoney(total)}</span>
              </div>
              {metodos.map((m) => (
                <div key={m.id} className={`rounded-xl border border-border-mid bg-surface px-3.5 py-3 sm:p-4 min-w-0 ${!esperado[m.id] && m.kind !== 'cash' ? 'hidden md:block' : ''}`}>
                  <span className="block text-[12px] font-bold tracking-wider uppercase text-secondary truncate">{m.name}</span>
                  <span className="block mt-1 font-condensed font-bold text-[19px] sm:text-[22px] text-white tabular-nums">{formatMoney(esperado[m.id] ?? 0)}</span>
                </div>
              ))}
            </div>

            <section aria-labelledby="mov-t" className="rounded-2xl border border-border-mid bg-surface overflow-hidden">
              <h2 id="mov-t" className="m-0 px-4 py-3.5 border-b border-border text-[15px] font-bold text-white">Movimientos <span className="text-secondary font-semibold">· {movimientos.length}</span></h2>
              <ul className="list-none m-0 p-0">
                {movimientos.map((m) => {
                  const t = movementText(m)
                  return (
                    <li key={m.id} className={`grid grid-cols-[3.25rem_minmax(0,1fr)_auto] gap-x-3 gap-y-2 items-center px-4 py-3 border-t border-border first:border-t-0 ${m.queued ? 'bg-premium/5' : ''}`}>
                      <span className="text-[14px] text-secondary tabular-nums">{timeText(m.created_at)}</span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold text-white truncate">{t.title}{t.sub && <span className="font-normal text-secondary"> · {t.sub}</span>}</span>
                        <span className="block text-[13px] text-secondary truncate">
                          {m.queued && <span className={`font-bold ${m.error ? 'text-danger' : 'text-premium'}`}>{m.error ? 'No se mandó' : 'En cola'} · </span>}
                          {m.kind === 'account' ? 'No entra a la caja' : nombre.get(m.method_id)}{m.created_by_name ? ` · ${m.created_by_name}` : ''}
                        </span>
                      </span>
                      <span className={`text-[15px] font-bold tabular-nums text-right ${m.error ? 'text-secondary line-through' : m.kind === 'out' ? 'text-danger' : m.kind === 'opening' || m.kind === 'account' || m.queued ? 'text-content' : 'text-green'}`}>{movementAmount(m)}</span>
                      {m.error && !m.id.endsWith('-1') && (
                        <span className="col-start-2 col-span-2 flex flex-wrap items-center gap-2">
                          <span className="text-[13px] text-danger mr-auto">{m.error}</span>
                          <Btn size="sm" onClick={() => queue.retry(m.queueId)}><RotateCw size={13} aria-hidden="true" /> Reintentar</Btn>
                          <Btn size="sm" variant="danger" onClick={() => queue.discard(m.queueId)}><Trash2 size={13} aria-hidden="true" /> Descartar</Btn>
                        </span>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>

          <aside className="flex flex-col gap-4">
            <div className="rounded-2xl border border-border-mid bg-surface p-4">
              <h2 className="m-0 mb-1 text-[15px] font-bold text-white flex items-center gap-2"><Receipt size={16} className="text-brand" aria-hidden="true" /> Cuentas abiertas</h2>
              {!cash.open_tabs.length ? <p className="m-0 text-[14px] text-secondary leading-relaxed">No hay mesas ni canchas con cuenta abierta.</p> : (
                <ul className="list-none m-0 mt-2 p-0 flex flex-col">
                  {cash.open_tabs.map((t) => (
                    <li key={t.id}>
                      <Link to={`?tab=bar&cuenta=${t.id}`} className="flex justify-between gap-3 py-2 border-t border-border first:border-t-0 text-[14px] no-underline hover:text-white">
                        <span className="text-content truncate">{t.label}{t.asked_bill && <span className="text-premium"> · pidió la cuenta</span>}</span>
                        <span className="text-white font-bold tabular-nums">{formatMoney(t.remaining)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {cash.low_stock.length > 0 && (
              <div className="rounded-2xl border border-border-mid bg-surface p-4">
                <h2 className="m-0 mb-2 text-[15px] font-bold text-white flex items-center gap-2"><Package size={16} className="text-premium" aria-hidden="true" /> Stock bajo</h2>
                <ul className="list-none m-0 p-0 flex flex-col gap-1.5">
                  {cash.low_stock.map((p) => (
                    <li key={p.id} className="flex justify-between gap-3 text-[14px]">
                      <span className="text-content truncate">{p.name}</span>
                      <span className={`font-bold tabular-nums ${p.stock_qty <= 0 ? 'text-danger' : 'text-premium'}`}>{p.stock_qty <= 0 ? 'Sin stock' : `${p.stock_qty} u.`}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      )}

      {s && vista === 'hoy' && !locked && (
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] bg-base/95 backdrop-blur border-t border-border">
          <Btn variant="primary" full className="min-h-13 text-[16px]" onClick={() => setVista('vender')}><ShoppingCart size={17} aria-hidden="true" /> Vender</Btn>
        </div>
      )}
      {modal === 'open' && <AbrirCaja club={club} register={reg} onClose={() => setModal(null)} onDone={hecho} />}
      {(modal === 'in' || modal === 'out') && <Movimiento club={club} register={reg} kind={modal} methods={cash.payment_methods} onClose={() => setModal(null)} onDone={hecho} onQueue={encolar} />}
      {modal === 'close' && <Cierre club={club} register={reg} methods={cash.payment_methods} onClose={() => setModal(null)} onDone={hecho} />}
    </div>
  )
}
