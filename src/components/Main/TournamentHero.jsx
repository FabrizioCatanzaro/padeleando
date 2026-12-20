import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft, Pencil, Share2, Eye, QrCode, Tv, Lock, User, Link2, FileText, CalendarDays, MapPin, Play, Trophy, Image as ImageIcon,
} from 'lucide-react';
import {
  fmtHora, tournamentCourts, isDeletedAccount, getPairLabel, canchaTexto, canchaCorta, getTournamentWinners, bracketNodes,
} from '../../utils/helpers';
import { esTemporada, resumenTemporada, diaConMes } from '../../utils/fechas';
import { formatPrice } from '../../utils/signup';
import { levelShort, FORMAT_META } from '../../utils/tournamentCard';
import { liveEntries, setsVivo } from '../../utils/live';
import { numeroDeVivo } from '../../utils/matchNumbers';
import Btn from '../shared/Btn';
import PlayerAvatar from '../shared/PlayerAvatar';
import RulesModal from '../shared/RulesModal';
import FlyerViewer from '../shared/FlyerViewer';
import { LevelTag, FormatPill } from '../shared/tournament/CardBits';
import { LiveClock } from '../Live/LiveMatchCard';
import { cuerpoDesdeProgramado } from '../Live/cuerpoVivo';
import { flyerSrc } from '../../utils/flyer';

const CUPO = { open: 'Hay cupos', few: 'Quedan pocos lugares', full: 'Cupo completo' };
const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const RONDA = { dieciseisavos: '16avos', octavos: 'Octavos', cuartos: 'Cuartos', semis: 'Semifinales', tercer: 'Tercer puesto', final: 'Final' };

