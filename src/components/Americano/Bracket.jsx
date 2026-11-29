import { useState, useEffect, useRef, useCallback } from "react";
import { Trophy, Pencil, Trash2, Info, CalendarClock } from "lucide-react";
import { PairAvatar } from "../shared/PlayerAvatar";
import { courtLabel, AMERICANO_MIN_PAIRS, MAX_PREVIA_MATCHES, previaPendingPairs, isPreviaComplete, setWinner, visibleSetsCount, scoreFromSets, bracketNodes, courtName, courtIdDe, tournamentCourts, fmtHora } from "../../utils/helpers";
import MatchForm from "../Matches/MatchForm";
import Modal from "../shared/Modal";
import ShareStoryButton from "../Snapshot/ShareStoryButton";
import SnapshotModal from "../Snapshot/SnapshotModal";
import BracketStory from "../Snapshot/BracketStory";
import { ScoreRow, MatchNumber } from "../Matches/MatchCard";
import { numeroDeCuadro } from "../../utils/matchNumbers";
import AvisoDirectas from "./AvisoDirectas";
import useDragScroll from "../../hooks/useDragScroll";

const PHASE_TITLE = { dieciseisavos: "16AVOS DE FINAL", octavos: "OCTAVOS", cuartos: "CUARTOS DE FINAL", semis: "SEMIFINALES", final: "FINAL", tercer: "TERCER PUESTO" };
const SLOT_LABEL  = { dieciseisavos: "16avos", octavos: "Octavos", cuartos: "Cuartos", semis: "Semi", final: "la Final", tercer: "el tercer puesto" };

// Asigna una pareja a un slot del draft. Si esa pareja ya jugaba en otro cruce,
// intercambia ambas en vez de duplicarla, así no hay que vaciar un slot primero.
function assignDraftPair(draft, phaseKey, matchId, slot, pair) {
  const next = JSON.parse(JSON.stringify(draft));
  const target = phaseKey === 'final' ? next.final : next[phaseKey]?.find(m => m.id === matchId);
  if (!target) return draft;

  const displacedId   = target[`${slot}_id`]   ?? null;
  const displacedName = target[`${slot}_name`] ?? null;

  const origin = pair ? findDraftSlot(next, pair.pair_id) : null;
  if (origin && !(origin.match === target && origin.slot === slot)) {
    origin.match[`${origin.slot}_id`]   = displacedId;
    origin.match[`${origin.slot}_name`] = displacedName;
  }

  target[`${slot}_id`]   = pair?.pair_id   ?? null;
  target[`${slot}_name`] = pair?.pair_name ?? null;
  return next;
}

// Dónde está asignada una pareja dentro del draft: { match, slot } o null.
function findDraftSlot(draft, pairId) {
  const rounds = [...(draft.dieciseisavos ?? []), ...(draft.octavos ?? []), ...(draft.cuartos ?? []), ...(draft.semis ?? [])];
  if (draft.final) rounds.push(draft.final);
  for (const m of rounds) {
    if (m.pair1_id != null && String(m.pair1_id) === String(pairId)) return { match: m, slot: 'pair1' };
    if (m.pair2_id != null && String(m.pair2_id) === String(pairId)) return { match: m, slot: 'pair2' };
  }
  return null;
}

// ── Chip de seed con color según posición ──────────────────────────────────────
const SEED_TONE = {
  1: "bg-amber-400 text-base",      // oro
  2: "bg-slate-300 text-base",       // plata
  3: "bg-[#cd7f32] text-white",      // bronce
};
// "SEMIFINALES" → "Semifinales": etiquetas sin mayúsculas sostenidas (auditoría UI).
const sentence = (t) => (typeof t === 'string' && t ? t.charAt(0).toUpperCase() + t.slice(1).toLowerCase() : t);

