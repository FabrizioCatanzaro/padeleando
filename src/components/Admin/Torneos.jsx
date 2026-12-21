import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../utils/api'
import { levelShort } from '../../utils/tournamentCard'
import { formatLabel, tournamentState, settlementLabel, fechaCorta, plural } from '../../utils/admin'
import { LevelTag } from '../shared/tournament/CardBits'
import { useTournamentPath } from '../../hooks/useTournamentPath'
import { CARD, TABLE, TH, TD, Chip, FilterChips, SearchBox, SelectBox, Pager, Spinner, ErrorText } from './parts/ui'

const STATUS = [
  { value: 'todos', label: 'Todos' },
  { value: 'vivo', label: 'En vivo', dot: true },
  { value: 'en_curso', label: 'En curso' },
  { value: 'inscripcion', label: 'Inscripción abierta' },
  { value: 'sin_arrancar', label: 'Sin arrancar' },
  { value: 'finalizados', label: 'Finalizados' },
]
const FORMATS = [
  { value: '', label: 'Todos' },
  { value: 'liga', label: 'Liga' },
  { value: 'americano', label: 'Americano' },
  { value: 'copa', label: 'Copa' },
]
const SORTS = [
  { value: 'fecha', label: 'Fecha del torneo' },
  { value: 'creado', label: 'Creado' },
  { value: 'partidos', label: 'Más partidos' },
]
const COBRO_TONE = { on: 'text-cyan font-bold', off: 'text-secondary', warn: 'text-premium font-bold', danger: 'text-danger font-bold' }

export default function Torneos() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? 'todos'
  const format = params.get('format') ?? ''
  const sort = params.get('sort') ?? 'fecha'
  const page = Number(params.get('page') ?? 1)
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  const set = useCallback((patch) => setParams((p) => {
    const next = new URLSearchParams(p)
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '' || (k === 'status' && v === 'todos')) next.delete(k); else next.set(k, String(v)) }
    if (!('page' in patch)) next.delete('page')
    return next
  }, { replace: true }), [setParams])

  useEffect(() => {
    let alive = true
    api.admin.tournaments({ q, status, format, sort, page })
      .then((d) => { if (alive) { setData(d); setError(null) } })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [q, status, format, sort, page])

  const pathOf = useTournamentPath()
  const counts = data?.counts ?? {}
  return (
    <div>
      <div className="mb-3">
        <FilterChips label="Estado" value={status} onChange={(v) => set({ status: v })}
          options={STATUS.map((s) => ({ ...s, count: counts[s.value] }))} />
      </div>
      <div className="flex flex-wrap gap-3 items-center mb-5">
        <SearchBox label="Buscar torneos" placeholder="Torneo, categoría, organizador o club" value={q} onChange={(v) => set({ q: v })} />
        <SelectBox label="Formato" value={format} onChange={(v) => set({ format: v })} options={FORMATS} />
        <SelectBox label="Orden" value={sort} onChange={(v) => set({ sort: v })} options={SORTS} />
      </div>
      <ErrorText>{error}</ErrorText>

      <div className={`${CARD} overflow-hidden`}>
        {!data ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[880px]`}>
              <thead>
                <tr>
                  <th scope="col" className={TH} style={{ width: '28%' }}>Torneo</th>
                  <th scope="col" className={TH} style={{ width: '15%' }}>Organizador</th>
                  <th scope="col" className={TH} style={{ width: '12%' }}>Formato</th>
                  <th scope="col" className={TH} style={{ width: '16%' }}>Estado</th>
                  <th scope="col" className={TH} style={{ width: '12%' }}>Partidos</th>
                  <th scope="col" className={TH} style={{ width: '10%' }}>Cobro</th>
                  <th scope="col" className={TH} style={{ width: '7%' }}>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {data.tournaments.length === 0 && (
                  <tr><td colSpan={7} className={`${TD} text-center text-secondary py-10`}>Ningún torneo coincide con el filtro.</td></tr>
                )}
                {data.tournaments.map((t) => <Fila key={t.id} t={t} href={pathOf(t)} />)}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pager page={data.page} limit={data.limit} total={data.total} onPage={(p) => set({ page: p })} />}
      </div>
    </div>
  )
}

function Fila({ t, href }) {
  const st = tournamentState(t)
  const cobro = settlementLabel(t)
  const pct = t.matches_total > 0 ? Math.round((t.matches_played / t.matches_total) * 100) : 0
  return (
    <tr className="hover:bg-surface-alt">
      <th scope="row" className={`${TD} text-left font-normal`}>
        <Link to={href} className="font-sans text-[14px] font-bold text-white no-underline hover:text-brand">{t.name}</Link>
        <div className="flex items-center gap-1.5 mt-1 font-sans text-[12px] text-secondary min-w-0">
          <LevelTag level={levelShort(t.level)} />
          <span className="truncate">{[t.group_name, t.club_name ?? 'sin club'].join(' · ')}</span>
        </div>
      </th>
      <td className={TD}>{t.owner_username ? <Link to={`/u/${t.owner_username}`} className="text-content no-underline hover:text-white">@{t.owner_username}</Link> : '—'}</td>
      <td className={TD}><Chip>{formatLabel(t)}</Chip>{t.has_plata && <div className="font-sans text-[12px] text-muted mt-1">con copa de plata</div>}</td>
      <td className={TD}><Chip tone={st.tone} dot={st.tone === 'live'}>{st.label}</Chip></td>
      <td className={TD}>
        {t.matches_total > 0 ? (
          <>
            {t.matches_played} de {t.matches_total}
            <div aria-hidden="true" className="h-1 bg-border rounded mt-1.5"><div className="h-1 bg-brand rounded" style={{ width: `${pct}%` }} /></div>
          </>
        ) : <span className="text-secondary">Sin fixture</span>}
        {t.walkovers > 0 && <div className="font-sans text-[12px] text-muted mt-1">{plural(t.walkovers, 'W.O.', 'W.O.')}</div>}
      </td>
      <td className={TD}>
        {cobro ? <span className={COBRO_TONE[cobro.tone]}>{cobro.label}</span> : <span className="text-muted">—</span>}
        {t.refunds_failed > 0 && <div className="font-sans text-[12px] text-danger mt-1">{plural(t.refunds_failed, 'reintegro fallido', 'reintegros fallidos')}</div>}
      </td>
      <td className={`${TD} whitespace-nowrap`}>{fechaCorta(t.event_date ?? t.created_at)}</td>
    </tr>
  )
}
