// Gráficos livianos del perfil, dibujados con SVG y divs: no cargan Recharts.
import { useEffect, useRef, useState } from 'react';

/**
 * Zona con tooltip. Cualquier elemento adentro con `data-tip` muestra su texto
 * al pasar el mouse o al recibir foco: un solo globo por zona, así un mapa de
 * 364 días no monta 364 estados. Reemplaza el tooltip que daba Recharts.
 */
export function TipZone({ children, className = '' }) {
  const ref = useRef(null);
  const [tip, setTip] = useState(null);
  // Al scrollear la página el mouse puede quedar fuera sin que salte
  // mouseleave: el globo se cierra con el primer scroll.
  useEffect(() => {
    if (!tip) return undefined;
    const hide = () => setTip(null);
    window.addEventListener('scroll', hide, { passive: true, once: true });
    return () => window.removeEventListener('scroll', hide);
  }, [tip]);
  const show = (e) => {
    const el = e.target.closest?.('[data-tip]');
    const zone = ref.current;
    if (!el || !zone || !zone.contains(el)) { setTip(null); return; }
    const z = zone.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    // El globo vive dentro de la zona: si la zona scrollea (el mapa de
    // jornadas en mobile), su origen se mueve con el contenido.
    const sl = zone.scrollLeft, st = zone.scrollTop;
    const x = Math.min(Math.max(r.left + r.width / 2 - z.left + sl, sl + 60), sl + z.width - 60);
    setTip({ text: el.getAttribute('data-tip'), x, y: r.top - z.top + st });
  };
  return (
    <div ref={ref} className={`relative ${className}`}
      onMouseOver={show} onFocus={show} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)}>
      {children}
      {tip && (
        <div role="tooltip"
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full -mt-1.5 whitespace-nowrap rounded-lg border border-border-strong bg-surface-alt px-2.5 py-1.5 text-[12px] text-white shadow-lg"
          style={{ left: tip.x, top: tip.y - 6 }}>
          {tip.text}
        </div>
      )}
    </div>
  );
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_LONG = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/**
 * Dona de dos partes (ganados / perdidos). El centro muestra el porcentaje de
 * la primera parte. Con total 0 dibuja sólo el aro vacío.
 */
export function Donut({ won, lost, size = 112, label }) {
  const total = won + lost;
  const r = 42;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? Math.round((won / total) * 100) : 0;
  const wonLen = total > 0 ? (won / total) * c : 0;
  // Un hueco de 2 px entre las partes, salvo que una sea el total.
  const gap = won > 0 && lost > 0 ? 2 : 0;
  const lostPct = total > 0 ? 100 - pct : 0;
  const seg = 'transition-[stroke-width] duration-150 hover:[stroke-width:15] focus:[stroke-width:15] outline-none cursor-default';
  return (
    <TipZone className="shrink-0">
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label ?? `${won} ganados y ${lost} perdidos`} className="shrink-0">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-border-mid)" strokeWidth="12" />
      {lost > 0 && (
        <circle className={seg} tabIndex={0} data-tip={`${lost} ${lost === 1 ? 'perdido' : 'perdidos'} · ${lostPct}%`}
          cx="50" cy="50" r={r} fill="none" stroke="var(--color-loss)" strokeWidth="12"
          strokeDasharray={`${Math.max(0, c - wonLen - gap)} ${c}`} strokeDashoffset={-(wonLen + gap / 2)} transform="rotate(-90 50 50)" />
      )}
      {won > 0 && (
        <circle className={seg} tabIndex={0} data-tip={`${won} ${won === 1 ? 'ganado' : 'ganados'} · ${pct}%`}
          cx="50" cy="50" r={r} fill="none" stroke="var(--color-win)" strokeWidth="12"
          strokeDasharray={`${Math.max(0, wonLen - gap)} ${c}`} transform="rotate(-90 50 50)" />
      )}
      <text x="50" y="49" textAnchor="middle" fill="var(--color-white)" fontFamily="Unbounded, sans-serif" fontWeight="800" fontSize="17">{pct}%</text>
      <text x="50" y="64" textAnchor="middle" fill="var(--color-secondary)" fontFamily="Albert Sans, sans-serif" fontSize="9.5">ganados</text>
    </svg>
    </TipZone>
  );
}

