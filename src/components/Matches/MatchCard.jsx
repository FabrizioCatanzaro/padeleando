import { Clock, Pencil, Trash2 } from "lucide-react";
import { getPairLabel, canchaTexto, setWinner, visibleSetsCount } from "../../utils/helpers";
import { numeroDeMatch } from "../../utils/matchNumbers";
import { cuandoPartido } from "../../utils/cuando";

// "Ana & Beto" va en dos líneas, un jugador por línea, para que nunca se corte con "…".
export function TeamName({ label }) {
  if (typeof label !== 'string') return label;
  const idx = label.indexOf(' & ');
  if (idx === -1) return <span>{label}</span>;
  return (
    <span className="flex flex-col">
      <span>{label.slice(0, idx)}</span>
      <span>{label.slice(idx + 3)}</span>
    </span>
  );
}

// El ganador va en blanco, en negrita y con barra amarilla; el perdedor en gris. `color` queda por compatibilidad.
// eslint-disable-next-line no-unused-vars
export function ScoreRow({ label, cells, win, color, prefix = null, compacto = false }) {
  const tam    = compacto ? 'text-[13px]' : 'text-[15px]';
  const tamNum = compacto ? 'text-[15px]' : 'text-[20px] sm:text-[22px]';
  const ancho  = compacto ? 'w-6' : 'w-8 sm:w-9';
  return (
    <div className={`flex items-center ${compacto ? 'gap-2' : 'gap-3'}`}>
      <span className={`w-[3px] self-stretch rounded-sm shrink-0 ${win ? 'bg-brand' : 'bg-transparent'}`} />
      {prefix}
      <div className={`flex-1 min-w-0 font-sans ${tam} leading-snug ${win ? 'text-white font-bold' : 'text-secondary font-medium'}`}>
        <TeamName label={label} />
      </div>
      <div className={`flex shrink-0 font-condensed font-bold ${tamNum} tabular-nums`}>
        {cells.map((cell, i) => (
          <span
            key={i}
            className={`${ancho} text-center ${i > 0 ? 'border-l border-border-mid' : ''} ${cell.win ? 'text-white' : 'text-secondary'}`}
          >
            {cell.v}
          </span>
        ))}
      </div>
    </div>
  );
}

// Columna izquierda de la tarjeta: el número del partido en el orden en que se jugó.
export function MatchNumber({ numero, walkover = false, tono = 'jugado', className = '' }) {
  const vivo = tono === 'vivo';
  return (
    <div
      className={`w-[54px] sm:w-[60px] shrink-0 flex flex-col items-center justify-center gap-0.5 border-r ${
        vivo ? 'bg-danger/8 border-danger/20' : 'bg-surface-alt/60 border-border'} ${className}`}
      aria-label={walkover ? 'Ganado por W.O.' : numero != null ? `Partido número ${numero}` : undefined}
    >
      {walkover ? (
        <span className="font-condensed font-bold text-[13px] text-secondary">W.O.</span>
      ) : numero != null ? (
        <>
          <span className={`font-condensed font-semibold text-[11px] ${vivo ? 'text-danger' : 'text-muted'}`}>#</span>
          <span className={`font-condensed font-extrabold text-[20px] sm:text-[22px] leading-none tabular-nums ${vivo ? 'text-danger' : 'text-content'}`}>{numero}</span>
        </>
      ) : (
        <span className="font-condensed font-bold text-[13px] text-muted">—</span>
      )}
    </div>
  );
}

const iconBtn = "inline-flex items-center justify-center w-[30px] h-[30px] rounded-lg border border-border-strong bg-transparent cursor-pointer transition-colors";

export default function MatchCard({ match, tournament, isOwner, onEdit, onDelete, numero, fase = null }) {
  const { team1, team2, score1, score2, sets = [], sets_format } = match;
  const { players, pairs, mode } = tournament;
  const num = numero !== undefined ? numero : numeroDeMatch(tournament, match.id);

  // A 1 set se muestra el score del set, no los sets ganados.
  const displayS1 = sets_format === 1 ? (sets[0]?.s1 ?? score1) : score1;
  const displayS2 = sets_format === 1 ? (sets[0]?.s2 ?? score2) : score2;
  const win1 = parseInt(score1) > parseInt(score2);

  const nVisible = sets_format === 3 ? visibleSetsCount(3, sets) : 0;
  const cols = nVisible > 0
    ? sets.slice(0, nVisible).map((s) => {
        const w = setWinner(s);
        return { v1: s.s1, v2: s.s2, w1: w === 1, w2: w === 2 };
      })
    : [{ v1: displayS1, v2: displayS2, w1: win1, w2: !win1 }];

  const cancha = canchaTexto(tournament, match.court);
  const cuando = cuandoPartido(match);
  const dur = match.duration_seconds != null
    ? `${String(Math.floor(match.duration_seconds / 60)).padStart(2, '0')}:${String(match.duration_seconds % 60).padStart(2, '0')} min`
    : null;

  function getLabel(team) {
    if (mode === "pairs") {
      const pair = pairs?.find(
        (p) => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0])
      );
      if (pair) return getPairLabel(pair.id, pairs, players);
    }
    return team.map((id) => players.find((p) => p.id === id)?.name ?? "?").join(" & ");
  }

  const meta = [
    fase && <span key="f" className="font-semibold text-brand">{fase}</span>,
    cancha != null && <span key="c" className="font-semibold text-soft">{cancha}</span>,
    cuando && <span key="d">{cuando}</span>,
    dur && <span key="t" className="inline-flex items-center gap-1"><Clock size={12} className="shrink-0" />{dur}</span>,
  ].filter(Boolean);

  return (
    <article className="flex bg-surface border border-border-mid rounded-2xl overflow-hidden">
      <MatchNumber numero={num} walkover={!!match.walkover} />
      <div className="flex-1 min-w-0 px-3.5 py-3 flex flex-col gap-2.5">
        {(meta.length > 0 || isOwner) && (
          <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[12px] text-secondary min-h-[22px]">
            {meta.map((el, i) => (
              <span key={el.key} className="inline-flex items-center gap-2">{el}{i < meta.length - 1 && <span aria-hidden="true">·</span>}</span>
            ))}
            <span className="flex-1" />
            {isOwner && (
              <span className="inline-flex gap-1 shrink-0">
                <button type="button" onClick={onEdit} title="Editar el partido" aria-label="Editar el partido"
                  className={`${iconBtn} text-muted hover:text-white hover:border-soft`}>
                  <Pencil size={13} />
                </button>
                {onDelete && (
                  <button type="button" onClick={onDelete} title="Eliminar el partido" aria-label="Eliminar el partido"
                    className={`${iconBtn} text-danger hover:border-danger/60`}>
                    <Trash2 size={13} />
                  </button>
                )}
              </span>
            )}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <ScoreRow label={getLabel(team1)} cells={cols.map((c) => ({ v: c.v1, win: c.w1 }))} win={win1} color="brand" />
          <ScoreRow label={getLabel(team2)} cells={cols.map((c) => ({ v: c.v2, win: c.w2 }))} win={!win1} color="cyan" />
        </div>
      </div>
    </article>
  );
}
