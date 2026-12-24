/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect } from "react";
import { expandPair, emptyForm, localDateStr, getPairLabel, visibleSetsCount, scoreFromSets, groupMatchesByDate, courtIdDe, hayCalendario } from "../../utils/helpers";
import LiveMatchCard from "../Live/LiveMatchCard";
import { liveEntries } from "../../utils/live";
import MatchCard from "./MatchCard";
import { porNumeroDesc } from "../../utils/matchNumbers";
import MatchForm from "./MatchForm";
import ScheduledCard from "./ScheduledCard";
import ScheduleForm from "./ScheduleForm";
import FechaBar from "./FechaBar";
import ArmarFecha from "./ArmarFecha";
import { fechaSinConfirmar, descartarFecha } from "../../utils/borrador";
import Modal from "../shared/Modal";
import { esTemporada, fechaEnCurso, rangoDeFecha, libresDeFecha } from "../../utils/fechas";
import ShareFixtureModal from "../shared/ShareFixtureModal";
import { Share2, CalendarPlus, Pencil } from "lucide-react";
import { esCopaZonas, gruposArmados } from "../../utils/copa";

const EMPTY_TIMER = { startedAt: null, stoppedAt: null };
const getLiveKey  = (id) => `live_${id}`;
const genId       = () => Math.random().toString(36).slice(2, 7);

// Lleva la vista hasta lo que se acaba de abrir.
const irA = (id) => setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);

