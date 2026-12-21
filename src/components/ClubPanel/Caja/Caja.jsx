import { lazy, Suspense, useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Lock, LockOpen, Package, Receipt, ShoppingCart } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { cashMethods, movementAmount, movementText, timeText, whenText } from '../../../utils/cash'
import { useToast } from '../../../context/useToast'
import { useAuth } from '../../../context/useAuth'
import { shopPerms } from '../../../utils/clubShop'
import Btn from '../../shared/Btn'
import AbrirCaja from './AbrirCaja'
import Movimiento from './Movimiento'
import Cierre from './Cierre'
import Historial from './Historial'

const Venta = lazy(() => import('./Venta/Venta'))

const chip = (on) => `shrink-0 min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer inline-flex items-center gap-2 ${on ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`
const tabCls = (on) => `px-1 h-11 border-0 border-b-2 bg-transparent text-[14px] cursor-pointer ${on ? 'border-brand text-white font-bold' : 'border-transparent text-secondary font-semibold'}`

// Panel › Caja: turno de cada caja, movimientos y arqueo
export default function Caja({ club }) {
  const { showToast } = useToast()
  const { user } = useAuth()
  const [cash, setCash] = useState(null)
  const [error, setError] = useState(null)
  const [regId, setRegId] = useState(null)
  const [vista, setVista] = useState('hoy')
  const [modal, setModal] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.cash.get(club.id).then((c) => { if (alive) setCash(c) }).catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id])

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!cash) return <div className="min-h-[60vh]" />

  const reg = cash.registers.find((r) => r.id === regId) ?? cash.registers.find((r) => r.session) ?? cash.registers[0]
  const s = reg?.session
  const metodos = s ? cashMethods(cash.payment_methods, s.expected).filter((m) => m.kind !== 'account' || s.expected[m.id]) : []
  const total = s ? Object.values(s.expected).reduce((a, n) => a + n, 0) : 0
  const nombre = new Map(cash.payment_methods.map((m) => [m.id, m.name]))
  const hecho = (c, msg) => { setCash(c); setModal(null); showToast(msg) }

  if (vista === 'vender' && s) {
    return (
      <Suspense fallback={<div className="min-h-[60vh]" />}>
        <Venta club={club} register={reg} methods={cash.payment_methods.filter((m) => m.active && m.kind !== 'account')}
          canSaveProducts={shopPerms(club, user?.role === 'admin').stock}
          onBack={() => setVista('hoy')} onSold={(r) => setCash({ registers: r.registers, payment_methods: r.payment_methods, low_stock: r.low_stock })} />
      </Suspense>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Caja</h1>
          <p className="m-0 mt-1 text-[14px] text-secondary">
            {s ? <>Abierta por {s.opened_by_name ?? 'alguien del club'} {whenText(s.opened_at)}</> : 'Cerrada'}
          </p>
        </div>
        {s && vista === 'hoy' && (
          <div className="grid grid-cols-2 gap-2 w-full sm:flex sm:w-auto">
            <Btn className="min-h-11" onClick={() => setModal('in')}><ArrowDownLeft size={16} aria-hidden="true" /> Ingreso</Btn>
            <Btn className="min-h-11" onClick={() => setModal('out')}><ArrowUpRight size={16} aria-hidden="true" /> Egreso</Btn>
            <Btn className="min-h-11" onClick={() => setModal('close')}><Lock size={16} aria-hidden="true" /> Cerrar caja</Btn>
            <Btn variant="primary" className="min-h-11" onClick={() => setVista('vender')}><ShoppingCart size={16} aria-hidden="true" /> Vender</Btn>
          </div>
        )}
      </div>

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

      <div className="flex gap-5 border-b border-border mb-5">
        <button type="button" className={tabCls(vista === 'hoy')} aria-pressed={vista === 'hoy'} onClick={() => setVista('hoy')}>Turno actual</button>
        <button type="button" className={tabCls(vista === 'historial')} aria-pressed={vista === 'historial'} onClick={() => setVista('historial')}>Cierres anteriores</button>
      </div>

      {vista === 'historial' ? <Historial club={club} register={reg} names={nombre} /> : !s ? (
        <div className="rounded-2xl border border-border-mid bg-surface p-6 sm:p-8 max-w-xl">
          <span className="w-12 h-12 rounded-xl bg-base border border-border-strong flex items-center justify-center text-brand mb-4"><LockOpen size={22} aria-hidden="true" /></span>
          <h2 className="m-0 font-condensed font-bold text-[20px] text-white">{reg.name} está cerrada</h2>
          <p className="m-0 mt-2 text-[15px] text-content leading-relaxed">Abrila para registrar ingresos, egresos y, más adelante, las ventas del bar.</p>
          {reg.suggested_float > 0 && <p className="m-0 mt-2 text-[14px] text-secondary">Quedó un fondo de {formatMoney(reg.suggested_float)} del último cierre.</p>}
          <Btn variant="primary" className="mt-5 min-h-12 w-full sm:w-auto" onClick={() => setModal('open')}>Abrir caja</Btn>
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
                <div key={m.id} className="rounded-xl border border-border-mid bg-surface px-3.5 py-3 sm:p-4 min-w-0">
                  <span className="block text-[12px] font-bold tracking-wider uppercase text-secondary truncate">{m.name}</span>
                  <span className="block mt-1 font-condensed font-bold text-[19px] sm:text-[22px] text-white tabular-nums">{formatMoney(s.expected[m.id] ?? 0)}</span>
                </div>
              ))}
            </div>

            <section aria-labelledby="mov-t" className="rounded-2xl border border-border-mid bg-surface overflow-hidden">
              <h2 id="mov-t" className="m-0 px-4 py-3.5 border-b border-border text-[15px] font-bold text-white">Movimientos <span className="text-secondary font-semibold">· {s.movements.length}</span></h2>
              <ul className="list-none m-0 p-0">
                {s.movements.map((m) => {
                  const t = movementText(m)
                  return (
                    <li key={m.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] gap-3 items-center px-4 py-3 border-t border-border first:border-t-0">
                      <span className="text-[14px] text-secondary tabular-nums">{timeText(m.created_at)}</span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold text-white truncate">{t.title}{t.sub && <span className="font-normal text-secondary"> · {t.sub}</span>}</span>
                        <span className="block text-[13px] text-secondary truncate">{nombre.get(m.method_id)}{m.created_by_name ? ` · ${m.created_by_name}` : ''}</span>
                      </span>
                      <span className={`text-[15px] font-bold tabular-nums text-right ${m.kind === 'out' ? 'text-danger' : m.kind === 'opening' ? 'text-content' : 'text-green'}`}>{movementAmount(m)}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          </div>

          <aside className="flex flex-col gap-4">
            <div className="rounded-2xl border border-border-mid bg-surface p-4">
              <h2 className="m-0 mb-1 text-[15px] font-bold text-white flex items-center gap-2"><Receipt size={16} className="text-brand" aria-hidden="true" /> Cuentas abiertas</h2>
              <p className="m-0 text-[14px] text-secondary leading-relaxed">Las mesas y la cuenta de cada cancha llegan con el bar, en la próxima etapa.</p>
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

      {modal === 'open' && <AbrirCaja club={club} register={reg} onClose={() => setModal(null)} onDone={hecho} />}
      {(modal === 'in' || modal === 'out') && <Movimiento club={club} register={reg} kind={modal} methods={cash.payment_methods} onClose={() => setModal(null)} onDone={hecho} />}
      {modal === 'close' && <Cierre club={club} register={reg} methods={cash.payment_methods} onClose={() => setModal(null)} onDone={hecho} />}
    </div>
  )
}
