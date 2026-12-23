import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, NavLink, useSearchParams } from 'react-router-dom'
import { Plus, Pencil, ExternalLink, Trash2, MapPin, TriangleAlert } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { plural } from '../../utils/admin'
import PlayerAvatar from '../shared/PlayerAvatar'
import Modal from '../shared/Modal'
import { CARD, TABLE, TH, TD, BTN, BTN_PRIMARY, Chip, FilterChips, SearchBox, Pager, Spinner, ErrorText } from './parts/ui'

const ClubRequests = lazy(() => import('./ClubRequests'))
const ClubClaims   = lazy(() => import('./ClubClaims'))
const ClubUbicaciones = lazy(() => import('./ClubUbicaciones'))
const ClubPlanRequests = lazy(() => import('./ClubPlanRequests'))
const ClubEditModal = lazy(() => import('../Club/ClubEditModal'))

const FILTERS = [
  { value: 'todos', label: 'Todos' },
  { value: 'con_dueno', label: 'Con dueño' },
  { value: 'sin_dueno', label: 'Sin dueño' },
  { value: 'reservas', label: 'Reservas online' },
  { value: 'mercado_pago', label: 'Con Mercado Pago' },
  { value: 'sin_ubicacion', label: 'Sin ubicación' },
]

const SUB = 'inline-flex items-center gap-2 min-h-10 px-3.5 rounded-[10px] font-sans text-[13px] font-bold no-underline transition-colors'

