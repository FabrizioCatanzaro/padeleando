import { useEffect, useState } from 'react';
import { Minus, Plus, Pause, Play, ChevronRight, X } from 'lucide-react';
import { TeamName, MatchNumber } from '../Matches/MatchCard';
import Modal from '../shared/Modal';
import { canchaTexto } from '../../utils/helpers';
import { numeroDeVivo } from '../../utils/matchNumbers';
import { cuandoVivo } from '../../utils/cuando';
import { MAX_GAMES, elapsedSeconds, fmtReloj, liveResult, puedeSiguienteSet, setsVivo, setWinner } from '../../utils/live';
import useLiveQueue from '../../hooks/useLiveQueue';

export function LiveClock({ entry, className = '' }) {
  const corre = entry?.startedAt != null && entry.pausedAt == null;
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    if (!corre) return undefined;
    const id = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [corre]);
  const s = elapsedSeconds(entry, ahora);
  if (s == null) return null;
  return <span className={`tabular-nums ${entry.pausedAt != null ? 'text-premium' : 'text-green'} ${className}`}>{fmtReloj(s)}</span>;
}

export function LiveBadge({ entry }) {
  if (entry.startedAt == null) {
    return <span className="inline-flex items-center h-[22px] px-2 rounded-full bg-cyan/12 text-cyan font-bold text-[11px] tracking-wider">EN CANCHA</span>;
  }
  if (entry.pausedAt != null) {
    return <span className="inline-flex items-center h-[22px] px-2 rounded-full bg-premium/12 text-premium font-bold text-[11px] tracking-wider">PAUSADO</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5 h-[22px] px-2 rounded-full bg-danger/12 text-danger font-bold text-[11px] tracking-wider">
      <span className="w-1.5 h-1.5 rounded-full bg-danger animate-pulse" aria-hidden="true" />EN VIVO
    </span>
  );
}

