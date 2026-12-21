import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../../utils/api'
import { isPaidPlan, planName } from '../../utils/plan'
import { userActivity, haceCuanto } from '../../utils/admin'
import PlayerAvatar from '../shared/PlayerAvatar'
import UserSheet from './UserSheet'
import { CARD, TABLE, TH, TD, Chip, FilterChips, SearchBox, SelectBox, Pager, Spinner, ErrorText } from './parts/ui'

const FILTERS = [
  { value: 'todos', label: 'Todos' },
  { value: 'plan', label: 'Con plan' },
  { value: 'organizan', label: 'Organizan' },
  { value: 'clubes', label: 'Dueños de club' },
  { value: 'sin_verificar', label: 'Sin verificar' },
  { value: 'admins', label: 'Admins' },
]
const SORTS = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'actividad', label: 'Última actividad' },
  { value: 'torneos', label: 'Más torneos' },
]

export function PlanChip({ plan, billing }) {
  if (!isPaidPlan(plan)) return <span className="font-sans text-[13px] text-muted">Gratis</span>
  const name = planName(plan === 'premium' ? 'combo' : plan)
  return <Chip tone="plan">{name}{billing === 'trial' ? ' · cortesía' : ''}</Chip>
}

export default function Usuarios() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const filter = params.get('filter') ?? 'todos'
  const sort = params.get('sort') ?? 'recientes'
  const page = Number(params.get('page') ?? 1)
  const selected = params.get('u')
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const set = useCallback((patch) => setParams((p) => {
    const next = new URLSearchParams(p)
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '' || (v === 'todos' && k === 'filter')) next.delete(k); else next.set(k, String(v)) }
    if (!('page' in patch) && !('u' in patch)) next.delete('page')
    return next
  }, { replace: true }), [setParams])

  const load = useCallback(() => api.admin.users({ q, filter, sort, page })
    .then((d) => { setData(d); setError(null) }).catch((e) => setError(e.message)), [q, filter, sort, page])
  useEffect(() => { load() }, [load])

  const counts = data?.counts ?? {}
  return (
    <div>
      <div className="flex flex-wrap gap-3 items-center mb-3">
        <SearchBox label="Buscar usuarios" placeholder="Nombre, @usuario o email" value={q} onChange={(v) => set({ q: v })} />
        <SelectBox label="Orden" value={sort} onChange={(v) => set({ sort: v })} options={SORTS} />
      </div>
      <div className="mb-5">
        <FilterChips label="Filtro" value={filter} onChange={(v) => set({ filter: v })}
          options={FILTERS.map((f) => ({ ...f, count: counts[f.value] }))} />
      </div>
      <ErrorText>{error}</ErrorText>

      <div className="flex gap-5 items-start">
        <div className={`${CARD} flex-1 min-w-0 overflow-hidden`}>
          {!data ? <Spinner /> : (
            <div className="overflow-x-auto">
              <table className={TABLE}>
                <thead>
                  <tr>
                    <th scope="col" className={TH}>Usuario</th>
                    <th scope="col" className={TH}>Plan</th>
                    <th scope="col" className={`${TH} hidden md:table-cell`}>En la app</th>
                    <th scope="col" className={`${TH} hidden sm:table-cell`}>Actividad</th>
                  </tr>
                </thead>
                <tbody>
                  {data.users.length === 0 && (
                    <tr><td colSpan={4} className={`${TD} text-center text-secondary py-10`}>Nadie coincide con la búsqueda.</td></tr>
                  )}
                  {data.users.map((u) => {
                    const act = userActivity(u)
                    const on = u.id === selected
                    return (
                      <tr key={u.id} className={on ? 'bg-brand/5' : 'hover:bg-surface-alt'}>
                        <th scope="row" className={`${TD} text-left font-normal ${on ? 'shadow-[inset_3px_0_0_var(--color-brand)]' : ''}`}>
                          <button type="button" onClick={() => set({ u: on ? null : u.id })} aria-pressed={on}
                            className="flex items-center gap-3 min-w-0 bg-transparent border-0 p-0 text-left cursor-pointer w-full">
                            <PlayerAvatar name={u.name} src={u.avatar_url} size={34} />
                            <span className="min-w-0">
                              <span className="flex items-center gap-1.5 font-sans text-[14px] font-bold text-white">
                                <span className="truncate">{u.name}</span>
                                {u.role === 'admin' && <Chip tone="brand" className="py-0!">Admin</Chip>}
                              </span>
                              <span className="block font-sans text-[12px] text-secondary truncate">
                                @{u.username}<span className="hidden lg:inline"> · {u.email}</span>
                                {!u.email_verified_at && <span className="text-danger"> · sin verificar</span>}
                              </span>
                            </span>
                          </button>
                        </th>
                        <td className={TD}><PlanChip plan={u.plan} billing={u.billing_period} /></td>
                        <td className={`${TD} hidden md:table-cell whitespace-nowrap`}>
                          {act.main}{act.sub && <div className="text-[12px] text-muted">{act.sub}</div>}
                        </td>
                        <td className={`${TD} hidden sm:table-cell whitespace-nowrap`}>{haceCuanto(u.last_seen_at)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          {data && <Pager page={data.page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />}
        </div>

        {selected && <UserSheet key={selected} id={selected} onClose={() => set({ u: null })} onChanged={load} />}
      </div>
    </div>
  )
}