function SeedChip({ seed }) {
  if (seed == null) return null;
  const tone = SEED_TONE[seed] ?? "bg-border-mid text-muted";
  return (
    <span className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[11px] font-bold shrink-0 ${tone}`}>
      {seed}
    </span>
  );
}

// igual que en la tabla de posiciones para que ninguno quede recortado.
function PairName({ name, className = "" }) {
  const idx = typeof name === "string" ? name.indexOf(" & ") : -1;
  if (idx === -1) {
    return <span className={`line-clamp-2 leading-tight min-w-0 ${className}`}>{name}</span>;
  }
  return (
    <span className={`flex flex-col leading-tight min-w-0 ${className}`}>
      <span className="break-words">{name.slice(0, idx)}</span>
      <span className="break-words">{name.slice(idx + 3)}</span>
    </span>
  );
}

const EMPTY_TIMER = { startedAt: null, stoppedAt: null };
const getLiveKey  = (id) => `bracket_live_${id}`;

/**
 * Reconstruye los partidos en curso del cuadro a partir de lo que ya sabe el
 * servidor (`live_match`), para cuando este navegador no los tiene guardados.
 *
 * Sólo se toman las entradas de una fase del cuadro y que apunten a un cruce que
 * todavía no se jugó: si el resultado ya está cargado, `live_match` quedó viejo
 * y no hay nada que reabrir.
 */
function recuperarVivosDelServidor(tournament, bracket, cup) {
  const entradas = (Array.isArray(tournament?.live_match) ? tournament.live_match : [])
    .filter((e) => (e.cup ?? 'oro') === cup);
  if (!bracket || entradas.length === 0) return [];

  const cruces = bracketNodes(bracket).map((m) => ({ m, phase: m.phase }));

  const usados = new Set();
  const out = [];
  for (const e of entradas) {
    const encontrado = cruces.find(({ m, phase }) =>
      !usados.has(m.id)
      && m.winner_id == null
      && phase === e.phase
      && m.pair1_name === e.team1Label
      && m.pair2_name === e.team2Label);
    if (!encontrado) continue;
    usados.add(encontrado.m.id);
    out.push({
      matchId: encontrado.m.id,
      timer: { startedAt: e.startedAt ?? null, stoppedAt: null },
      score: {
        score1: 0, score2: 0, duration_seconds: null,
        court: e.court ?? null, sets_format: null, sets: [],
      },
    });
  }
  return out;
}

// Inverso de la propagación del ganador: qué partido se alimenta del ganador de matchId.
function findChildMatch(bracket, matchId) {
  return bracketNodes(bracket).find((m) => [m.slot1_source, m.slot2_source, m.source1, m.source2].includes(matchId)) ?? null;
}

// Cuántos partidos posteriores ya jugados se deshacen en cascada al borrar este resultado.
function countDependentResults(bracket, matchId) {
  let count = 0;
  let child = findChildMatch(bracket, matchId);
  while (child && child.winner_id !== null) {
    count++;
    child = findChildMatch(bracket, child.id);
  }
  return count;
}

// ── Tarjeta de partido del bracket (sólo display + toggle EN VIVO) ─────────────

function BracketMatchCard({
  match, phase, isOwner, standings, tournament,
  editMode, draftMatch, allPairs, onPairChange, pairLocations,
  anuncio, onToggleLive, onProgramar, cup,
}) {
  // Un cruce anunciado puede estar todavía por jugarse (próximo, con su cancha)
  // o ya jugándose. En el cuadro no se arma fixture de cruces sin parejas
  // confirmadas, pero uno confirmado sí se anuncia con cancha antes de arrancar.
  const enVivo   = anuncio?.estado === 'vivo';
  const proximo  = anuncio?.estado === 'proximo';
  const anunciado = enVivo || proximo;
  const isTBD1   = !match.pair1_name;
  const isTBD2   = !match.pair2_name;
  const isPlayed = match.winner_id !== null;

  const seed1 = standings?.find(s => s.pair_id === match.pair1_id)?.seed ?? null;
  const seed2 = standings?.find(s => s.pair_id === match.pair2_id)?.seed ?? null;

  if (editMode) {
    const dm = draftMatch ?? match;
    // Ninguna opción se deshabilita: elegir una pareja que ya juega en otro cruce
    // la intercambia con la de este slot. El sufijo dice dónde está hoy.
    const optionLabel = (p, currentId) => {
      const where = p.pair_id === currentId ? null : pairLocations?.get(p.pair_id);
      return `#${p.seed} ${p.pair_name}${where ? ` — hoy en ${where}` : ''}`;
    };
    const renderOptions = (currentId) => allPairs.map(p => (
      <option key={p.pair_id} value={p.pair_id}>{optionLabel(p, currentId)}</option>
    ));
    return (
      <div className="bg-surface border border-brand/40 rounded-lg p-3">
        <select
          value={dm.pair1_id ?? ''}
          onChange={e => onPairChange(phase, match.id, 'pair1', e.target.value)}
          className="w-full bg-base border border-border-mid text-content px-2 py-1.5 font-sans text-[12px] rounded-sm outline-none mb-1"
        >
          <option value="">— Seleccionar pareja —</option>
          {renderOptions(dm.pair1_id)}
        </select>
        <div className="border-t border-border my-1" />
        <select
          value={dm.pair2_id ?? ''}
          onChange={e => onPairChange(phase, match.id, 'pair2', e.target.value)}
          className="w-full bg-base border border-border-mid text-content px-2 py-1.5 font-sans text-[12px] rounded-sm outline-none mt-1"
        >
          <option value="">— Seleccionar pareja —</option>
          {renderOptions(dm.pair2_id)}
        </select>
      </div>
    );
  }

  // La cancha del anuncio manda sobre la del cruce: mientras el partido está
  // programado o jugándose, el resultado —y con él `match.court`— todavía no se
  // guardó, y sin esto un próximo con cancha asignada se veía sin cancha.
  const cancha = courtLabel(tournament, anuncio?.court ?? match.court);
  const numero = isPlayed ? numeroDeCuadro(tournament, match.id, cup) : null;
  // Las celdas del marcador, con la misma forma que en liga: una por set jugado,
  // o una sola con el resultado cuando no se cargó por sets.
  const sets     = match.sets ?? [];
  const nVisible = match.sets_format === 3 ? visibleSetsCount(3, sets) : 0;
  const celdas = (side) => {
    if (!isPlayed) return [];
    if (nVisible === 0) {
      return [{ v: match[`score${side}`], win: match.winner_id === match[`pair${side}_id`] }];
    }
    return sets.slice(0, nVisible).map((x) => {
      const w = setWinner(x);
      return { v: side === 1 ? x.s1 : x.s2, win: w === side };
    });
  };

  return (
    <div className={`bg-surface border rounded-xl px-3 py-2.5 ${
      enVivo   ? 'border-green/60 ring-1 ring-green/30' :
      proximo  ? 'border-cyan/50' :
      isPlayed ? 'border-brand/50' :
                 'border-border-mid'
    }`}>
      {match.programado && !isPlayed && <ProgramadoLinea tournament={tournament} programado={match.programado} />}
      {(cancha != null || anunciado || numero != null) && (
        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
          {numero != null && (
            <span className="font-condensed font-bold text-[12px] text-content tabular-nums" aria-label={`Partido número ${numero}`}>#{numero}</span>
          )}
          {enVivo && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full text-green border border-green/40">
              En vivo
            </span>
          )}
          {proximo && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full text-cyan border border-cyan/40">
              Próximo
            </span>
          )}
          {cancha != null && (
            <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-full text-brand border border-brand/40">
              Cancha {cancha}
            </span>
          )}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <ScoreRow
          compacto
          color="brand"
          win={isPlayed && match.winner_id === match.pair1_id}
          prefix={<SeedChip seed={seed1} />}
          label={isTBD1 ? <span className="text-muted italic">A confirmar</span> : <PairName name={match.pair1_name} />}
          cells={celdas(1)}
        />
        <ScoreRow
          compacto
          color="cyan"
          win={isPlayed && match.winner_id === match.pair2_id}
          prefix={<SeedChip seed={seed2} />}
          label={isTBD2 ? <span className="text-muted italic">A confirmar</span> : <PairName name={match.pair2_name} />}
          cells={celdas(2)}
        />
      </div>

      {/* Anunciar el cruce: sólo si las dos parejas ya están confirmadas. */}
      {isOwner && !isPlayed && !isTBD1 && !isTBD2 && (
        <div className="mt-2.5">
          <button
            onClick={onToggleLive}
            className={`w-full border py-1 font-condensed font-bold text-[11px] tracking-wide cursor-pointer rounded-sm transition-colors ${
              enVivo  ? 'bg-green/10 text-green border-green/40' :
              proximo ? 'bg-cyan/10 text-cyan border-cyan/40'
                      : 'bg-transparent text-muted border-dashed border-border-strong hover:text-white hover:border-border-mid'
            }`}
          >
            {enVivo ? 'DEJAR DE MARCAR EN VIVO'
              : proximo ? 'SACAR DE PRÓXIMOS'
              : onProgramar ? 'ANUNCIAR' : 'PROGRAMAR'}
          </button>
        </div>
      )}
      {isOwner && !isPlayed && onProgramar && (
        <button type="button" onClick={onProgramar}
          className="mt-1.5 w-full inline-flex items-center justify-center gap-1.5 bg-transparent border-0 py-1 text-[12px] text-secondary hover:text-white cursor-pointer">
          <CalendarClock size={13} aria-hidden="true" /> {match.programado ? 'Cambiar día y cancha' : 'Día, hora y cancha'}
        </button>
      )}
    </div>
  );
}

const diaCorto = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'numeric' });

// Día, hora y cancha de un cruce de la copa.
function ProgramadoLinea({ tournament, programado: p }) {
  const nombre = p.court != null ? courtName(tournament, p.court) : null;
  const partes = [p.date && diaCorto(p.date), p.time && `${fmtHora(p.time)} h`, nombre && (/^\d+$/.test(nombre) ? `Cancha ${nombre}` : nombre)].filter(Boolean);
  if (partes.length === 0) return null;
  return (
    <div className="flex items-center gap-1.5 mb-2 text-[12px] text-content">
      <CalendarClock size={13} className="text-soft shrink-0" aria-hidden="true" />
      <span className="truncate">{partes.join(' · ')}</span>
    </div>
  );
}