export default function Clubes({ section = 'lista' }) {
  const [pending, setPending] = useState(null)
  const loadPending = useCallback(() => Promise.all([api.clubs.requests.list('pending'), api.clubs.claims.list('pending'), api.admin.clubLocations(), api.admin.clubPlanRequests()])
    .then(([r, c, l, p]) => setPending({ requests: r.length, claims: c.length, locations: l.review.length + l.unlocated.length, plan: p.length })).catch(() => {}), [])
  useEffect(() => { loadPending() }, [loadPending])

  const subs = [
    { to: '/admin/clubs', label: 'Clubes', end: true },
    { to: '/admin/clubs/requests', label: 'Solicitudes', count: pending?.requests },
    { to: '/admin/clubs/claims', label: 'Reclamos', count: pending?.claims },
    { to: '/admin/clubs/locations', label: 'Ubicaciones', count: pending?.locations },
    { to: '/admin/clubs/plan', label: 'Plan Club', count: pending?.plan },
  ]
  return (
    <div>
      <nav aria-label="Secciones de clubes" className="inline-flex flex-wrap gap-1 bg-surface border border-border rounded-xl p-1 mb-5">
        {subs.map((s) => (
          <NavLink key={s.to} to={s.to} end={s.end}
            className={({ isActive }) => `${SUB} ${isActive ? 'bg-border text-white' : 'text-content hover:text-white'}`}>
            {s.label}
            {s.count > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-brand text-(color:--color-base) text-[11px] font-bold inline-flex items-center justify-center">{s.count}</span>}
          </NavLink>
        ))}
      </nav>
      <Suspense fallback={<Spinner />}>
        {section === 'solicitudes' ? <ClubRequests onChanged={loadPending} />
          : section === 'reclamos' ? <ClubClaims onChanged={loadPending} />
            : section === 'ubicaciones' ? <ClubUbicaciones onChanged={loadPending} />
              : section === 'plan' ? <ClubPlanRequests onChanged={loadPending} />
              : <Lista />}
      </Suspense>
    </div>
  )
}

function Lista() {
  const { showToast } = useToast()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const filter = params.get('filter') ?? 'todos'
  const page = Number(params.get('page') ?? 1)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const set = useCallback((patch) => setParams((p) => {
    const next = new URLSearchParams(p)
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '' || (k === 'filter' && v === 'todos')) next.delete(k); else next.set(k, String(v)) }
    if (!('page' in patch)) next.delete('page')
    return next
  }, { replace: true }), [setParams])

  const load = useCallback(() => api.admin.clubs({ q, filter, page })
    .then((d) => { setData(d); setError(null) }).catch((e) => setError(e.message)), [q, filter, page])
  useEffect(() => { load() }, [load])

  async function confirmDelete() {
    setBusy(true)
    try {
      await api.clubs.delete(deleting.id)
      showToast('Club eliminado', 'info')
      setDeleting(null)
      await load()
    } catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  const counts = data?.counts ?? {}
  return (
    <div>
      <div className="flex flex-wrap gap-3 items-center mb-3">
        <SearchBox label="Buscar clubes" placeholder="Nombre o localidad" value={q} onChange={(v) => set({ q: v })} />
        <button type="button" className={BTN_PRIMARY} onClick={() => setCreating(true)}><Plus size={16} aria-hidden="true" />Nuevo club</button>
      </div>
      <div className="mb-5">
        <FilterChips label="Filtro" value={filter} onChange={(v) => set({ filter: v })}
          options={FILTERS.map((f) => ({ ...f, count: counts[f.value] }))} />
      </div>
      <ErrorText>{error}</ErrorText>

      <div className={`${CARD} overflow-hidden`}>
        {!data ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[860px]`}>
              <thead>
                <tr>
                  <th scope="col" className={TH} style={{ width: '31%' }}>Club</th>
                  <th scope="col" className={TH} style={{ width: '18%' }}>Dueño</th>
                  <th scope="col" className={TH} style={{ width: '10%' }}>Canchas</th>
                  <th scope="col" className={TH} style={{ width: '14%' }}>Reservas</th>
                  <th scope="col" className={TH} style={{ width: '9%' }}>Torneos</th>
                  <th scope="col" className={TH} style={{ width: '18%' }}><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody>
                {data.clubs.length === 0 && (
                  <tr><td colSpan={6} className={`${TD} text-center text-secondary py-10`}>Ningún club coincide con el filtro.</td></tr>
                )}
                {data.clubs.map((c) => (
                  <tr key={c.id} className="hover:bg-surface-alt">
                    <th scope="row" className={`${TD} text-left font-normal`}>
                      <div className="flex items-center gap-3">
                        {c.photo_url
                          ? <img src={c.photo_url} alt="" width={40} height={40} loading="lazy" className="w-10 h-10 rounded-[10px] object-cover shrink-0" />
                          : <span aria-hidden="true" className="w-10 h-10 rounded-[10px] bg-surface-alt text-content grid place-items-center font-condensed text-[12px] font-bold shrink-0">{c.name.slice(0, 2).toUpperCase()}</span>}
                        <div className="min-w-0">
                          <div className="font-sans text-[14px] font-bold text-white truncate">{c.name}</div>
                          {c.has_location
                            ? <div className="flex items-center gap-1 font-sans text-[12px] text-secondary truncate"><MapPin size={12} aria-hidden="true" className="shrink-0" />{c.locality ? `${c.locality}, ${c.province}` : (c.location_name ?? 'Con ubicación')} · {plural(c.followers, 'seguidor', 'seguidores')}</div>
                            : <div className="flex items-center gap-1 font-sans text-[12px] font-semibold text-premium"><TriangleAlert size={12} aria-hidden="true" />Sin ubicación en el mapa</div>}
                        </div>
                      </div>
                    </th>
                    <td className={TD}>
                      {c.owner_id ? (
                        <Link to={`/admin/users?u=${c.owner_id}`} className="flex items-center gap-2 text-content no-underline hover:text-white">
                          <PlayerAvatar name={c.owner_name} src={c.owner_avatar_url} size={26} />@{c.owner_username}
                        </Link>
                      ) : c.claim_pending ? <Chip tone="brand">Reclamo pendiente</Chip> : <span className="text-muted">Sin dueño</span>}
                      {c.edit_pending && <div className="font-sans text-[12px] text-brand mt-1">Edición pendiente</div>}
                    </td>
                    <td className={TD}>{c.active_courts > 0 ? `${c.active_courts} activas` : c.courts ? `${c.courts}` : <span className="text-muted">Sin cargar</span>}</td>
                    <td className={TD}>
                      {c.mercado_pago ? <Chip tone="signup">Mercado Pago</Chip>
                        : c.owner_id && c.active_courts > 0 ? <span>Manual</span> : <span className="text-muted">—</span>}
                    </td>
                    <td className={TD}>{c.tournaments}</td>
                    <td className={`${TD} text-right`}>
                      <div className="inline-flex gap-1.5">
                        <Link to={`/club/${c.id}/panel?tab=config&sec=datos`} className={BTN}><Pencil size={14} aria-hidden="true" />Editar</Link>
                        <Link to={`/club/${c.id}`} className={`${BTN} px-2.5!`} aria-label={`Ver perfil de ${c.name}`}><ExternalLink size={15} /></Link>
                        <button type="button" className={`${BTN} px-2.5! hover:text-danger`} aria-label={`Eliminar ${c.name}`} onClick={() => setDeleting(c)}><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />}
      </div>

      {creating && (
        <Suspense fallback={null}>
          <ClubEditModal club={null} onClose={() => setCreating(false)} onSaved={load} />
        </Suspense>
      )}
      {deleting && (
        <Modal title={`¿Eliminar ${deleting.name}?`} confirmText={busy ? 'Eliminando…' : 'Eliminar'} confirmDanger confirmDisabled={busy}
          onConfirm={confirmDelete} onCancel={() => setDeleting(null)}>
          <p className="m-0">Se elimina el club. Sus torneos quedan, sin el vínculo con el club.</p>
        </Modal>
      )}
    </div>
  )
}
