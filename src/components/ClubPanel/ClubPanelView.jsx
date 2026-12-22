import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Building2, CalendarDays, ClipboardList, ExternalLink, Package, Receipt, Settings, ShoppingCart, BarChart3 } from 'lucide-react'
import { api } from '../../utils/api'
import { useAuth } from '../../context/useAuth'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import Loader from '../Loader/Loader'
import LazyNotFound from '../NotFound/LazyNotFound'
import Modal from '../shared/Modal'
import { PanelGuardContext } from './panelGuard'
import { shopPerms } from '../../utils/clubShop'
import { planLocked } from '../../utils/clubPlan'
import { PlanBanner, StaffSinPlan } from './PlanClub'
import useBarAvisos from './useBarAvisos'
import { avisosText } from '../../utils/tabs'

const Agenda = lazy(() => import('./Agenda'))
const Configuracion = lazy(() => import('./Configuracion'))
const ClubBookingManage = lazy(() => import('../Club/ClubBookingManage'))
const Stock = lazy(() => import('./Shop/Stock'))
const Caja = lazy(() => import('./Caja/Caja'))
const Bar = lazy(() => import('./Bar/Bar'))

const SECCIONES = [
  { id: 'agenda', label: 'Agenda', icon: CalendarDays, need: 'reservas' },
  { id: 'reservas', label: 'Reservas', icon: ClipboardList, need: 'reservas' },
  { id: 'caja', label: 'Caja', icon: Receipt, need: 'caja' },
  { id: 'bar', label: 'Bar', icon: ShoppingCart, need: 'caja' },
  { id: 'stock', label: 'Stock', icon: Package, need: 'stock' },
  { id: 'config', label: 'Configuración', icon: Settings, need: 'config' },
]
const PRONTO = [
  { label: 'Reportes', icon: BarChart3 },
]