function ProgramarModal({ tournament, match, onGuardar, onCerrar }) {
  const p = match.programado ?? {};
  const [date, setDate] = useState(p.date ?? '');
  const [time, setTime] = useState(p.time ?? '');
  const [court, setCourt] = useState(p.court ?? null);
  const [guardando, setGuardando] = useState(false);
  const canchas = tournamentCourts(tournament) ?? 0;
  const chip = (on) => `min-h-[36px] min-w-[44px] px-2.5 rounded-lg border font-condensed font-bold text-[12px] cursor-pointer transition-colors ${on ? 'bg-white border-white text-base' : 'border-border-strong text-muted hover:text-white'}`;
  const input = "w-full bg-base border border-border-mid text-white px-3 py-2.5 text-[14px] rounded-sm outline-none";
  async function guardar() {
    setGuardando(true);
    const ok = await onGuardar({ date: date || null, time: time || null, court, court_id: courtIdDe(tournament, court) });
    setGuardando(false);
    if (ok) onCerrar();
  }
  return (
    <Modal title="Día y cancha" confirmText={guardando ? 'Guardando...' : 'Guardar'} confirmDisabled={guardando} onConfirm={guardar} onCancel={onCerrar}>
      <p className="m-0 mb-3 text-[13px] text-content">{match.pair1_name ?? 'A confirmar'} vs {match.pair2_name ?? 'A confirmar'}</p>
      <div className="flex gap-3 mb-3">
        <label className="flex-1 min-w-0"><span className="block text-[12px] text-secondary mb-1">Día</span>
          <input type="date" value={date} min="2000-01-01" max="2100-12-31" onChange={(e) => setDate(e.target.value)} className={input} /></label>
        <label className="w-28 shrink-0"><span className="block text-[12px] text-secondary mb-1">Hora</span>
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={input} /></label>
      </div>
      <span className="block text-[12px] text-secondary mb-1">Cancha</span>
      <div className="flex gap-1.5 flex-wrap">
        <button type="button" onClick={() => setCourt(null)} className={chip(court == null)}>SIN ASIGNAR</button>
        {Array.from({ length: canchas }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" onClick={() => setCourt(n)} className={chip(court === n)}>{courtName(tournament, n)}</button>
        ))}
      </div>
      {canchas === 0 && <p role="note" className="text-[12px] text-premium mt-1.5 mb-0">No hay canchas cargadas. Cargá la cantidad en Gestión, en Datos del torneo.</p>}
    </Modal>
  );
}

// ── Tarjeta "BYE" para parejas que pasan directo a cuartos ────────────────────
function BracketByeCard({ bye, next = null }) {
  return (
    <div className="bg-surface/40 border border-dashed border-border-mid rounded-lg p-3 opacity-75">
      <div className="flex items-center gap-1.5 py-1 px-1 min-w-0">
        <SeedChip seed={bye.seed} />
        <PairName name={bye.pair_name ?? "—"} className="font-sans font-semibold text-[13px] text-soft" />

      </div>
      <div className="mt-1.5 text-[12px] text-secondary text-center">
        {next ? `Pasa directo a ${next}` : 'Pasa directo'}
      </div>
    </div>
  );
}

// ── El marcador del cuadro se carga con el mismo formulario que liga y previa ──
// Un cruce ya trae puestos los equipos, así que el paso 1 va resuelto y cerrado;
// los otros dos —Cancha y Resultado— son idénticos a los de cualquier partido.
// Antes el cuadro tenía su propia tarjeta, parecida pero no igual, y cargar un
// resultado se sentía distinto según la solapa en la que estuvieras.
function formDeCuadro(bracketMatch, score = {}) {
  return {
    team1Pair: bracketMatch.pair1_id ?? '',
    team2Pair: bracketMatch.pair2_id ?? '',
    court: score.court ?? null,
    score1: score.score1 ?? 0,
    score2: score.score2 ?? 0,
    sets_format: score.sets_format ?? null,
    sets: score.sets ?? [],
    duration_seconds: score.duration_seconds ?? null,
  };
}

// Del formulario vuelve un `form` entero; al cuadro sólo le interesa el
// marcador, porque los equipos no los puede cambiar.
function scoreDeForm(form) {
  return {
    score1: form.score1 ?? 0,
    score2: form.score2 ?? 0,
    duration_seconds: form.duration_seconds ?? null,
    court: form.court ?? null,
    sets_format: form.sets_format ?? null,
    sets: form.sets ?? [],
  };
}

// Aplica un updater de MatchForm (valor o función) sobre un score del cuadro.
function aplicarAlScore(bracketMatch, score, updater) {
  const actual = formDeCuadro(bracketMatch, score);
  return scoreDeForm(typeof updater === 'function' ? updater(actual) : updater);
}

