import { useState, useEffect, lazy, Suspense } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check, Trophy, Settings, Flame, ChartNoAxesCombined, X, List, Split, Users, Eye, Ticket, LayoutGrid, Medal, Award, Info,
} from "lucide-react";
import InfoTab from "./InfoTab";
import ResumenTab from "./ResumenTab";
import CanchasAhora from "./CanchasAhora";
import AntesDeArrancar from "./AntesDeArrancar";
import {
  countPlayed, isDraftTournament, isLive, managementWarnings,
  tournamentDisplayStatus, TOURNAMENT_STATUS_META,
  AMERICANO_MIN_PAIRS, LIGA_MIN_PLAYERS, isPreviaComplete, myPlayerIds as idsDelUsuario,
} from "../../utils/helpers";
import { useAuth } from "../../context/useAuth";
import Standings from "../Standings/Standings";
import Matches from "../Matches/Matches";
// Sólo se monta al abrir la pestaña: importarlo estático arrastraba los
// 111 KB de Recharts a toda visita del torneo.
const Stats = lazy(() => import("../Stats/Stats"));
import Management from "../Management/Management";
import Previa from "../Americano/Previa";
import Bracket from "../Americano/Bracket";
import PhotoGallery from "../Photos/PhotoGallery";
import InstagramPosts from "../Photos/InstagramPosts";
import Btn from "../shared/Btn";
import ShareModal from "../shared/ShareModal";
import QrModal from "../shared/QrModal";
import FinishTournamentModal from "../shared/FinishTournamentModal";
import TournamentHero from "../Main/TournamentHero";
import ReadonlyFechas from "../Spectator/ReadonlyFechas";
import { esTemporada } from "../../utils/fechas";
import {
  TvOverlay, LiveTicker, SpectatorLive, ReadonlyMatches, ReadonlyPlayers,
} from "../Spectator/SpectatorParts";
import { resolveSignup } from "../../utils/signup";
import { api } from "../../utils/api";
import RegistrationCard from "../Registration/RegistrationCard";
import RegistrationsPanel from "../Registration/RegistrationsPanel";
import PremiosCard from "../Copa/PremiosCard";
import { esCopa as esCopaDe, esCopaZonas, copaMinPairs, gruposArmados } from "../../utils/copa";
import ArmarCuadro from "../Copa/ArmarCuadro";
import AdRail from '../shared/AdRail'
import AdInline from '../shared/AdInline'
// La solapa Grupos solo existe en la copa: se carga al abrirla.
const CopaGrupos = lazy(() => import("../Copa/CopaGrupos"));

