import { useState, useEffect } from "react";
import { expandPair, emptyForm, localDateStr, getPairLabel, visibleSetsCount, scoreFromSets, pairKeyOf, AMERICANO_MIN_PAIRS, courtIdDe, hayCalendario } from "../../utils/helpers";
import LiveMatchCard from "../Live/LiveMatchCard";
import { liveEntries } from "../../utils/live";
import MatchCard from "../Matches/MatchCard";
import { porNumeroDesc } from "../../utils/matchNumbers";
import MatchForm from "../Matches/MatchForm";
import ScheduledCard from "../Matches/ScheduledCard";
import ScheduleForm from "../Matches/ScheduleForm";
import Modal from "../shared/Modal";
import ShareFixtureModal from "../shared/ShareFixtureModal";
import { Share2, Dices, CalendarPlus, Check } from "lucide-react";
import AvisoDirectas from "./AvisoDirectas";

const EMPTY_TIMER = { startedAt: null, stoppedAt: null };
const getLiveKey  = (id) => `live_${id}`;
const genId       = () => Math.random().toString(36).slice(2, 7);

// Lleva la vista hasta lo que se acaba de abrir.
const irA = (id) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);

function setsEqual(a, b) {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

export default function Previa({
  tournament, isOwner, categoryName, myPlayerIds = [],
  onAddMatch, onEditMatch, onDeleteMatch, vivo = null,
  onAddScheduled, onEditScheduled, onDeleteScheduled,
  onGenerateSchedule, onGenerateBracket, pedidoNuevo = null,
}) {
  const [generating,        setGenerating]        = useState(false);
  const [generatingBracket, setGeneratingBracket] = useState(false);

  // ── Match management (mirrors Matches.jsx) ──────────────────────────────────
  const vivos = liveEntries(tournament).filter((e) => e.source !== 'bracket');
  const canEdit = isOwner && tournament.status !== 'finished';

  // Borradores de carga, solo en este navegador: el partido en juego vive en el servidor.
  const [liveMatches, setLiveMatches] = useState(() => {
    try {
      const raw = localStorage.getItem(getLiveKey(tournament.id));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [{ id: genId(), ...parsed }];
      return parsed;
    } catch { return []; }
  });

  // Canchas ahora pide un borrador nuevo con la cancha elegida.
  const [pedidoVisto, setPedidoVisto] = useState(null);
  if (isOwner && pedidoNuevo && pedidoNuevo.n !== pedidoVisto) {
    setPedidoVisto(pedidoNuevo.n);
    const id = `c${pedidoNuevo.n}`;
    setLiveMatches((prev) => (prev.some((m) => m.id === id) ? prev : [...prev, { id, form: { ...emptyForm(), court: pedidoNuevo.court }, timer: EMPTY_TIMER }]));
  }

  const [editId,       setEditId]       = useState(null);
  const [editForm,     setEditForm]     = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [shareFixture, setShareFixture] = useState(false);
  // Programar un partido nuevo de la previa, o editar la programación de uno.
  const [scheduling, setScheduling] = useState(null);
  const [confirmUnschedule, setConfirmUnschedule] = useState(null);

  useEffect(() => {
    const key = getLiveKey(tournament.id);
    if (liveMatches.length > 0) localStorage.setItem(key, JSON.stringify(liveMatches));
    else                        localStorage.removeItem(key);
  }, [liveMatches, tournament.id]);

  function resolveTeamLabels(form) {
    const { players, pairs } = tournament;
    return {
      team1Label: getPairLabel(form.team1Pair, pairs, players),
      team2Label: getPairLabel(form.team2Pair, pairs, players),
      court: form.court ?? null,
    };
  }

  function cuerpoVivo(form) {
    const { team1Label, team2Label, court } = resolveTeamLabels(form);
    return {
      team1Ids: expandPair(form.team1Pair, tournament.pairs), team2Ids: expandPair(form.team2Pair, tournament.pairs),
      team1Label, team2Label, court, courtId: courtIdDe(tournament, court) ?? null,
      scheduledId: form.scheduledId ?? null, setsFormat: form.sets_format === 3 ? 3 : 1, phase: 'previa',
    };
  }

  function handleFormChange(liveId, updater) {
    setLiveMatches(prev => prev.map(m => {
      if (m.id !== liveId) return m;
      const newForm = typeof updater === "function" ? updater(m.form) : updater;
      return { ...m, form: newForm };
    }));
  }

  function addNewMatch(prefilledPairs = {}) {
    const id = genId();
    setLiveMatches(prev => [...prev, { id, form: { ...emptyForm(), ...prefilledPairs }, timer: EMPTY_TIMER }]);
    irA(`borrador-${id}`);
  }

  function handleCancelMatch(liveId) {
    const cancelado = liveMatches.find(m => m.id === liveId);
    const remaining = liveMatches.filter(m => m.id !== liveId);
    setLiveMatches(remaining);
    // "Empezar ahora" anota el partido en el fixture para que sobreviva a cerrar
    // la tarjeta. Si el que cierra es quien lo anotó, se deshace.
    if (cancelado?.form?.scheduledCreado && cancelado.form.scheduledId) {
      onDeleteScheduled?.(cancelado.form.scheduledId);
    }
  }

  // Empezar: el partido pasa a vivir en el servidor y el borrador se cierra.
  async function empezarAhora(liveId) {
    const lm = liveMatches.find(m => m.id === liveId);
    if (!lm || !lm.form.team1Pair || !lm.form.team2Pair || !vivo) return;
    const entry = await vivo.onStart(cuerpoVivo(lm.form));
    if (entry) setLiveMatches(prev => prev.filter(m => m.id !== liveId));
  }


  /**
   * Lo mismo que Empezar ahora, pero sin arrancar el cronómetro: el partido se
   * anota en el fixture y la tarjeta se cierra. Es la salida para cuando abriste
   * NUEVO PARTIDO y en realidad lo querías para más tarde.
   */
  async function programarDesdeForm(liveId) {
    const lm = liveMatches.find(m => m.id === liveId);
    if (!lm || lm.timer?.startedAt != null || lm.form?.scheduledId) return;
    const { form } = lm;
    if (!form.team1Pair || !form.team2Pair) return;
    const team1 = expandPair(form.team1Pair, tournament.pairs);
    const team2 = expandPair(form.team2Pair, tournament.pairs);

    await onAddScheduled?.({ team1, team2, court: form.court ?? null, scheduled_at: null });
    const remaining = liveMatches.filter(m => m.id !== liveId);
    setLiveMatches(remaining);
  }

  /**
   * Abre un partido del fixture como partido en curso. `arrancar` decide si el
   * cronómetro sale corriendo.
   */
  function abrirProgramado(sm, arrancar) {
    if (liveMatches.some(m => m.form?.scheduledId === sm.id) || vivos.some(e => e.scheduledId === sm.id)) return;
    const buscar = (team) => tournament.pairs.find(
      p => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0]),
    )?.id ?? '';
    const form = {
      ...emptyForm(),
      team1Pair: buscar(sm.team1), team2Pair: buscar(sm.team2),
      court: sm.court ?? null, scheduledId: sm.id,
    };
    if (arrancar) { vivo?.onStart(cuerpoVivo(form)); return; }
    setLiveMatches(prev => [...prev, { id: genId(), form, timer: EMPTY_TIMER }]);
  }

  async function handleSaveMatch(liveId) {
    const liveMatch = liveMatches.find(m => m.id === liveId);
    if (!liveMatch) return;
    const { form } = liveMatch;

    // A 1 set el marcador son los juegos de ese set; a 3, los sets ganados.
    // Antes acá se leía siempre el primer set y los sets no se guardaban: un
    // partido a tres sets de la previa quedaba registrado como si fuera a uno.
    let s1, s2;
    if (form.sets_format) {
      [s1, s2] = scoreFromSets(form.sets_format, form.sets ?? []);
    } else {
      s1 = parseInt(form.score1);
      s2 = parseInt(form.score2);
    }

    if (isNaN(s1) || isNaN(s2) || s1 < 0 || s2 < 0) return alert("Ingresá un marcador válido");
    if (!form.team1Pair || !form.team2Pair) return alert("Seleccioná las dos parejas");
    const team1 = expandPair(form.team1Pair, tournament.pairs);
    const team2 = expandPair(form.team2Pair, tournament.pairs);
    const nv = form.sets_format ? visibleSetsCount(form.sets_format, form.sets) : 0;

    const duration = form.duration_seconds ?? null;

    const matchData = {
      team1, team2, score1: s1, score2: s2, date: form.date,
      duration_seconds: duration, court: form.court ?? null,
      sets_format: form.sets_format ?? null,
      sets: nv > 0 ? (form.sets ?? []).slice(0, nv) : [],
      // Si salió del fixture, el backend lo saca de ahí al registrarlo.
      scheduledId: form.scheduledId ?? null,
    };

    const remaining = liveMatches.filter(m => m.id !== liveId);
    if (remaining.length === 0) localStorage.removeItem(getLiveKey(tournament.id));
    else                        localStorage.setItem(getLiveKey(tournament.id), JSON.stringify(remaining));
    setLiveMatches(remaining);

    await onAddMatch(matchData);
  }

  async function handleSaveEdit() {
    if (!editId || !editForm) return;

    let s1, s2;
    if (editForm.sets_format) {
      [s1, s2] = scoreFromSets(editForm.sets_format, editForm.sets ?? []);
    } else {
      s1 = parseInt(editForm.score1);
      s2 = parseInt(editForm.score2);
    }

    if (isNaN(s1) || isNaN(s2) || s1 < 0 || s2 < 0) return alert("Ingresá un marcador válido");
    if (!editForm.team1Pair || !editForm.team2Pair) return alert("Seleccioná las dos parejas");
    const team1 = expandPair(editForm.team1Pair, tournament.pairs);
    const team2 = expandPair(editForm.team2Pair, tournament.pairs);
    const nv = editForm.sets_format ? visibleSetsCount(editForm.sets_format, editForm.sets) : 0;
    await onEditMatch(editId, { team1, team2, score1: s1, score2: s2, date: editForm.date, duration_seconds: editForm.duration_seconds ?? null, sets_format: editForm.sets_format ?? null, sets: nv > 0 ? (editForm.sets ?? []).slice(0, nv) : [], court: editForm.court ?? null });
    setEditId(null);
    setEditForm(null);
  }

  function handleEdit(m) {
    const pair1 = tournament.pairs?.find(
      p => (p.p1 === m.team1[0] && p.p2 === m.team1[1]) || (p.p1 === m.team1[1] && p.p2 === m.team1[0])
    );
    const pair2 = tournament.pairs?.find(
      p => (p.p1 === m.team2[0] && p.p2 === m.team2[1]) || (p.p1 === m.team2[1] && p.p2 === m.team2[0])
    );
    setEditForm({
      ...emptyForm(),
      team1Pair: pair1?.id ?? "",
      team2Pair: pair2?.id ?? "",
      score1: String(m.score1),
      score2: String(m.score2),
      date: m.date || localDateStr(),
      duration_seconds: m.duration_seconds ?? null,
      sets_format: m.sets_format ?? null,
      sets: m.sets ?? [],
      court: m.court ?? null,
    });
    setEditId(m.id);
  }

  async function handleDelete(id) {
    setConfirmDelete(id);
  }

  // ── Schedule generation ──────────────────────────────────────────────────────
  // El dado programa en la base los partidos que faltan de la previa (con su
  // ronda): aparecen en PRÓXIMOS para todos. Antes armaba un "calendario
  // sugerido" que vivía sólo en el localStorage del organizador.
  async function handleGenerateSchedule() {
    setGenerating(true);
    try {
      await onGenerateSchedule();
    } finally {
      setGenerating(false);
    }
  }

  async function handleGenerateBracket() {
    setGeneratingBracket(true);
    try { await onGenerateBracket(); }
    finally { setGeneratingBracket(false); }
  }

  // ── Derived state ────────────────────────────────────────────────────────────

  const sorted = [...tournament.matches].sort(porNumeroDesc(tournament));

  // Contar PJ por pareja: el partido es de la pareja si el equipo son exactamente sus dos jugadores
  const pairMatchCounts = {};
  tournament.pairs.forEach(p => { pairMatchCounts[p.id] = 0; });
  tournament.matches.forEach(m => {
    const mt1 = new Set(m.team1);
    const mt2 = new Set(m.team2);
    for (const p of tournament.pairs) {
      const ps = new Set([p.p1, p.p2]);
      if (setsEqual(ps, mt1) || setsEqual(ps, mt2)) pairMatchCounts[p.id]++;
    }
  });

  const MAX_PREVIA_MATCHES = 2;

  // Lo que está en juego sale de Próximos; lo que se está cargando se abre en su lugar.
  const idsAbiertos = new Set(vivos.map(e => e.scheduledId).filter(Boolean));
  const programados = (tournament.scheduled_matches ?? []).filter(sm => !idsAbiertos.has(sm.id));
  // Los generados con el dado traen ronda: se agrupan por ronda (las de la
  // misma ronda se pueden jugar en paralelo). Los programados a mano van al final.
  const hayRondas = programados.some(sm => sm.round != null);
  const gruposProgramados = hayRondas
    ? [...new Set(programados.map(sm => sm.round ?? null))]
        .sort((a, b) => (a ?? Infinity) - (b ?? Infinity))
        .map(ronda => ({ ronda, partidos: programados.filter(sm => (sm.round ?? null) === ronda) }))
    : [{ ronda: null, partidos: programados }];
  const esMio = (sm) => myPlayerIds.length > 0
    && [...sm.team1, ...sm.team2].some(id => myPlayerIds.includes(id));

  // Para el tope de la previa, un partido programado ya ocupa uno de los dos
  // lugares: si no contara, se podrían programar tres para la misma pareja.
  // `pairMatchCounts` (sólo jugados) sigue mandando en si la previa terminó,
  // porque el cuadro se arma con resultados, no con promesas.
  const cuposUsados = { ...pairMatchCounts };
  for (const sm of tournament.scheduled_matches ?? []) {
    for (const equipo of [sm.team1, sm.team2]) {
      const clave = pairKeyOf(equipo);
      const par = tournament.pairs.find(p => pairKeyOf([p.p1, p.p2]) === clave);
      if (par) cuposUsados[par.id] = (cuposUsados[par.id] ?? 0) + 1;
    }
  }
  // Un partido en juego que no salió del fixture también ocupa su lugar.
  for (const e of vivos) {
    if (e.scheduledId) continue;
    for (const equipo of [e.team1Ids, e.team2Ids]) {
      const par = tournament.pairs.find(p => pairKeyOf([p.p1, p.p2]) === pairKeyOf(equipo));
      if (par) cuposUsados[par.id] = (cuposUsados[par.id] ?? 0) + 1;
    }
  }

  // ¿Hay algún partido con el cronómetro corriendo? → bloquea programar el calendario:
  // el generador no ve los partidos en curso y podría darle un tercero a esa pareja
  const anyLiveRunning = vivos.some(e => e.startedAt != null);

  // La previa se agota cuando quedan menos de 2 parejas con cupo: un partido
  // necesita dos, así que con una sola libre tampoco hay nada que generar.
  const pairsWithSlot  = tournament.pairs.filter(p => pairMatchCounts[p.id] < MAX_PREVIA_MATCHES);
  const previaComplete = tournament.pairs.length > 0 && pairsWithSlot.length < 2;

  // Va sólo dentro del aviso de previa completa.
  const bracketButton = (cls) => (
    <button
      onClick={handleGenerateBracket}
      disabled={generatingBracket}
      className={`bg-brand text-base border-0 font-condensed rounded-sm cursor-pointer disabled:opacity-60 ${cls}`}
    >
      {generatingBracket ? 'GENERANDO...' : 'GENERAR CUADRO'}
    </button>
  );

  // Borrador: todavía no hay parejas suficientes para jugar el americano.
  // No se puede generar calendario, cargar partidos ni generar el cuadro.
  const pairCount   = tournament.pairs.length;
  const isDraft     = pairCount < AMERICANO_MIN_PAIRS;
  const missingPairs = AMERICANO_MIN_PAIRS - pairCount;
  const idsProgramados = new Set(programados.map(sm => sm.id));

  const renderBorrador = (liveMatch) => (
    <div key={liveMatch.id} id={`borrador-${liveMatch.id}`} className="scroll-mt-24">
      <MatchForm
        form={liveMatch.form}
        setForm={updater => handleFormChange(liveMatch.id, updater)}
        tournament={tournament}
        pairMatchCounts={cuposUsados}
        pairMatchLimit={MAX_PREVIA_MATCHES}
        onSave={() => handleSaveMatch(liveMatch.id)}
        onCancel={() => handleCancelMatch(liveMatch.id)}
        onEmpezar={() => empezarAhora(liveMatch.id)}
        onProgramar={() => programarDesdeForm(liveMatch.id)}
        isEditing={false}
        timerState={EMPTY_TIMER}
        onTimerChange={t => { if (t?.startedAt) empezarAhora(liveMatch.id); }}
      />
    </div>
  );
  const renderProgramar = (sm) => (
    <ScheduleForm
      key={sm?.id ?? 'nuevo'}
      tournament={tournament}
      scheduled={sm}
      onSave={async (data) => {
        if (sm) await onEditScheduled(sm.id, data);
        else await onAddScheduled(data);
        setScheduling(null);
      }}
      onCancel={() => setScheduling(null)}
    />
  );

  return (
    <div>
      {confirmDelete && (
        <Modal
          title="Eliminar partido"
          message="¿Estás seguro que querés eliminar este partido? Esta acción no se puede deshacer."
          confirmText="Eliminar"
          confirmDanger
          onConfirm={async () => { setConfirmDelete(null); await onDeleteMatch(confirmDelete); }}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
      {confirmUnschedule && (
        <Modal
          title="Sacar del fixture"
          message="El partido deja de estar programado. No se borra ningún resultado, porque todavía no se jugó."
          confirmText="Sacar"
          confirmDanger
          onConfirm={async () => { const id = confirmUnschedule; setConfirmUnschedule(null); await onDeleteScheduled(id); }}
          onCancel={() => setConfirmUnschedule(null)}
        />
      )}
      {shareFixture && (
        <ShareFixtureModal
          tournament={tournament}
          matches={tournament.matches}
          categoryName={categoryName}
          onClose={() => setShareFixture(false)}
        />
      )}
      {/* Header */}
      <div className="flex flex-col gap-3 mb-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="m-0 font-condensed font-semibold text-[15px] text-white">Fase previa</h2>
        <div className="flex gap-2 flex-wrap">
          {hayCalendario(tournament) && (
            <button
              onClick={() => setShareFixture(true)}
              className="inline-flex items-center gap-2 bg-transparent text-content border border-border-strong px-3 py-2.5 font-sans text-[13px] cursor-pointer rounded-sm hover:text-white transition-colors"
            >
              <Share2 size={15} /> Compartir calendario
            </button>
          )}
          {isOwner && !isDraft && (
            <>
              <button
                onClick={handleGenerateSchedule}
                disabled={generating || anyLiveRunning || previaComplete}
                title={previaComplete ? 'Todas las parejas ya jugaron sus partidos de la fase previa'
                     : anyLiveRunning ? 'No se puede programar el calendario con un partido en vivo'
                     : 'Programar al azar los partidos que faltan'}
                aria-label="Programar al azar los partidos que faltan"
                className="bg-transparent text-muted border border-border-strong px-3 py-2.5 cursor-pointer rounded-sm hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Dices size={15} className={generating ? 'animate-spin' : undefined} />
              </button>
              <button
                onClick={() => setScheduling({ nuevo: true })}
                disabled={previaComplete}
                title={previaComplete ? 'Todas las parejas ya jugaron sus partidos de la fase previa' : 'Programar un partido'}
                className="inline-flex items-center gap-2 bg-transparent text-content border border-border-strong px-3.5 py-2.5 font-sans text-[12.5px] cursor-pointer rounded-sm hover:text-white hover:border-soft transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <CalendarPlus size={14} /> Programar
              </button>
              <button
                onClick={() => addNewMatch()}
                disabled={previaComplete}
                title={previaComplete ? 'Todas las parejas ya jugaron sus partidos de la fase previa' : undefined}
                className="bg-brand text-base border-0 px-5 py-2.5 font-sans font-bold text-[14px] cursor-pointer rounded-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
              >
                + Nuevo partido
              </button>
            </>
          )}
        </div>
      </div>

      {/* Aviso de borrador para el jugador. El organizador lo ve arriba, en el
          encabezado, con el botón para cargar parejas. */}
      {isDraft && !isOwner && (
        <div className="bg-surface border border-brand/30 rounded-lg p-4 mb-5">
          <p className="m-0 text-white font-sans text-[15px] font-semibold leading-relaxed">
            Falta{missingPairs === 1 ? '' : 'n'} {missingPairs} {missingPairs === 1 ? 'pareja' : 'parejas'} para arrancar.
          </p>
          <p className="m-0 text-soft font-sans text-[13px] leading-relaxed mt-1">
            {isOwner
              ? `Con ${AMERICANO_MIN_PAIRS} parejas se arma el calendario.`
              : 'El organizador está armando las parejas.'}
          </p>
        </div>
      )}

      {/* Previa agotada — el siguiente paso es el cuadro */}
      {previaComplete && !isDraft && !tournament.bracket && (
        <div className="bg-surface border border-brand/30 rounded-lg p-4 mb-5">
          <p className="m-0 text-white font-sans text-[15px] font-semibold leading-relaxed">
            Terminó la fase previa.
          </p>
          <p className="m-0 text-soft font-sans text-[13px] leading-relaxed mt-1">
            {isOwner
              ? 'Las posiciones de esta fase definen los cruces del cuadro eliminatorio.'
              : 'El organizador ya puede generar el cuadro eliminatorio.'}
          </p>
          {isOwner && <AvisoDirectas pairCount={pairCount} className="mt-4" />}
          {isOwner && bracketButton('mt-4 px-5 py-2.5 font-bold text-[13px] tracking-wide')}
        </div>
      )}

      {vivos.length > 0 && (
        <section className="mb-5" aria-label="Partidos en juego">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="w-2 h-2 rounded-full bg-danger animate-pulse shrink-0" aria-hidden="true" />
            <span className="text-[13px] font-bold text-white shrink-0">En juego</span>
            <span className="flex-1 h-px bg-border" />
            <span className="text-[12px] text-secondary shrink-0">{vivos.length}</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {vivos.map((e) => (
              <LiveMatchCard key={e.id} entry={e} tournament={tournament} canEdit={canEdit && !!vivo}
                onOps={vivo?.onOps} onFinish={vivo?.onFinish} onCancel={(x) => vivo?.onCancel(x.id)} />
            ))}
          </div>
        </section>
      )}

      {/* Borradores de carga */}
      {liveMatches.filter(lm => !idsProgramados.has(lm.form?.scheduledId)).map(renderBorrador)}

      {scheduling?.nuevo && renderProgramar(null)}

      {/* PRÓXIMOS — el fixture de la previa. Para el que viene a jugar es la
          respuesta a "¿contra quién y en qué cancha?". */}
      {programados.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="text-[13px] font-bold text-white shrink-0">Próximos</span>
            <span className="flex-1 h-px bg-border" />
            <span className="text-[12px] text-secondary shrink-0">
              {programados.length} {programados.length === 1 ? 'programado' : 'programados'}
            </span>
          </div>
          {gruposProgramados.map(({ ronda, partidos }) => (
            <div key={ronda ?? 'sin-ronda'} className="mb-2.5 last:mb-0">
              {hayRondas && (
                <div className="text-[13px] font-semibold text-soft mb-1.5">
                  {ronda != null ? `Ronda ${ronda}` : 'Sin ronda'}
                </div>
              )}
              <div className="flex flex-col gap-2.5">
                {partidos.map(sm => {
                  const borrador = liveMatches.find(lm => lm.form?.scheduledId === sm.id);
                  if (borrador) return renderBorrador(borrador);
                  if (scheduling?.id === sm.id) return renderProgramar(sm);
                  return <ScheduledCard
                    key={sm.id}
                    match={sm}
                    tournament={tournament}
                    isOwner={isOwner}
                    esMio={esMio(sm)}
                    onEmpezar={() => abrirProgramado(sm, true)}
                    onCargar={() => abrirProgramado(sm, false)}
                    onEdit={() => setScheduling(sm)}
                    onDelete={() => setConfirmUnschedule(sm.id)}
                  />;
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {sorted.length > 0 && programados.length > 0 && (
        <div className="flex items-center gap-2.5 mb-2.5">
          <span className="text-[13px] font-bold text-white shrink-0">Jugados</span>
          <span className="flex-1 h-px bg-border" />
          <span className="text-[12px] text-secondary shrink-0">{sorted.length}</span>
        </div>
      )}

      {/* Match list */}
      {sorted.length === 0 && liveMatches.length === 0 ? (
        isDraft ? null : (
        <div className="text-center text-dim py-10 px-5 font-sans leading-loose">
          {programados.length > 0
            ? <>Todavía no se jugó ninguno de los partidos programados.</>
            : <>No hay partidos registrados todavía.<br />
              {isOwner ? 'Usá el dado para armar el calendario o "Nuevo partido" para cargar uno.' : 'Todavía no hay resultados.'}</>}
        </div>
        )
      ) : (
        <div className="flex flex-col gap-2.5">
          {sorted.map((m) => (editId === m.id && editForm ? (
            <MatchForm
              key={m.id}
              form={editForm} setForm={setEditForm}
              tournament={tournament}
              onSave={handleSaveEdit}
              onCancel={() => { setEditId(null); setEditForm(null); }}
              isEditing={true}
              timerState={EMPTY_TIMER}
              onTimerChange={() => {}}
            />
          ) : (
            <MatchCard key={m.id} match={m} tournament={tournament} isOwner={isOwner}
              onEdit={() => handleEdit(m)} onDelete={() => handleDelete(m.id)} />
          )))}
        </div>
      )}

      {/* El cuadro se genera sólo desde el aviso de FASE PREVIA COMPLETA. Acá
          había un segundo botón que aparecía tras un solo partido si el
          calendario no estaba en este navegador; el back ahora también lo rechaza. */}
      {tournament.bracket && (
        <div className="bg-surface-alt border border-border-strong rounded-md px-3.5 py-2.5 text-[12px] text-brand font-mono mt-4 flex items-center justify-center gap-1.5">
          <Check size={13} strokeWidth={3} className="shrink-0" />
          Cuadro de eliminación generado — miralo en la pestaña CUADRO
        </div>
      )}
    </div>
  );
}
