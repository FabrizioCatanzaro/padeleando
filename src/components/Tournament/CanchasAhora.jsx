import { Play, Plus } from 'lucide-react';
import { tournamentCourts, canchaNumero, canchaPorDefecto } from '../../utils/helpers';
import { liveEntries } from '../../utils/live';
import { numeroDeVivo } from '../../utils/matchNumbers';
import { LiveClock, SetsLinea } from '../Live/LiveMatchCard';
import { apellidos, cuerpoDesdeProgramado, etiquetaEquipo } from '../Live/cuerpoVivo';
import { siguientesPorCancha } from '../../utils/cola';

// Qué pasa en cada cancha y, en las libres, el siguiente del fixture para empezarlo ahí.
export default function CanchasAhora({ tournament: t, vivo, onCargar = null }) {
  const n = Math.min(tournamentCourts(t), 12);
  if (n < 1) return null;
  const vivos = liveEntries(t);
  const canchas = Array.from({ length: n }, (_, i) => ({ c: i + 1, e: vivos.find((x) => canchaPorDefecto(t, x.court) === i + 1) }));
  const { porCancha, falta } = siguientesPorCancha(t, canchas.filter((x) => !x.e).map((x) => x.c));
  const filas = canchas.map((x) => (x.e ? x : { ...x, sm: porCancha.get(x.c) }));
  const tanda = t.format === 'americano' ? 'ronda' : 'fecha';
  const sigue = (sm) => `${sm.round != null ? `${tanda === 'ronda' ? 'Ronda' : 'Fecha'} ${sm.round}` : 'Sigue'}: ${apellidos(etiquetaEquipo(t, sm.team1))} vs ${apellidos(etiquetaEquipo(t, sm.team2))}`;

  return (
    <section aria-label="Canchas ahora" className="bg-surface border border-border-mid rounded-2xl p-4 flex flex-col gap-2.5">
      <h2 className="m-0 font-condensed font-bold text-[13px] text-white">Canchas ahora</h2>
      {filas.map(({ c, e, sm }) => (
        <div key={c} className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-alt">
          <span className={`w-9 h-9 shrink-0 rounded-[10px] inline-flex items-center justify-center font-condensed font-extrabold text-[13px] ${e ? 'bg-danger/15 text-danger' : 'bg-border-mid text-secondary'}`}>
            {canchaNumero(t, c)}
          </span>
          {e ? (
            <>
              <span className="flex-1 min-w-0 text-[13px] leading-snug">
                <span className="block text-white font-bold">#{numeroDeVivo(t, e.id) ?? '–'} · <SetsLinea entry={e} /></span>
                <span className="block text-secondary truncate">{apellidos(e.team1Label)} vs {apellidos(e.team2Label)}</span>
              </span>
              <LiveClock entry={e} className="text-[12px] font-bold shrink-0" />
            </>
          ) : (
            <>
              <span className="flex-1 min-w-0 text-[13px] leading-snug">
                <span className="block text-white font-bold">Libre</span>
                <span className="block text-secondary truncate">
                  {sm ? sigue(sm) : falta != null ? `Primero se empieza la ${tanda} ${falta}` : 'Sin partido en cola'}
                </span>
              </span>
              {sm && vivo && (
                <button type="button" onClick={() => vivo.onStart(cuerpoDesdeProgramado(t, sm, c))}
                  aria-label={`Empezar en la cancha ${c}`}
                  className="shrink-0 inline-flex items-center gap-1 min-h-10 px-2.5 rounded-lg border border-brand/45 bg-transparent text-brand text-[12px] font-bold cursor-pointer hover:bg-brand/10">
                  <Play size={12} /> Empezar
                </button>
              )}
              {!sm && onCargar && (
                <button type="button" onClick={() => onCargar(c)}
                  aria-label={`Cargar un partido en la cancha ${c}`}
                  className="shrink-0 inline-flex items-center gap-1 min-h-10 px-2.5 rounded-lg border border-border-strong bg-transparent text-content text-[12px] font-bold cursor-pointer hover:text-white hover:border-soft">
                  <Plus size={12} /> Cargar
                </button>
              )}
            </>
          )}
        </div>
      ))}
    </section>
  );
}