function fechaCorta(d) {
  if (!d) return null;
  const date = new Date(`${String(d).slice(0, 10)}T00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return `${DIAS[date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}`;
}

function cierreTxt(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${DIAS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const cldHero = (url, w = 1600) => (url?.includes('/upload/') ? url.replace('/upload/', `/upload/c_fill,g_auto,f_auto,q_auto,w_${w},h_${Math.round(w * 9 / 16)}/`) : url);

// Etiqueta de un equipo (dos ids): la pareja si existe, si no los dos nombres.
function etiquetaEquipo(t, team) {
  const pair = t.pairs?.find((p) => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0]));
  if (pair) return getPairLabel(pair.id, t.pairs, t.players);
  return team.map((id) => t.players.find((p) => p.id === id)?.name ?? '?').join(' & ');
}
const apellidos = (label) => String(label ?? '').split(' & ').map((n) => n.trim().split(' ').slice(-1)[0]).join(' / ');

function proximoProgramado(t) {
  const lista = [...(t.scheduled_matches ?? [])];
  const enJuego = new Set(liveEntries(t).map((e) => e.scheduledId).filter(Boolean));
  const orden = (x) => `${x.scheduled_date ?? '9999'} ${x.scheduled_at ?? '99'} ${String(x.position ?? 0).padStart(4, '0')}`;
  return lista.filter((sm) => !enJuego.has(sm.id)).sort((a, b) => orden(a).localeCompare(orden(b)))[0] ?? null;
}

function faseActual(t) {
  if (t.bracket) {
    const pendiente = bracketNodes(t.bracket).find((m) => m.winner_id == null && m.pair1_id && m.pair2_id);
    if (pendiente) return RONDA[pendiente.phase] ?? 'Cuadro';
    return 'Cuadro';
  }
  if (esTemporada(t)) {
    const n = (t.fechas ?? []).length;
    return n ? `Fecha ${n}` : 'Sin fechas';
  }
  if (t.format === 'americano') return 'Previa';
  if (t.format === 'copa') return 'Grupos';
  return 'Tabla';
}

function minutos(seg) {
  if (!seg) return null;
  const m = Math.round(seg / 60);
  if (m === 0) return 'menos de 1 min';
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
}

function ShareMenu({ isOwner, onShare, onQr, onTv, onSpectator }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const cerrar = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', cerrar);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', cerrar); document.removeEventListener('keydown', esc); };
  }, [open]);
  const item = (Icon, label, fn) => (
    <button
      type="button" role="menuitem"
      onClick={() => { setOpen(false); fn?.(); }}
      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 bg-transparent border-0 text-left text-[14px] text-content hover:bg-surface-alt hover:text-white cursor-pointer"
    >
      <Icon size={16} className="shrink-0 text-soft" /> {label}
    </button>
  );
  return (
    <div ref={ref} className="relative">
      <Btn variant="primary" size="sm" icon={Share2} onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        Compartir
      </Btn>
      {open && (
        <div role="menu" className="absolute right-0 top-full mt-2 z-50 min-w-56 py-1.5 bg-surface border border-border-strong rounded-xl shadow-xl">
          {item(Link2, 'Compartir link', onShare)}
          {item(QrCode, 'Código QR', onQr)}
          {item(Tv, 'Modo TV', onTv)}
          {isOwner && item(Eye, 'Ver como jugador', onSpectator)}
        </div>
      )}
    </div>
  );
}

const Lbl = ({ children, className = '' }) => (
  <span className={`font-sans font-semibold text-[11px] tracking-[0.09em] uppercase text-secondary ${className}`}>{children}</span>
);
const Grande = ({ children }) => (
  <span className="font-condensed font-extrabold text-[30px] sm:text-[34px] leading-none text-white tracking-tight">{children}</span>
);
const Barra = ({ pct, tono = 'bg-green' }) => (
  <div className="h-2 rounded-full bg-surface-alt overflow-hidden" aria-hidden="true">
    <div className={`h-full rounded-full ${tono} transition-[width] duration-500`} style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
  </div>
);

// La tarjeta de la derecha cambia con el estado del torneo y con quién mira.
function TarjetaEstado({ estado, t, isOwner, signup, ctx, acc }) {
  if (estado === 'insc' && !isOwner) {
    const precio = formatPrice(signup?.price, signup?.unit);
    return (
      <>
        <div className="flex items-baseline justify-between gap-3">
          <Lbl>Inscripción</Lbl>
          {signup?.availability && <span className="text-[12px] font-bold text-cyan">{CUPO[signup.availability]}</span>}
        </div>
        <Grande>{precio ? precio.replace(/ por .*/, '') : 'Abierta'}</Grande>
        {precio && precio !== 'Gratis' && <span className="text-[13px] text-soft -mt-2">{precio.replace(/^\S+ /, '')}</span>}
        {ctx.cierre && <span className="text-[13px] text-soft">Cierra el {ctx.cierre}</span>}
        {signup?.availability !== 'full' && (
          <Btn variant="primary" onClick={acc.onInscribirme} full className="min-h-11 !rounded-xl">Inscribirme</Btn>
        )}
        {signup?.online && <span className="text-[12px] text-muted text-center">Pago online · reintegro total si cancelás</span>}
      </>
    );
  }
  if (estado === 'insc' || estado === 'previo') {
    const capRaw = signup?.capacity ?? null;
    // El cupo puede estar en jugadores o en parejas: se muestra en la unidad que se cuenta.
    const cap = capRaw == null ? null
      : ctx.porParejas && signup?.capacity_unit === 'player' ? Math.floor(capRaw / 2)
      : !ctx.porParejas && signup?.capacity_unit !== 'player' ? capRaw * 2
      : capRaw;
    const n = ctx.inscriptos;
    return (
      <>
        <div className="flex items-baseline justify-between gap-3">
          <Lbl>{ctx.porParejas ? 'Parejas cargadas' : 'Jugadores cargados'}</Lbl>
          {ctx.cierre && <span className="text-[12px] text-secondary">cierra {ctx.cierre}</span>}
        </div>
        <div className="flex items-baseline gap-2"><Grande>{n}</Grande>{cap != null && <span className="font-condensed font-semibold text-[16px] text-muted">/ {cap}</span>}</div>
        {cap != null && <Barra pct={(n / cap) * 100} tono="bg-cyan" />}
        {ctx.pendientes > 0 && (
          <button type="button" onClick={() => acc.onTab('registrations')}
            className="flex items-center justify-between gap-3 min-h-11 px-3.5 rounded-xl border border-brand/30 bg-brand/8 text-left cursor-pointer hover:border-brand/60">
            <span className="text-[14px] font-semibold text-white">{ctx.pendientes} {ctx.pendientes === 1 ? 'inscripción' : 'inscripciones'} para aprobar</span>
            <span className="text-[13px] font-bold text-brand">Revisar</span>
          </button>
        )}
        {ctx.draft && <span className="text-[13px] font-semibold text-brand">{ctx.draft}</span>}
        <Btn variant={ctx.pendientes > 0 ? 'secondary' : 'primary'} onClick={acc.onManage} full className="min-h-11 !rounded-xl">
          {ctx.draft ? (ctx.porParejas ? 'Cargar parejas' : 'Cargar jugadores') : 'Gestionar el torneo'}
        </Btn>
      </>
    );
  }
  if (estado === 'curso') {
    const prox = ctx.proximo;
    return (
      <>
        <div className="flex items-baseline justify-between gap-3">
          <Lbl>Progreso</Lbl>
          <span className="text-[12px] text-secondary">{ctx.fase}</span>
        </div>
        <div className="flex items-baseline gap-2">
          <Grande>{ctx.jugados}</Grande>
          <span className="font-condensed font-semibold text-[15px] text-muted">{ctx.total > ctx.jugados ? `de ${ctx.total} partidos` : ctx.jugados === 1 ? 'partido' : 'partidos'}</span>
        </div>
        {ctx.total > ctx.jugados && <Barra pct={(ctx.jugados / ctx.total) * 100} />}
        {prox && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-alt border border-border-mid">
            <span className="font-condensed font-bold text-[15px] text-cyan tabular-nums shrink-0">{prox.scheduled_at ? fmtHora(prox.scheduled_at) : 'Sigue'}</span>
            <span className="text-[13px] leading-snug min-w-0">
              <span className="text-content">{[diaConMes(prox.scheduled_date), prox.court != null && canchaTexto(t, prox.court)].filter(Boolean).join(' · ') || 'Próximo'}</span><br />
              <span className="text-secondary">{apellidos(etiquetaEquipo(t, prox.team1))} vs {apellidos(etiquetaEquipo(t, prox.team2))}</span>
            </span>
          </div>
        )}
        {isOwner && prox && acc.vivo && (
          <Btn variant="primary" icon={Play} onClick={() => acc.empezar(prox)} full className="min-h-11 !rounded-xl">Empezar el próximo</Btn>
        )}
        {isOwner && !prox && <Btn variant="secondary" onClick={() => acc.onTab('matches')} full className="min-h-11 !rounded-xl">Cargar un partido</Btn>}
      </>
    );
  }
  if (estado === 'vivo') {
    return (
      <>
        <div className="flex items-center justify-between gap-3">
          <Lbl className="!text-danger inline-flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-danger animate-pulse motion-reduce:animate-none" aria-hidden="true" />Se está jugando</Lbl>
          <span className="text-[12px] text-secondary">{ctx.vivos.length} {ctx.vivos.length === 1 ? 'partido' : 'partidos'}</span>
        </div>
        {ctx.vivos.slice(0, 3).map((e) => {
          const sets = setsVivo(e);
          const games = (k) => (
            <span className="flex gap-2 font-condensed tabular-nums">
              {sets.map((s, i) => <span key={i} className={`w-4 text-center ${s.actual ? '' : 'text-secondary font-semibold'}`}>{s[k]}</span>)}
            </span>
          );
          return (
            <div key={e.id} className="flex items-center gap-3 p-3 rounded-2xl bg-surface border border-danger/30">
              <span className="flex flex-col items-center w-10 shrink-0">
                <span className="font-condensed font-bold text-[15px] text-danger tabular-nums">#{numeroDeVivo(t, e.id) ?? '–'}</span>
                {canchaCorta(t, e.court) && <span className="text-[11px] font-bold text-secondary">{canchaCorta(t, e.court)}</span>}
              </span>
              <span className="flex-1 min-w-0 text-[13px] leading-relaxed">
                <span className="flex justify-between gap-2 text-white font-bold"><span className="truncate">{apellidos(e.team1Label)}</span>{games('s1')}</span>
                <span className="flex justify-between gap-2 text-soft"><span className="truncate">{apellidos(e.team2Label)}</span>{games('s2')}</span>
              </span>
              <LiveClock entry={e} className="text-[12px] font-semibold shrink-0" />
            </div>
          );
        })}
        {isOwner
          ? <span className="text-[12px] text-muted">Los marcadores se editan desde la solapa de partidos.</span>
          : <Btn variant="secondary" icon={Tv} onClick={acc.onTv} full className="min-h-11 !rounded-xl">Seguir en Modo TV</Btn>}
      </>
    );
  }
  // Finalizado
  const ganadores = ctx.ganadores;
  const final = t.bracket?.final;
  const ganoUno = final?.winner_id && final.winner_id === final.pair1_id;
  const rival = final?.winner_id ? (ganoUno ? final.pair2_name : final.pair1_name) : null;
  const marcador = final?.winner_id ? (ganoUno ? `${final.score1}–${final.score2}` : `${final.score2}–${final.score1}`) : null;
  return (
    <>
      <Lbl className="!text-premium inline-flex items-center gap-2"><Trophy size={14} aria-hidden="true" />{ganadores.length > 1 ? 'Campeones (empate)' : 'Campeones'}</Lbl>
      {ganadores.length === 0 ? (
        <span className="text-[14px] text-soft">El torneo terminó.</span>
      ) : ganadores.slice(0, 2).map((g) => (
        <div key={g.name} className="flex items-center gap-3">
          <span className="flex shrink-0">
            {(g.ids.length ? g.ids : [null]).map((id, i) => {
              const p = t.players.find((x) => x.id === id);
              return (
                <span key={id ?? i} className={i ? '-ml-3' : ''}>
                  <PlayerAvatar name={p?.name ?? g.name} src={p?.linked_avatar_url ?? null} size={44} premium={!!p?.is_premium} />
                </span>
              );
            })}
          </span>
          <span className="font-condensed font-bold text-[16px] leading-snug text-white min-w-0">
            {g.name.split(' & ').map((n) => <span key={n} className="block truncate">{n}</span>)}
          </span>
        </div>
      ))}
      {marcador && (
        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-alt text-[13px]">
          <span className="text-soft truncate">Final vs {apellidos(rival)}</span>
          <span className="font-condensed font-bold text-[15px] text-white tabular-nums shrink-0">{marcador}</span>
        </div>
      )}
      <Btn variant="secondary" icon={ImageIcon} onClick={acc.onFotos} full className="min-h-11 !rounded-xl">Ver las fotos</Btn>
    </>
  );
}

// Encabezado del torneo: foto, identidad, una tarjeta según el estado y cuatro datos.
export default function TournamentHero({
  tournament, groupId, groupName, groupIsPublic = true, owner = null,
  isOwner, playedCount,
  isPairs, signup, tvActivo = false, draft = null, miEstado = null, myIds = [], pendientes = 0, vivo = null,
  onEditName, onShare, onQr, onTv, onSpectator, onManage, onTab, onInscribirme, onFotos,
}) {
  const t = tournament;
  const navigate = useNavigate();
  const [verReglamento, setVerReglamento] = useState(false);
  const [verFlyer, setVerFlyer] = useState(false);
  const flyer = t.flyer_url ?? null;
  const fmtFoto = FORMAT_META[t.format] ? t.format : 'liga';
  const heroSrc = t.cover_url ? cldHero(t.cover_url) : `/formatos/${fmtFoto}-1200.webp`;
  const heroSet = t.cover_url
    ? `${cldHero(t.cover_url, 800)} 800w, ${cldHero(t.cover_url, 1600)} 1600w`
    : `/formatos/${fmtFoto}-600.webp 600w, /formatos/${fmtFoto}-1200.webp 1200w`;

  const vivos = liveEntries(t).filter((e) => e.startedAt != null);
  const terminado = t.status === 'finished';
  const arranco = playedCount > 0 || vivos.length > 0 || !!t.bracket;
  const estado = terminado ? 'final' : vivos.length ? 'vivo' : arranco ? 'curso' : (signup?.open && !draft ? 'insc' : 'previo');
  const estadoVisible = estado === 'previo' && !isOwner ? null : estado;

  const temporada = esTemporada(t);
  const resumen = temporada ? resumenTemporada(t, myIds) : null;
  const fecha = temporada ? resumen.linea : fechaCorta(t.event_date);
  const hora = !temporada && t.event_time ? fmtHora(t.event_time) : null;
  const canchas = tournamentCourts(t);
  const nivel = levelShort(signup?.level ?? t.level ?? null);
  const jugadores = t.players.filter((p) => !p.removed).length;
  const porParejas = isPairs;
  const inscriptos = porParejas ? t.pairs.filter((p) => p.status !== 'withdrawn').length : jugadores;
  const enJuegoIds = new Set(vivos.map((e) => e.scheduledId).filter(Boolean));
  const porJugar = (t.scheduled_matches ?? []).filter((sm) => !enJuegoIds.has(sm.id)).length;
  const total = playedCount + porJugar + vivos.length;
  const duraciones = (t.matches ?? []).map((m) => m.duration_seconds).filter((d) => d > 0);
  const cierre = cierreTxt(signup?.closes_at);
  const ganadores = terminado ? getTournamentWinners(t) : [];

  const ctx = {
    porParejas, inscriptos, pendientes, cierre, draft, jugados: playedCount, total,
    fase: faseActual(t), proximo: proximoProgramado(t), vivos, ganadores,
  };
  const empezar = (sm) => vivo?.onStart(cuerpoDesdeProgramado(t, sm));

  const rail = estado === 'final'
    ? [
        ['Partidos', String(playedCount)],
        [porParejas ? 'Parejas' : 'Jugadores', String(inscriptos)],
        ['Duración', minutos(duraciones.reduce((a, b) => a + b, 0)) ?? '—'],
        ['Fecha', fecha ?? '—'],
      ]
    : arranco
      ? [
          ['Partidos', total > playedCount ? `${playedCount} de ${total}` : String(playedCount)],
          ['Fase', ctx.fase],
          ['En juego', vivos.length ? `${vivos.length} ${vivos.length === 1 ? 'cancha' : 'canchas'}` : 'Ninguno'],
          ['Duración media', duraciones.length ? minutos(duraciones.reduce((a, b) => a + b, 0) / duraciones.length) : '—'],
        ]
      : [
          [porParejas ? 'Parejas' : 'Jugadores', isOwner || !t.roster_hidden ? String(inscriptos) : (CUPO[signup?.availability] ?? '—')],
          ['Cierre', cierre ?? 'Sin fecha'],
          ['Precio', formatPrice(signup?.price, signup?.unit)?.replace(' por ', ' / ') ?? '—'],
          ['Canchas', canchas > 0 ? String(canchas) : '—'],
        ];

  return (
    <header className="relative isolate overflow-hidden border-b border-border">
      <img src={heroSrc} srcSet={heroSet} sizes="(min-width: 1024px) 75vw, 100vw" alt="" width={1600} height={900} fetchPriority="high"
        className="absolute inset-0 -z-20 w-full h-full object-cover object-[65%_40%]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-base)_55%,transparent)_0%,color-mix(in_srgb,var(--color-base)_80%,transparent)_45%,var(--color-base)_100%)] lg:bg-[linear-gradient(90deg,var(--color-base)_0%,color-mix(in_srgb,var(--color-base)_82%,transparent)_42%,color-mix(in_srgb,var(--color-base)_30%,transparent)_100%)]" />
      <div aria-hidden="true" className="hidden lg:block absolute inset-x-0 bottom-0 h-1/2 -z-10 bg-[linear-gradient(0deg,var(--color-base),transparent)]" />

      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-10 pt-4 lg:pt-6">
        <div className="flex items-center gap-2 min-w-0">
          <Btn size="sm" icon={ChevronLeft} aria-label="Volver"
            onClick={() => (groupIsPublic && groupId ? navigate(`/cat/${groupId}`) : navigate(-1))} />
          {groupName && (groupIsPublic && groupId ? (
            <button type="button" onClick={() => navigate(`/cat/${groupId}`)}
              className="inline-flex items-center min-w-0 h-9 px-3.5 rounded-full bg-base/60 backdrop-blur-sm border border-white/12 cursor-pointer hover:border-border-strong">
              <span className="text-[13px] font-semibold text-content truncate max-w-[200px]">{groupName}</span>
            </button>
          ) : (
            <span title="La categoría es privada" className="inline-flex items-center gap-1.5 min-w-0 h-9 px-3.5 rounded-full bg-base/60 border border-white/12">
              <span className="text-[13px] font-semibold text-content truncate max-w-[200px]">{groupName}</span>
              <Lock size={12} className="text-premium shrink-0" />
            </span>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {tvActivo
            ? <Btn size="sm" icon={Tv} onClick={onTv} variant="secondary">Salir de TV</Btn>
            : <span className="hidden sm:inline-flex"><Btn size="sm" icon={Tv} onClick={onTv} variant="secondary">Modo TV</Btn></span>}
          <ShareMenu isOwner={isOwner} onShare={onShare} onQr={onQr} onTv={onTv} onSpectator={onSpectator} />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-end gap-6 lg:gap-10 px-4 sm:px-6 lg:px-10 pt-16 sm:pt-20 lg:pt-14 pb-5 lg:pb-7">
        <div className="flex-1 min-w-0 flex flex-col gap-3.5">
          <div className="flex items-center gap-2 flex-wrap">
            <LevelTag level={nivel} />
            <FormatPill format={t.format} />
            <EstadoPill estado={estado} vivos={vivos.length} draft={!!draft} signupOpen={!!signup?.open} />
            {miEstado && (
              <span className={`text-[12px] font-bold px-2.5 py-0.5 rounded-full border ${
                miEstado.tone === 'green' ? 'text-green border-green/40 bg-green/10'
                  : miEstado.tone === 'amber' ? 'text-amber-300 border-amber-500/45 bg-amber-500/15'
                  : 'text-cyan border-cyan/40 bg-cyan/10'}`}>{miEstado.label}</span>
            )}
          </div>
          <div className="flex items-start gap-2.5">
            <h1 className="m-0 min-w-0 font-condensed font-black text-[30px] sm:text-[40px] lg:text-[52px] leading-[1.03] tracking-[-0.03em] text-white text-balance">
              {t.name}
            </h1>
            {isOwner && (
              <button type="button" onClick={onEditName} title="Editar el nombre" aria-label="Editar el nombre"
                className="shrink-0 mt-1.5 sm:mt-3 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-base/50 border border-border-strong text-soft cursor-pointer hover:text-white">
                <Pencil size={14} />
              </button>
            )}
          </div>
          <div className="flex items-center gap-x-5 gap-y-2 flex-wrap text-[14px] sm:text-[15px] text-content">
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={16} className="text-brand shrink-0" aria-hidden="true" />
              <span className={fecha ? 'font-semibold text-white' : 'text-secondary'}>{fecha ?? 'Fecha a confirmar'}</span>{hora && <span>· {hora}</span>}
            </span>
            {t.club_id && (
              <button type="button" onClick={() => navigate(`/club/${t.club_id}`)}
                className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-[14px] sm:text-[15px] text-content cursor-pointer hover:text-white">
                {t.club_photo_url
                  ? <img src={t.club_photo_url} alt="" width={22} height={22} className="w-[22px] h-[22px] rounded-md object-cover border border-border-strong" />
                  : <MapPin size={16} className="text-secondary shrink-0" aria-hidden="true" />}
                <span className="underline decoration-border-strong underline-offset-4">{t.club_name ?? 'Club'}</span>
              </button>
            )}
            {canchas > 0 && <span className="text-soft">{canchas} {canchas === 1 ? 'cancha' : 'canchas'}</span>}
            {isOwner && (
              <button type="button" onClick={onManage}
                className="inline-flex items-center gap-1 bg-transparent border-0 p-0 text-[13px] font-semibold text-brand cursor-pointer hover:underline">
                <Pencil size={12} /> Editar datos
              </button>
            )}
          </div>
          {resumen?.miPartido && <p className="m-0 text-[14px] font-semibold text-brand">{resumen.miPartido}</p>}
          <div className="flex items-center gap-2.5 flex-wrap">
            {owner?.username && (isDeletedAccount(owner.username) ? (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-muted"><User size={13} /> Cuenta eliminada</span>
            ) : (
              <button type="button" onClick={() => navigate(`/u/${owner.username}`)} title={`Ver el perfil de @${owner.username}`}
                className="inline-flex items-center gap-2 bg-transparent border-0 p-0 text-[13px] text-secondary cursor-pointer hover:text-white">
                <PlayerAvatar name={owner.name ?? owner.username} src={owner.avatar_url ?? null} size={24} premium={!!owner.isPremium} />
                Organiza <span className="font-semibold text-white">{owner.name ?? `@${owner.username}`}</span>
              </button>
            ))}
            {signup?.rules && (
              <button type="button" onClick={() => setVerReglamento(true)}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border-strong bg-base/50 text-[13px] text-content cursor-pointer hover:text-white">
                <FileText size={13} aria-hidden="true" /> Reglamento
              </button>
            )}
            {flyer && (
              <button type="button" onClick={() => setVerFlyer(true)}
                className="inline-flex items-center gap-2 h-8 pl-1 pr-3 rounded-full border border-border-strong bg-base/50 text-[13px] text-content cursor-pointer hover:text-white">
                <img src={flyerSrc(flyer, 64)} alt="" width={18} height={24} className="w-[18px] h-6 rounded object-cover" /> Flyer
              </button>
            )}
          </div>
        </div>

        {estadoVisible && (
          <aside aria-label="Estado del torneo"
            className="w-full lg:w-[360px] xl:w-[380px] shrink-0 flex flex-col gap-3.5 p-4 sm:p-5 rounded-[20px] bg-surface/80 backdrop-blur-md border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
            <TarjetaEstado estado={estadoVisible} t={t} isOwner={isOwner} signup={signup} ctx={ctx}
              acc={{ onTab, onManage, onTv, onInscribirme, onFotos, vivo, empezar }} />
          </aside>
        )}
      </div>

      <dl className="grid grid-cols-2 lg:grid-cols-4 mx-4 sm:mx-6 lg:mx-10 m-0 border-t border-white/10">
        {rail.map(([k, v], i) => (
          <div key={k} className={`py-3.5 lg:pt-4 lg:pb-5 flex flex-col gap-1 ${i % 2 === 1 ? 'pl-4 lg:pl-0' : ''} ${i >= 2 ? 'border-t border-white/10 lg:border-t-0' : ''}`}>
            <dt><Lbl>{k}</Lbl></dt>
            <dd className="m-0 font-condensed font-bold text-[15px] lg:text-[17px] text-white truncate">{v}</dd>
          </div>
        ))}
      </dl>

      {verFlyer && <FlyerViewer url={flyer} tournamentName={t.name} onClose={() => setVerFlyer(false)} />}
      {verReglamento && <RulesModal rules={signup.rules} tournamentName={t.name} onClose={() => setVerReglamento(false)} />}
    </header>
  );
}

function EstadoPill({ estado, vivos, draft, signupOpen }) {
  const base = 'inline-flex items-center gap-1.5 h-[26px] px-2.5 rounded-full font-sans font-extrabold text-[11px] tracking-[0.08em]';
  const punto = (c, pulse = false) => <span aria-hidden="true" className={`w-[7px] h-[7px] rounded-full ${c} ${pulse ? 'animate-pulse motion-reduce:animate-none' : ''}`} />;
  if (estado === 'vivo') return <span className={`${base} bg-danger text-white`}>{punto('bg-white', true)}EN VIVO · {vivos} {vivos === 1 ? 'PARTIDO' : 'PARTIDOS'}</span>;
  if (estado === 'curso') return <span className={`${base} bg-green/12 text-green`}>{punto('bg-green')}EN CURSO</span>;
  if (estado === 'final') return <span className={`${base} bg-white/10 text-content`}>{punto('bg-muted')}FINALIZADO</span>;
  return (
    <>
      {draft && <span className={`${base} bg-brand/12 text-brand`}>{punto('bg-brand')}BORRADOR</span>}
      {signupOpen
        ? <span className={`${base} bg-cyan/12 text-cyan`}>{punto('bg-cyan')}INSCRIPCIÓN ABIERTA</span>
        : !draft && <span className={`${base} bg-cyan/12 text-cyan`}>{punto('bg-cyan')}PRÓXIMAMENTE</span>}
    </>
  );
}