export default function Matches({
  tournament, isOwner, categoryName, myPlayerIds = [],
  onAddMatch, onEditMatch, onDeleteMatch, vivo = null,
  onAddScheduled, onEditScheduled, onDeleteScheduled,
  onPreviewFecha, onSaveFecha, onDeleteFecha, pedidoNuevo = null,
}) {
  const isPairs = tournament.mode === "pairs";
  const canEdit = isOwner && tournament.status !== 'finished';
  const temporada = esTemporada(tournament);
  // Copa con grupos: sin grupos armados todavía no hay fechas.
  const sinGrupos = esCopaZonas(tournament) && !gruposArmados(tournament);
  const fechas = tournament.fechas ?? [];
  const [fechaSel, setFechaSel] = useState(() => fechaEnCurso(fechas));
  const fecha = temporada ? (fechas.find((f) => f.number === fechaSel) ?? null) : null;
  // 'nueva' arma la fecha siguiente; 'editar' cambia la elegida.
  const [armando, setArmando] = useState(() => (
    canEdit && temporada && !sinGrupos && !tournament.bracket && fechaSinConfirmar(tournament) ? 'nueva' : null
  ));
  const [confirmDeshacer, setConfirmDeshacer] = useState(false);

  useEffect(() => {
    if (temporada && fechas.length > 0 && !fechas.some((f) => f.number === fechaSel)) {
      setFechaSel(fechaEnCurso(fechas));
    }
  }, [temporada, fechas, fechaSel]);

  // Array de partidos en progreso: [{ id, form, timer }, ...]
  const vivos = liveEntries(tournament).filter((e) => e.source !== 'bracket');

  // Borradores de carga, solo en este navegador: el partido en juego vive en el servidor.
  const [liveMatches, setLiveMatches] = useState(() => {
    try {
      const raw = localStorage.getItem(getLiveKey(tournament.id));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      // Backward compat: formato viejo era un objeto único { form, timer }
      if (!Array.isArray(parsed)) return [{ id: genId(), ...parsed }];
      return parsed;
    } catch { return []; }
  });

  // Canchas ahora pide un borrador nuevo con la cancha elegida.
  const [pedidoVisto, setPedidoVisto] = useState(null);
  if (canEdit && pedidoNuevo && pedidoNuevo.n !== pedidoVisto) {
    setPedidoVisto(pedidoNuevo.n);
    const id = `c${pedidoNuevo.n}`;
    setLiveMatches((prev) => (prev.some((m) => m.id === id) ? prev : [...prev, { id, form: { ...emptyForm(), court: pedidoNuevo.court }, timer: EMPTY_TIMER }]));
  }

  // Partido en edición (separado de los live)
  const [editId,        setEditId]        = useState(null);
  const [editForm,      setEditForm]      = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [shareFixture,  setShareFixture]  = useState(false);
  // Programar un partido nuevo, o editar la programación de uno existente.
  const [scheduling,    setScheduling]    = useState(null);
  const [confirmUnschedule, setConfirmUnschedule] = useState(null);

  // Persistir a localStorage
  useEffect(() => {
    const key = getLiveKey(tournament.id);
    if (liveMatches.length > 0) {
      localStorage.setItem(key, JSON.stringify(liveMatches));
    } else {
      localStorage.removeItem(key);
    }
  }, [liveMatches, tournament.id]);

  // Sincronizar live_match: incluye partidos "cargados" (equipos elegidos) aunque
  // el cronómetro no haya arrancado — el espectador separa EN VIVO / PRÓXIMOS.
  function resolveTeamLabels(form) {
    const { mode, players, pairs } = tournament;
    const court = form.court ?? null;
    if (mode === "pairs") {
      return {
        team1Label: getPairLabel(form.team1Pair, pairs, players),
        team2Label: getPairLabel(form.team2Pair, pairs, players),
        team1Ids: expandPair(form.team1Pair, pairs),
        team2Ids: expandPair(form.team2Pair, pairs),
        court,
      };
    }
    const res = (ids) => ids.map((id) => players.find((p) => p.id === id)?.name ?? "?").join(" & ");
    return {
      team1Label: res(form.team1),
      team2Label: res(form.team2),
      team1Ids: form.team1.filter(Boolean),
      team2Ids: form.team2.filter(Boolean),
      court,
    };
  }
  function teamsComplete(form) {
    if (isPairs) return !!(form.team1Pair && form.team2Pair);
    return !!(form.team1?.[0] && form.team1?.[1] && form.team2?.[0] && form.team2?.[1]);
  }

  // Lo que el servidor necesita para empezar el partido en vivo.
  function cuerpoVivo(form) {
    const { team1Label, team2Label, team1Ids, team2Ids, court } = resolveTeamLabels(form);
    return {
      team1Ids, team2Ids, team1Label, team2Label, court,
      courtId: courtIdDe(tournament, court) ?? null,
      scheduledId: form.scheduledId ?? null,
      setsFormat: form.sets_format === 3 ? 3 : 1,
    };
  }

  function handleFormChange(liveId, updater) {
    setLiveMatches((prev) =>
      prev.map((m) => {
        if (m.id !== liveId) return m;
        const newForm = typeof updater === "function" ? updater(m.form) : updater;
        return { ...m, form: newForm };
      })
    );
  }

  function addNewMatch() {
    const id = genId();
    setLiveMatches((prev) => [...prev, { id, form: emptyForm(), timer: EMPTY_TIMER }]);
    irA(`borrador-${id}`);
  }

  // Empezar: el partido pasa a vivir en el servidor y el borrador se cierra.
  async function empezarAhora(liveId) {
    const lm = liveMatches.find((m) => m.id === liveId);
    if (!lm || !teamsComplete(lm.form) || !vivo) return;
    const entry = await vivo.onStart(cuerpoVivo(lm.form));
    if (entry) setLiveMatches((prev) => prev.filter((m) => m.id !== liveId));
  }


  /**
   * Lo mismo que Empezar ahora, pero sin arrancar el cronómetro: el partido se
   * anota en el fixture y la tarjeta se cierra. Es la salida para cuando abriste
   * NUEVO PARTIDO y en realidad lo querías para más tarde.
   */
  async function programarDesdeForm(liveId) {
    const lm = liveMatches.find((m) => m.id === liveId);
    if (!lm || lm.timer?.startedAt != null || lm.form?.scheduledId) return;
    const { form } = lm;
    const team1 = isPairs ? expandPair(form.team1Pair, tournament.pairs) : form.team1;
    const team2 = isPairs ? expandPair(form.team2Pair, tournament.pairs) : form.team2;
    if (!team1?.[0] || !team1?.[1] || !team2?.[0] || !team2?.[1]) return;

    await onAddScheduled?.({ team1, team2, court: form.court ?? null, scheduled_at: null });
    const remaining = liveMatches.filter((m) => m.id !== liveId);
    setLiveMatches(remaining);
  }

  /**
   * Abre un partido del fixture como partido en curso. `arrancar` decide si el
   * cronómetro sale corriendo: Empezar sí, Cargar resultado no —ese es el que
   * se usa cuando el partido ya terminó y recién ahí lo cargás—.
   */
  function abrirProgramado(sm, arrancar) {
    // Si ya está abierto, no se duplica: dos toques seguidos —o un toque sobre
    // una tarjeta que quedó vieja en pantalla— abrían otra tarjeta cada vez.
    if (liveMatches.some((m) => m.form?.scheduledId === sm.id) || vivos.some((e) => e.scheduledId === sm.id)) return;
    const base = emptyForm();
    const form = { ...base, court: sm.court ?? null, scheduledId: sm.id };
    if (isPairs) {
      const buscar = (team) => tournament.pairs.find(
        (p) => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0]),
      )?.id ?? '';
      form.team1Pair = buscar(sm.team1);
      form.team2Pair = buscar(sm.team2);
    } else {
      form.team1 = [...sm.team1];
      form.team2 = [...sm.team2];
    }
    if (arrancar) { vivo?.onStart(cuerpoVivo(form)); return; }
    setLiveMatches((prev) => [...prev, { id: genId(), form, timer: EMPTY_TIMER }]);
  }

  function handleCancelMatch(liveId) {
    const cancelado = liveMatches.find((m) => m.id === liveId);
    const remaining = liveMatches.filter((m) => m.id !== liveId);
    setLiveMatches(remaining);
    // "Empezar ahora" anota el partido en el fixture para que sobreviva a cerrar
    // la tarjeta. Si el que cierra es quien lo anotó, se deshace: cancelar tiene
    // que dejar las cosas como estaban.
    if (cancelado?.form?.scheduledCreado && cancelado.form.scheduledId) {
      onDeleteScheduled?.(cancelado.form.scheduledId);
    }
  }

  async function handleSaveMatch(liveId) {
    const liveMatch = liveMatches.find((m) => m.id === liveId);
    if (!liveMatch) return;
    const { form } = liveMatch;

    // A 1 set el marcador son los juegos de ese set; a 3, los sets ganados.
    let s1, s2;
    if (form.sets_format) {
      [s1, s2] = scoreFromSets(form.sets_format, form.sets ?? []);
    } else {
      s1 = parseInt(form.score1);
      s2 = parseInt(form.score2);
    }

    if (isNaN(s1) || isNaN(s2) || s1 < 0 || s2 < 0) return alert("Ingresá un marcador válido");

    let team1, team2;
    if (isPairs) {
      if (!form.team1Pair || !form.team2Pair) return alert("Seleccioná las dos parejas");
      team1 = expandPair(form.team1Pair, tournament.pairs);
      team2 = expandPair(form.team2Pair, tournament.pairs);
    } else {
      team1 = form.team1; team2 = form.team2;
      if (!team1[0] || !team1[1] || !team2[0] || !team2[1]) return alert("Completá los 4 jugadores");
      if (new Set([...team1, ...team2]).size !== 4) return alert("Los jugadores no pueden repetirse");
    }

    const nv = form.sets_format ? visibleSetsCount(form.sets_format, form.sets) : 0;

    const duration = form.duration_seconds ?? null;

    const matchData = {
      team1, team2, score1: s1, score2: s2,
      date: form.date, duration_seconds: duration,
      sets_format: form.sets_format ?? null,
      sets: nv > 0 ? (form.sets ?? []).slice(0, nv) : [],
      court: form.court ?? null,
      // Si salió del fixture, el backend lo saca de ahí al registrarlo.
      scheduledId: form.scheduledId ?? null,
    };

    // ─── Fix bug: limpiar localStorage ANTES del await para evitar restore en remount ───
    const remaining = liveMatches.filter((m) => m.id !== liveId);
    if (remaining.length === 0) {
      localStorage.removeItem(getLiveKey(tournament.id));
    } else {
      localStorage.setItem(getLiveKey(tournament.id), JSON.stringify(remaining));
    }
    setLiveMatches(remaining);

    await onAddMatch(matchData);
  }

  async function handleSaveEdit() {
    if (!editId || !editForm) return;

    // A 1 set el marcador son los juegos de ese set; a 3, los sets ganados.
    let s1, s2;
    if (editForm.sets_format) {
      [s1, s2] = scoreFromSets(editForm.sets_format, editForm.sets ?? []);
    } else {
      s1 = parseInt(editForm.score1);
      s2 = parseInt(editForm.score2);
    }

    if (isNaN(s1) || isNaN(s2) || s1 < 0 || s2 < 0) return alert("Ingresá un marcador válido");

    let team1, team2;
    if (isPairs) {
      if (!editForm.team1Pair || !editForm.team2Pair) return alert("Seleccioná las dos parejas");
      team1 = expandPair(editForm.team1Pair, tournament.pairs);
      team2 = expandPair(editForm.team2Pair, tournament.pairs);
    } else {
      team1 = editForm.team1; team2 = editForm.team2;
      if (!team1[0] || !team1[1] || !team2[0] || !team2[1]) return alert("Completá los 4 jugadores");
      if (new Set([...team1, ...team2]).size !== 4) return alert("Los jugadores no pueden repetirse");
    }

    const nv = editForm.sets_format ? visibleSetsCount(editForm.sets_format, editForm.sets) : 0;
    await onEditMatch(editId, {
      team1, team2, score1: s1, score2: s2, date: editForm.date,
      duration_seconds: editForm.duration_seconds ?? null,
      sets_format: editForm.sets_format ?? null,
      sets: nv > 0 ? (editForm.sets ?? []).slice(0, nv) : [],
      court: editForm.court ?? null,
    });
    setEditId(null);
    setEditForm(null);
  }

  function handleEdit(m) {
    if (isPairs) {
      const pair1 = tournament.pairs?.find(
        (p) => (p.p1 === m.team1[0] && p.p2 === m.team1[1]) || (p.p1 === m.team1[1] && p.p2 === m.team1[0])
      );
      const pair2 = tournament.pairs?.find(
        (p) => (p.p1 === m.team2[0] && p.p2 === m.team2[1]) || (p.p1 === m.team2[1] && p.p2 === m.team2[0])
      );
      setEditForm({ ...emptyForm(), team1Pair: pair1?.id ?? "", team2Pair: pair2?.id ?? "",
        score1: String(m.score1), score2: String(m.score2), date: m.date || localDateStr(),
        duration_seconds: m.duration_seconds ?? null,
        sets_format: m.sets_format ?? null, sets: m.sets ?? [],
        court: m.court ?? null });
    } else {
      setEditForm({ team1: [...m.team1], team2: [...m.team2],
        score1: String(m.score1), score2: String(m.score2), date: m.date || localDateStr(),
        duration_seconds: m.duration_seconds ?? null,
        sets_format: m.sets_format ?? null, sets: m.sets ?? [],
        court: m.court ?? null });
    }
    setEditId(m.id);
  }

  function handleDelete(id) {
    setConfirmDelete(id);
  }

  const sorted = [...tournament.matches]
    .filter((m) => !temporada || m.round === fechaSel)
    .sort(porNumeroDesc(tournament));
  // Lo que está en juego sale de Próximos; lo que se está cargando se abre en su lugar.
  const idsAbiertos = new Set(vivos.map((e) => e.scheduledId).filter(Boolean));
  const ordenFecha = (x) => `${x.scheduled_date ?? '9999'} ${x.scheduled_at ?? '99'}`;
  const programados = (tournament.scheduled_matches ?? [])
    .filter((sm) => !idsAbiertos.has(sm.id))
    .filter((sm) => !temporada || sm.round === fechaSel);
  if (temporada) programados.sort((a, b) => ordenFecha(a).localeCompare(ordenFecha(b)) || (a.position ?? 0) - (b.position ?? 0));
  const libres = temporada && fecha ? libresDeFecha(tournament, fecha.number) : [];
  const esUltimaFecha = !!fecha && fecha.number === fechas[fechas.length - 1]?.number;
  // El partido del que mira, para que el fixture le resuelva cuál es el suyo.
  const esMio = (sm) => myPlayerIds.length > 0
    && [...sm.team1, ...sm.team2].some((id) => myPlayerIds.includes(id));
  const idsProgramados = new Set(programados.map((sm) => sm.id));

  const renderBorrador = (liveMatch) => (
    <div key={liveMatch.id} id={`borrador-${liveMatch.id}`} className="scroll-mt-24">
      <MatchForm
        form={liveMatch.form}
        setForm={(updater) => handleFormChange(liveMatch.id, updater)}
        tournament={tournament}
        onSave={() => handleSaveMatch(liveMatch.id)}
        onCancel={() => handleCancelMatch(liveMatch.id)}
        isEditing={false}
        timerState={EMPTY_TIMER}
        onTimerChange={(t) => { if (t?.startedAt) empezarAhora(liveMatch.id); }}
        onEmpezar={() => empezarAhora(liveMatch.id)}
        onProgramar={() => programarDesdeForm(liveMatch.id)}
      />
    </div>
  );
  const renderProgramar = (sm) => (
    <ScheduleForm
      key={sm?.id ?? 'nuevo'}
      tournament={tournament}
      scheduled={sm}
      fecha={temporada ? fecha : null}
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
      {confirmDeshacer && fecha && (
        <Modal
          title={`Deshacer la fecha ${fecha.number}`}
          message="Se borran la fecha y sus partidos programados. No hay partidos jugados, así que no se pierde ningún resultado."
          confirmText="Deshacer"
          confirmDanger
          onConfirm={async () => { const n = fecha.number; setConfirmDeshacer(false); setArmando(null); await onDeleteFecha(n); }}
          onCancel={() => setConfirmDeshacer(false)}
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
      <div className="flex justify-between items-center gap-2 flex-wrap mb-4">
        <h2 className="m-0 font-condensed font-semibold text-[15px] text-white">Partidos</h2>
        <div className="flex gap-2 flex-wrap justify-end min-w-0">
          {hayCalendario(tournament) && (
            <button
              onClick={() => setShareFixture(true)}
              title="Compartir el calendario"
              aria-label="Compartir el calendario"
              className="inline-flex items-center gap-2 bg-transparent text-content border border-border-strong px-3 py-2.5 font-sans text-[13px] cursor-pointer rounded-sm hover:text-white transition-colors"
            >
              <Share2 size={15} /> Compartir
            </button>
          )}
          {canEdit && (!temporada || fecha) && (
            <button
              onClick={() => setScheduling({ nuevo: true })}
              title="Programar un partido"
              className="inline-flex items-center gap-2 bg-transparent text-content border border-border-strong px-3.5 py-2.5 font-sans text-[12.5px] cursor-pointer rounded-sm hover:text-white hover:border-soft transition-colors whitespace-nowrap"
            >
              <CalendarPlus size={14} /> Programar
            </button>
          )}
          {canEdit && !temporada && (
            <button
              onClick={addNewMatch}
              className="bg-brand text-base border-0 px-5 py-2.5 font-condensed font-bold text-[13px] tracking-wide cursor-pointer rounded-sm whitespace-nowrap"
            >
              + NUEVO PARTIDO
            </button>
          )}
        </div>
      </div>

      {temporada && (
        <FechaBar
          tournament={tournament}
          selected={fechaSel}
          onSelect={(n) => { setFechaSel(n); setArmando(null); }}
          onArmar={canEdit && !sinGrupos && !tournament.bracket ? () => setArmando('nueva') : null}
        />
      )}

      {temporada && armando && (
        <ArmarFecha
          key={armando === 'nueva' ? 'nueva' : `editar-${fecha?.number}`}
          tournament={tournament}
          fecha={armando === 'editar' ? fecha : null}
          esUltima={esUltimaFecha}
          onPreview={onPreviewFecha}
          onSave={async (number, body) => {
            const res = await onSaveFecha(number, body);
            setArmando(null);
            if (res?.fecha) setFechaSel(res.fecha.number);
          }}
          onDelete={() => setConfirmDeshacer(true)}
          onCancel={() => { if (armando === 'nueva') descartarFecha(tournament); setArmando(null); }}
        />
      )}

      {temporada && !fecha && !armando && (
        <div className="text-center text-dim py-10 px-5 font-sans leading-relaxed">
          {sinGrupos
            ? <>Primero se arman los grupos.{canEdit && <><br />Andá a la solapa <span className="text-white font-semibold">Grupos</span> para sortearlos.</>}</>
            : canEdit
            ? <>Todavía no hay fechas.<br />Tocá <span className="text-white font-semibold">+ Fecha 1</span> para armar la primera.</>
            : <>Todavía no hay fechas armadas.</>}
        </div>
      )}

      {temporada && fecha && (
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex flex-col min-w-0">
            <h3 className="m-0 text-[15px] font-bold text-white">Fecha {fecha.number}</h3>
            <span className="text-[13px] text-soft">{rangoDeFecha(fecha)}</span>
          </div>
          {canEdit && armando !== 'editar' && (
            <button
              type="button" onClick={() => setArmando('editar')}
              className="inline-flex items-center gap-1.5 shrink-0 min-h-[36px] px-3 rounded-sm border border-border-strong bg-transparent text-content text-[13px] cursor-pointer hover:text-white"
            >
              <Pencil size={13} /> Editar fecha
            </button>
          )}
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
      {canEdit && liveMatches.filter((lm) => !idsProgramados.has(lm.form?.scheduledId)).map(renderBorrador)}

      {scheduling?.nuevo && renderProgramar(null)}

      {/* PRÓXIMOS — lo que todavía no se jugó. Para el que viene a jugar es la
          respuesta a "¿contra quién y en qué cancha?"; para el organizador, la
          lista de la que va cargando resultados. */}
      {programados.length > 0 && (
        <div className="mb-5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="text-[13px] font-bold text-white shrink-0">Próximos</span>
            <span className="flex-1 h-px bg-border" />
            <span className="text-[12px] text-secondary shrink-0">
              {programados.length} {programados.length === 1 ? 'programado' : 'programados'}
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {programados.map((sm) => {
              const borrador = canEdit && liveMatches.find((lm) => lm.form?.scheduledId === sm.id);
              if (borrador) return renderBorrador(borrador);
              if (scheduling?.id === sm.id) return renderProgramar(sm);
              return <ScheduledCard
                key={sm.id}
                match={sm}
                tournament={tournament}
                isOwner={canEdit}
                esMio={esMio(sm)}
                onEmpezar={() => abrirProgramado(sm, true)}
                onCargar={() => abrirProgramado(sm, false)}
                onEdit={() => setScheduling(sm)}
                onDelete={() => setConfirmUnschedule(sm.id)}
              />;
            })}
          </div>
        </div>
      )}

      {sorted.length > 0 && programados.length > 0 && (
        <div className="flex items-center gap-2.5 mb-2.5">
          <span className="text-[13px] font-bold text-white shrink-0">Jugados</span>
          <span className="flex-1 h-px bg-border" />
          <span className="text-[12px] text-secondary shrink-0">{sorted.length}</span>
        </div>
      )}

      {temporada && !fecha ? null : sorted.length === 0 ? (
        <div className="text-center text-dim py-10 px-5 font-sans leading-loose">
          {programados.length > 0
            ? <>Todavía no se jugó ninguno de los partidos programados.</>
            : temporada
              ? <>Esta fecha no tiene partidos.</>
              : <>No hay partidos registrados todavía.<br />¡Jugá el primero!</>}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Agrupados por día, con un título (auditoría UI). */}
          {groupMatchesByDate(sorted).map((g) => (
            <section key={g.key} className="flex flex-col gap-2.5">
              <h3 className="m-0 text-[13px] font-bold text-white">{g.label}</h3>
              {g.items.map((m) =>
                editId === m.id && editForm ? (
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
                  <MatchCard key={m.id} match={m} tournament={tournament} isOwner={canEdit}
                    onEdit={() => handleEdit(m)} onDelete={() => handleDelete(m.id)} />
                )
              )}
            </section>
          ))}
        </div>
      )}

      {libres.length > 0 && (
        <p className="m-0 mt-4 text-[13px] text-soft">
          {libres.length === 1 ? 'Libre esta fecha: ' : 'Sin jugar esta fecha: '}
          <span className="text-white font-semibold">
            {libres.map((p) => getPairLabel(p.id, tournament.pairs, tournament.players)).join(' · ')}
          </span>
        </p>
      )}
    </div>
  );
}
