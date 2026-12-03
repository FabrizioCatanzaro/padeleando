// Gráficos livianos del perfil, dibujados con SVG y divs: no cargan Recharts.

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
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={label ?? `${won} ganados y ${lost} perdidos`} className="shrink-0">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-border-mid)" strokeWidth="12" />
      {lost > 0 && (
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-danger)" strokeOpacity="0.8" strokeWidth="12"
          strokeDasharray={`${Math.max(0, c - wonLen - gap)} ${c}`} strokeDashoffset={-(wonLen + gap / 2)} transform="rotate(-90 50 50)" />
      )}
      {won > 0 && (
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-green)" strokeWidth="12"
          strokeDasharray={`${Math.max(0, wonLen - gap)} ${c}`} transform="rotate(-90 50 50)" />
      )}
      <text x="50" y="49" textAnchor="middle" fill="var(--color-white)" fontFamily="Unbounded, sans-serif" fontWeight="800" fontSize="17">{pct}%</text>
      <text x="50" y="64" textAnchor="middle" fill="var(--color-secondary)" fontFamily="Albert Sans, sans-serif" fontSize="9.5">ganados</text>
    </svg>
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
    out.push({ key, short: MONTHS[d.getMonth()], long: MONTHS_LONG[d.getMonth()], victorias, derrotas: Math.max(partidos - victorias, 0), partidos });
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
      <div role="img" aria-label={`Ganados y perdidos por mes, últimos ${months} meses: ${won} ganados y ${lost} perdidos`}
        className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${months}, minmax(0, 1fr))` }}>
        {rows.map((m) => {
          const isBest = best && m.key === best.key;
          return (
            <div key={m.key} className="flex flex-col items-center min-w-0">
              <span className="text-[11px] text-dim h-4 tabular-nums">{m.partidos >= 5 ? `${Math.round((m.victorias / m.partidos) * 100)}%` : ''}</span>
              <div className="w-full flex items-end justify-center px-0.5" style={{ height }}>
                {m.victorias > 0 && (
                  <span className={`w-full max-w-7 rounded-t-[3px] ${isBest ? 'bg-brand' : 'bg-chart-1'}`}
                    style={{ height: Math.max(2, Math.round((m.victorias / scale) * height)) }} />
                )}
              </div>
              <span className="w-full h-px bg-border-strong" />
              <div className="w-full flex items-start justify-center px-0.5" style={{ height: lossH + 2 }}>
                {m.derrotas > 0 && (
                  <span className="w-full max-w-7 rounded-b-[3px] bg-danger/45"
                    style={{ height: Math.max(2, Math.round((m.derrotas / scale) * height)) }} />
                )}
              </div>
              <span className={`text-[11px] mt-1 ${isBest ? 'text-white font-semibold' : 'text-dim'}`}>{m.short}</span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-secondary">
        <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-chart-1" />Ganados</span>
        <span className="inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-danger/45" />Perdidos</span>
        {best && <span className="ml-auto">Mejor mes: <b className="text-white">{best.long}</b>, {best.victorias} de {best.partidos}</span>}
      </div>
    </div>
  );
}