// ── Card de partido jugado del bracket ────────────────────────────────────────
function BracketPlayedCard({ match, tournament, isOwner, onEdit, onClear, phase, cup }) {
  const win1  = match.winner_id === match.pair1_id;
  const court = courtLabel(tournament, match.court);

  // Mismas celdas que la tarjeta de liga: una por set jugado, o una sola con el
  // resultado cuando el partido no se cargó por sets.
  const sets     = match.sets ?? [];
  const nVisible = match.sets_format === 3 ? visibleSetsCount(3, sets) : 0;
  const celdas = (side) => {
    if (nVisible === 0) {
      return [{ v: match[`score${side}`], win: side === 1 ? win1 : !win1 }];
    }
    return sets.slice(0, nVisible).map((x) => {
      const w = setWinner(x);
      return { v: side === 1 ? x.s1 : x.s2, win: w === side };
    });
  };

  return (
    <article className="flex bg-surface border border-border-mid rounded-2xl overflow-hidden">
      <MatchNumber numero={numeroDeCuadro(tournament, match.id, cup)} walkover={!!match.walkover} />
      <div className="flex-1 min-w-0 px-3.5 py-3">
      <div className="flex items-center gap-2 mb-2.5 flex-wrap min-h-[22px]">
        <span className="text-[12px] font-semibold text-brand">
          {sentence(phase ? (PHASE_TITLE[phase] ?? phase) : 'Cuadro')}
        </span>
        {court != null && court !== '-' && (
          <span className="text-[12px] text-secondary">· Cancha {court}</span>
        )}
        <span className="flex-1" />
        {isOwner && (
          <span className="inline-flex gap-1 shrink-0">
            <button
              type="button" onClick={onEdit}
              title="Editar el resultado" aria-label="Editar el resultado"
              className="inline-flex items-center justify-center w-[30px] h-[30px] rounded-lg border border-border-strong bg-transparent text-muted hover:text-white hover:border-soft cursor-pointer transition-colors"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button" onClick={onClear}
              title="Borrar el resultado" aria-label="Borrar el resultado"
              className="inline-flex items-center justify-center w-[30px] h-[30px] rounded-lg border border-border-strong bg-transparent text-danger hover:border-danger/60 cursor-pointer transition-colors"
            >
              <Trash2 size={13} />
            </button>
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <ScoreRow label={match.pair1_name} cells={celdas(1)} win={win1}  color="brand" />
        <ScoreRow label={match.pair2_name} cells={celdas(2)} win={!win1} color="cyan" />
      </div>
      </div>
    </article>
  );
}


// ── Componente principal ───────────────────────────────────────────────────────
// `cup` elige el cuadro de la copa: 'oro' (el principal) o 'plata'. `onProgramar` sólo llega en la copa.
export default function Bracket({ tournament, isOwner, onGenerateBracket, onUpdateMatch, onClearMatch, onSetBracket, onDeleteBracket, onSetLiveMatch, onProgramar, cup = 'oro' }) {
  const bracket = cup === 'plata' ? tournament.bracket_plata : tournament.bracket;
  const liveId = cup === 'plata' ? `${tournament.id}:plata` : tournament.id;
  const esPlata = cup === 'plata';
  const esCopa = tournament.format === 'copa';

  const [liveMatches,  setLiveMatches]  = useState(() => {
    // En modo readOnly NUNCA se leen partidos en curso: el localStorage se
    // comparte entre pestañas y muestra live matches del owner.
    if (!isOwner) return [];
    let guardados = [];
    try {
      const raw = localStorage.getItem(getLiveKey(liveId));
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) guardados = parsed;
    } catch { guardados = []; }
    if (guardados.length > 0) return guardados;
    // Este navegador no sabe del partido, pero el servidor sí: el organizador
    // lo arrancó desde otro dispositivo, o limpió los datos del sitio. Sin esto
    // el encabezado decía EN VIVO y el cuadro no mostraba nada.
    return recuperarVivosDelServidor(tournament, bracket, cup);
  });
  // Each entry: { matchId, timer: {...}, score: { score1, score2, duration_seconds } }

  const [saving,       setSaving]       = useState(null);
  const [generating,   setGenerating]   = useState(false);
  const [editMode,     setEditMode]     = useState(false);
  // Celular: una ronda por vez (auditoría UI). null = la ronda que se está jugando.
  const [faseMovil,    setFaseMovil]    = useState(null);
  const [draftBracket, setDraftBracket] = useState(null);
  const [savingLayout, setSavingLayout] = useState(false);
  const [editMatchId,  setEditMatchId]  = useState(null);
  const [editScore,    setEditScore]    = useState({ score1: 0, score2: 0 });
  const [showStory,    setShowStory]    = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting,     setDeleting]     = useState(false);
  const [clearTarget,  setClearTarget]  = useState(null);
  const [clearing,     setClearing]     = useState(false);
  const [reorgBlocked, setReorgBlocked] = useState(false);
  const [programando, setProgramando] = useState(null);

  // Persist liveMatches + sync onSetLiveMatch
  const prevLiveRef = useRef(liveMatches);
  const dragRef = useDragScroll();
  const findBracketMatchWithPhase = useCallback((matchId) => {
    const found = bracketNodes(bracket).find((m) => m.id === matchId);
    return found ? { match: found, phase: found.phase } : null;
  }, [bracket]);

  useEffect(() => {
    // El espectador (y el cuadro dentro del modo TV) monta este mismo
    // componente con isOwner=false y la lista vacía. Si escribiera, borraría del
    // localStorage los partidos que el organizador tiene abiertos en otra
    // pestaña del mismo navegador: era exactamente eso lo que hacía desaparecer
    // el partido en vivo del cuadro mientras el encabezado lo seguía anunciando.
    if (!isOwner) return;
    const key = getLiveKey(liveId);
    if (liveMatches.length > 0) localStorage.setItem(key, JSON.stringify(liveMatches));
    else                        localStorage.removeItem(key);

    const prevIds = new Set(prevLiveRef.current.map(m => m.matchId));
    const currIds = new Set(liveMatches.map(m => m.matchId));
    const changed = prevIds.size !== currIds.size ||
      [...currIds].some(id => !prevIds.has(id)) ||
      [...prevIds].some(id => !currIds.has(id));

    // Detectar si cambió la cancha o arrancó/reanudó el cronómetro en partidos que
    // ya están en vivo (no sincronizar por cambios en score)
    const dataChanged = liveMatches.some((lm) => {
      const prevMatch = prevLiveRef.current.find(m => m.matchId === lm.matchId);
      if (!prevMatch) return false;
      return prevMatch.score.court !== lm.score.court
        || (prevMatch.timer?.startedAt ?? null) !== (lm.timer?.startedAt ?? null);
    });

    if (changed || dataChanged) {
      const labels = liveMatches.map(lm => {
        const result = findBracketMatchWithPhase(lm.matchId);
        if (!result) return null;
        return { team1Label: result.match.pair1_name, team2Label: result.match.pair2_name, phase: result.phase, court: lm.score.court ?? null, startedAt: lm.timer?.startedAt ?? null, ...(esPlata ? { cup } : {}) };
      }).filter(Boolean);
      // Los anuncios del otro cuadro de la copa se conservan.
      const otros = (Array.isArray(tournament.live_match) ? tournament.live_match : []).filter((x) => (x.cup ?? 'oro') !== cup && x.phase !== 'previa' && esCopa);
      const todos = [...otros, ...labels];
      onSetLiveMatch?.(todos.length > 0 ? todos : null);
    }
    prevLiveRef.current = liveMatches;
  }, [liveMatches, liveId, isOwner, findBracketMatchWithPhase, onSetLiveMatch, tournament.live_match, cup, esPlata, esCopa]);

  function handleToggleLive(matchId) {
    const existing = liveMatches.find(m => m.matchId === matchId);
    if (existing) {
      setLiveMatches(prev => prev.filter(m => m.matchId !== matchId));
    } else {
      // La cancha programada del cruce de la copa llega como valor inicial.
      const court = findBracketMatchWithPhase(matchId)?.match.programado?.court ?? null;
      setLiveMatches(prev => [...prev, {
        matchId,
        timer: EMPTY_TIMER,
        score: { score1: 0, score2: 0, duration_seconds: null, court, sets_format: null, sets: [] },
      }]);
    }
  }

  function handleTimerChange(matchId, newTimer) {
    setLiveMatches(prev => prev.map(m => m.matchId === matchId ? { ...m, timer: newTimer } : m));
  }

  // MatchForm trabaja con un `form` entero; acá se traduce a nuestro `score`.
  function handleFormChange(matchId, bracketMatch, updater) {
    setLiveMatches(prev => prev.map(m =>
      m.matchId === matchId ? { ...m, score: aplicarAlScore(bracketMatch, m.score, updater) } : m
    ));
  }

  async function handleSaveResult(matchId) {
    const lm = liveMatches.find(m => m.matchId === matchId);
    if (!lm) return;
    const fmt = lm.score.sets_format ?? null;
    const nv  = fmt ? visibleSetsCount(fmt, lm.score.sets ?? []) : 0;
    const [s1, s2] = fmt
      ? scoreFromSets(fmt, lm.score.sets ?? [])
      : [Number(lm.score.score1), Number(lm.score.score2)];
    if (s1 === s2) return;

    // Si el cronómetro está corriendo, detenerlo y calcular la duración
    let duration = lm.score.duration_seconds;
    if (lm.timer.startedAt !== null && lm.timer.stoppedAt === null) {
      duration = Math.floor((Date.now() - lm.timer.startedAt) / 1000);
    }

    // Cerrar la card ANTES del await para evitar que un remount restaure desde localStorage
    const remaining = liveMatches.filter(m => m.matchId !== matchId);
    setLiveMatches(remaining);
    const key = getLiveKey(liveId);
    if (remaining.length > 0) localStorage.setItem(key, JSON.stringify(remaining));
    else localStorage.removeItem(key);
    setSaving(matchId);
    try {
      await onUpdateMatch(matchId, s1, s2, duration ?? null, lm.score.court ?? null, false, {
        sets_format: fmt,
        sets: nv > 0 ? (lm.score.sets ?? []).slice(0, nv) : [],
      }, cup);
    } finally {
      setSaving(null);
    }
  }

  function handleOpenEdit(match) {
    setEditMatchId(match.id);
    setEditScore({
      score1: match.score1, score2: match.score2,
      duration_seconds: match.duration_seconds ?? null, court: match.court ?? null,
      sets_format: match.sets_format ?? null, sets: match.sets ?? [],
    });
  }

  async function handleSaveEdit() {
    const fmt = editScore.sets_format ?? null;
    const nv  = fmt ? visibleSetsCount(fmt, editScore.sets ?? []) : 0;
    const [s1, s2] = fmt
      ? scoreFromSets(fmt, editScore.sets ?? [])
      : [Number(editScore.score1), Number(editScore.score2)];
    if (s1 === s2) return;
    setSaving(editMatchId);
    try {
      await onUpdateMatch(editMatchId, s1, s2, editScore.duration_seconds ?? null, editScore.court ?? null, true, {
        sets_format: fmt,
        sets: nv > 0 ? (editScore.sets ?? []).slice(0, nv) : [],
      }, cup);
      setEditMatchId(null);
    } finally {
      setSaving(null);
    }
  }

  async function handleClearResult() {
    if (!clearTarget) return;
    setClearing(true);
    try {
      await onClearMatch?.(clearTarget.id, cup);
      setClearTarget(null);
      if (editMatchId === clearTarget.id) setEditMatchId(null);
    } finally { setClearing(false); }
  }

  async function handleGenerateBracket() {
    setGenerating(true);
    try { await onGenerateBracket(); }
    finally { setGenerating(false); }
  }

  async function handleDeleteBracket() {
    setDeleting(true);
    try { await onDeleteBracket?.(); }
    finally { setDeleting(false); setConfirmDelete(false); }
  }

  // ── Reorganizar ──────────────────────────────────────────────────────────────
  function enterEditMode()  { setDraftBracket(JSON.parse(JSON.stringify(bracket))); setEditMode(true); }
  function cancelEditMode() { setDraftBracket(null); setEditMode(false); }

  async function confirmEditMode() {
    setSavingLayout(true);
    try { await onSetBracket(draftBracket, cup); setEditMode(false); setDraftBracket(null); }
    finally { setSavingLayout(false); }
  }

  // rawValue viene del <select>, siempre string; los pair_id son TEXT, se comparan como tales.
  function updateDraftPair(phaseKey, matchId, slot, rawValue) {
    const pair = rawValue ? bracket.standings?.find(s => String(s.pair_id) === rawValue) : null;
    setDraftBracket(prev => assignDraftPair(prev, phaseKey, matchId, slot, pair ?? null));
  }

  function getDraftMatch(phaseKey, matchId) {
    if (!draftBracket) return null;
    if (phaseKey === 'final') return draftBracket.final;
    return draftBracket[phaseKey]?.find(m => m.id === matchId) ?? null;
  }

  // Dónde juega hoy cada pareja en el draft, para anunciarlo en los selects.
  function collectPairLocations() {
    if (!draftBracket) return null;
    const map = new Map();
    const add = (m, label) => {
      if (!m) return;
      if (m.pair1_id) map.set(m.pair1_id, label);
      if (m.pair2_id) map.set(m.pair2_id, label);
    };
    ['dieciseisavos', 'octavos', 'cuartos', 'semis'].forEach(k =>
      (draftBracket[k] ?? []).forEach((m, i) => add(m, `${SLOT_LABEL[k]} ${i + 1}`))
    );
    add(draftBracket.final, SLOT_LABEL.final);
    return map;
  }
  const pairLocations = editMode ? collectPairLocations() : null;

  // ── Sin bracket ──────────────────────────────────────────────────────────────
  if (!bracket) {
    const previaCompleta    = isPreviaComplete(tournament);
    const parejasPendientes = previaPendingPairs(tournament).length;
    // Borrador: sin el mínimo de parejas no se puede generar el cuadro.
    const pairCount = tournament.pairs?.length ?? 0;
    if (pairCount < AMERICANO_MIN_PAIRS) {
      const missing = AMERICANO_MIN_PAIRS - pairCount;
      return (
        <div>
          <h2 className="m-0 mb-4 font-condensed font-semibold text-[15px] text-white">Cuadro</h2>
          <div className="bg-surface border border-brand/30 rounded-lg p-4">
            <div className="font-condensed font-bold text-[13px] tracking-[2px] text-brand mb-1.5">BORRADOR</div>
            <p className="text-soft font-sans text-[13px] leading-relaxed">
              Falta{missing === 1 ? '' : 'n'} <strong className="text-white">{missing}</strong> {missing === 1 ? 'pareja' : 'parejas'} para
              llegar al mínimo de <strong className="text-white">{AMERICANO_MIN_PAIRS}</strong>.
              {isOwner ? ' Completalas desde GESTIÓN para habilitar el cuadro.' : ' El organizador todavía está armando las parejas.'}
            </p>
          </div>
        </div>
      );
    }
    return (
      <div>
        <h2 className="m-0 mb-4 font-condensed font-semibold text-[15px] text-white">Cuadro</h2>
        {isOwner && previaCompleta ? (
          <>
            <p className="text-muted font-mono text-[12px] mb-4">
              La fase previa terminó: ya podés generar el cuadro.
            </p>
            <AvisoDirectas pairCount={pairCount} className="mb-4" />
            <button
              onClick={handleGenerateBracket}
              disabled={generating}
              className="w-full bg-brand text-base border-0 py-3.5 font-condensed font-black text-[16px] tracking-[2px] rounded-sm cursor-pointer disabled:opacity-60"
            >
              {generating ? "GENERANDO..." : "GENERAR CUADRO"}
            </button>
          </>
        ) : isOwner ? (
          // Sin la previa completa el back rechaza el cuadro: los seeds saldrían
          // de una tabla a medias y los partidos que falten ya no lo moverían.
          <p className="text-muted font-mono text-[12px]">
            Falta{parejasPendientes === 1 ? '' : 'n'} <strong className="text-white">{parejasPendientes}</strong> {parejasPendientes === 1 ? 'pareja' : 'parejas'} por
            completar sus {MAX_PREVIA_MATCHES} partidos de la fase previa. Al terminarla se habilita el cuadro.
          </p>
        ) : (
          <p className="text-muted font-mono text-[13px]">El cuadro aún no fue generado.</p>
        )}
      </div>
    );
  }

  const standings = bracket.standings ?? [];

  // Estado anunciado de un cruce: null, 'proximo' (con cancha, todavía sin
  // arrancar) o 'vivo' (cronómetro corriendo). Para el owner sale de sus
  // liveMatches locales; para el espectador se deriva de la metadata que
  // difunde el owner (tournament.live_match), matcheando por fase y nombres.
  const liveEntries = Array.isArray(tournament.live_match) ? tournament.live_match : [];
  function anuncioDelCruce(match, phase) {
    if (isOwner) {
      const lm = liveMatches.find(l => l.matchId === match.id);
      if (!lm) return null;
      return {
        estado: lm.timer?.startedAt != null ? 'vivo' : 'proximo',
        court: lm.score?.court ?? null,
      };
    }
    if (!match.pair1_name || !match.pair2_name) return null;
    const e = liveEntries.find(x =>
      x.phase === phase && (x.cup ?? 'oro') === cup &&
      ((x.team1Label === match.pair1_name && x.team2Label === match.pair2_name) ||
       (x.team1Label === match.pair2_name && x.team2Label === match.pair1_name))
    );
    if (!e) return null;
    return { estado: e.startedAt != null ? 'vivo' : 'proximo', court: e.court ?? null };
  }

  const hasResults = bracketNodes(bracket).some((m) => m.winner_id);

  // La primera ronda se ordena según la siguiente y suma los "byes" para balancear el árbol.
  const wrapMatches = (arr) => arr.map(m => ({ type: "match", data: m }));
  const RONDAS = [["dieciseisavos", "16AVOS"], ["octavos", "OCTAVOS"], ["cuartos", "CUARTOS DE FINAL"], ["semis", "SEMIFINALES"], ["final", "FINAL"]];
  const delaRonda = (k) => (k === "final" ? (bracket.final ? [bracket.final] : []) : (bracket[k] ?? []));
  const presentes = RONDAS.filter(([k]) => delaRonda(k).length > 0);
  const fuente = (m, n) => m[`slot${n}_source`] ?? m[`source${n}`] ?? null;

  function primeraRonda(k, siguiente) {
    const propios = delaRonda(k);
    const ids = new Set(propios.map((m) => m.id));
    const alimenta = delaRonda(siguiente).some((m) => [1, 2].some((n) => ids.has(fuente(m, n))));
    if (!alimenta) return wrapMatches(propios);
    const slots = [];
    for (const m of delaRonda(siguiente)) {
      for (const n of [1, 2]) {
        const src = fuente(m, n);
        const partido = src ? propios.find((x) => x.id === src) : null;
        if (partido) slots.push({ type: "match", data: partido });
        else slots.push({
          type: "bye",
          data: { pair_id: m[`pair${n}_id`], pair_name: m[`pair${n}_name`], seed: m[`slot${n}_seed`] ?? m[`seed${n}`] },
        });
      }
    }
    return slots;
  }

  const phases = presentes.map(([key, label], i) => ({
    key, label,
    items: i === 0 && presentes[1] ? primeraRonda(key, presentes[1][0]) : wrapMatches(delaRonda(key)),
  }));

  // Partidos jugados del bracket (para mostrar como cards)
  const playedBracketMatches = [
    ...phases.flatMap(p => p.items.filter(it => it.type === "match").map(it => ({ ...it.data, phase: p.key }))),
    ...(bracket.tercer ? [{ ...bracket.tercer, phase: 'tercer' }] : []),
  ].filter(m => m.winner_id !== null && m.pair1_name && m.pair2_name);
  const programar = (m) => (esCopa && isOwner && onProgramar ? () => setProgramando(m) : undefined);
  const tituloCuadro = esPlata ? 'Copa de plata' : 'Cuadro';

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="m-0 font-condensed font-semibold text-[15px] text-white">{tituloCuadro}</h2>
        {!editMode && (
          <div className="flex gap-2">
            <ShareStoryButton onClick={() => setShowStory(true)} />
            {isOwner && bracket.kind !== 'playoffs' && (
              <button
                onClick={() => hasResults ? setReorgBlocked(true) : enterEditMode()}
                aria-label="Reorganizar"
                title="Reorganizar"
                className={`bg-transparent border px-3 py-2 cursor-pointer rounded-sm inline-flex items-center ${
                  hasResults ? "text-border-strong border-border" : "text-muted border-border-strong"
                }`}
              >
                <Pencil size={15} />
              </button>
            )}
            {isOwner && !esPlata && (
              <button
                onClick={() => setConfirmDelete(true)}
                aria-label="Borrar cuadro"
                title="Borrar cuadro"
                className="bg-transparent text-danger border border-danger/40 px-3 py-2 cursor-pointer rounded-sm hover:bg-danger/10 inline-flex items-center"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        )}
        {editMode && (
          <div className="flex gap-2">
            <button onClick={cancelEditMode} className="bg-transparent text-muted border border-border-strong px-3 py-2 font-condensed font-bold text-[12px] cursor-pointer rounded-sm">
              CANCELAR
            </button>
            <button onClick={confirmEditMode} disabled={savingLayout} className="bg-brand text-base border-0 px-4 py-2 font-condensed font-bold text-[12px] tracking-wide cursor-pointer rounded-sm disabled:opacity-60">
              {savingLayout ? "..." : "CONFIRMAR"}
            </button>
          </div>
        )}
      </div>

      {editMode && (
        <div className="bg-surface-alt border border-brand/30 rounded-md px-3.5 py-2.5 text-[11px] text-brand font-mono mb-4 leading-relaxed">
          Modo reorganizar: elegí la pareja que querés en cada lugar. Si ya está jugando en otro
          cruce, las dos se intercambian solas. Los cambios se aplican al confirmar.
          <span className="block mt-1 text-soft">
            Dejá los cruces como los querés antes de arrancar: en cuanto cargues el primer resultado el cuadro queda fijo.
          </span>
        </div>
      )}

      {/* Aviso previo: el cuadro sólo se puede reorganizar mientras no haya resultados. */}
      {isOwner && !editMode && !hasResults && bracket.kind !== 'playoffs' && (
        <div className="flex items-start gap-2 text-[12px] text-secondary mb-4 leading-relaxed">
          <Info size={13} className="shrink-0 mt-px" />
          <span>Podés reorganizar los cruces con el lápiz hasta que cargues el primer resultado.</span>
        </div>
      )}

      {/* Momento campeón — solo cuando la final está definida y no estamos editando */}
      {!editMode && bracket.final?.winner_name && (() => {
        const winnerPair = tournament.pairs?.find((p) => p.id === bracket.final.winner_id);
        const wp1 = winnerPair ? tournament.players.find((p) => p.id === winnerPair.p1) : null;
        const wp2 = winnerPair ? tournament.players.find((p) => p.id === winnerPair.p2) : null;
        return (
        <section aria-label="Campeones" className="mb-5 flex items-center gap-3 rounded-xl border border-brand/35 bg-brand/5 px-4 py-3">
          <Trophy size={28} className="shrink-0 text-brand" aria-hidden="true" />
          {winnerPair && (
            <span className="hidden sm:block shrink-0">
              <PairAvatar name1={wp1?.name ?? "?"} name2={wp2?.name ?? "?"} src1={wp1?.linked_avatar_url ?? null} src2={wp2?.linked_avatar_url ?? null} size={36} />
            </span>
          )}
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[12px] font-semibold text-brand">{esPlata ? 'Campeones de la copa de plata' : 'Campeones'}</span>
            <span className="text-[16px] sm:text-[18px] font-bold text-white leading-snug">{bracket.final.winner_name}</span>
            {bracket.final.score1 != null && bracket.final.score2 != null && (
              <span className="text-[13px] text-soft">
                Final {Math.max(bracket.final.score1, bracket.final.score2)}–{Math.min(bracket.final.score1, bracket.final.score2)}
              </span>
            )}
          </div>
        </section>
        );
      })()}

      {/* Bracket en columnas — altura mínima compartida para que cada columna
          distribuya sus cards con justify-around y se alineen como un árbol. */}
      {/* Mobile/tablet: caja con alto acotado que scrollea internamente en ambos
          ejes, para que el sticky de los títulos de fase se pinnee al tope de la
          caja. Desktop (lg+): las columnas entran sin scroll horizontal y, al no
          ser scroll-container, el sticky se pinnea respecto de la página. */}
      {/* Celular: selector de ronda y una columna a lo ancho. El árbol entero
          obligaba a scrollear en dos ejes y la ronda siguiente quedaba cortada. */}
      {!editMode && (() => {
        const enJuego = phases.find((ph) => ph.items.some((it) => it.type === 'match'
          && it.data.winner_id == null && it.data.pair1_name && it.data.pair2_name));
        const sel = phases.find((ph) => ph.key === faseMovil) ?? enJuego ?? phases[phases.length - 1];
        return (
          <div className="sm:hidden">
            <div role="tablist" aria-label="Rondas del cuadro" className="flex gap-2 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {phases.map((ph) => {
                const on = ph.key === sel?.key;
                return (
                  <button key={ph.key} type="button" role="tab" aria-selected={on} onClick={() => setFaseMovil(ph.key)}
                    className={`shrink-0 h-9 px-3.5 rounded-full font-sans text-[13px] cursor-pointer ${on ? 'bg-brand text-black font-bold border-0' : 'bg-transparent text-content border border-border-strong'}`}>
                    {sentence(ph.key === 'cuartos' ? 'CUARTOS' : ph.label)}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-col gap-4">
              {(sel?.items ?? []).map((item, idx) => {
                // Hilo del cuadro en celular: cada cruce con su número, de dónde
                // vienen sus parejas y adónde va el ganador. En escritorio lo
                // dicen las líneas del árbol (pedido de Fabri, 2026-11-09).
                const pi = phases.indexOf(sel);
                const prev = phases[pi - 1];
                const next = phases[pi + 1];
                const nombre = (ph) => sentence(ph.key === 'cuartos' ? 'CUARTOS' : ph.key === 'semis' ? 'SEMIS' : ph.label);
                const conPrev = prev && prev.items.length === 2 * sel.items.length;
                const conNext = next && sel.items.length === 2 * next.items.length;
                const titulo = sel.items.length > 1 ? `${nombre(sel)} ${idx + 1}` : nombre(sel);
                const pista = [
                  conPrev ? `Ganadores de ${nombre(prev)} ${2 * idx + 1} y ${2 * idx + 2}` : null,
                  conNext ? `El ganador va a ${nombre(next)}${next.items.length > 1 ? ` ${Math.floor(idx / 2) + 1}` : ''}` : null,
                ].filter(Boolean).join(' · ');
                const key = item.type === 'match' ? item.data.id : `bye-${sel.key}-${idx}`;
                return (
                  <div key={key} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[13px] font-bold text-white">{titulo}</span>
                      {pista && <span className="text-[12px] text-secondary">{pista}</span>}
                    </div>
                    {item.type === 'match' ? (
                      <BracketMatchCard
                        match={item.data}
                        phase={sel.key}
                        isOwner={isOwner}
                        standings={standings}
                        tournament={tournament}
              cup={cup}
                        editMode={false}
                        draftMatch={getDraftMatch(sel.key, item.data.id)}
                        allPairs={standings}
                        onPairChange={updateDraftPair}
                        pairLocations={pairLocations}
                        anuncio={anuncioDelCruce(item.data, sel.key)}
                        onToggleLive={() => handleToggleLive(item.data.id)}
                        onProgramar={programar(item.data)}
                      />
                    ) : (
                      <BracketByeCard bye={item.data} next={next ? nombre(next).toLowerCase() : null} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Con 16avos son cinco columnas: en desktop no entran y la caja scrollea a lo ancho. */}
      <div ref={dragRef} className={`${editMode ? '' : 'hidden sm:block'} overflow-auto max-h-[75vh] lg:max-h-none ${phases.length > 4 ? 'lg:overflow-x-auto lg:overflow-y-visible' : 'lg:overflow-visible xl:overflow-x-auto xl:overflow-y-visible'}`}>
        <div
          className="flex gap-10 pb-4 items-stretch"
          style={{ minHeight: `${Math.max(...phases.map(p => p.items.length)) * (esCopa ? 180 : 140)}px` }}
        >
          {phases.map((phase, phaseIdx) => {
            const isFirst    = phaseIdx === 0;
            const isLast     = phaseIdx === phases.length - 1;
            const nextLen    = phases[phaseIdx + 1]?.items.length ?? 0;
            // shouldPair: el árbol es balanceado (esta columna dobla a la siguiente).
            // Con los byes virtuales, octavos siempre tiene 8 items y cuartos 4.
            const shouldPair = !isLast && phase.items.length === 2 * nextLen;

            const renderItem = (item, idx) => {
              const key = item.type === "match" ? item.data.id : `bye-${phase.key}-${idx}`;
              return (
                <div key={key} className="relative">
                  {item.type === "match" ? (
                    <BracketMatchCard
                      match={item.data}
                      phase={phase.key}
                      isOwner={isOwner}
                      standings={standings}
                      tournament={tournament}
              cup={cup}
                      editMode={editMode}
                      draftMatch={getDraftMatch(phase.key, item.data.id)}
                      allPairs={standings}
                      onPairChange={updateDraftPair}
                      pairLocations={pairLocations}
                      anuncio={anuncioDelCruce(item.data, phase.key)}
                      onToggleLive={() => handleToggleLive(item.data.id)}
                      onProgramar={programar(item.data)}
                    />
                  ) : (
                    <BracketByeCard bye={item.data} next={phases[phaseIdx + 1] ? sentence(phases[phaseIdx + 1].key === 'cuartos' ? 'CUARTOS' : phases[phaseIdx + 1].label).toLowerCase() : null} />
                  )}
                </div>
              );
            };

            // Líneas fijas al 25%/75% del pair-group — independiente de la altura real
            // de cada card, así mixing bye (más bajo) + match (más alto) no desalinea.
            const connectorRight = !isLast && (
              <>
                <span className="absolute left-full top-1/4 -translate-y-1/2 w-5 h-px bg-border-mid pointer-events-none" />
                <span className="absolute left-full top-3/4 -translate-y-1/2 w-5 h-px bg-border-mid pointer-events-none" />
                <span className="absolute left-full top-1/4 bottom-1/4 ml-5 w-px bg-border-mid pointer-events-none" />
              </>
            );
            const connectorLeft = !isFirst && (
              <>
                <span className="absolute right-full top-1/4 -translate-y-1/2 w-5 h-px bg-border-mid pointer-events-none" />
                <span className="absolute right-full top-3/4 -translate-y-1/2 w-5 h-px bg-border-mid pointer-events-none" />
              </>
            );

            return (
              <div key={phase.key} className={`flex flex-col flex-1 ${editMode ? "min-w-60 max-w-72 lg:max-w-none" : "min-w-60 max-w-68 lg:max-w-none"}`}>
                <div className="sticky top-0 z-10 bg-base text-[12px] font-semibold text-brand text-center pt-1 pb-3">
                  {sentence(phase.label)}
                </div>
                {shouldPair ? (
                  <div className="flex flex-col flex-1 justify-around">
                    {Array.from({ length: phase.items.length / 2 }).map((_, gi) => (
                      <div
                        key={gi}
                        className="relative flex flex-col justify-around flex-1"
                      >
                        {renderItem(phase.items[gi * 2], gi * 2)}
                        {renderItem(phase.items[gi * 2 + 1], gi * 2 + 1)}
                        {connectorRight}
                        {connectorLeft}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className={`relative flex flex-col flex-1 ${phase.items.length === 1 ? "justify-center" : "justify-around"}`}>
                    {phase.items.map(renderItem)}
                    {/* Final (1 ítem): tick al 50% del contenedor */}
                    {!isFirst && phase.items.length === 1 && (
                      <span className="absolute right-full top-1/2 -translate-y-1/2 w-5 h-px bg-border-mid pointer-events-none" />
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {!editMode && bracket.tercer && (
        <section aria-label="Tercer puesto" className="mt-2 max-w-sm">
          <h3 className="m-0 mb-2 text-[12px] font-semibold text-brand">Tercer puesto</h3>
          {bracket.tercer.pair1_name || bracket.tercer.pair2_name || isOwner ? (
            <BracketMatchCard
              match={bracket.tercer}
              phase="tercer"
              isOwner={isOwner}
              standings={standings}
              tournament={tournament}
              cup={cup}
              editMode={false}
              anuncio={anuncioDelCruce(bracket.tercer, 'tercer')}
              onToggleLive={() => handleToggleLive(bracket.tercer.id)}
              onProgramar={programar(bracket.tercer)}
            />
          ) : null}
          <p className="m-0 mt-1.5 text-[12px] text-secondary">Lo juegan los perdedores de las semifinales.</p>
        </section>
      )}

      {/* Cards EN VIVO (debajo del cuadro) — sólo para el owner */}
      {isOwner && liveMatches.length > 0 && (
        <div className="mt-6">
          <h3 className="m-0 mb-3 font-condensed font-semibold text-[15px] text-white">Partidos anunciados</h3>
          {liveMatches.map(lm => {
            const result = findBracketMatchWithPhase(lm.matchId);
            if (!result) return null;
            return (
              <MatchForm
                key={lm.matchId}
                tournament={tournament}
                fixedTeams
                titulo={PHASE_TITLE[result.phase] ?? 'PARTIDO DEL CUADRO'}
                saving={saving === lm.matchId}
                form={formDeCuadro(result.match, lm.score)}
                setForm={(updater) => handleFormChange(lm.matchId, result.match, updater)}
                isEditing={false}
                timerState={lm.timer}
                onTimerChange={newTimer => handleTimerChange(lm.matchId, newTimer)}
                onSave={() => handleSaveResult(lm.matchId)}
                onCancel={() => handleToggleLive(lm.matchId)}
              />
            );
          })}
        </div>
      )}

      {/* Partidos jugados del bracket — se muestran siempre (también tras finalizar
          el torneo, cuando isOwner pasa a false); la edición queda gateada por isOwner. */}
      {playedBracketMatches.length > 0 && (
        // En celular el selector de rondas ya muestra cada resultado: la lista
        // queda sólo para el organizador, que edita desde acá.
        <div className={`mt-6 ${isOwner ? '' : 'hidden sm:block'}`}>
          <h3 className="m-0 mb-3 font-condensed font-semibold text-[15px] text-white">Resultados</h3>
          <div className="flex flex-col gap-2.5">
            {[...playedBracketMatches].sort((a, b) => (numeroDeCuadro(tournament, b.id, cup) ?? 0) - (numeroDeCuadro(tournament, a.id, cup) ?? 0)).map((m) => {
              return editMatchId === m.id ? (
                <MatchForm
                  key={m.id}
                  tournament={tournament}
                  fixedTeams
                  titulo="EDITAR RESULTADO"
                  saving={saving === m.id}
                  form={formDeCuadro(m, editScore)}
                  setForm={(updater) => setEditScore(prev => aplicarAlScore(m, prev, updater))}
                  isEditing
                  onSave={handleSaveEdit}
                  onCancel={() => setEditMatchId(null)}
                />
              ) : (
                <BracketPlayedCard key={m.id} match={m} tournament={tournament} cup={cup} isOwner={isOwner} onEdit={() => handleOpenEdit(m)} onClear={() => setClearTarget(m)} phase={m.phase} />
              );
            })}
          </div>
        </div>
      )}

      {showStory && (
        <SnapshotModal
          filename={`cuadro-${tournament.name ?? 'torneo'}.png`}
          onClose={() => setShowStory(false)}
          story={<BracketStory tournament={tournament} />}
        />
      )}

      {reorgBlocked && (
        <Modal
          title="El cuadro ya está en juego"
          confirmText="Entendido"
          hideCancel
          onConfirm={() => setReorgBlocked(false)}
          onCancel={() => setReorgBlocked(false)}
        >
          Los cruces no se pueden reorganizar porque ya hay resultados cargados: mover una pareja
          dejaría partidos jugados que no corresponden a ningún cruce.
          <span className="block mt-2">
            Si necesitás cambiarlos, borrá primero los resultados desde la lista de abajo
            (cada uno tiene "Borrar resultado") y el lápiz vuelve a habilitarse.
          </span>
        </Modal>
      )}

      {clearTarget && (() => {
        const dependents = countDependentResults(bracket, clearTarget.id);
        return (
          <Modal
            title="¿Borrar el resultado?"
            confirmText={clearing ? "Borrando..." : "Borrar resultado"}
            confirmDanger
            confirmDisabled={clearing}
            onConfirm={handleClearResult}
            onCancel={() => !clearing && setClearTarget(null)}
          >
            El cruce <strong className="text-white">{clearTarget.pair1_name} vs {clearTarget.pair2_name}</strong> vuelve
            a quedar sin jugar y podrás cargarlo de nuevo.
            {dependents > 0 && (
              <> También se {dependents === 1 ? "deshace" : "deshacen"} <strong className="text-white">{dependents}</strong> {dependents === 1 ? "partido posterior" : "partidos posteriores"} del
              cuadro, porque dependían de este ganador.</>
            )}
          </Modal>
        );
      })()}

      {programando && (
        <ProgramarModal
          tournament={tournament}
          match={programando}
          onGuardar={(body) => onProgramar(programando.id, body, cup)}
          onCerrar={() => setProgramando(null)}
        />
      )}

      {confirmDelete && (
        <Modal
          title="¿Borrar el cuadro?"
          confirmText={deleting ? "Borrando..." : "Borrar cuadro"}
          confirmDanger
          confirmDisabled={deleting}
          onConfirm={handleDeleteBracket}
          onCancel={() => !deleting && setConfirmDelete(false)}
        >
          Se eliminará el cuadro eliminatorio completo{hasResults ? ", incluyendo los resultados de los partidos ya jugados en él" : ""}.
          {esCopa
            ? <>{tournament.bracket_plata ? ' También se borra la copa de plata.' : ''} La fase de grupos y sus resultados no se tocan. Esta acción no se puede deshacer; después podés volver a armar los cruces.</>
            : ' La fase previa y sus resultados no se tocan. Esta acción no se puede deshacer; después podrás volver a generar el cuadro.'}
        </Modal>
      )}
    </div>
  );
}
