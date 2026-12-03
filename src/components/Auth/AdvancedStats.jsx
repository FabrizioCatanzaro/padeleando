// Estadísticas avanzadas (Jugador+). La temporada de 12 meses vive en la parte
// gratis de la pestaña, que la muestra completa cuando corresponde: acá queda
// el detalle de cómo, cuándo y con qué ritmo juega. Ya no usa Recharts.
import SectionRule from '../shared/SectionRule';

const MIN_PCT = 5;      // partidos mínimos para mostrar un %
const MIN_SETS = 5;     // partidos al mejor de tres para mostrar sets y remontadas

function Kpi({ value, label, sub, tone }) {
  return (
    <div className="bg-surface-alt rounded-xl px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
      <span className="flex items-center gap-1.5 text-[11px] text-secondary">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone }} />{label}
      </span>
      <span className="font-condensed font-extrabold text-[21px] leading-none text-white tabular-nums">{value}</span>
      {sub && <span className="text-[11.5px] text-muted">{sub}</span>}
    </div>
  );
}

// A favor contra en contra, en una barra partida que mide de verdad.
function Pair({ label, a, b, la, lb, note }) {
  const total = a + b;
  const pa = total > 0 ? (a / total) * 100 : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-3 text-[13px]">
        <span className="text-white font-semibold">{label}</span>
        {note && <span className="text-secondary text-right">{note}</span>}
      </div>
      <div className="flex h-2 rounded-full overflow-hidden gap-0.5" aria-hidden="true">
        <span className="bg-green" style={{ width: `${pa}%` }} />
        <span className="bg-danger/75 flex-1" />
      </div>
      <div className="flex justify-between text-[12px] text-secondary tabular-nums">
        <span><b className="text-white">{a}</b> {la}</span>
        <span>{lb} <b className="text-white">{b}</b></span>
      </div>
    </div>
  );
}

