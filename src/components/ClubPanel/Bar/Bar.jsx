import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChefHat, Clock, CloudOff, Plus, RotateCw, ShoppingCart, Trash2 } from 'lucide-react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { barAvisos, courtWhen, elapsed, kitchenGroups, tableGrid } from '../../../utils/tabs'
import { queueBanner, withQueuedPayments } from '../../../utils/cashQueue'
import useCashQueue from '../../../hooks/useCashQueue'
import { publishBarAvisos } from '../useBarAvisos'
import { lineDetail } from '../../../utils/sale'
import { planLocked } from '../../../utils/clubPlan'
import { useToast } from '../../../context/useToast'
import { INPUT } from '../../ProfileEdit/fields'
import Btn from '../../shared/Btn'
import ModalShell from '../Caja/ModalShell'
import { PlanLockNote } from '../PlanClub'
import Cuenta from './Cuenta'

// Panel › Bar: mesas con su cuenta, comandas para la cocina y la entrada a cada cuenta
export default function Bar({ club }) {
  const { showToast } = useToast()
  const [params, setParams] = useSearchParams()
  const [bar, setBar] = useState(null)
  const [error, setError] = useState(null)
  const [abrir, setAbrir] = useState(null)
  const [cuenta, setCuenta] = useState(null)
  const tabId = params.get('cuenta')
  const locked = planLocked(club)
  const queue = useCashQueue(club.id, (r) => {
    if (r.bar) setBar(r.bar)
    if (r.tab) setCuenta((c) => (c?.id === r.tab.id ? r.tab : c))
  })
  useEffect(() => { if (bar) publishBarAvisos(barAvisos(bar)) }, [bar])

  const load = useCallback(() => api.clubs.bar.get(club.id).then(setBar).catch((e) => setError(e.message)), [club.id])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (tabId) return undefined
    const t = setInterval(() => { if (document.visibilityState === 'visible') load() }, 30000)
    return () => clearInterval(t)
  }, [tabId, load])

  const ir = (id) => setParams((p) => { const n = new URLSearchParams(p); if (id) n.set('cuenta', id); else n.delete('cuenta'); return n })

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!bar) return <div className="min-h-[60vh]" />
  const banner = <ColaBar queue={queue} methods={bar.payment_methods} />
  if (tabId) {
    return (
      <>
        {banner}
        <Cuenta club={club} bar={bar} tabId={tabId} tab={cuenta?.id === tabId ? cuenta : null} onTab={setCuenta} queue={queue}
          locked={locked} onBar={setBar} onBack={() => { ir(null); load() }} />
      </>
    )
  }

  const tabs = bar.tabs.map((t) => withQueuedPayments(t, queue.items))
  const sinCobrar = tabs.reduce((a, t) => a + t.remaining, 0)
  const mesas = tableGrid(bar.tables, tabs)
  const canchas = tabs.filter((t) => t.kind === 'court')
  const comandas = kitchenGroups(bar.kitchen)

  async function entregar(group) {
    try { setBar(await api.clubs.bar.delivered(club.id, group.items.map((i) => i.id))); showToast(`Comandas de ${group.label} entregadas`) }
    catch (e) { showToast(e.message, 'error') }
  }

  return (
    <div className="flex flex-col gap-6">
      {banner}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Bar</h1>
          <p className="m-0 mt-1 text-[14px] text-secondary">{tabs.length === 1 ? '1 cuenta abierta' : `${tabs.length} cuentas abiertas`} · {formatMoney(sinCobrar)} sin cobrar</p>
        </div>
        <Btn className="min-h-11" disabled={locked} onClick={() => setParams({ tab: 'caja', vender: '1' })}><ShoppingCart size={16} aria-hidden="true" /> Vender sin mesa</Btn>
      </div>
      {locked && <PlanLockNote>Sin el plan Club, el bar queda para ver: no se abren mesas ni se cargan consumos.</PlanLockNote>}

      {(bar.court_tabs || canchas.length > 0) && (
        <section aria-labelledby="bar-canchas">
          <h2 id="bar-canchas" className="m-0 mb-3 text-[12px] font-bold tracking-wider uppercase text-secondary">Canchas</h2>
          {!canchas.length ? (
            <p className="m-0 text-[14px] text-secondary">La cuenta de cada turno se abre sola 15 minutos antes, con el saldo de la cancha.</p>
          ) : (
            <ul className="list-none m-0 p-0 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              {canchas.map((t) => <li key={t.id}><CourtCard tab={t} onOpen={() => ir(t.id)} /></li>)}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="bar-mesas">
        <h2 id="bar-mesas" className="m-0 mb-3 text-[12px] font-bold tracking-wider uppercase text-secondary">Mesas</h2>
        {!bar.tables && <p className="m-0 mb-3 text-[14px] text-secondary">Este club no tiene mesas fijas. Cargalas en Configuración › Caja y bar, o abrí una mesa extra.</p>}
          <ul className="list-none m-0 p-0 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-2.5">
            {mesas.map((m) => (
              <li key={m.number}>
                {m.tab ? <TabCard tab={m.tab} number={m.number} extra={m.extra} onOpen={() => ir(m.tab.id)} /> : (
                  <button type="button" disabled={locked} onClick={() => setAbrir(m.number)}
                    className="w-full h-full min-h-[128px] rounded-xl border border-dashed border-border-strong bg-transparent p-3.5 text-left flex flex-col gap-1 cursor-pointer hover:border-soft disabled:cursor-not-allowed disabled:opacity-60">
                    <span className="font-condensed font-bold text-[26px] text-secondary leading-none">{m.number}</span>
                    <span className="text-[12px] font-bold tracking-wider uppercase text-dim">Libre</span>
                    <span className="mt-auto inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand"><Plus size={15} aria-hidden="true" /> Abrir mesa</span>
                  </button>
                )}
              </li>
            ))}
            <li>
              <button type="button" disabled={locked} onClick={() => setAbrir('extra')}
                className="w-full h-full min-h-[128px] rounded-xl border border-dashed border-brand/40 bg-transparent p-3.5 text-left flex flex-col gap-1 cursor-pointer hover:border-brand disabled:cursor-not-allowed disabled:opacity-60">
                <Plus size={22} className="text-brand" aria-hidden="true" />
                <span className="text-[14px] font-bold text-white">Mesa extra</span>
                <span className="text-[13px] text-secondary">Para cuando se ocupan todas</span>
              </button>
            </li>
          </ul>
      </section>

      {bar.kitchen_orders && (
        <section aria-labelledby="bar-cocina" className="rounded-2xl border border-border-mid bg-surface overflow-hidden">
          <h2 id="bar-cocina" className="m-0 px-4 py-3.5 border-b border-border text-[15px] font-bold text-white flex items-center gap-2">
            <ChefHat size={17} className="text-brand" aria-hidden="true" /> Comandas para la cocina {comandas.length > 0 && <span className="text-secondary font-semibold">· {bar.kitchen.length}</span>}
          </h2>
          {!comandas.length ? <p className="m-0 px-4 py-4 text-[14px] text-secondary">No hay comidas pendientes.</p> : (
            <ul className="list-none m-0 p-0">
              {comandas.map((g) => (
                <li key={g.tab_id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 border-t border-border first:border-t-0">
                  <span className="min-w-0 flex-1 basis-56">
                    <span className="block text-[15px] font-bold text-white">{g.label}</span>
                    {g.items.map((i) => (
                      <span key={i.id} className="block text-[14px] text-content">
                        {i.qty} × {i.name}{lineDetail(i) && <span className="text-secondary"> · {lineDetail(i)}</span>}
                        <span className="text-dim"> · {elapsed(i.added_at)}</span>
                      </span>
                    ))}
                  </span>
                  <Btn size="sm" className="min-h-10" disabled={locked} onClick={() => entregar(g)}>Marcar entregadas</Btn>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {abrir && <AbrirMesa club={club} number={abrir} onClose={() => setAbrir(null)} onDone={(r) => { setAbrir(null); setBar(r.bar); ir(r.tab.id) }} />}
    </div>
  )
}

function TabCard({ tab, number, extra, onOpen }) {
  return (
    <button type="button" onClick={onOpen}
      className={`w-full h-full min-h-[128px] rounded-xl border bg-surface p-3.5 text-left flex flex-col gap-1 cursor-pointer hover:border-soft ${tab.asked_bill ? 'border-premium/60' : 'border-border-mid'}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="font-condensed font-bold text-[26px] text-white leading-none">{number ?? tab.label}{extra && <span className="ml-1.5 align-middle text-[11px] font-sans font-bold tracking-wider uppercase text-secondary">Extra</span>}</span>
        <span className={`text-[11px] font-bold tracking-wider uppercase ${tab.asked_bill ? 'text-premium' : 'text-green'}`}>{tab.asked_bill ? 'Pidió la cuenta' : 'Ocupada'}</span>
      </span>
      <span className="text-[14px] text-content truncate">{number ? tab.name ?? 'Sin nombre' : `${tab.items} consumos`}</span>
      <span className="text-[13px] text-secondary inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" /> {elapsed(tab.opened_at)}</span>
      <span className="mt-auto font-condensed font-bold text-[20px] text-white tabular-nums">{formatMoney(tab.remaining)}</span>
    </button>
  )
}

const TONE = { danger: 'border-danger/50 bg-danger/10', premium: 'border-premium/50 bg-premium/10', secondary: 'border-border-mid bg-surface' }

// Estado de los cobros en cola: sin red, mandándose o con error, con Reintentar y Descartar
function ColaBar({ queue, methods }) {
  const propios = queue.items.filter((i) => i.type === 'tab')
  const fallidos = propios.filter((i) => i.error)
  const banner = queueBanner({ online: queue.online, pending: propios.length - fallidos.length, errors: fallidos.length, sending: queue.sending, where: 'bar' })
  if (!banner) return null
  const name = new Map(methods.map((m) => [m.id, m.name]))
  return (
    <div role="status" className={`rounded-xl border px-4 py-3 mb-4 flex gap-3 items-start ${TONE[banner.tone]}`}>
      <CloudOff size={18} className={`shrink-0 mt-0.5 ${banner.tone === 'danger' ? 'text-danger' : banner.tone === 'premium' ? 'text-premium' : 'text-secondary'}`} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold text-white">{banner.title}</span>
        <span className="block text-[14px] text-content">{banner.text}</span>
        {fallidos.length > 0 && (
          <ul className="list-none m-0 mt-2 p-0 flex flex-col gap-2">
            {fallidos.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-2 text-[14px]">
                <span className="min-w-0 flex-1 basis-48">
                  <span className="block text-white font-semibold">{i.label ?? 'Cobro'} · {formatMoney(i.body.payments.reduce((a, p) => a + p.amount, 0))} · {i.body.payments.map((p) => name.get(p.method_id) ?? 'Cobro').join(' y ')}</span>
                  <span className="block text-[13px] text-danger">{i.error}</span>
                </span>
                <Btn size="sm" onClick={() => queue.retry(i.id)}><RotateCw size={13} aria-hidden="true" /> Reintentar</Btn>
                <Btn size="sm" variant="danger" onClick={() => queue.discard(i.id)}><Trash2 size={13} aria-hidden="true" /> Descartar</Btn>
              </li>
            ))}
          </ul>
        )}
      </span>
    </div>
  )
}

function CourtCard({ tab, onOpen }) {
  return (
    <button type="button" onClick={onOpen}
      className={`w-full h-full min-h-[112px] rounded-xl border bg-surface p-3.5 text-left flex flex-col gap-1 cursor-pointer hover:border-soft ${tab.asked_bill ? 'border-premium/60' : 'border-border-mid'}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="font-condensed font-bold text-[19px] text-white leading-tight">{tab.court_label}</span>
        <span className={`text-[11px] font-bold tracking-wider uppercase shrink-0 ${tab.asked_bill ? 'text-premium' : 'text-cyan'}`}>{tab.asked_bill ? 'Pidió la cuenta' : 'Cancha'}</span>
      </span>
      <span className="text-[14px] text-content truncate">{tab.name ?? 'Sin nombre'}{tab.items ? ` · ${tab.items} consumos` : ''}</span>
      {courtWhen(tab) && <span className="text-[13px] text-secondary inline-flex items-center gap-1"><Clock size={13} aria-hidden="true" /> {courtWhen(tab)}</span>}
      <span className="mt-auto font-condensed font-bold text-[20px] text-white tabular-nums">{formatMoney(tab.remaining)}</span>
    </button>
  )
}

function AbrirMesa({ club, number, onClose, onDone }) {
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const extra = number === 'extra'
  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try { onDone(await api.clubs.bar.open(club.id, extra ? { extra: true, name } : { table_number: number, name })) } catch (e2) { setError(e2.message); setSaving(false) }
  }
  return (
    <ModalShell title={extra ? 'Abrir una mesa extra' : `Abrir la mesa ${number}`} sub={extra ? 'Toma el próximo número libre después de las mesas del club.' : 'El nombre ayuda a encontrarla después.'} onClose={onClose} onSubmit={submit}>
      <label className="block">
        <span className="block text-[13px] text-soft mb-1.5">Nombre (opcional)</span>
        <input className={INPUT} maxLength={40} autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Carla" />
      </label>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving}>Abrir mesa</Btn>
      </div>
    </ModalShell>
  )
}