// Marcador en una línea: los sets cerrados en gris y el que se juega en blanco.
export function SetsLinea({ entry, className = '' }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 font-condensed tabular-nums ${className}`}>
      {setsVivo(entry).map((s, i) => (
        <span key={i} className={s.actual ? 'text-white font-extrabold' : 'text-secondary font-bold'}>{s.s1}–{s.s2}</span>
      ))}
    </span>
  );
}

const stepBase = 'inline-flex items-center justify-center rounded-xl border cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

function Fila({ label, team, entry, canEdit, grande, inerte, onGame }) {
  const sets = entry.sets?.length ? entry.sets : [{ s1: 0, s2: 0 }];
  const k = team === 1 ? 's1' : 's2';
  const previos = sets.slice(0, -1);
  const actual = sets[sets.length - 1][k];
  const tam = grande ? 'w-12 h-12' : 'w-11 h-11 sm:w-9 sm:h-9';
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex-1 min-w-0 font-sans font-bold text-[14px] sm:text-[15px] leading-snug text-white">
        <TeamName label={label} />
      </div>
      {previos.map((s, i) => (
        <span key={i} className={`font-condensed text-[16px] w-7 shrink-0 text-center tabular-nums ${setWinner(s) === team ? 'font-extrabold text-white' : 'font-bold text-secondary'}`}>{s[k]}</span>
      ))}
      {canEdit && (
        <button type="button" onClick={() => onGame(team, -1)} disabled={inerte || actual === 0}
          aria-label={`Restar un game a ${label}`} className={`${stepBase} ${tam} border-border-strong bg-surface-alt text-content hover:text-white`}>
          <Minus size={18} strokeWidth={2.6} />
        </button>
      )}
      <span className={`text-center font-condensed font-extrabold tabular-nums text-white ${grande ? 'w-12 text-[34px]' : 'w-9 text-[24px]'}`}>{actual}</span>
      {canEdit && (
        <button type="button" onClick={() => onGame(team, 1)} disabled={inerte || actual >= MAX_GAMES}
          aria-label={`Sumar un game a ${label}`} className={`${stepBase} ${tam} border-brand/45 bg-brand/10 text-brand hover:bg-brand/20`}>
          <Plus size={18} strokeWidth={2.6} />
        </button>
      )}
    </div>
  );
}

// Rótulos de columna: SET 1, SET 2… sobre los games de cada set; el que se juega en rojo.
function Cabecera({ entry, canEdit, grande }) {
  const n = entry.sets?.length || 1;
  const boton = grande ? 'w-12' : 'w-11 sm:w-9';
  return (
    <div className="flex items-center gap-2.5 -mb-1.5 text-[10px] font-bold tracking-wider text-secondary" aria-hidden="true">
      <span className="flex-1" />
      {Array.from({ length: n - 1 }, (_, i) => <span key={i} className="w-7 shrink-0 text-center">S{i + 1}</span>)}
      {canEdit && <span className={`${boton} shrink-0`} />}
      <span className={`${grande ? 'w-12' : 'w-9'} shrink-0 text-center text-danger`}>S{n}</span>
      {canEdit && <span className={`${boton} shrink-0`} />}
    </div>
  );
}

// Formato del partido: se elige en el primer set; después, volver a 1 set borraría games.
function Formato({ entry, inerte, onFormat }) {
  return (
    <div role="group" aria-label="Formato del partido" className="flex gap-2">
      {[1, 3].map((n) => {
        const on = (entry.setsFormat === 3 ? 3 : 1) === n;
        return (
          <button key={n} type="button" aria-pressed={on} disabled={inerte} onClick={() => { if (!on) onFormat(n); }}
            className={`min-h-[40px] px-3.5 rounded-xl border text-[13px] font-semibold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${on ? 'border-brand/45 bg-brand/10 text-brand' : 'border-border-strong bg-transparent text-soft hover:text-white'}`}>
            {n === 1 ? '1 set' : '3 sets'}
          </button>
        );
      })}
    </div>
  );
}

// Partido en juego: marcador por set, reloj con pausa y, para quien gestiona, los controles.
export default function LiveMatchCard({ entry: confirmada, tournament, canEdit, onOps, onFinish, onCancel, titulo = null, grande = false, numero }) {
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const { vista: entry, sinRed, agregar, vaciar, descartar } = useLiveQueue(confirmada, onOps);
  const cancha = canchaTexto(tournament, entry.court);
  const cuando = cuandoVivo(tournament, entry);
  const datos = [
    titulo && <span key="f" className="font-semibold text-brand">{titulo}</span>,
    cancha != null && <span key="c" className="font-semibold text-soft">{cancha}</span>,
    cuando && <span key="d" className="font-semibold text-soft">{cuando}</span>,
    entry.setsFormat === 3 && <span key="s">Set {entry.sets?.length ?? 1} de 3</span>,
  ].filter(Boolean);
  const resultado = liveResult(entry);
  const pausado = entry.pausedAt != null;
  const arranco = entry.startedAt != null;

  async function terminar() {
    if (!resultado || guardando) return;
    setGuardando(true);
    try { if (await vaciar()) await onFinish?.(entry, resultado); } finally { setGuardando(false); }
  }

  return (
    <article className="flex bg-surface border border-danger/35 rounded-2xl overflow-hidden shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-danger)_5%,transparent)]">
      <MatchNumber numero={numero !== undefined ? numero : numeroDeVivo(tournament, entry.id)} tono="vivo" />
      <div className="flex-1 min-w-0 px-3.5 py-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[12px] text-secondary min-h-[22px]">
          {datos.map((el, i) => (
            <span key={el.key} className="inline-flex items-center gap-2">{el}{i < datos.length - 1 && <span aria-hidden="true">·</span>}</span>
          ))}
          <span className="flex-1" />
          <LiveBadge entry={entry} />
          <LiveClock entry={entry} className="font-bold text-[12px]" />
        </div>

        {canEdit && (entry.sets?.length ?? 1) === 1 && (
          <Formato entry={entry} inerte={guardando} onFormat={(n) => agregar({ type: 'format', setsFormat: n })} />
        )}
        {entry.setsFormat === 3 && <Cabecera entry={entry} canEdit={canEdit} grande={grande} />}
        <Fila label={entry.team1Label} team={1} entry={entry} canEdit={canEdit} grande={grande} inerte={guardando} onGame={(t, d) => agregar({ type: 'game', team: t, delta: d })} />
        <Fila label={entry.team2Label} team={2} entry={entry} canEdit={canEdit} grande={grande} inerte={guardando} onGame={(t, d) => agregar({ type: 'game', team: t, delta: d })} />

        {sinRed && (
          <p role="status" className="m-0 text-[12px] text-premium">Sin conexión. El marcador se guarda solo cuando vuelva.</p>
        )}
        {canEdit && (
          <div className="flex gap-2 flex-wrap pt-2.5 border-t border-border">
            {!arranco ? (
              <button type="button" onClick={() => agregar({ type: 'start' })}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-green/45 text-green bg-transparent text-[13px] font-semibold cursor-pointer">
                <Play size={14} /> Arrancar reloj
              </button>
            ) : (
              <button type="button" onClick={() => agregar({ type: pausado ? 'resume' : 'pause' })}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-border-strong text-content bg-transparent text-[13px] font-semibold cursor-pointer hover:text-white">
                {pausado ? <><Play size={14} /> Reanudar</> : <><Pause size={14} /> Pausar</>}
              </button>
            )}
            {puedeSiguienteSet(entry) && (
              <button type="button" onClick={() => agregar({ type: 'next_set' })}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-border-strong text-content bg-transparent text-[13px] font-semibold cursor-pointer hover:text-white">
                Set {(entry.sets?.length ?? 1) + 1} <ChevronRight size={14} />
              </button>
            )}
            <button type="button" onClick={terminar} disabled={!resultado || guardando}
              title={resultado ? undefined : 'Falta un ganador: en padel no hay empate'}
              className="flex-1 min-w-[120px] inline-flex items-center justify-center min-h-[40px] px-3 rounded-xl border-0 bg-brand text-base text-[13px] font-bold cursor-pointer disabled:bg-border-mid disabled:text-muted disabled:cursor-not-allowed">
              {guardando ? 'Guardando…' : 'Terminar y guardar'}
            </button>
            <button type="button" onClick={() => setConfirmar(true)} aria-label="Borrar el partido en juego"
              className="inline-flex items-center justify-center w-10 min-h-[40px] rounded-xl border border-border-strong bg-transparent text-danger cursor-pointer hover:border-danger/60">
              <X size={16} />
            </button>
          </div>
        )}
      </div>
      {confirmar && (
        <Modal
          title="¿Borrar el partido en juego?"
          message="Se borra el marcador en vivo y no se guarda ningún resultado. Si salió del fixture, vuelve a Próximos."
          confirmText="Borrar marcador"
          confirmDanger
          onConfirm={async () => { setConfirmar(false); await descartar(); onCancel?.(entry); }}
          onCancel={() => setConfirmar(false)}
        />
      )}
    </article>
  );
}
