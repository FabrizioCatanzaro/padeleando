import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Inbox, ShieldCheck, TriangleAlert, Clock, ChevronRight, CircleCheck, Sparkles } from 'lucide-react'
import { api } from '../../utils/api'
import { CLUB_PLAN_ENABLED } from '../../utils/plan'
import { canchaTexto, bracketPhaseLabel } from '../../utils/helpers'
import { elapsedSeconds } from '../../utils/live'
import { inboxItems, feedLine, haceCuanto, pesos, plural } from '../../utils/admin'
import { SetsLinea } from '../Live/LiveMatchCard'
import { useTournamentPath } from '../../hooks/useTournamentPath'
import { CARD, H2, BTN, Spinner, ErrorText } from './parts/ui'

const INBOX_ICON = { requests: Inbox, claims: ShieldCheck, plan_requests: Sparkles, refunds: TriangleAlert, overdue: Clock }
const INBOX_TONE = { brand: 'bg-brand/10 text-brand', danger: 'bg-danger/10 text-danger', warn: 'bg-premium/10 text-premium' }
const RANGES = [7, 30, 90]
const SERIES = [
  { key: 'users', label: 'Altas', bar: 'bg-cyan', name: 'altas' },
  { key: 'tournaments', label: 'Torneos', bar: 'bg-chart-3', name: 'torneos creados' },
  { key: 'matches', label: 'Partidos', bar: 'bg-brand', name: 'partidos jugados' },
]

function useVisibleRefresh(fn) {
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') fn() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [fn])
}

export default function Resumen() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const load = useCallback(() => api.admin.overview().then((d) => { setData(d); setError(null) }).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])
  useVisibleRefresh(load)

  if (error && !data) return <ErrorText>{error}</ErrorText>
  if (!data) return <Spinner minHeight="min-h-screen" />

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <ParaRevisar inbox={data.inbox} />
        <Ahora now={data.now} />
      </div>
      <Totales totals={data.totals} />
      <Actividad />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Planes plans={data.plans} />
        <Cobros payments={data.payments} />
        <Movimiento items={data.recent} />
      </div>
    </div>
  )
}

function ParaRevisar({ inbox }) {
  const items = inboxItems(inbox)
  return (
    <section className={CARD} aria-labelledby="adm-rev">
      <div className="flex items-center justify-between px-5 pt-5 pb-4">
        <h2 id="adm-rev" className={H2}>Para revisar</h2>
        {items.length > 0 && <span className="font-sans text-[13px] font-bold text-brand">{plural(inbox.pending, 'pendiente', 'pendientes')}</span>}
      </div>
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-5 pb-5 font-sans text-[14px] text-content">
          <CircleCheck size={20} className="text-green shrink-0" aria-hidden="true" />
          Nada pendiente. Solicitudes, reclamos y cobros están al día.
        </div>
      ) : items.map((it) => {
        const Icon = INBOX_ICON[it.key]
        return (
          <div key={it.key} className="flex items-center gap-3.5 px-5 py-3.5 border-t border-border">
            <span className={`w-10 h-10 rounded-[10px] grid place-items-center shrink-0 ${INBOX_TONE[it.tone]}`}><Icon size={18} aria-hidden="true" /></span>
            <div className="flex-1 min-w-0">
              <div className="font-sans text-[15px] font-bold text-white">{it.title}</div>
              <div className="font-sans text-[13px] text-secondary">{it.detail}</div>
            </div>
            <Link to={it.to} className={BTN}>{it.action}</Link>
          </div>
        )
      })}
    </section>
  )
}

