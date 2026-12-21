import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp, ChevronRight, Play, X } from 'lucide-react';
import { api } from '../../utils/api';
import { canchaCorta, canchaNumero, canchaPorDefecto, courtIdDe, localDateStr } from '../../utils/helpers';
import { fusionarVivos } from '../../utils/live';
import { esReintentable } from '../../utils/liveQueue';
import { refreshSummary } from '../../hooks/useSummary';
import { useToast } from '../../context/useToast';
import LiveMatchCard, { LiveClock, SetsLinea } from '../Live/LiveMatchCard';

const POLL_MS = 15_000;
const apellidos = (label) => String(label ?? '').split(' & ').map((n) => n.trim().split(' ').slice(-1)[0]).join(' / ');
const unir = (names) => names.filter(Boolean).join(' & ');

// Número del partido en juego: los jugados antes, más su lugar por hora de inicio.
function numerar(torneo) {
  const vivos = torneo.live_match.filter((e) => e.startedAt != null).sort((a, b) => a.startedAt - b.startedAt);
  return new Map(vivos.map((e, i) => [e.id, (torneo.played ?? 0) + i + 1]));
}

const tourPath = (t) => `/cat/${t.group_id}/torneo/${t.id}`;

// La barra en vivo del organizador: los partidos de sus torneos, editables desde cualquier pantalla.
export default function LiveDock() {
  const { pathname } = useLocation();
  const { showToast } = useToast() ?? {};
  const [torneos, setTorneos] = useState([]);
  const [abierto, setAbierto] = useState(false);
  const [sel, setSel] = useState(null);

  const cargar = useCallback(() => api.me.live().then((rows) => setTorneos((prev) => rows.map((t) => ({
    ...t, live_match: fusionarVivos(prev.find((p) => p.id === t.id)?.live_match, t.live_match),
  })))).catch(() => {}), []);
  useEffect(() => {
    cargar();
    let id = setInterval(() => { if (!document.hidden) cargar(); }, POLL_MS);
    const alVolver = () => { if (!document.hidden) cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => { clearInterval(id); id = null; document.removeEventListener('visibilitychange', alVolver); };
  }, [cargar]);

  // En la página del torneo los partidos ya están a mano: la barra no los repite.
  const actual = matchPath('/cat/:groupId/torneo/:tid', pathname)?.params.tid ?? matchPath('/view/:tid', pathname)?.params.tid ?? null;
  const visibles = useMemo(() => torneos.filter((t) => t.id !== actual && t.live_match.length > 0), [torneos, actual]);
  const entradas = useMemo(() => visibles.flatMap((t) => {
    const nums = numerar(t);
    return t.live_match.map((e) => ({ e, t, numero: nums.get(e.id) ?? null }));
  }), [visibles]);
  const elegida = entradas.find((x) => x.e.id === sel) ?? entradas[0] ?? null;

  useEffect(() => {
    if (!abierto) return undefined;
    const esc = (ev) => { if (ev.key === 'Escape') setAbierto(false); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [abierto]);

  if (entradas.length === 0) return null;

  const reemplazar = (tid, list) => setTorneos((prev) => prev.map((t) => (t.id === tid ? { ...t, live_match: fusionarVivos(t.live_match, list) } : t)));
  const fallo = (err) => { showToast?.(err.message, 'error'); cargar(); };

  async function onOps(entryId, ops) {
    const t = torneos.find((x) => x.live_match.some((e) => e.id === entryId));
    if (!t) return { error: true };
    try {
      const res = await api.tournaments.liveOps(t.id, entryId, ops);
      reemplazar(t.id, res.live_match);
      return { entry: res.entry };
    } catch (err) {
      if (esReintentable(err)) return { reintentar: true };
      fallo(err);
      return { error: true };
    }
  }

  async function onCancel(entry) {
    const t = torneos.find((x) => x.live_match.some((e) => e.id === entry.id));
    if (!t) return;
    try { reemplazar(t.id, (await api.tournaments.liveCancel(t.id, entry.id)).live_match); refreshSummary(); } catch (err) { fallo(err); }
  }

  async function onFinish(entry, r) {
    const t = torneos.find((x) => x.live_match.some((e) => e.id === entry.id));
    if (!t) return;
    const court = canchaPorDefecto(t, r.court ?? null);
    try {
      if (entry.source === 'bracket') {
        await api.tournaments.updateBracket(t.id, entry.bracketMatchId, {
          score1: r.score1, score2: r.score2, duration_seconds: null, court,
          sets_format: r.sets_format, sets: r.sets, liveId: entry.id,
        }, entry.cup ?? 'oro');
      } else {
        await api.matches.create({
          tournamentId: t.id, team1: entry.team1Ids, team2: entry.team2Ids,
          score1: r.score1, score2: r.score2, playedAt: localDateStr(), duration_seconds: null,
          sets_format: r.sets_format, sets: r.sets, court, court_id: entry.courtId ?? courtIdDe(t, court) ?? null,
          scheduledId: entry.scheduledId ?? null, liveId: entry.id,
        });
      }
      showToast?.('Partido registrado');
      await cargar();
      refreshSummary();
    } catch (err) { fallo(err); }
  }

  async function empezarSiguiente(t) {
    const n = t.next;
    if (!n) return;
    const court = canchaPorDefecto(t, n.court ?? null);
    try {
      const res = await api.tournaments.liveStart(t.id, {
        team1Ids: n.team1, team2Ids: n.team2,
        team1Label: unir(n.names.slice(0, 2)), team2Label: unir(n.names.slice(2)),
        court, courtId: courtIdDe(t, court) ?? null, scheduledId: n.id, setsFormat: 1,
      });
      reemplazar(t.id, res.live_match);
      setSel(res.entry?.id ?? null);
      cargar();
    } catch (err) { fallo(err); }
  }

  const panel = elegida && (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-sans font-semibold text-[11px] tracking-[0.09em] uppercase text-secondary truncate">{elegida.t.group_name}</div>
          <div className="font-condensed font-bold text-[15px] text-white truncate">{elegida.t.name}</div>
        </div>
        <Link to={tourPath(elegida.t)} onClick={() => setAbierto(false)}
          className="shrink-0 inline-flex items-center gap-1 min-h-10 text-[13px] font-bold text-brand no-underline hover:underline">
          Ir al torneo <ChevronRight size={14} />
        </Link>
      </div>
      {entradas.length > 1 && (
        <div role="tablist" aria-label="Partidos en juego" className="flex gap-2 overflow-x-auto pb-0.5">
          {entradas.map(({ e, t, numero }) => {
            const on = e.id === elegida.e.id;
            const c = canchaCorta(t, e.court);
            return (
              <button key={e.id} type="button" role="tab" aria-selected={on} onClick={() => setSel(e.id)}
                className={`shrink-0 min-h-11 px-3.5 rounded-xl border text-[13px] font-semibold cursor-pointer ${on ? 'border-danger/50 bg-danger/12 text-white' : 'border-border-strong bg-transparent text-soft hover:text-white'}`}>
                {numero != null ? `#${numero}` : 'En cancha'}{c ? ` · ${c}` : ''}{visibles.length > 1 ? ` · ${t.name}` : ''}
              </button>
            );
          })}
        </div>
      )}
      <LiveMatchCard key={elegida.e.id} entry={elegida.e} tournament={elegida.t} numero={elegida.numero} canEdit grande
        titulo={elegida.e.phase && elegida.e.phase !== 'previa' ? null : null}
        onOps={onOps} onFinish={onFinish} onCancel={onCancel} />
      {elegida.t.next && (
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-surface-alt border border-border-mid">
          <span className="w-9 h-9 shrink-0 rounded-xl bg-border-mid text-secondary font-condensed font-bold text-[13px] inline-flex items-center justify-center">
            {elegida.t.next.court != null ? canchaNumero(elegida.t, elegida.t.next.court) : '–'}
          </span>
          <span className="flex-1 min-w-0 text-[13px] leading-snug">
            <span className="block text-white font-semibold">Sigue{elegida.t.next.time ? ` · ${String(elegida.t.next.time).slice(0, 5)}` : ''}</span>
            <span className="block text-secondary truncate">{apellidos(unir(elegida.t.next.names.slice(0, 2)))} vs {apellidos(unir(elegida.t.next.names.slice(2)))}</span>
          </span>
          <button type="button" onClick={() => empezarSiguiente(elegida.t)} aria-label="Empezar el siguiente partido"
            className="shrink-0 inline-flex items-center gap-1.5 min-h-11 px-3 rounded-xl border border-brand/45 bg-transparent text-brand text-[13px] font-semibold cursor-pointer hover:bg-brand/10">
            <Play size={14} /> Empezar
          </button>
        </div>
      )}
    </div>
  );

  const chip = ({ e, t, numero }) => {
    const c = canchaCorta(t, e.court);
    return (
      <button key={e.id} type="button" onClick={() => { setSel(e.id); setAbierto(true); }}
        className={`shrink-0 inline-flex items-center gap-2.5 min-h-11 px-3.5 rounded-2xl border cursor-pointer text-[13px] ${elegida?.e.id === e.id && abierto ? 'border-danger/50 bg-danger/10' : 'border-border-strong bg-transparent hover:border-soft'}`}>
        <span className="font-condensed font-extrabold text-[14px] text-danger tabular-nums">{numero != null ? `#${numero}` : '–'}</span>
        {c && <span className="text-[11px] font-bold text-secondary">{c}</span>}
        <span className="font-semibold text-white">{apellidos(e.team1Label)}</span>
        <SetsLinea entry={e} className="text-[15px]" />
        <span className="text-soft">{apellidos(e.team2Label)}</span>
        <LiveClock entry={e} className="text-[12px] font-semibold" />
      </button>
    );
  };

  const enVivoLbl = (
    <span className="inline-flex items-center gap-2 shrink-0 font-sans font-extrabold text-[11px] tracking-[0.1em] text-danger">
      <span aria-hidden="true" className="w-2 h-2 rounded-full bg-danger animate-pulse motion-reduce:animate-none" />
      {entradas.length} EN VIVO
    </span>
  );

  return (
    <>
      <div aria-hidden="true" className="h-20 lg:h-24 shrink-0" />
      {/* Desktop: barra flotante y panel encima. */}
      <div className="hidden lg:block fixed z-40 bottom-5 left-[calc(72px+24px)] xl:left-[calc(15.5rem+24px)] right-6 pointer-events-none">
        <div className="relative max-w-6xl mx-auto pointer-events-auto">
          {abierto && elegida && (
            <section aria-label="Editar el partido en vivo"
              className="absolute right-0 bottom-[calc(100%+12px)] w-[min(520px,100%)] p-4 rounded-3xl bg-surface/95 backdrop-blur-xl border border-white/12 shadow-[0_30px_80px_rgba(0,0,0,0.55)]">
              {panel}
            </section>
          )}
          <div role="region" aria-label="Partidos en vivo"
            className="flex items-center gap-2.5 h-16 pl-4 pr-2 rounded-[22px] bg-surface/90 backdrop-blur-xl border border-white/12 shadow-[0_20px_60px_rgba(0,0,0,0.45)]">
            {enVivoLbl}
            <span className="w-px h-7 bg-border-strong shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto">{entradas.map(chip)}</div>
            <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}
              aria-label={abierto ? 'Cerrar el panel en vivo' : 'Abrir el panel en vivo'}
              className="shrink-0 w-11 h-11 rounded-xl border border-border-strong bg-surface-alt text-content inline-flex items-center justify-center cursor-pointer hover:text-white">
              {abierto ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile: píldora sobre la barra de navegación y hoja con el editor. */}
      {!abierto && (
        <button type="button" onClick={() => setAbierto(true)} aria-label="Abrir los partidos en vivo"
          className="lg:hidden fixed z-40 left-3.5 right-3.5 bottom-[calc(96px+env(safe-area-inset-bottom))] flex items-center gap-3 h-15 pl-3.5 pr-2 rounded-[22px] bg-surface/92 backdrop-blur-xl border border-danger/40 shadow-[0_10px_30px_rgba(0,0,0,0.5)] text-left cursor-pointer">
          {enVivoLbl}
          <span className="w-px h-7 bg-border-strong shrink-0" aria-hidden="true" />
          <span className="flex-1 min-w-0 flex flex-col">
            {entradas.slice(0, 2).map(({ e, t, numero }) => {
              const c = canchaCorta(t, e.court);
              return (
                <span key={e.id} className="text-[12px] text-content truncate">
                  <span className="font-condensed font-bold text-danger">{numero != null ? `#${numero}` : '–'}</span>
                  {c ? ` ${c}` : ''} · <SetsLinea entry={e} /> · <LiveClock entry={e} />
                </span>
              );
            })}
          </span>
          <span className="shrink-0 w-11 h-11 rounded-xl bg-surface-alt border border-border-strong inline-flex items-center justify-center text-content"><ChevronUp size={18} /></span>
        </button>
      )}
      {abierto && elegida && (
        <div className="lg:hidden fixed inset-0 z-50">
          <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)} className="absolute inset-0 w-full h-full bg-black/60 backdrop-blur-[3px] border-0 cursor-pointer" />
          <section aria-label="Editar el partido en vivo"
            className="absolute inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-[28px] bg-surface border-t border-white/12 px-4 pt-2 pb-[calc(20px+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-center pt-1 pb-3 relative">
              <span className="w-10 h-1.5 rounded-full bg-border-strong" aria-hidden="true" />
              <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar"
                className="absolute right-0 top-0 w-11 h-11 rounded-xl border-0 bg-transparent text-soft inline-flex items-center justify-center cursor-pointer">
                <X size={18} />
              </button>
            </div>
            {panel}
          </section>
        </div>
      )}
    </>
  );
}