// Marca de "hay algo para revisar" en la pestaña de gestión.
function WarningMark({ className = "", count }) {
  const label = count === 1 ? '1 aviso en gestión' : `${count} avisos en gestión`;
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-full bg-amber-500 text-black font-condensed font-bold text-[10px] leading-none ${className}`}
    >
      !
    </span>
  );
}

// Las solapas dependen del formato y de si podés gestionar. El que sólo mira no
// tiene GESTIÓN; a cambio tiene JUGADORES, que al organizador le vive dentro de
// gestión.
// Chip junto al título con la relación del que mira con el torneo.
function miEstadoDe(e) {
  if (!e) return null;
  if (e.status === 'approved') return { label: 'Inscripto', tone: 'green' };
  if (e.status === 'pending')  return { label: 'Inscripción pendiente', tone: 'amber' };
  if (e.status === 'waitlist') return { label: 'En lista de espera', tone: 'cyan' };
  if (e.inTournament) return { label: 'Jugás este torneo', tone: 'green' };
  return null;
}

// CUADRO aparece cuando hay cuadro o la previa ya terminó (para generarlo):
// antes era una solapa vacía en la barra de abajo (auditoría UI).
function tabsDe({ esAmericano, esCopa, copaZonas, puedeGestionar, conCuadro, conPlata, terminado = false, arranco = false }) {
  const tabs = [];
  if (terminado) tabs.push({ id: 'resumen', label: 'RESUMEN', corto: 'Resumen', icon: Award });
  if (!puedeGestionar && !arranco && !terminado) tabs.push({ id: 'info', label: 'INFO', corto: 'Info', icon: Info });
  if (esCopa) {
    // Copa con grupos: grupos y fechas, y el cuadro al final. Copa de cuadro: solo el cuadro.
    if (copaZonas) {
      tabs.push({ id: 'standings', label: 'GRUPOS', corto: 'Grupos', icon: LayoutGrid });
      tabs.push({ id: 'matches', label: 'PARTIDOS', corto: 'Partidos', icon: Flame });
      if (conCuadro) tabs.push({ id: 'bracket', label: 'PLAYOFFS', corto: 'Playoffs', icon: Split });
      if (conPlata) tabs.push({ id: 'plata', label: 'COPA DE PLATA', corto: 'Plata', icon: Medal });
    } else {
      tabs.push({ id: 'bracket', label: 'CUADRO', corto: 'Cuadro', icon: Split });
    }
  } else {
    tabs.push({ id: 'standings', label: 'TABLA', corto: 'Tabla', icon: Trophy });
  }
  if (esCopa) {
    // Nada más: las solapas comunes van abajo.
  } else if (esAmericano) {
    tabs.push({ id: 'matches', label: 'PREVIA',  corto: 'Previa', icon: List });
    if (conCuadro) tabs.push({ id: 'bracket', label: 'CUADRO',  corto: 'Cuadro', icon: Split });
  } else {
    tabs.push({ id: 'matches', label: 'PARTIDOS', corto: 'Partidos', icon: Flame });
    if (conCuadro) tabs.push({ id: 'bracket', label: 'PLAYOFFS', corto: 'Playoffs', icon: Split });
  }
  if (!puedeGestionar) tabs.push({ id: 'players', label: 'JUGADORES', corto: 'Jugadores', icon: Users });
  tabs.push({ id: 'stats', label: 'ESTADÍSTICAS', corto: 'Stats', icon: ChartNoAxesCombined });
  if (puedeGestionar) tabs.push({ id: 'registrations', label: 'INSCRIPCIONES', corto: 'Inscriptos', icon: Ticket });
  if (puedeGestionar) tabs.push({ id: 'management', label: 'GESTIÓN', corto: 'Gestión', icon: Settings });
  if (!puedeGestionar && (arranco || terminado)) tabs.push({ id: 'info', label: 'INFO', corto: 'Info', icon: Info });
  return tabs;
}

/**
 * La página de un torneo. Una sola, en dos modos.
 *
 * Antes eran dos: el organizador veía Main y al que no podía gestionar se lo
 * redirigía a ReadonlyView, con su propio encabezado, sus propias solapas y su
 * propia idea de qué es un partido jugado. Cada arreglo había que hacerlo dos
 * veces, y cuando no, las dos vistas se separaban un poco más.
 *
 * Acá el modo lo decide `puedeGestionar`: lo mismo se muestra, y lo que se puede
 * tocar cambia. Las dos rutas —la del organizador y el link público— montan esta
 * misma página; lo único que cambia es de dónde salen los datos.
 */
export default function TournamentPage({
  tournament, groupId, canManage: puedeGestionar,
  groupName, groupEmojis = [], groupIsPublic = true, groupOwnerIsPremium = false, owner = null,
  shareUrl,
  // Modo organizador: todo lo que se puede tocar. Nulo para el que sólo mira.
  acciones = null,
  // Modo espectador: la barra de refresco y los carteles de sumarse/inscribirse.
  espectador = null,
  // Datos del club para el encabezado del Modo TV.
  club = null,
  // ?tv=1 entra directo: es el enlace que se pega en la pantalla del club.
  tvInicial = false,
  myPlayerIds = [],
}) {
  const navigate = useNavigate();
  // ?tab=registrations llega desde el aviso de inscripción nueva.
  const [tab, setTab] = useState(() => {
    try { return new URLSearchParams(window.location.search).get('tab'); } catch { return null; }
  });
  const [shareOpen, setShareOpen] = useState(false);
  const [pedidoNuevo, setPedidoNuevo] = useState(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [finishModal, setFinishModal] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [tvMode, setTvMode] = useState(tvInicial);
  const [tvPaused, setTvPaused] = useState(false);
  const [tvStep, setTvStep] = useState(0);
  // Estado de la inscripción del que mira: lo trae RegistrationCard.
  const [miInscripcion, setMiInscripcion] = useState(() => (tournament.viewer
    ? { status: tournament.viewer.registration?.status ?? null, inTournament: !!tournament.viewer.in_tournament }
    : null));
  const { user } = useAuth() ?? {};
  // Inscripciones pendientes: la marca de la solapa INSCRIPCIONES.
  const [pendientes, setPendientes] = useState(0);
  useEffect(() => {
    if (!puedeGestionar) return;
    api.registrations.list(tournament.id)
      .then((d) => setPendientes(d.summary?.pending ?? 0))
      .catch(() => {});
  }, [puedeGestionar, tournament.id]);

  const esAmericano = tournament.format === 'americano';
  const esCopa = esCopaDe(tournament);
  const copaZonas = esCopaZonas(tournament);
  const isPairs = esAmericano || esCopa || tournament.mode === 'pairs';
  // En la copa con grupos, PLAYOFFS aparece con los grupos armados: ahí se arman los cruces.
  const conCuadro = !!tournament.bracket || (esAmericano && isPreviaComplete(tournament)) || (copaZonas && gruposArmados(tournament));
  const terminado = tournament.status === 'finished';
  const arranco = countPlayed(tournament) > 0 || isLive(tournament) || !!tournament.bracket;
  const TABS = tabsDe({ esAmericano, esCopa, copaZonas, puedeGestionar, conCuadro, conPlata: !!tournament.bracket_plata, terminado, arranco });
  // Una solapa que no existe para este usuario (por ejemplo, del link) cae en la de siempre.
  const porDefecto = terminado ? 'resumen' : (!puedeGestionar && !arranco) ? 'info' : (esAmericano ? 'matches' : TABS[0].id);
  const activeTab = (tab && TABS.some((t) => t.id === tab)) ? tab : porDefecto;
  if (pedidoNuevo && activeTab !== 'matches') setPedidoNuevo(null);
  const canEditMatches = puedeGestionar && tournament.status !== 'finished';

  const playedCount = countPlayed(tournament);
  // Partidos programados sin resultado. Viven en su propia tabla para no
  // contaminar los quince criterios de "jugado" que ya recorren la app.
  const scheduled = tournament.scheduled_matches ?? [];
  // Plantel oculto (el que mira no organiza y el torneo no empezó): la lista
  // viene vacía a propósito, no es un borrador.
  const isDraft = !tournament.roster_hidden && isDraftTournament({
    format: tournament.format,
    pairCount: esCopa ? tournament.pairs.filter((p) => p.status !== 'withdrawn').length : tournament.pairs.length,
    playerCount: tournament.players.filter((p) => !p.removed).length,
    copaConfig: tournament.copa_config,
  });
  const warningCount = puedeGestionar ? managementWarnings(tournament).length : 0;
  const statusMeta = TOURNAMENT_STATUS_META[tournamentDisplayStatus({
    status: tournament.status, hasLiveMatch: isLive(tournament), hasPlayed: playedCount > 0, isDraft,
  })];
  // Borrador: qué falta para arrancar, en una frase (auditoría UI).
  const activos = tournament.players.filter((p) => !p.removed).length;
  const porParejas = esAmericano || esCopa;
  const faltan = esAmericano ? AMERICANO_MIN_PAIRS - tournament.pairs.length
    : esCopa ? copaMinPairs(tournament.copa_config) - tournament.pairs.filter((p) => p.status !== 'withdrawn').length
    : LIGA_MIN_PLAYERS - activos;
  const draftText = isDraft && faltan > 0
    ? `Falta${faltan === 1 ? '' : 'n'} ${faltan} ${porParejas ? (faltan === 1 ? 'pareja' : 'parejas') : (faltan === 1 ? 'jugador' : 'jugadores')} para arrancar`
    : null;
  // La cinta y la barra de "Actualizado" sólo sirven con el torneo en curso.
  const enJuegoAhora = (Array.isArray(tournament.live_match) ? tournament.live_match : []).some((m) => m?.startedAt != null);
  const enCurso = tournament.status !== 'finished';

  // El torneo puede traer la inscripción ya resuelta (la resuelve el servidor);
  // si no, se arma acá con lo de la categoría.
  const signup = tournament.signup ?? resolveSignup(tournament, {
    signup_open: tournament.group_signup_open,
    signup_price: tournament.group_signup_price,
    signup_price_unit: tournament.group_signup_price_unit,
  });

  const enlace = shareUrl ?? (typeof window !== 'undefined' ? window.location.href : '');

  // ── Modo TV ────────────────────────────────────────────────────────────────
  // La secuencia depende del formato y de cuánto se jugó: con uno o dos partidos
  // los destacados son ruido, así que estadísticas entra recién a partir de tres.
  const tvSequence = (() => {
    const seq = [
      { screen: 'standings', label: 'TABLA DE POSICIONES', duration: 10000 },
      { screen: 'live', label: 'PARTIDOS EN VIVO', duration: 10000 },
    ];
    if (playedCount >= 3) seq.push({ screen: 'stats', label: 'ESTADÍSTICAS', duration: 12000 });
    if (tournament.bracket) seq.push({ screen: 'bracket', label: esAmericano ? 'CUADRO' : 'PLAYOFFS', duration: 20000 });
    return seq;
  })();
  const pasoTv = tvStep >= tvSequence.length ? 0 : tvStep;
  const avanzarTv = (d) => setTvStep((s) => (((s + d) % tvSequence.length) + tvSequence.length) % tvSequence.length);
  function toggleTv() {
    setTvMode((v) => {
      const next = !v;
      if (next) { setTvStep(0); setTvPaused(false); }
      return next;
    });
  }

  // Para el que no organiza: en la tarjeta del encabezado hasta que el torneo arranca, después en una fila debajo.
  const inscripcionArriba = !puedeGestionar && !arranco && !terminado;
  const tarjetaInscripcion = (
    <RegistrationCard tournament={tournament} groupName={groupName} signup={signup} franja={!inscripcionArriba} onEstado={setMiInscripcion} />
  );
  const cobroTxt = !(Number(signup.price) > 0) ? null
    : !tournament.owner_mp_connected ? 'Mercado Pago sin vincular'
      : tournament.signup_online ? 'cobra por la app' : 'sin cobro por la app';
  const irATab = (id) => { setTvMode(false); setTab(id); };
  // Canchas ahora en una cancha libre: abre un partido nuevo en esa cancha.
  const cargarEnCancha = (court) => {
    const n = Date.now();
    setPedidoNuevo({ court, n });
    irATab('matches');
    setTimeout(() => document.getElementById(`borrador-c${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
  };

  return (
    <div className="bg-base text-content font-sans pb-15">
      <TournamentHero
        tournament={tournament}
        groupId={groupId ?? tournament.group_id}
        groupName={groupName}
        groupEmojis={groupEmojis}
        groupIsPublic={groupIsPublic}
        owner={owner}
        isOwner={puedeGestionar}
        playedCount={playedCount}
        scheduledCount={scheduled.length}
        statusMeta={statusMeta}
        draft={draftText}
        miEstado={inscripcionArriba && miInscripcion?.status ? null : miEstadoDe(miInscripcion)}
        inscripcion={inscripcionArriba ? tarjetaInscripcion : null}
        myIds={[...idsDelUsuario(tournament, user?.username)]}
        isPairs={isPairs}
        signup={signup}
        tvActivo={tvMode}
        onEditName={() => { setNameInput(tournament.name); setEditingName(true); }}
        onShare={() => setShareOpen(true)}
        onQr={() => setQrOpen(true)}
        onTv={toggleTv}
        onSpectator={() => window.open(enlace, '_blank', 'noopener')}
        onManage={() => irATab('management')}
        onTab={irATab}
        pendientes={pendientes}
        vivo={canEditMatches ? acciones?.vivo : null}
        onFotos={() => document.getElementById('fotos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
      />

      {/* El nombre se edita en el lugar donde se lee. */}
      {editingName && puedeGestionar && (
        <div className="px-5 sm:px-6 pt-3 flex items-center gap-2">
          <input
            autoFocus
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { acciones?.onUpdateName?.(nameInput); setEditingName(false); }
              if (e.key === 'Escape') setEditingName(false);
            }}
            aria-label="Nombre del torneo"
            className="bg-surface border border-border-mid text-white px-2.5 py-1 font-condensed font-bold text-[24px] tracking-wide rounded-sm outline-none flex-1 min-w-0 max-w-md"
          />
          <Btn variant="primary" size="sm" icon={Check}
            onClick={() => { acciones?.onUpdateName?.(nameInput); setEditingName(false); }} />
          <Btn size="sm" onClick={() => setEditingName(false)} icon={X} />
        </div>
      )}

      {/* Barra del espectador: cuándo se actualizó y cuánto falta para el próximo
          refresco. El organizador no la necesita — sus cambios son suyos. */}
      {espectador && enCurso && (
        <div className="bg-cyan/5 border-b border-cyan/15">
          <div className="h-1 bg-cyan/10 overflow-hidden">
            <div
              key={espectador.barKey}
              className="readonly-progress h-full w-full bg-cyan/50"
              style={{ animationDuration: `${espectador.barDuration}ms` }}
            />
          </div>
          <div className="px-6 py-1.5 flex items-center gap-2 flex-wrap">
            <Eye size={11} className="text-cyan/70" />
            {espectador.ultimaActualizacion}
          </div>
        </div>
      )}

      {esCopa && <PremiosCard tournament={tournament} />}

      {!puedeGestionar && !inscripcionArriba && tarjetaInscripcion}
      {espectador?.joinBanner}
      {espectador && enJuegoAhora && <LiveTicker tournament={tournament} isAmericano={esAmericano} />}

      {puedeGestionar && tournament.status === 'active' && tournament.bracket?.final?.winner_id && (
        <div className="px-6 py-3 border-b border-border bg-surface-alt flex items-center justify-between gap-3">
          <span className="text-muted font-mono text-[12px]">La final fue jugada. ¿Querés cerrar el torneo?</span>
          <Btn variant="primary" size="sm" onClick={() => setFinishModal(true)}>FINALIZAR TORNEO</Btn>
        </div>
      )}

      {/* Solapas arriba también en mobile: abajo va la barra de navegación de la app. */}
      <div className="flex border-b border-border px-2 sm:px-4 items-center overflow-x-auto">
        {TABS.map((t) => (
          <div key={t.id} onClick={() => irATab(t.id)}
            className={`border-0 px-3.5 py-3.5 font-condensed font-bold text-[13px] tracking-wide cursor-pointer border-b-2 rounded-t-md whitespace-nowrap transition-all hover:text-brand ${activeTab === t.id && !tvMode ? 'text-brand border-b-brand bg-brand/10' : 'text-muted border-b-transparent bg-transparent hover:bg-brand/5'}`}>
            <t.icon size={14} className="inline mr-1.5" /><span className="sm:hidden">{t.corto}</span><span className="hidden sm:inline">{t.label}</span>
            {t.id === 'management' && warningCount > 0 && (
              <WarningMark count={warningCount} className="ml-1.5 align-middle" />
            )}
            {t.id === 'registrations' && pendientes > 0 && (
              <span aria-label={`${pendientes} pendientes`} className="ml-1.5 align-middle inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-brand text-black font-condensed font-bold text-[10px]">{pendientes}</span>
            )}
          </div>
        ))}
      </div>

      <div className="p-6">
        {puedeGestionar && !arranco && !terminado && (
          <AntesDeArrancar enGestion={activeTab === 'management'} pasos={[
            { id: 'creado', titulo: 'Torneo creado', detalle: [esAmericano ? 'Americano' : esCopa ? 'Copa' : 'Liga', tournament.club_name].filter(Boolean).join(' · '), hecho: true },
            {
              id: 'insc', titulo: signup.open ? 'Inscripción abierta' : 'Inscripción',
              detalle: pendientes > 0 ? `${pendientes} para aprobar` : signup.open ? ['Recibiendo inscripciones', cobroTxt].filter(Boolean).join(' · ') : 'Cerrada: cargás vos el plantel',
              hecho: pendientes === 0,
              accion: { label: pendientes > 0 ? 'Revisar' : 'Configurar', fn: () => irATab(pendientes > 0 ? 'registrations' : 'management') },
            },
            {
              id: 'plantel', titulo: porParejas || isPairs ? 'Parejas' : 'Jugadores',
              detalle: draftText ?? `${isPairs ? tournament.pairs.length : activos} ${isPairs ? 'cargadas' : 'cargados'}`,
              hecho: !isDraft, accion: { label: 'Cargar', fn: () => irATab('management') },
            },
            {
              id: 'fixture', titulo: esAmericano ? 'Previa armada' : copaZonas ? 'Grupos armados' : 'Fixture',
              detalle: scheduled.length > 0 ? `${scheduled.length} ${scheduled.length === 1 ? 'partido programado' : 'partidos programados'}` : 'Todavía sin partidos programados',
              hecho: scheduled.length > 0 || (tournament.fechas ?? []).length > 0 || (copaZonas && gruposArmados(tournament)),
              accion: { label: 'Armar', fn: () => irATab(copaZonas ? 'standings' : esCopa ? 'bracket' : 'matches') },
            },
          ]} />
        )}
        <AdRail extra={canEditMatches && arranco && !terminado ? <CanchasAhora tournament={tournament} vivo={acciones?.vivo} onCargar={esTemporada(tournament) ? null : cargarEnCancha} /> : null}>
          {activeTab === 'resumen' && (
            <ResumenTab tournament={tournament} onTab={irATab}
              onFotos={() => document.getElementById('fotos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
          )}

          {activeTab === 'info' && (
            <InfoTab tournament={tournament} signup={signup} owner={owner} />
          )}

          {activeTab === 'standings' && (copaZonas ? (
            <Suspense fallback={<div style={{ minHeight: 400 }} />}>
              <CopaGrupos
                tournament={tournament} puedeGestionar={puedeGestionar} acciones={acciones}
                myPairIds={tournament.pairs.filter((p) => myPlayerIds.includes(p.p1) || myPlayerIds.includes(p.p2)).map((p) => p.id)}
              />
            </Suspense>
          ) : <Standings tournament={tournament} />)}

          {activeTab === 'stats' && (
            <Suspense fallback={<div style={{ minHeight: 400 }} />}>
              <Stats tournament={tournament} ownerIsPremium={groupOwnerIsPremium} />
            </Suspense>
          )}

          {activeTab === 'players' && <ReadonlyPlayers tournament={tournament} />}

          {/* PARTIDOS (liga) o PREVIA (americano). El que gestiona carga resultados;
              el que mira ve lo que se está jugando y lo que ya se jugó. */}
          {activeTab === 'matches' && (
            puedeGestionar ? (
              esAmericano ? (
                <Previa
                  tournament={tournament}
                  isOwner={canEditMatches}
                  categoryName={groupName}
                  myPlayerIds={myPlayerIds}
                  onAddMatch={acciones.onAddMatch}
                  onEditMatch={acciones.onEditMatch}
                  onDeleteMatch={acciones.onDeleteMatch}
                  vivo={acciones.vivo}
                  pedidoNuevo={pedidoNuevo}
                  onAddScheduled={acciones.onAddScheduled}
                  onEditScheduled={acciones.onEditScheduled}
                  onDeleteScheduled={acciones.onDeleteScheduled}
                  onGenerateSchedule={acciones.onGenerateSchedule}
                  onGenerateBracket={acciones.onGenerateBracket}
                />
              ) : (
                <Matches
                  tournament={tournament}
                  isOwner={canEditMatches}
                  categoryName={groupName}
                  myPlayerIds={myPlayerIds}
                  onAddMatch={acciones.onAddMatch}
                  onEditMatch={acciones.onEditMatch}
                  onDeleteMatch={acciones.onDeleteMatch}
                  vivo={acciones.vivo}
                  pedidoNuevo={pedidoNuevo}
                  onAddScheduled={acciones.onAddScheduled}
                  onEditScheduled={acciones.onEditScheduled}
                  onDeleteScheduled={acciones.onDeleteScheduled}
                  onPreviewFecha={acciones.onPreviewFecha}
                  onSaveFecha={acciones.onSaveFecha}
                  onDeleteFecha={acciones.onDeleteFecha}
                />
              )
            ) : (
              <>
                <SpectatorLive tournament={tournament} isAmericano={esAmericano} scope="previa" />
                {esTemporada(tournament)
                  ? <ReadonlyFechas tournament={tournament} groupName={groupName} />
                  : <ReadonlyMatches tournament={tournament} groupName={groupName} />}
              </>
            )
          )}

          {activeTab === 'bracket' && esCopa && !tournament.bracket && (
            <ArmarCuadro
              tournament={tournament}
              isOwner={canEditMatches}
              onPropuesta={acciones?.onPropuestaCopa}
              onArmar={acciones?.onArmarCopa}
            />
          )}

          {activeTab === 'bracket' && !(esCopa && !tournament.bracket) && (
            <>
              {!puedeGestionar && (
                <SpectatorLive tournament={tournament} isAmericano={esAmericano} scope="bracket" />
              )}
              <Bracket
                tournament={tournament}
                isOwner={canEditMatches}
                onGenerateBracket={acciones?.onGenerateBracket}
                onUpdateMatch={acciones?.onUpdateBracketMatch}
                onClearMatch={acciones?.onClearBracketMatch}
                onSetBracket={acciones?.onSetBracket}
                onDeleteBracket={acciones?.onDeleteBracket}
                vivo={acciones?.vivo}
                onProgramar={esCopa ? acciones?.onProgramarCruce : undefined}
              />
            </>
          )}

          {activeTab === 'plata' && tournament.bracket_plata && (
            <Bracket
              tournament={tournament}
              cup="plata"
              isOwner={canEditMatches}
              onUpdateMatch={acciones?.onUpdateBracketMatch}
              onClearMatch={acciones?.onClearBracketMatch}
              onSetBracket={acciones?.onSetBracket}
              vivo={acciones?.vivo}
              onProgramar={acciones?.onProgramarCruce}
            />
          )}

          {activeTab === 'registrations' && puedeGestionar && (
            <RegistrationsPanel
              tournament={tournament}
              onTournamentChanged={acciones?.onRefresh}
              onAddPair={acciones?.onAddPair}
              onConfigure={() => irATab('management')}
              onCobros={() => { irATab('management'); setTimeout(() => document.getElementById('cobros')?.scrollIntoView({ block: 'center' }), 50); }}
              onPendingCount={setPendientes}
              onShare={() => setShareOpen(true)}
            />
          )}

          {activeTab === 'management' && puedeGestionar && (
            <Management
              tournament={tournament}
              isOwner={puedeGestionar}
              onAddPlayer={acciones.onAddPlayer}
              onEditPlayer={acciones.onEditPlayer}
              onDeletePlayer={acciones.onDeletePlayer}
              onAddPair={acciones.onAddPair}
              onEditPair={acciones.onEditPair}
              onDeletePair={acciones.onDeletePair}
              onGeneratePlayoffs={async () => { if (await acciones.onGeneratePlayoffs()) irATab('bracket'); }}
              onUpdateLiga={acciones.onUpdateLiga}
              onUploadFlyer={acciones.onUploadFlyer}
              onDeleteFlyer={acciones.onDeleteFlyer}
              onWithdrawPair={acciones.onWithdrawPair}
              onResetScores={acciones.onResetScores}
              onDeleteTournament={async () => {
                await acciones.onDeleteTournament();
                navigate(`/cat/${groupId ?? tournament.group_id}`);
              }}
              onToggleStatus={acciones.onToggleStatus}
              onUpdateMode={acciones.onUpdateMode}
              onUpdateClubEvent={acciones.onUpdateClubEvent}
              onUpdateSignup={acciones.onUpdateSignup}
              onUpdateDatos={acciones.onUpdateDatos}
              onRefresh={acciones.onRefresh}
              onUpdateCopa={acciones.onUpdateCopa}
              onSavePrizes={acciones.onSavePrizes}
              onPrizeWinner={acciones.onPrizeWinner}
              onUpdatePlayerDatos={acciones.onUpdatePlayerDatos}
            />
          )}

          {/* Fotos cuando el torneo arrancó: antes de que haya jugadores el botón
              competía con la acción principal (auditoría UI). */}
          {(tournament.status === 'finished' || playedCount > 0 || isLive(tournament)) && (
            <div id="fotos" className="scroll-mt-4">
              <PhotoGallery
                tournamentId={tournament.id}
                isOwner={puedeGestionar}
                isPremium={groupOwnerIsPremium}
                canUpload={puedeGestionar}
              />
            </div>
          )}
          {(tournament.status === 'finished' || playedCount > 0 || isLive(tournament)) && (
            <InstagramPosts tournamentId={tournament.id} isOwner={puedeGestionar} isPremium={groupOwnerIsPremium} />
          )}
          {!puedeGestionar && <AdInline />}
        </AdRail>
      </div>

      {tvMode && (
        <TvOverlay
          tournament={tournament}
          isAmericano={esAmericano}
          club={club}
          groupName={groupName}
          groupEmojis={groupEmojis}
          seq={tvSequence}
          step={pasoTv}
          paused={tvPaused}
          onTogglePause={() => setTvPaused((v) => !v)}
          onPrev={() => avanzarTv(-1)}
          onNext={() => avanzarTv(1)}
          onBarEnd={() => { if (!tvPaused) avanzarTv(1); }}
          onExit={() => setTvMode(false)}
          soundOn={espectador?.soundOn ?? false}
          onToggleSound={espectador?.onToggleSound}
          playedCount={playedCount}
          joinBanner={espectador?.joinBanner}
          signupBanner={espectador?.signupBanner}
        />
      )}

      {shareOpen && (
        <ShareModal
          tournamentName={tournament.name}
          categoryName={groupName}
          clubName={tournament.club_name ?? club?.name}
          url={enlace}
          onClose={() => setShareOpen(false)}
        />
      )}

      {finishModal && puedeGestionar && (
        <FinishTournamentModal
          tournament={tournament}
          onConfirm={() => { acciones?.onToggleStatus?.(); setFinishModal(false); }}
          onCancel={() => setFinishModal(false)}
        />
      )}

      {qrOpen && (
        <QrModal
          tournamentName={tournament.name}
          categoryName={groupName}
          url={enlace}
          onClose={() => setQrOpen(false)}
        />
      )}
    </div>
  );
}
