import { Timer, Scale, Clock3, Image as ImageIcon, ChevronRight } from 'lucide-react';
import { getTournamentWinners, bracketNodes, getPairLabel, setWinner, visibleSetsCount } from '../../utils/helpers';
import { numeroDeMatch, numeroDeCuadro } from '../../utils/matchNumbers';
import { cuandoCruce } from '../../utils/cuando';
import { MatchNumber, ScoreRow } from '../Matches/MatchCard';
import PlayerAvatar from '../shared/PlayerAvatar';

const RONDA = { semis: 'Semifinal', final: 'Final', tercer: 'Tercer puesto', cuartos: 'Cuartos' };

function minutos(seg) {
  const m = Math.round(seg / 60);
  if (m < 1) return 'menos de 1 min';
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

const etiqueta = (t, team) => {
  const pair = t.pairs?.find((p) => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0]));
  return pair ? getPairLabel(pair.id, t.pairs, t.players) : team.map((id) => t.players.find((p) => p.id === id)?.name ?? '?').join(' & ');
};
const apellidos = (label) => String(label ?? '').split(' & ').map((n) => n.trim().split(' ').slice(-1)[0]).join(' / ');

// Todos los partidos jugados con lo que hace falta para los destacados.
function jugados(t) {
  const tabla = (t.matches ?? []).filter((m) => !m.walkover).map((m) => ({
    numero: numeroDeMatch(t, m.id), dur: m.duration_seconds ?? null,
    a: etiqueta(t, m.team1), b: etiqueta(t, m.team2), s1: Number(m.score1), s2: Number(m.score2), sets3: m.sets_format === 3,
  }));
  const cuadro = [['oro', t.bracket], ['plata', t.bracket_plata]].flatMap(([cup, b]) => bracketNodes(b)
    .filter((m) => m.winner_id != null && !m.walkover)
    .map((m) => ({
      numero: numeroDeCuadro(t, m.id, cup), dur: m.duration_seconds ?? null,
      a: m.pair1_name, b: m.pair2_name, s1: Number(m.score1), s2: Number(m.score2), sets3: m.sets_format === 3,
    })));
  return [...tabla, ...cuadro];
}

function Podio({ puesto, titulo, nombres, t, ids = [], destacado = false }) {
  return (
    <div className={`p-5 rounded-2xl flex flex-col gap-3 ${destacado
      ? 'border border-premium/40 bg-[linear-gradient(160deg,color-mix(in_srgb,var(--color-premium)_16%,transparent),color-mix(in_srgb,var(--color-premium)_3%,transparent))]'
      : 'bg-surface border border-border-mid'}`}>
      <span className={`font-sans font-semibold text-[11px] tracking-[0.09em] uppercase ${destacado ? 'text-premium-hi' : 'text-secondary'}`}>{puesto} · {titulo}</span>
      {destacado && ids.length > 0 && (
        <span className="flex">
          {ids.map((id, i) => {
            const p = t.players.find((x) => x.id === id);
            return <span key={id} className={i ? '-ml-3' : ''}><PlayerAvatar name={p?.name ?? '?'} src={p?.linked_avatar_url ?? null} size={48} premium={!!p?.is_premium} /></span>;
          })}
        </span>
      )}
      <span className={`font-condensed font-bold leading-snug text-white ${destacado ? 'text-[18px]' : 'text-[15px]'}`}>
        {nombres.map((n) => <span key={n} className="block">{n}</span>)}
      </span>
    </div>
  );
}

const Destacado = ({ icon: Icon, k, v, sub }) => (
  <div className="bg-surface border border-border-mid rounded-2xl p-4 flex flex-col gap-1.5">
    <span className="inline-flex items-center gap-1.5 font-sans font-semibold text-[11px] tracking-[0.09em] uppercase text-secondary">{Icon && <Icon size={13} aria-hidden="true" />}{k}</span>
    <span className="font-condensed font-extrabold text-[24px] leading-none text-white">{v}</span>
    {sub && <span className="text-[13px] text-secondary">{sub}</span>}
  </div>
);

function CruceFinal({ t, m, cup = 'oro' }) {
  const w1 = m.winner_id === m.pair1_id;
  const cuando = cuandoCruce(m);
  const sets = m.sets ?? [];
  const nv = m.sets_format === 3 ? visibleSetsCount(3, sets) : 0;
  const celdas = (side) => (nv === 0
    ? [{ v: m[`score${side}`], win: side === 1 ? w1 : !w1 }]
    : sets.slice(0, nv).map((x) => ({ v: side === 1 ? x.s1 : x.s2, win: setWinner(x) === side })));
  return (
    <article className="flex bg-surface border border-border-mid rounded-2xl overflow-hidden">
      <MatchNumber numero={numeroDeCuadro(t, m.id, cup)} walkover={!!m.walkover} />
      <div className="flex-1 min-w-0 px-3.5 py-3 flex flex-col gap-2.5">
        <span className="text-[12px] font-semibold text-brand">{RONDA[m.phase] ?? 'Cuadro'}{cuando && <span className="font-normal text-secondary"> · {cuando}</span>}</span>
        <ScoreRow label={m.pair1_name} cells={celdas(1)} win={w1} />
        <ScoreRow label={m.pair2_name} cells={celdas(2)} win={!w1} />
      </div>
    </article>
  );
}