/** Los últimos `n` meses, del más viejo al actual, con sus partidos y victorias. */
function fillMonths(monthlyStats = [], n = 12, now = new Date()) {
  const map = Object.fromEntries(monthlyStats.map((m) => [m.month, m]));
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const row = map[key];
    const victorias = row?.victorias ?? 0;
    const partidos = row?.partidos ?? 0;
    out.push({ key, year: d.getFullYear(), short: MONTHS[d.getMonth()], long: MONTHS_LONG[d.getMonth()], victorias, derrotas: Math.max(partidos - victorias, 0), partidos });
  }
  return out;
}

/**
 * Temporada: ganados arriba del eje, perdidos abajo, un mes por columna. El %
 * aparece desde 5 partidos en el mes; un mes sin partidos queda vacío (antes
 * se dibujaba como 0%).
 */
export function SeasonChart({ monthlyStats = [], months = 12, height = 72 }) {
  const rows = fillMonths(monthlyStats, months);
  const maxWin = Math.max(1, ...rows.map((m) => m.victorias));
  const maxLoss = Math.max(1, ...rows.map((m) => m.derrotas));
  const scale = Math.max(maxWin, maxLoss);
  const lossH = Math.round((maxLoss / scale) * height);
  const best = rows.reduce((b, m) => (m.partidos >= 5 && m.victorias > (b?.victorias ?? -1) ? m : b), null);
  const won = rows.reduce((a, m) => a + m.victorias, 0);
  const lost = rows.reduce((a, m) => a + m.derrotas, 0);

  return (
    <div className="flex flex-col gap-3">
      <TipZone>
      <div role="img" aria-label={`Ganados y perdidos por mes, últimos ${months} meses: ${won} ganados y ${lost} perdidos`}
        className="grid gap-0.5 group/season" style={{ gridTemplateColumns: `repeat(${months}, minmax(0, 1fr))` }}>
        {rows.map((m) => {
          const isBest = best && m.key === best.key;
          return (
            <div key={m.key} tabIndex={0}
              data-tip={m.partidos === 0 ? `${m.long} ${m.year}: sin partidos`
                : `${m.long} ${m.year}: ${m.victorias} ${m.victorias === 1 ? 'ganado' : 'ganados'} · ${m.derrotas} ${m.derrotas === 1 ? 'perdido' : 'perdidos'} · ${Math.round((m.victorias / m.partidos) * 100)}%`}
              className="flex flex-col items-center min-w-0 rounded-md outline-none transition-opacity group-hover/season:opacity-45 hover:!opacity-100 focus-visible:!opacity-100 focus-visible:ring-1 focus-visible:ring-border-strong cursor-default">
              <span className="text-[11px] text-dim h-4 tabular-nums">{m.partidos >= 5 ? `${Math.round((m.victorias / m.partidos) * 100)}%` : ''}</span>
              <div className="w-full flex items-end justify-center px-0.5" style={{ height }}>
                {m.victorias > 0 && (
                  <span className={`w-full max-w-7 rounded-t-[3px] ${isBest ? 'bg-brand' : 'bg-win'}`}
                    style={{ height: Math.max(2, Math.round((m.victorias / scale) * height)) }} />
                )}
              </div>
              <span className="w-full h-px bg-border-strong" />
              <div className="w-full flex items-start justify-center px-0.5" style={{ height: lossH + 2 }}>
                {m.derrotas > 0 && (
                  <span className="w-full max-w-7 rounded-b-[3px] bg-loss"
                    style={{ height: Math.max(2, Math.round((m.derrotas / scale) * height)) }} />
                )}
              </div>
              <span className={`text-[11px] mt-1 ${isBest ? 'text-white font-semibold' : 'text-dim'}`}>{m.short}</span>
            </div>
          );
        })}
      </div>
      </TipZone>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-secondary">
        <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-win" />Ganados</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-loss" />Perdidos</span>
        {best && <span className="ml-auto">Mejor mes: <b className="text-white">{best.long}</b>, {best.victorias} de {best.partidos}</span>}
      </div>
    </div>
  );
}
