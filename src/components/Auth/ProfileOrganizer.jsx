import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, MapPin, Trophy } from 'lucide-react'
import SectionRule from '../shared/SectionRule'
import ClubLogo from '../shared/ClubLogo'
import { DISPONIBILIDAD, fmtCierre } from '../Registration/format'
import { formatPrice } from '../../utils/signup'
import { dateBlock, shortDay } from '../Landing/landingFormat'
import { FORMAT_NAME, STATUS_META, formatList, sinceText } from './organizerFormat'
import { useTournamentPath } from '../../hooks/useTournamentPath'

const PAGE = 10

// "Campeones: Gabi Pérez y Jorge Díaz"; en una liga puede haber más de dos empatados.
function championsText(list) {
  const names = list.map((c) => c.name).filter(Boolean)
  if (names.length === 0) return ''
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`
  return `${names.length === 1 ? 'Campeón' : 'Campeones'}: ${joined}`
}

// Azulejo con punto de color en el rótulo y barra al pie: llena sólo con una
// proporción real, si no un tramo fijo de 30 px.
function Tile({ value, label, tone, meter }) {
  return (
    <div className="bg-surface-alt rounded-xl px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
      <span className="flex items-center gap-1.5 text-[11px] text-secondary">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone }} />{label}
      </span>
      <span className="font-condensed font-extrabold text-[26px] leading-none text-white tabular-nums">{value}</span>
      <span className="h-[3px] rounded-full overflow-hidden bg-border-mid" style={meter == null ? { width: 30, background: tone } : undefined}>
        {meter != null && <span className="block h-full" style={{ width: `${meter}%`, background: tone }} />}
      </span>
    </div>
  )
}

function UpcomingCard({ t }) {
  const pathFor = useTournamentPath()
  const block = dateBlock(t.date)
  const cupo = DISPONIBILIDAD[t.signup?.availability]
  const price = formatPrice(t.signup?.price, t.signup?.unit)
  const closes = fmtCierre(t.signup?.closes_at)
  return (
    <Link to={pathFor(t)}
      className="flex flex-col gap-3 rounded-2xl border border-border-strong bg-surface p-3.5 no-underline hover:border-soft transition-colors">
      <span className="flex items-center gap-3">
        <span className="w-11 h-12 shrink-0 rounded-lg bg-base border border-border-strong flex flex-col items-center justify-center">
          {block
            ? <><span className="font-condensed font-bold text-[15px] leading-none text-white">{block.day}</span>
                <span className="text-[11px] text-secondary uppercase mt-0.5">{block.month}</span></>
            : <span className="text-[11px] text-secondary text-center leading-tight">A<br />definir</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-condensed font-bold text-[14px] text-white truncate">{t.name}</span>
          <span className="block text-[12px] text-secondary mt-1 truncate">
            {[FORMAT_NAME[t.format], t.club_name ?? t.group_name].filter(Boolean).join(' · ')}
          </span>
        </span>
        {cupo && <span className={`shrink-0 text-[11px] font-bold px-2 py-1 rounded-full border ${cupo.color}`}>{cupo.label}</span>}
      </span>
      <span className="flex items-center justify-between gap-3">
        <span className="text-[12px] text-green min-w-0 truncate">
          {[closes && `Cierra ${closes}`, price].filter(Boolean).join(' · ') || 'Inscripción abierta'}
        </span>
        <span className="shrink-0 h-11 inline-flex items-center px-3.5 rounded-lg bg-brand text-base font-condensed font-bold text-[11px] tracking-wide">
          INSCRIBIRME
        </span>
      </span>
    </Link>
  )
}

export default function ProfileOrganizer({ organizer: o, isOwnProfile }) {
  const pathFor = useTournamentPath()
  const [filter, setFilter] = useState('all')
  const [shown, setShown] = useState(PAGE)
  const history = useMemo(() => o?.historial ?? [], [o])
  const counts = useMemo(() => ({
    all: history.length,
    finished: history.filter((t) => t.status === 'finished').length,
    active: history.filter((t) => t.status === 'active').length,
  }), [history])

  if (!o) return null
  const third = !isOwnProfile
  const list = filter === 'all' ? history : history.filter((t) => t.status === filter)
  const formats = formatList(o.formatos)
  const maxFormat = Math.max(1, ...formats.map((f) => f.n))
  const since = sinceText(o.since)
  const href = (t) => (isOwnProfile ? `/cat/${t.group_id}/torneo/${t.id}` : pathFor(t))

  return (
    <>
      <p className="m-0 mb-3 text-[13px] text-secondary">
        {[since && `${third ? 'Organiza' : 'Organizás'} desde ${since}`,
          `${o.categorias} ${o.categorias === 1 ? 'categoría' : 'categorías'}`,
          o.sedes?.length ? `${o.sedes.length} ${o.sedes.length === 1 ? 'sede' : 'sedes'}` : null].filter(Boolean).join(' · ')}
      </p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Tile value={o.finalizados} label="Torneos finalizados" tone="var(--color-cyan)" />
        <Tile value={o.tasa_finalizacion != null ? `${o.tasa_finalizacion}%` : '—'} label="Terminados" tone="var(--color-cyan)" meter={o.tasa_finalizacion} />
        <Tile value={o.jugadores} label="Jugadores distintos" tone="var(--color-chart-2)" />
        <Tile value={o.tasa_vuelven != null ? `${o.tasa_vuelven}%` : o.jugadores_que_vuelven} label="Vuelven a jugar" tone="var(--color-chart-2)" meter={o.tasa_vuelven} />
      </div>

      <div className="mt-2 grid grid-cols-3 border border-border-mid rounded-xl overflow-hidden text-[12px] text-content">
        <div className="px-3 py-2.5"><b className="text-white">{o.propios}</b> propios</div>
        <div className="px-3 py-2.5 border-l border-border-mid"><b className="text-white">{o.coorganizados}</b> como coorganizador</div>
        <div className="px-3 py-2.5 border-l border-border-mid"><b className="text-white">{o.partidos}</b> partidos</div>
      </div>
      <p className="m-0 mt-2 text-[11.5px] text-muted leading-relaxed">
        «Terminados» mide los torneos finalizados sobre los que ya debían terminar: un torneo sin finalizar y sin movimiento en 60 días cuenta como no terminado. Los W.O. no suman partidos.
      </p>

      {o.proximos?.length > 0 && (
        <>
          <SectionRule>INSCRIPCIÓN ABIERTA</SectionRule>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {o.proximos.map((t) => <UpcomingCard key={t.id} t={t} />)}
          </div>
        </>
      )}

      {history.length > 0 && (
        <>
          <SectionRule action={o.historial_total > history.length
            ? <span className="shrink-0 text-[11px] text-muted">últimos {history.length} de {o.historial_total}</span> : null}>
            HISTORIAL
          </SectionRule>
          <div className="flex flex-wrap gap-2 mb-3">
            {[['all', 'Todos'], ['finished', 'Finalizados'], ['active', 'En curso']].filter(([k]) => k === 'all' || counts[k] > 0).map(([k, label]) => (
              <button key={k} type="button" onClick={() => { setFilter(k); setShown(PAGE) }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-sans cursor-pointer transition-colors border ${
                  filter === k ? 'bg-white border-white text-base font-semibold' : 'bg-transparent border-border-strong text-muted hover:text-soft hover:border-soft'}`}>
                {label} <span className="opacity-55 font-semibold">{counts[k]}</span>
              </button>
            ))}
          </div>
          <div className="border border-border-mid rounded-xl overflow-hidden">
            {list.slice(0, shown).map((t) => {
              const st = STATUS_META[t.status] ?? STATUS_META.active
              return (
                <Link key={t.id} to={href(t)}
                  className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0 bg-surface no-underline hover:bg-surface-alt transition-colors">
                  <span className="min-w-0 flex-1">
                    <span className="block font-condensed font-bold text-[13px] text-white truncate">{t.name}</span>
                    <span className="block text-[12px] text-secondary mt-1 truncate">
                      {[shortDay(t.date), FORMAT_NAME[t.format], t.club_name ?? t.group_name].filter(Boolean).join(' · ')}
                    </span>
                    {t.champions?.length > 0 && (
                      <span className="flex items-center gap-1 text-[12px] text-premium mt-1 min-w-0">
                        <Trophy size={12} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">{championsText(t.champions)}</span>
                      </span>
                    )}
                    {t.role === 'coorg' && <span className="block text-[11.5px] text-muted mt-0.5">Como coorganizador</span>}
                  </span>
                  <span className={`shrink-0 text-[11px] font-bold tracking-[0.08em] ${st.color}`}>{st.label}</span>
                  <ChevronRight size={14} className="shrink-0 text-dim" aria-hidden="true" />
                </Link>
              )
            })}
          </div>
          {list.length > shown && (
            <div className="flex justify-center mt-4">
              <button type="button" onClick={() => setShown((s) => s + PAGE)}
                className="bg-transparent border border-border-mid text-muted px-4 h-11 rounded-lg text-[12px] cursor-pointer hover:border-border-strong hover:text-soft transition-colors">
                Ver más ({list.length - shown} restantes)
              </button>
            </div>
          )}
        </>
      )}

      {formats.length > 0 && (
        <>
          <SectionRule>FORMATOS</SectionRule>
          <div className="flex flex-col gap-2.5 bg-surface border border-border-mid rounded-xl p-4">
            {formats.map((f) => (
              <div key={f.id} className="flex items-center gap-3">
                <span className="w-20 text-[12.5px] text-content">{f.label}</span>
                <span className="flex-1 h-2 rounded-full bg-border overflow-hidden">
                  <span className="block h-full bg-chart-1" style={{ width: `${(f.n / maxFormat) * 100}%` }} />
                </span>
                <span className="w-7 text-right font-condensed font-bold text-[13px] text-white tabular-nums">{f.n}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {o.sedes?.length > 0 && (
        <>
          <SectionRule>SEDES</SectionRule>
          <div className="border border-border-mid rounded-xl overflow-hidden mb-6">
            {o.sedes.map((s) => (
              <Link key={s.id} to={`/club/${s.id}`}
                className="flex items-center gap-3 px-4 py-3 border-b border-border last:border-0 bg-surface no-underline hover:bg-surface-alt transition-colors">
                {s.photo_url
                  ? <ClubLogo name={s.name} src={s.photo_url} size={32} />
                  : <span className="w-8 h-8 shrink-0 rounded-lg bg-surface-alt border border-border-mid grid place-items-center"><MapPin size={14} className="text-muted" /></span>}
                <span className="flex-1 min-w-0 font-condensed font-bold text-[13.5px] text-white truncate">{s.name}</span>
                <span className="shrink-0 text-[12px] text-secondary">{s.torneos} {s.torneos === 1 ? 'torneo' : 'torneos'}</span>
                <ChevronRight size={14} className="shrink-0 text-dim" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  )
}