// El torneo terminado de un vistazo: podio, destacados y los partidos que lo definieron.
export default function ResumenTab({ tournament: t, onTab, onFotos }) {
  const ganadores = getTournamentWinners(t);
  const b = t.bracket;
  const final = b?.final?.winner_id ? { ...b.final, phase: 'final' } : null;
  const subcampeon = final ? (final.winner_id === final.pair1_id ? final.pair2_name : final.pair1_name) : null;
  const semis = (b?.semis ?? []).filter((m) => m.winner_id);
  const semifinalistas = semis.map((m) => (m.winner_id === m.pair1_id ? m.pair2_name : m.pair1_name)).filter(Boolean);
  const tercero = b?.tercer?.winner_id ? (b.tercer.winner_id === b.tercer.pair1_id ? b.tercer.pair1_name : b.tercer.pair2_name) : null;

  const lista = jugados(t);
  const conDur = lista.filter((x) => x.dur > 0);
  const largo = conDur.reduce((acc, x) => (!acc || x.dur > acc.dur ? x : acc), null);
  const ajustados = lista.filter((x) => !x.sets3 && Math.abs(x.s1 - x.s2) === 1).length;
  const total = conDur.reduce((a, x) => a + x.dur, 0);
  const partir = (label) => String(label ?? '').split(' & ');

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Podio" className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
        {ganadores.length > 0 ? ganadores.slice(0, 1).map((g) => (
          <Podio key={g.name} puesto="1°" titulo={ganadores.length > 1 ? 'Campeones (empate)' : 'Campeones'} nombres={partir(g.name)} t={t} ids={g.ids} destacado />
        )) : (
          <div className="p-5 rounded-2xl bg-surface border border-border-mid text-[14px] text-soft lg:col-span-3">El torneo terminó sin campeón definido.</div>
        )}
        {subcampeon && <Podio puesto="2°" titulo="Subcampeones" nombres={partir(subcampeon)} t={t} />}
        {tercero
          ? <Podio puesto="3°" titulo="Tercer puesto" nombres={partir(tercero)} t={t} />
          : semifinalistas.length > 0 && (
            <div className="p-5 rounded-2xl bg-surface border border-border-mid flex flex-col gap-3">
              <span className="font-sans font-semibold text-[11px] tracking-[0.09em] uppercase text-secondary">Semifinalistas</span>
              <span className="text-[14px] leading-relaxed text-content">{semifinalistas.map((n) => <span key={n} className="block">{apellidos(n)}</span>)}</span>
            </div>
          )}
        {!b && ganadores.length > 0 && (
          <button type="button" onClick={() => onTab?.('standings')}
            className="p-5 rounded-2xl bg-surface border border-border-mid flex items-center justify-between gap-3 text-left cursor-pointer hover:border-border-strong lg:col-span-2">
            <span className="flex flex-col gap-1"><span className="text-[15px] font-bold text-white">Tabla final</span><span className="text-[13px] text-secondary">Puntos, partidos y diferencia de games</span></span>
            <ChevronRight size={18} className="text-soft" />
          </button>
        )}
      </section>

      {(largo || ajustados > 0 || total > 0) && (
        <section aria-label="Destacados" className="flex flex-col gap-3">
          <h2 className="m-0 font-condensed font-bold text-[15px] text-white">Destacados</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {largo && <Destacado icon={Timer} k="Partido más largo" v={minutos(largo.dur)} sub={`${largo.numero ? `#${largo.numero} · ` : ''}${apellidos(largo.a)} vs ${apellidos(largo.b)}`} />}
            {ajustados > 0 && <Destacado icon={Scale} k="Más ajustados" v={String(ajustados)} sub={ajustados === 1 ? 'partido por un game' : 'partidos por un game'} />}
            {total > 0 && <Destacado icon={Clock3} k="Tiempo en cancha" v={minutos(total)} sub={`${lista.length} ${lista.length === 1 ? 'partido' : 'partidos'}${conDur.length < lista.length ? `, ${conDur.length} con duración` : ''}`} />}
          </div>
        </section>
      )}

      {final && (
        <section aria-label="Definición" className="flex flex-col gap-3">
          <h2 className="m-0 font-condensed font-bold text-[15px] text-white">{semis.length ? 'La final y las semis' : 'La final'}</h2>
          <div className="grid gap-3 xl:grid-cols-2">
            <CruceFinal t={t} m={final} />
            {semis.map((m) => <CruceFinal key={m.id} t={t} m={{ ...m, phase: 'semis' }} />)}
          </div>
        </section>
      )}

      <button type="button" onClick={onFotos}
        className="self-start inline-flex items-center gap-2 min-h-11 px-4 rounded-xl border border-border-strong bg-transparent text-content text-[14px] font-semibold cursor-pointer hover:text-white hover:border-soft">
        <ImageIcon size={16} /> Ver las fotos del torneo
      </button>
    </div>
  );
}
