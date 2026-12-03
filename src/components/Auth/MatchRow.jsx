import { Lock, Swords } from 'lucide-react';
import { shortDay } from '../Landing/landingFormat';
import { FORMAT_NAME } from './organizerFormat';

const ROUND_LABEL = {
  dieciseisavos: '16avos', octavos: 'Octavos', cuartos: 'Cuartos', semis: 'Semifinal', final: 'Final', tercer: 'Tercer puesto',
};

// El resultado se lee por la barra vertical y el color del marcador. Un empate
// va con la marca, que en el sistema significa "atención", no "bien" ni "mal".
const BAR   = { win: 'bg-win', draw: 'bg-brand', loss: 'bg-loss' };
// El marcador va en tinta de texto: el color del resultado lo lleva la barra.
const SCORE = { win: 'text-white', draw: 'text-white', loss: 'text-content' };
const WORD  = { win: 'Ganado', draw: 'Empatado', loss: 'Perdido' };

const firstName = (n) => n?.split(' ')[0] ?? '?';
const resultOf = (m) => (m.result === 'win' ? 'win' : m.result === 'draw' ? 'draw' : 'loss');

function setsText(m) {
  const sets = Array.isArray(m.sets) ? m.sets.filter((s) => s && s.s1 != null && s.s2 != null) : [];
  return sets.length > 1 ? sets.map((s) => `${s.s1}-${s.s2}`).join(' ') : null;
}

/**
 * Fila de un partido del perfil. `grouped`: va debajo de la cabecera de su
 * torneo, así que no repite el nombre ni la fecha.
 */
export default function MatchRow({ m, onOpen, grouped = false }) {
  const result = resultOf(m);
  const friendly = m.source === 'amistoso';
  const priv = m.private_group || m.private_friendly;
  const sets = setsText(m);
  const roundName = m.bracket_round ? ROUND_LABEL[m.bracket_round] ?? m.bracket_round : null;
  const round = roundName && m.bracket_plata ? `${roundName} de plata` : roundName;
  const Tag = priv ? 'div' : 'button';

  return (
    <Tag
      type={priv ? undefined : 'button'}
      onClick={priv ? undefined : onOpen}
      className={`w-full flex items-stretch gap-3 px-4 py-3 border-0 border-b border-border last:border-b-0 bg-surface text-left font-sans transition-colors ${
        priv ? '' : 'cursor-pointer hover:bg-surface-alt focus-visible:bg-surface-alt outline-none'
      }`}
    >
      <span className={`shrink-0 w-1 rounded-full ${BAR[result]}`} aria-hidden="true" />
      <span className="sr-only">{WORD[result]}.</span>

      <span className="min-w-0 flex-1 flex flex-col justify-center">
        <span className="flex items-center gap-2 min-w-0">
          <span className="text-[13.5px] font-semibold text-white truncate">con {firstName(m.partner_name)}</span>
          {round && <span className="shrink-0 text-[11px] font-bold tracking-[0.06em] text-brand uppercase">{round}</span>}
        </span>
        <span className="text-[12px] text-secondary mt-0.5 truncate">
          vs {firstName(m.opp1_name)} y {firstName(m.opp2_name)}
        </span>
        {!grouped && (
          <span className="text-[11.5px] mt-1 truncate flex items-center gap-1 min-w-0">
            {friendly ? (
              <span className="inline-flex items-center gap-1 text-cyan truncate">
                <Swords size={11} className="shrink-0" aria-hidden="true" />
                Amistoso{m.club_name ? ` · ${m.club_name}` : ''}
              </span>
            ) : priv ? (
              <span className="inline-flex items-center gap-1 text-muted"><Lock size={11} className="shrink-0" aria-hidden="true" />Categoría privada</span>
            ) : (
              <span className="text-muted truncate">{m.tournament_name}</span>
            )}
            {m.played_at && <span className="text-muted shrink-0"> · {shortDay(m.played_at)}</span>}
          </span>
        )}
      </span>

      <span className="shrink-0 flex flex-col items-end justify-center">
        <span className={`font-condensed font-bold text-[16px] leading-none tabular-nums ${SCORE[result]}`}>
          {m.my_score}-{m.opp_score}
        </span>
        {sets && <span className="text-[11px] text-muted mt-1 tabular-nums">{sets}</span>}
      </span>
    </Tag>
  );
}

/** Clave de agrupación: un torneo, o cada amistoso por su lado. */
const groupKey = (m) => (m.source === 'amistoso' ? `f:${m.id}` : m.tournament_id ? `t:${m.tournament_id}` : `p:${m.id}`);

// Partidos agrupados por torneo, en el orden en que llegan: una cabecera con el
// nombre, el formato, la fecha y el balance; los amistosos y los partidos de
// categorías privadas van sueltos.
export function MatchList({ matches = [], onOpen }) {
  const groups = [];
  for (const m of matches) {
    const key = groupKey(m);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.items.push(m);
    else groups.push({ key, items: [m] });
  }

  return (
    <div className="border border-border-mid rounded-xl overflow-hidden">
      {groups.map((g) => {
        const first = g.items[0];
        const isTournament = g.key.startsWith('t:');
        if (!isTournament) return g.items.map((m) => <MatchRow key={m.id} m={m} onOpen={() => onOpen(m)} />);
        const w = g.items.filter((m) => m.result === 'win').length;
        const l = g.items.filter((m) => m.result === 'loss').length;
        const fmt = FORMAT_NAME[first.tournament_format];
        return (
          <div key={g.key} className="border-b border-border last:border-b-0">
            <div className="flex items-center justify-between gap-3 px-4 py-2 bg-surface-alt border-b border-border text-[12px]">
              <span className="min-w-0 truncate font-semibold text-content">
                {first.tournament_name}{fmt ? <span className="font-normal text-secondary"> · {fmt}</span> : null}
              </span>
              <span className="shrink-0 text-secondary tabular-nums">
                {[shortDay(first.played_at), `${w}-${l}`].filter(Boolean).join(' · ')}
              </span>
            </div>
            {g.items.map((m) => <MatchRow key={m.id} m={m} grouped onOpen={() => onOpen(m)} />)}
          </div>
        );
      })}
    </div>
  );
}
