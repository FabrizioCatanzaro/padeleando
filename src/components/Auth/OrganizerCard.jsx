import { Link } from 'react-router-dom'
import { ChevronRight, ShieldCheck } from 'lucide-react'
import { DISPONIBILIDAD } from '../Registration/format'
import { dateBlock } from '../Landing/landingFormat'
import { formatList, roleSplit, sinceText } from './organizerFormat'
import { useTournamentPath } from '../../hooks/useTournamentPath'

// Número de la credencial. La barra sólo se dibuja cuando hay una proporción
// real detrás (misma regla que StatSlab); si no, un tramo fijo.
function Cell({ value, label, sub, meter }) {
  return (
    <div className="bg-surface px-4 py-3.5 flex flex-col gap-1 min-w-0">
      <span className="font-condensed font-extrabold text-[26px] leading-none text-white tabular-nums">{value}</span>
      <span className="text-[12px] text-secondary">{label}</span>
      {meter != null ? (
        <span className="mt-1.5 h-[3px] rounded-full bg-border-mid overflow-hidden" aria-hidden="true">
          <span className="block h-full bg-cyan" style={{ width: `${meter}%` }} />
        </span>
      ) : sub ? <span className="text-[11px] text-muted truncate">{sub}</span> : null}
    </div>
  )
}

// Credencial de organizador en Resumen: lo justo para decidir si confiar, y
// el link a la pestaña con el detalle.
export default function OrganizerCard({ organizer: o, third, onOpenTab }) {
  const pathFor = useTournamentPath()
  if (!o) return null
  const since = sinceText(o.since)
  const next = o.proximos?.[0]
  const block = next ? dateBlock(next.date) : null
  const cupo = next ? DISPONIBILIDAD[next.signup?.availability] : null
  const tags = [
    ...formatList(o.formatos).map((f) => `${f.label} ${f.n}`),
    ...(o.sedes ?? []).slice(0, 2).map((s) => s.name),
  ]

  return (
    <section aria-label="Como organizador" className="mb-6 rounded-2xl border border-cyan/30 bg-surface overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-border">
        <div className="min-w-0">
          <h2 className="m-0 font-condensed font-bold text-[12.5px] tracking-[0.06em] text-white">COMO ORGANIZADOR</h2>
          <p className="m-0 mt-1 text-[12px] text-secondary">
            {[since && `${third ? 'Organiza' : 'Organizás'} desde ${since}`,
              `${o.categorias} ${o.categorias === 1 ? 'categoría' : 'categorías'}`].filter(Boolean).join(' · ')}
          </p>
        </div>
        <ShieldCheck size={22} className="text-cyan shrink-0" aria-hidden="true" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border">
        <Cell value={o.finalizados} label={o.finalizados === 1 ? 'torneo finalizado' : 'torneos finalizados'}
          sub={roleSplit(o) ?? (o.en_curso ? `${o.en_curso} en curso` : null)} />
        <Cell value={o.tasa_finalizacion != null ? `${o.tasa_finalizacion}%` : '—'} label="terminados"
          meter={o.tasa_finalizacion} sub="Pocos torneos para medir" />
        <Cell value={o.jugadores} label="jugadores distintos"
          sub={o.partidos ? `${o.partidos} partidos dirigidos` : null} />
        <Cell value={o.tasa_vuelven != null ? `${o.tasa_vuelven}%` : o.jugadores_que_vuelven} label={o.tasa_vuelven != null ? 'vuelven a jugar' : 'volvieron a jugar'}
          meter={o.tasa_vuelven} />
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 px-4 py-3 border-t border-border">
          {tags.map((t) => (
            <span key={t} className="text-[11.5px] text-soft border border-border-strong rounded-full px-2.5 py-1">{t}</span>
          ))}
        </div>
      )}

      {next && (
        <Link to={pathFor(next)}
          className="mx-3 mb-3 flex items-center gap-3 rounded-xl bg-surface-alt border border-border-mid p-3 no-underline hover:border-border-strong transition-colors">
          <span className="w-11 h-12 shrink-0 rounded-lg bg-base border border-border-strong flex flex-col items-center justify-center">
            {block
              ? <><span className="font-condensed font-bold text-[15px] leading-none text-white">{block.day}</span>
                  <span className="text-[11px] text-secondary uppercase mt-0.5">{block.month}</span></>
              : <span className="text-[11px] text-secondary text-center leading-tight">A<br />definir</span>}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-condensed font-bold text-[13px] text-white truncate">{next.name}</span>
            <span className="block text-[12px] text-green mt-1 truncate">
              Inscripción abierta{cupo ? ` · ${cupo.label.toLowerCase()}` : ''}
            </span>
          </span>
          <span className="shrink-0 h-11 inline-flex items-center px-3.5 rounded-lg bg-brand text-base font-condensed font-bold text-[11px] tracking-wide">
            INSCRIBIRME
          </span>
        </Link>
      )}

      <button type="button" onClick={onOpenTab}
        className="w-full flex items-center justify-between px-4 py-3.5 border-0 border-t border-border bg-transparent text-[13px] text-brand cursor-pointer hover:bg-surface-alt transition-colors">
        Ver historial como organizador
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </section>
  )
}