function fmtDuracion(segundos) {
  const min = Math.round(segundos / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} m`;
}

// La semana arranca el lunes; el backend usa el DOW de Postgres (0 = domingo).
const WEEK = [
  { dow: 1, label: 'Lun' }, { dow: 2, label: 'Mar' }, { dow: 3, label: 'Mié' }, { dow: 4, label: 'Jue' },
  { dow: 5, label: 'Vie' }, { dow: 6, label: 'Sáb' }, { dow: 0, label: 'Dom' },
];

function Weekdays({ weekdayStats }) {
  const byDow = Object.fromEntries((weekdayStats ?? []).map((w) => [w.dow, w]));
  const rows = WEEK.map((d) => ({ ...d, partidos: byDow[d.dow]?.partidos ?? 0, victorias: byDow[d.dow]?.victorias ?? 0 }));
  const max = Math.max(1, ...rows.map((r) => r.partidos));
  if (rows.every((r) => r.partidos === 0)) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-[12.5px] text-secondary">Partidos y % de victorias por día. El % aparece desde {MIN_PCT} partidos.</p>
      {rows.map((r) => (
        <div key={r.dow} className="grid grid-cols-[34px_1fr_84px] items-center gap-2 text-[12.5px]">
          <span className={r.partidos ? 'text-white' : 'text-dim'}>{r.label}</span>
          <span className="h-2.5 rounded bg-surface-alt overflow-hidden" aria-hidden="true">
            {r.partidos > 0 && <span className="block h-full rounded bg-chart-2" style={{ width: `${Math.max(2, (r.partidos / max) * 100)}%` }} />}
          </span>
          <span className="text-right text-secondary tabular-nums">
            {r.partidos === 0 ? '—' : r.partidos >= MIN_PCT
              ? <>{r.partidos} · <b className="text-white">{Math.round((r.victorias / r.partidos) * 100)}%</b></>
              : r.partidos}
          </span>
        </div>
      ))}
    </div>
  );
}

const RAMP = ['var(--color-heat-0)', 'var(--color-heat-1)', 'var(--color-heat-2)', 'var(--color-heat-3)', 'var(--color-heat-4)'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// Jornadas jugadas. La escala va hasta la jornada más larga del jugador: con
// un tope fijo de 4, una liga de 8 a 11 partidos por noche pintaba todo igual.
function Jornadas({ dailyActivity, weeks }) {
  const map = Object.fromEntries((dailyActivity ?? []).map((d) => [d.day, d.partidos]));
  const max = Math.max(1, ...Object.values(map));
  const level = (n) => (n <= 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today); start.setDate(start.getDate() - (weeks * 7 - 1));
  const dow = start.getDay(); start.setDate(start.getDate() - (dow === 0 ? 6 : dow - 1));

  const cols = [];
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 7)) {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(d); day.setDate(day.getDate() + i);
      const key = ymd(day);
      days.push({ key, future: day > today, n: map[key] ?? 0 });
    }
    cols.push({ key: ymd(d), month: d.getDate() <= 7 ? MONTHS[d.getMonth()] : '', days });
  }

  return (
    <div className="overflow-x-auto">
      <div className="inline-flex flex-col gap-0.5 min-w-max">
        <div className="flex gap-0.5">
          {cols.map((c) => <span key={c.key} className="w-2.5 text-[11px] text-dim whitespace-nowrap overflow-visible">{c.month}</span>)}
        </div>
        <div className="flex gap-0.5" role="img" aria-label={`Partidos por día, últimas ${weeks} semanas`}>
          {cols.map((c) => (
            <span key={c.key} className="flex flex-col gap-0.5">
              {c.days.map((d) => (
                <span key={d.key} title={d.n ? `${d.key}: ${d.n} ${d.n === 1 ? 'partido' : 'partidos'}` : d.key}
                  className="w-2.5 h-2.5 rounded-[2px]" style={{ background: d.future ? 'transparent' : RAMP[level(d.n)] }} />
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdvancedStats({ stats, dailyActivity, weekdayStats, recentMatches = [] }) {
  const partidos = stats.partidos ?? 0;
  const gf = stats.games_favor ?? 0;
  const gc = stats.games_contra ?? 0;
  const pct = partidos > 0 ? Math.round(((stats.victorias ?? 0) / partidos) * 100) : 0;

  const last = recentMatches.slice(0, 20);
  const lastPct = last.length >= 10 ? Math.round((last.filter((m) => m.result === 'win').length / last.length) * 100) : null;
  const diffPts = lastPct != null ? lastPct - pct : null;
  const timed = stats.partidos_con_duracion ?? 0;
  const activeMonths = new Set((dailyActivity ?? []).map((d) => d.day.slice(0, 7))).size;

  const sets = stats.sets;
  const setsOk = sets?.disponible && sets.partidos >= MIN_SETS;
  const blanqueos = (stats.blanqueos_dados ?? 0) + (stats.blanqueos_sufridos ?? 0);
  const maxDay = Math.max(0, ...(dailyActivity ?? []).map((d) => d.partidos));

  return (
    <div className="mb-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {lastPct != null && (
          <Kpi value={`${lastPct}%`} label={`Últimos ${last.length}`} tone={diffPts >= 0 ? 'var(--color-green)' : 'var(--color-danger)'}
            sub={diffPts === 0 ? `igual que su ${pct}%` : `${Math.abs(diffPts)} puntos ${diffPts > 0 ? 'arriba' : 'abajo'} de su ${pct}%`} />
        )}
        {partidos > 0 && (
          <Kpi value={`${gf - gc >= 0 ? '+' : ''}${((gf - gc) / partidos).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
            label="Games por partido" sub="diferencia promedio" tone="var(--color-green)" />
        )}
        {timed > 0 && (
          <Kpi value={fmtDuracion(stats.segundos_jugados ?? 0)} label="En cancha" tone="var(--color-content)"
            sub={`${fmtDuracion((stats.segundos_jugados ?? 0) / timed)} por partido · ${timed} con tiempo`} />
        )}
        <Kpi value={activeMonths} label="Meses activos" sub="últimos 12 meses" tone="var(--color-chart-2)" />
      </div>

      <SectionRule>CÓMO GANA</SectionRule>
      <div className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-4">
        <Pair label="Games" a={gf} b={gc} la="a favor" lb="en contra"
          note={gf + gc > 0 ? `${Math.round((gf / (gf + gc)) * 100)}% propios` : null} />
        {(stats.ajustados ?? 0) > 0 && (
          <Pair label="Partidos parejos" a={stats.ajustados_ganados} b={stats.ajustados - stats.ajustados_ganados}
            la="ganados" lb="perdidos" note={`definidos por 1 game · ${stats.ajustados}`} />
        )}
        {blanqueos > 0 && (
          <Pair label="Blanqueos" a={stats.blanqueos_dados ?? 0} b={stats.blanqueos_sufridos ?? 0}
            la="dados" lb="sufridos" note="el rival no hizo games" />
        )}
        {setsOk ? (
          <>
            <Pair label="Sets" a={sets.sets_favor} b={sets.sets_contra} la="ganados" lb="perdidos"
              note={`${sets.partidos} partidos al mejor de tres`} />
            <p className="m-0 text-[12.5px] text-content">
              <b className="text-white">{sets.remontadas}</b> {sets.remontadas === 1 ? 'remontada' : 'remontadas'}: perdió el primer set y ganó el partido.
            </p>
          </>
        ) : sets?.partidos > 0 ? (
          <p className="m-0 text-[12px] text-muted">Sets y remontadas aparecen desde {MIN_SETS} partidos al mejor de tres. Hoy hay {sets.partidos}.</p>
        ) : null}
      </div>

      <SectionRule>CUÁNDO</SectionRule>
      <div className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-4">
        <Weekdays weekdayStats={weekdayStats} />
        {dailyActivity?.length > 0 && (
          <>
            <span className="h-px bg-border" />
            <div className="flex items-center justify-between gap-3 text-[12.5px] text-secondary">
              <span>Jornadas jugadas</span>
              <span className="flex items-center gap-1 text-[11px] text-dim">
                1{RAMP.map((c) => <span key={c} className="w-2.5 h-2.5 rounded-[2px]" style={{ background: c }} />)}{maxDay}
              </span>
            </div>
            <div className="sm:hidden"><Jornadas dailyActivity={dailyActivity} weeks={26} /></div>
            <div className="hidden sm:block"><Jornadas dailyActivity={dailyActivity} weeks={52} /></div>
            <p className="m-0 text-[11.5px] text-muted">La escala va hasta su jornada más larga ({maxDay} {maxDay === 1 ? 'partido' : 'partidos'}).</p>
          </>
        )}
      </div>
    </div>
  );
}