// Panel del club: agenda, reservas y configuración, fuera del marco de la app y sin publicidad
export default function ClubPanelView() {
  const { id } = useParams()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [club, setClub] = useState(null)
  const [error, setError] = useState(null)

  const navigate = useNavigate()
  const dirtyRef = useRef(false)
  const [pendiente, setPendiente] = useState(null)
  const guardCtx = useMemo(() => ({
    setDirty: (v) => { dirtyRef.current = v },
    guard: (fn) => { if (dirtyRef.current) setPendiente(() => fn); else fn() },
  }), [])
  const load = useCallback(() => api.clubs.get(id).then(setClub).catch((e) => setError(e.status === 404 ? 'notfound' : e.message)), [id])
  useEffect(() => { load() }, [load])
  useDocumentTitle(club ? `Panel · ${club.name}` : 'Panel del club')
  const avisos = useBarAvisos(id, !!club && shopPerms(club, user?.role === 'admin').caja)
  const nAvisos = (avisos?.kitchen ?? 0) + (avisos?.asked ?? 0)
  const badge = (sid, cls) => (sid === 'bar' && nAvisos > 0
    ? <span className={`min-w-5 h-5 px-1.5 rounded-full bg-brand text-base text-[11px] font-bold inline-flex items-center justify-center tabular-nums ${cls}`} aria-label={avisosText(avisos)}>{nAvisos}</span>
    : null)

  if (error === 'notfound') return <LazyNotFound subject="club" />
  if (error) return <p className="p-6 text-sm text-danger">{error}</p>
  if (!club) return <Loader minHeight="100vh" />

  const isAdmin = user?.role === 'admin'
  const staffBloqueado = planLocked(club) && !club.is_owner && !isAdmin
  const puede = { reservas: !!club.can_manage_bookings, config: isAdmin || !!club.can_manage, stock: shopPerms(club, isAdmin).stock, caja: shopPerms(club, isAdmin).caja }
  const visibles = SECCIONES.filter((s) => puede[s.need])
  if (!visibles.length) return <Navigate to={`/club/${id}`} replace />
  const tab = visibles.some((s) => s.id === params.get('tab')) ? params.get('tab') : visibles[0].id
  const go = (t) => { if (t !== tab) guardCtx.guard(() => setParams({ tab: t }, { replace: true })) }
  const verPerfil = (e) => { e.preventDefault(); guardCtx.guard(() => navigate(`/club/${id}`)) }

  return (
    <PanelGuardContext.Provider value={guardCtx}>
    <div className="min-h-screen bg-base text-content font-sans lg:flex">
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-border px-3.5 py-5 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-2 mb-6">
          <span className="w-10 h-10 rounded-xl bg-surface border border-border-strong overflow-hidden flex items-center justify-center shrink-0">
            {club.photo_url ? <img src={club.photo_url} alt="" width="40" height="40" className="w-full h-full object-contain" /> : <Building2 size={18} className="text-dim" />}
          </span>
          <span className="min-w-0">
            <span className="block text-[14px] font-bold text-white truncate">{club.name}</span>
            <span className="block text-[12px] text-secondary">Panel del club</span>
          </span>
        </div>
        <nav aria-label="Secciones del panel" className="flex flex-col gap-1">
          {visibles.map((s) => {
            const Icon = s.icon
            const on = tab === s.id
            return (
              <button key={s.id} type="button" onClick={() => go(s.id)} aria-current={on ? 'page' : undefined}
                className={`flex items-center gap-3 h-11 px-3 rounded-xl border-0 text-[14px] cursor-pointer text-left ${on ? 'bg-brand/10 text-brand font-bold' : 'bg-transparent text-content font-semibold hover:bg-surface-alt hover:text-white'}`}>
                <Icon size={18} aria-hidden="true" />{s.label}{badge(s.id, 'ml-auto')}
              </button>
            )
          })}
          <div className="h-px bg-border my-3" />
          {PRONTO.map((p) => {
            const Icon = p.icon
            return (
              <span key={p.label} className="flex items-center gap-3 h-10 px-3 text-[14px] text-dim">
                <Icon size={18} aria-hidden="true" />{p.label}
                <span className="ml-auto text-[10px] font-bold tracking-wider border border-border-strong rounded px-1.5 py-0.5">PRONTO</span>
              </span>
            )
          })}
        </nav>
        <Link to={`/club/${id}`} onClick={verPerfil} className="mt-auto flex items-center gap-2 px-3 h-10 text-[13px] text-secondary no-underline hover:text-white">
          <ExternalLink size={15} aria-hidden="true" /> Ver perfil público
        </Link>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-base/95 backdrop-blur border-b border-border">
          <div className="flex items-center justify-between gap-3 px-4 pt-3">
            <span className="min-w-0">
              <span className="block text-[12px] text-secondary">Panel del club</span>
              <span className="block text-[15px] font-bold text-white truncate">{club.name}</span>
            </span>
            <Link to={`/club/${id}`} onClick={verPerfil} aria-label="Ver perfil público" className="shrink-0 w-10 h-10 rounded-lg border border-border-strong flex items-center justify-center text-content">
              <ExternalLink size={16} />
            </Link>
          </div>
          <nav aria-label="Secciones del panel" className="flex gap-1 px-3 pt-2 overflow-x-auto [scrollbar-width:none]">
            {visibles.map((s) => (
              <button key={s.id} type="button" onClick={() => go(s.id)} aria-current={tab === s.id ? 'page' : undefined}
                className={`shrink-0 px-3 h-10 border-0 border-b-2 bg-transparent text-[14px] cursor-pointer inline-flex items-center gap-1.5 ${tab === s.id ? 'border-brand text-white font-bold' : 'border-transparent text-secondary font-semibold'}`}>
                {s.label}{badge(s.id)}
              </button>
            ))}
          </nav>
        </header>

        <main className="px-4 sm:px-6 lg:px-8 py-5 lg:py-7 max-w-[1500px]">
          {staffBloqueado ? <StaffSinPlan club={club} /> : <>
          <PlanBanner club={club} me={user} onRequested={(r) => setClub((c) => ({ ...c, club_plan: { ...c.club_plan, requested_at: r.requested_at } }))} />
          <Suspense fallback={<div className="min-h-[60vh]" />}>
            {tab === 'agenda' && <Agenda club={club} />}
            {tab === 'reservas' && (
              <>
                <h1 className="m-0 mb-4 font-condensed font-bold text-[24px] text-white">Reservas</h1>
                <ClubBookingManage club={club} />
              </>
            )}
            {tab === 'caja' && <Caja club={club} />}
            {tab === 'bar' && <Bar club={club} />}
            {tab === 'stock' && <Stock club={club} />}
            {tab === 'config' && <Configuracion club={club} me={user} onChange={(patch) => setClub((c) => ({ ...c, ...patch }))} />}
          </Suspense>
          </>}
        </main>
      </div>
      {pendiente && (
        <Modal title="Tenés cambios sin guardar" message="Si salís de esta sección, los cambios se pierden." confirmText="Salir sin guardar" confirmDanger
          onCancel={() => setPendiente(null)}
          onConfirm={() => { const fn = pendiente; dirtyRef.current = false; setPendiente(null); fn() }} />
      )}
    </div>
    </PanelGuardContext.Provider>
  )
}