function Ahora({ now }) {
  const pathOf = useTournamentPath()
  const matches = now.live.flatMap((t) => t.entries.map((e) => ({ ...e, t })))
  return (
    <section className={`${CARD} p-5 flex flex-col gap-4`} aria-labelledby="adm-now">
      <div className="flex items-center justify-between">
        <h2 id="adm-now" className={H2}>Ahora</h2>
        {matches.length > 0 && (
          <span className="inline-flex items-center gap-1.5 font-sans text-[13px] font-bold text-danger">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-danger" />
            {plural(matches.length, 'partido en vivo', 'partidos en vivo')}
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <Mini n={now.in_progress} label={now.in_progress === 1 ? 'torneo en curso' : 'torneos en curso'} />
        <Mini n={now.signup_open} label={now.signup_open === 1 ? 'inscripción abierta' : 'inscripciones abiertas'} />
        <Mini n={now.open_friendlies} label={now.open_friendlies === 1 ? 'amistoso abierto' : 'amistosos abiertos'} />
      </div>
      {matches.length === 0 ? (
        <p className="m-0 font-sans text-[14px] text-secondary">No hay partidos en vivo.</p>
      ) : (
        <ul className="m-0 p-0 list-none flex flex-col gap-2">
          {matches.slice(0, 4).map((m) => {
            const fase = bracketPhaseLabel(m.phase)
            const min = Math.floor((elapsedSeconds(m) ?? 0) / 60)
            const cancha = m.court != null ? canchaTexto(m.t.courts, m.court) : null
            return (
              <li key={m.id}>
                <Link to={pathOf({ id: m.t.tournament_id, group_id: m.t.group_id, owner_username: m.t.owner_username })}
                  className="flex items-center gap-3 bg-surface-alt rounded-xl px-3.5 py-3 no-underline hover:bg-border transition-colors">
                  <span className="flex-1 min-w-0">
                    <span className="block font-sans text-[14px] font-bold text-white truncate">{m.t.name}{fase ? ` · ${fase.toLowerCase()}` : ''}</span>
                    <span className="block font-sans text-[13px] text-secondary truncate">{[cancha, m.startedAt ? `${min} min` : 'sin reloj'].filter(Boolean).join(' · ')}</span>
                  </span>
                  <SetsLinea entry={m} className="text-[16px]" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function Mini({ n, label }) {
  return (
    <div className="bg-surface-alt rounded-xl p-3.5">
      <div className="font-condensed font-semibold text-[24px] text-white leading-none">{n}</div>
      <div className="font-sans text-[13px] text-secondary mt-1.5 leading-tight">{label}</div>
    </div>
  )
}

function Totales({ totals }) {
  const f = totals.by_format ?? {}
  const formatos = [f.liga && plural(f.liga, 'liga', 'ligas'), f.americano && plural(f.americano, 'americano', 'americanos'), f.copa && plural(f.copa, 'copa', 'copas')].filter(Boolean).join(' · ')
  const tiles = [
    { label: 'Usuarios', n: totals.users, to: '/admin/users', sub: <><span className="text-green font-bold">+{totals.users_30d}</span> en 30 días · {totals.unverified === 0 ? 'todos verificados' : `${totals.unverified} sin verificar`}</> },
    { label: 'Torneos', n: totals.tournaments, to: '/admin/tournaments', sub: formatos || 'Sin torneos' },
    { label: 'Partidos jugados', n: totals.matches, sub: `${totals.matches_bracket} de cuadro · ${plural(totals.matches_friendly, 'amistoso', 'amistosos')}` },
    { label: 'Clubes', n: totals.clubs, to: '/admin/clubs', sub: `${totals.clubs_owned} con dueño · ${totals.clubs - totals.clubs_owned} sin reclamar` },
  ]
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
      {tiles.map((t) => {
        const body = (
          <>
            <div className="font-sans text-[14px] font-semibold text-secondary">{t.label}</div>
            <div className="font-condensed font-semibold text-[28px] sm:text-[34px] text-white leading-none mt-3 mb-2">{t.n.toLocaleString('es-AR')}</div>
            <div className="font-sans text-[13px] text-content">{t.sub}</div>
          </>
        )
        return t.to
          ? <Link key={t.label} to={t.to} className={`${CARD} p-4 sm:p-5 no-underline hover:border-border-strong transition-colors`}>{body}</Link>
          : <div key={t.label} className={`${CARD} p-4 sm:p-5`}>{body}</div>
      })}
    </div>
  )
}

function Actividad() {
  const [days, setDays] = useState(30)
  const [serie, setSerie] = useState('matches')
  const [points, setPoints] = useState(null)
  const [loadedDays, setLoadedDays] = useState(null)
  const busy = loadedDays !== days
  useEffect(() => {
    let alive = true
    api.admin.timeseries(days).then((d) => { if (alive) setPoints(d.points) }).catch(() => {}).finally(() => { if (alive) setLoadedDays(days) })
    return () => { alive = false }
  }, [days])

  const s = SERIES.find((x) => x.key === serie)
  const vals = (points ?? []).map((p) => p[serie])
  const max = Math.max(1, ...vals)
  const total = vals.reduce((a, b) => a + b, 0)
  const pill = (on) => `min-h-9 px-3 rounded-lg border-0 font-sans text-[13px] font-bold cursor-pointer transition-colors ${on ? 'bg-brand text-(color:--color-base)' : 'bg-transparent text-secondary hover:text-white'}`

  return (
    <section className={`${CARD} p-5`} aria-labelledby="adm-act">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 id="adm-act" className={H2}>Actividad por día</h2>
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Serie" className="flex gap-1 bg-base border border-border rounded-[10px] p-1">
            {SERIES.map((x) => <button key={x.key} type="button" aria-pressed={x.key === serie} onClick={() => setSerie(x.key)} className={pill(x.key === serie)}>{x.label}</button>)}
          </div>
          <div role="group" aria-label="Período" className="flex gap-1 bg-base border border-border rounded-[10px] p-1">
            {RANGES.map((d) => <button key={d} type="button" aria-pressed={d === days} onClick={() => setDays(d)} className={pill(d === days)}>{d} días</button>)}
          </div>
        </div>
      </div>
      <div role="img" aria-label={`Barras de ${s.name} por día en los últimos ${days} días`}
        className={`flex items-end gap-[3px] h-40 border-b border-border-strong transition-opacity ${busy ? 'opacity-50' : ''}`}>
        {(points ?? Array.from({ length: days }, () => null)).map((p, i) => (
          <div key={p?.date ?? i} title={p ? `${p.date}: ${p[serie]}` : undefined}
            className={`flex-1 rounded-t-[3px] ${s.bar}`}
            style={{ height: p ? `${Math.max(2, Math.round((p[serie] / max) * 160))}px` : '2px', opacity: p && p[serie] === 0 ? 0.25 : 1 }} />
        ))}
      </div>
      <div className="flex justify-between font-sans text-[12px] text-muted mt-2">
        <span>{points?.[0]?.date?.slice(5).split('-').reverse().join('/')}</span><span>Hoy</span>
      </div>
      {points && <p className="m-0 mt-3 font-sans text-[14px] text-content">{total.toLocaleString('es-AR')} {s.name} en los últimos {days} días.</p>}
    </section>
  )
}

function Fila({ label, value, tone = 'text-white', muted = false }) {
  return (
    <div className={`flex justify-between gap-3 ${muted ? 'text-muted' : ''}`}>
      <span>{label}</span><span className={muted ? '' : `${tone} font-bold`}>{value}</span>
    </div>
  )
}

function Planes({ plans }) {
  return (
    <section className={`${CARD} p-5`} aria-labelledby="adm-pl">
      <h2 id="adm-pl" className={`${H2} mb-4`}>Planes activos</h2>
      <div className="flex flex-col gap-3 font-sans text-[14px] text-content">
        <Fila label="Jugador+" value={plans.jugador_plus ?? 0} />
        <Fila label="Organizador" value={plans.organizador ?? 0} />
        <Fila label={<>Combo <span className="text-muted">(incluye premium viejo)</span></>} value={plans.combo ?? 0} />
        {CLUB_PLAN_ENABLED ? <Fila label="Club" value={plans.club ?? 0} /> : <Fila label="Club" value="Deshabilitado" muted />}
        <div className="border-t border-border pt-3">
          <Fila label="Cortesías que vencen en 7 días" value={plans.expiring} tone={plans.expiring > 0 ? 'text-premium' : 'text-white'} />
        </div>
      </div>
    </section>
  )
}

const MES = (ym) => new Date(`${ym}-15T12:00:00`).toLocaleDateString('es-AR', { month: 'long' })

function Cobros({ payments }) {
  return (
    <section className={`${CARD} p-5`} aria-labelledby="adm-co">
      <h2 id="adm-co" className={`${H2} mb-4`}>Cobros online · {MES(payments.month)}</h2>
      <div className="flex flex-col gap-3 font-sans text-[14px] text-content">
        <Fila label="Inscripciones cobradas" value={pesos(payments.collected)} />
        <Fila label="Comisión devengada" value={pesos(payments.fees)} />
        <Fila label="Liquidaciones cobradas" value={pesos(payments.settled)} tone="text-green" />
        <Fila label="Por cobrar" value={pesos(payments.due)} />
        <div className="border-t border-border pt-3">
          <Fila label="Organizadores con deuda vencida" value={payments.overdue_owners} tone={payments.overdue_owners > 0 ? 'text-danger' : 'text-white'} />
        </div>
      </div>
    </section>
  )
}

const FEED_HREF = {
  user: (i) => (i.username ? `/u/${i.username}` : null),
  tournament: (i, pathOf) => pathOf({ id: i.id, group_id: i.group_id, owner_username: i.username }),
  club_new: () => '/admin/clubs/requests',
  club_edit: () => '/admin/clubs/requests',
  club_claim: () => '/admin/clubs/claims',
}

function Movimiento({ items }) {
  const pathOf = useTournamentPath()
  return (
    <section className={`${CARD} p-5`} aria-labelledby="adm-mov">
      <h2 id="adm-mov" className={`${H2} mb-4`}>Último movimiento</h2>
      {items.length === 0 ? <p className="m-0 font-sans text-[14px] text-secondary">Sin movimiento todavía.</p> : (
        <ul className="m-0 p-0 list-none flex flex-col gap-3.5 font-sans text-[14px] text-content">
          {items.map((i) => {
            const l = feedLine(i)
            const href = FEED_HREF[i.kind]?.(i, pathOf)
            const text = <><span className="text-white font-bold">{l.who}</span> {l.text}</>
            return (
              <li key={`${i.kind}-${i.id}`}>
                {href ? <Link to={href} className="text-content no-underline hover:text-white inline-flex items-start gap-1">{text}<ChevronRight size={14} className="mt-1 shrink-0 text-muted" aria-hidden="true" /></Link> : text}
                <div className="font-sans text-[12px] text-muted">{haceCuanto(i.at)}</div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
