import { useEffect, useState } from 'react';
import { Minus, Plus, Pause, Play, ChevronRight, X } from 'lucide-react';
import { TeamName, MatchNumber } from '../Matches/MatchCard';
import Modal from '../shared/Modal';
import { courtLabel } from '../../utils/helpers';
import { numeroDeVivo } from '../../utils/matchNumbers';
import { elapsedSeconds, fmtReloj, liveResult, puedeSiguienteSet } from '../../utils/live';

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

const stepBase = 'inline-flex items-center justify-center rounded-xl border cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed';

function Fila({ label, team, entry, canEdit, grande, onGame }) {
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
        <span key={i} className="font-condensed font-bold text-[14px] text-secondary w-5 text-center tabular-nums">{s[k]}</span>
      ))}
      {canEdit && (
        <button type="button" onClick={() => onGame(team, -1)} disabled={actual === 0}
          aria-label={`Restar un game a ${label}`} className={`${stepBase} ${tam} border-border-strong bg-surface-alt text-content hover:text-white`}>
          <Minus size={18} strokeWidth={2.6} />
        </button>
      )}
      <span className={`text-center font-condensed font-extrabold tabular-nums text-white ${grande ? 'w-12 text-[34px]' : 'w-9 text-[24px]'}`}>{actual}</span>
      {canEdit && (
        <button type="button" onClick={() => onGame(team, 1)}
          aria-label={`Sumar un game a ${label}`} className={`${stepBase} ${tam} border-brand/45 bg-brand/10 text-brand hover:bg-brand/20`}>
          <Plus size={18} strokeWidth={2.6} />
        </button>
      )}
    </div>
  );
}

// Partido en juego: marcador por set, reloj con pausa y, para quien gestiona, los controles.
export default function LiveMatchCard({ entry, tournament, canEdit, onOps, onFinish, onCancel, titulo = null, grande = false, numero }) {
  const [guardando, setGuardando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const cancha = courtLabel(tournament, entry.court);
  const resultado = liveResult(entry);
  const pausado = entry.pausedAt != null;
  const arranco = entry.startedAt != null;
  const ops = (o) => onOps?.(entry.id, Array.isArray(o) ? o : [o]);

  async function terminar() {
    if (!resultado || guardando) return;
    setGuardando(true);
    try { await onFinish?.(entry, resultado); } finally { setGuardando(false); }
  }

  return (
    <article className="flex bg-surface border border-danger/35 rounded-2xl overflow-hidden shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-danger)_5%,transparent)]">
      <MatchNumber numero={numero !== undefined ? numero : numeroDeVivo(tournament, entry.id)} tono="vivo" />
      <div className="flex-1 min-w-0 px-3.5 py-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-[12px] text-secondary min-h-[22px]">
          {titulo && <span className="font-semibold text-brand">{titulo}</span>}
          {titulo && cancha != null && <span aria-hidden="true">·</span>}
          {cancha != null && <span className="font-semibold text-soft">Cancha {cancha}</span>}
          {entry.setsFormat === 3 && <span>· Set {entry.sets?.length ?? 1}</span>}
          <span className="flex-1" />
          <LiveBadge entry={entry} />
          <LiveClock entry={entry} className="font-bold text-[12px]" />
        </div>

        <Fila label={entry.team1Label} team={1} entry={entry} canEdit={canEdit} grande={grande} onGame={(t, d) => ops({ type: 'game', team: t, delta: d })} />
        <Fila label={entry.team2Label} team={2} entry={entry} canEdit={canEdit} grande={grande} onGame={(t, d) => ops({ type: 'game', team: t, delta: d })} />

        {canEdit && (
          <div className="flex gap-2 flex-wrap pt-2.5 border-t border-border">
            {!arranco ? (
              <button type="button" onClick={() => ops({ type: 'start' })}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-green/45 text-green bg-transparent text-[13px] font-semibold cursor-pointer">
                <Play size={14} /> Arrancar reloj
              </button>
            ) : (
              <button type="button" onClick={() => ops({ type: pausado ? 'resume' : 'pause' })}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-border-strong text-content bg-transparent text-[13px] font-semibold cursor-pointer hover:text-white">
                {pausado ? <><Play size={14} /> Reanudar</> : <><Pause size={14} /> Pausar</>}
              </button>
            )}
            {puedeSiguienteSet(entry) && (
              <button type="button" onClick={() => ops({ type: 'next_set' })}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-border-strong text-content bg-transparent text-[13px] font-semibold cursor-pointer hover:text-white">
                Set {(entry.sets?.length ?? 1) + 1} <ChevronRight size={14} />
              </button>
            )}
            <button type="button" onClick={terminar} disabled={!resultado || guardando}
              title={resultado ? undefined : 'Falta un ganador: en padel no hay empate'}
              className="flex-1 min-w-[150px] inline-flex items-center justify-center min-h-[40px] px-3 rounded-xl border-0 bg-brand text-base text-[13px] font-bold cursor-pointer disabled:bg-border-mid disabled:text-muted disabled:cursor-not-allowed">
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
          onConfirm={() => { setConfirmar(false); onCancel?.(entry); }}
          onCancel={() => setConfirmar(false)}
        />
      )}
    </article>
  );
}
