// Estadísticas avanzadas (Jugador+). La temporada de 12 meses vive en la parte
// gratis de la pestaña, que la muestra completa cuando corresponde: acá queda
// el detalle de cómo, cuándo y con qué ritmo juega. Ya no usa Recharts.
import { Link } from 'react-router-dom';
import { ChevronRight, Handshake, Swords, Target } from 'lucide-react';
import SectionRule from '../shared/SectionRule';
import { FORMAT_NAME } from './organizerFormat';
import { TipZone } from './ProfileCharts';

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
      <TipZone>
        <div className="flex h-2.5 rounded-full overflow-hidden gap-0.5 group/bars">
          <span data-tip={`${a} ${la} · ${Math.round(pa)}%`} className={`bg-win ${'transition-opacity group-hover/bars:opacity-50 hover:!opacity-100 cursor-default'}`} style={{ width: `${pa}%` }} />
          <span data-tip={`${b} ${lb} · ${total > 0 ? 100 - Math.round(pa) : 0}%`} className={`bg-loss flex-1 ${'transition-opacity group-hover/bars:opacity-50 hover:!opacity-100 cursor-default'}`} />
        </div>
      </TipZone>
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
  { dow: 1, label: 'Lun', full: 'Lunes' }, { dow: 2, label: 'Mar', full: 'Martes' }, { dow: 3, label: 'Mié', full: 'Miércoles' },
  { dow: 4, label: 'Jue', full: 'Jueves' }, { dow: 5, label: 'Vie', full: 'Viernes' }, { dow: 6, label: 'Sáb', full: 'Sábado' },
  { dow: 0, label: 'Dom', full: 'Domingo' },
];

function Weekdays({ weekdayStats }) {
  const byDow = Object.fromEntries((weekdayStats ?? []).map((w) => [w.dow, w]));
  const rows = WEEK.map((d) => ({ ...d, partidos: byDow[d.dow]?.partidos ?? 0, victorias: byDow[d.dow]?.victorias ?? 0 }));
  const max = Math.max(1, ...rows.map((r) => r.partidos));
  if (rows.every((r) => r.partidos === 0)) return null;
  return (
    <TipZone className="flex flex-col gap-2">
      <p className="m-0 text-[12.5px] text-secondary">Partidos y % de victorias por día. El % aparece desde {MIN_PCT} partidos.</p>
      {rows.map((r) => (
        <div key={r.dow} tabIndex={r.partidos ? 0 : undefined}
          data-tip={r.partidos ? `${r.full}: ${r.partidos} ${r.partidos === 1 ? 'partido' : 'partidos'} · ${r.victorias} ${r.victorias === 1 ? 'ganado' : 'ganados'}` : undefined}
          className="grid grid-cols-[34px_1fr_84px] items-center gap-2 text-[12.5px] rounded outline-none hover:bg-surface-alt focus-visible:bg-surface-alt cursor-default">
          <span className={r.partidos ? 'text-white' : 'text-dim'}>{r.label}</span>
          <span className="h-2.5 rounded bg-surface-alt overflow-hidden" aria-hidden="true">
            {r.partidos > 0 && <span className="block h-full rounded bg-secondary" style={{ width: `${Math.max(2, (r.partidos / max) * 100)}%` }} />}
          </span>
          <span className="text-right text-secondary tabular-nums">
            {r.partidos === 0 ? '—' : r.partidos >= MIN_PCT
              ? <>{r.partidos} · <b className="text-white">{Math.round((r.victorias / r.partidos) * 100)}%</b></>
              : r.partidos}
          </span>
        </div>
      ))}
    </TipZone>
  );
}

const RAMP = ['var(--color-heat-0)', 'var(--color-heat-1)', 'var(--color-heat-2)', 'var(--color-heat-3)', 'var(--color-heat-4)'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DAYFMT = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', month: 'short' });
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
      days.push({ key, future: day > today, n: map[key] ?? 0, label: DAYFMT.format(day) });
    }
    cols.push({ key: ymd(d), month: d.getDate() <= 7 ? MONTHS[d.getMonth()] : '', days });
  }

  return (
    <TipZone className="overflow-x-auto overflow-y-visible pt-9 -mt-9">
      <div className="inline-flex flex-col gap-0.5 min-w-max">
        <div className="flex gap-0.5">
          {cols.map((c) => <span key={c.key} className="w-2.5 text-[11px] text-dim whitespace-nowrap overflow-visible">{c.month}</span>)}
        </div>
        <div className="flex gap-0.5" role="img" aria-label={`Partidos por día, últimas ${weeks} semanas`}>
          {cols.map((c) => (
            <span key={c.key} className="flex flex-col gap-0.5">
              {c.days.map((d) => (
                <span key={d.key} data-tip={d.future ? undefined : `${d.label}: ${d.n ? `${d.n} ${d.n === 1 ? 'partido' : 'partidos'}` : 'sin partidos'}`}
                  className="w-2.5 h-2.5 rounded-[2px] hover:outline hover:outline-1 hover:outline-white" style={{ background: d.future ? 'transparent' : RAMP[level(d.n)] }} />
              ))}
            </span>
          ))}
        </div>
      </div>
    </TipZone>
  );
}

const ROUND_NAME = { dieciseisavos: '16avos', octavos: 'Octavos', cuartos: 'Cuartos', semis: 'Semis', final: 'Finales' };
const FORMAT_ALL = { ...FORMAT_NAME, amistoso: 'Amistosos' };
const winPct = (r) => (r.partidos > 0 ? Math.round((r.victorias / r.partidos) * 100) : 0);

function PersonName({ p }) {
  return p.username
    ? <Link to={`/u/${p.username}`} className="text-white no-underline hover:text-brand truncate">{p.name}</Link>
    : <span className="text-white truncate">{p.name}</span>;
}

// % de victorias con cada compañero. La barra mide el % real.
function Partners({ partners, third }) {
  const best = [...partners].sort((a, b) => winPct(b) - winPct(a) || b.partidos - a.partidos)[0];
  return (
    <TipZone className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-1">
      <p className="m-0 mb-1 text-[12.5px] text-secondary">Victorias con cada compañero, desde 10 partidos juntos.</p>
      {partners.map((p) => (
        <div key={p.key} className="grid grid-cols-[minmax(0,90px)_1fr_40px_52px] items-center gap-2.5 py-2 border-b border-border last:border-0 text-[13px]">
          <PersonName p={p} />
          <span data-tip={`${p.victorias} ganados · ${p.partidos - p.victorias} perdidos`} className="h-2 rounded-full bg-border-mid overflow-hidden cursor-default">
            <span className="block h-full bg-win" style={{ width: `${winPct(p)}%` }} />
          </span>
          <span className="text-right font-condensed font-bold text-white tabular-nums">{winPct(p)}%</span>
          <span className="text-right text-[11.5px] text-muted tabular-nums">{p.partidos} PJ</span>
        </div>
      ))}
      {best && (
        <p className="m-0 mt-2 text-[12.5px] text-content">
          {third ? 'Su' : 'Tu'} mejor dupla: <b className="text-white">{best.name}</b>, {best.victorias} de {best.partidos}.
        </p>
      )}
    </TipZone>
  );
}

// Historial contra los rivales más enfrentados.
function Rivals({ rivals, third }) {
  return (
    <div className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col">
      <p className="m-0 mb-1 text-[12.5px] text-secondary">Los rivales que más {third ? 'enfrentó' : 'enfrentaste'}, desde 5 partidos.</p>
      {rivals.map((r) => {
        const pct = winPct(r);
        const tag = pct >= 60 ? (third ? 'Le gana seguido' : 'Le ganás seguido') : pct <= 40 ? (third ? 'Le cuesta' : 'Te cuesta') : null;
        return (
          <div key={r.key} className="flex items-center gap-3 py-2.5 border-b border-border last:border-0">
            <span className="min-w-0 flex-1 flex flex-col">
              <span className="text-[13.5px] font-semibold truncate"><PersonName p={r} /></span>
              <span className="text-[11.5px] text-muted mt-0.5">
                {r.partidos} partidos en contra{tag ? <> · <span className="text-content font-semibold">{tag}</span></> : null}
              </span>
            </span>
            <span className="shrink-0 font-condensed font-bold text-[15px] text-white tabular-nums">{r.victorias}-{r.partidos - r.victorias}</span>
          </div>
        );
      })}
    </div>
  );
}

function Formats({ formats }) {
  const rows = Object.entries(formats).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.partidos - a.partidos);
  return (
    <TipZone className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col">
      <p className="m-0 mb-1 text-[12.5px] text-secondary">% de victorias por formato. El % aparece desde {MIN_PCT} partidos.</p>
      {rows.map((r) => (
        <div key={r.id} className="flex flex-col gap-1.5 py-2.5 border-b border-border last:border-0">
          <span className="flex justify-between text-[13px]">
            <span className="text-white font-semibold">{FORMAT_ALL[r.id] ?? r.id}</span>
            <span className="font-condensed font-bold text-white tabular-nums">{r.partidos >= MIN_PCT ? `${winPct(r)}%` : '—'}</span>
          </span>
          {r.partidos >= MIN_PCT && (
            <span data-tip={`${r.victorias} ganados · ${r.partidos - r.victorias} perdidos`} className="h-2 rounded-full bg-border-mid overflow-hidden cursor-default">
              <span className="block h-full bg-win" style={{ width: `${winPct(r)}%` }} />
            </span>
          )}
          <span className="text-[11.5px] text-muted">{r.partidos} {r.partidos === 1 ? 'partido' : 'partidos'} · {r.victorias} {r.victorias === 1 ? 'ganado' : 'ganados'}</span>
        </div>
      ))}
    </TipZone>
  );
}

function Rounds({ rounds }) {
  return (
    <div className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-3">
      <p className="m-0 text-[12.5px] text-secondary">Partidos ganados en cada ronda del cuadro, contando las copas de plata.</p>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${rounds.length}, minmax(0, 1fr))` }}>
        {rounds.map((r) => (
          <div key={r.round} className="bg-surface-alt rounded-lg px-2 py-2.5 text-center">
            <div className="text-[11px] text-secondary">{ROUND_NAME[r.round] ?? r.round}</div>
            <div className="font-condensed font-extrabold text-[18px] text-white mt-1 tabular-nums">{r.victorias}/{r.partidos}</div>
            <div className="text-[11px] text-muted mt-0.5">ganados</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Cuadro destacado: una persona, la cifra que lo prueba y el link a sus partidos.
function Highlight({ icon, title, person, stat, href }) {
  if (!person) return null;
  const Icon = icon;
  return (
    <section aria-label={title} className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-2.5 min-w-0">
      <span className="flex items-center gap-1.5 text-[12px] text-secondary">
        <Icon size={14} className="shrink-0" aria-hidden="true" />{title}
      </span>
      <span className="font-condensed font-bold text-[17px] leading-tight text-white truncate">
        {person.username
          ? <Link to={`/u/${person.username}`} className="text-white no-underline hover:text-brand">{person.name}</Link>
          : person.name}
      </span>
      <span className="text-[12.5px] text-content">{stat}</span>
      <Link to={href} className="mt-auto inline-flex items-center gap-1 min-h-11 text-[13px] text-brand no-underline hover:brightness-110">
        Ver los {person.partidos} partidos<ChevronRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

export default function AdvancedStats({ stats, dailyActivity, weekdayStats, recentMatches = [], people = null, third = true, username }) {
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
          <Kpi value={`${lastPct}%`} label={`Últimos ${last.length}`} tone={diffPts >= 0 ? 'var(--color-win)' : 'var(--color-loss)'}
            sub={diffPts === 0 ? `igual que su ${pct}%` : `${Math.abs(diffPts)} puntos ${diffPts > 0 ? 'arriba' : 'abajo'} de su ${pct}%`} />
        )}
        {partidos > 0 && (
          <Kpi value={`${gf - gc >= 0 ? '+' : ''}${((gf - gc) / partidos).toLocaleString('es-AR', { maximumFractionDigits: 2 })}`}
            label="Games por partido" sub="diferencia promedio" tone="var(--color-win)" />
        )}
        {timed > 0 && (
          <Kpi value={fmtDuracion(stats.segundos_jugados ?? 0)} label="En cancha" tone="var(--color-content)"
            sub={`${fmtDuracion((stats.segundos_jugados ?? 0) / timed)} por partido · ${timed} con tiempo`} />
        )}
        <Kpi value={activeMonths} label="Meses activos" sub="últimos 12 meses" tone="var(--color-secondary)" />
      </div>

      {(people?.best_partner || people?.favorite_rival || people?.nemesis) && (
        <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
          <Highlight icon={Handshake} title={third ? 'Su mejor compañero' : 'Tu mejor compañero'} person={people.best_partner}
            stat={people.best_partner && `${people.best_partner.victorias} ganados de ${people.best_partner.partidos} juntos · ${winPct(people.best_partner)}%`}
            href={people.best_partner ? `/u/${username}/con/${encodeURIComponent(people.best_partner.key)}` : ''} />
          <Highlight icon={Target} title={third ? 'Su rival favorito' : 'Tu rival favorito'} person={people.favorite_rival}
            stat={people.favorite_rival && `Le ${third ? 'ganó' : 'ganaste'} ${people.favorite_rival.victorias} de ${people.favorite_rival.partidos}`}
            href={people.favorite_rival ? `/u/${username}/contra/${encodeURIComponent(people.favorite_rival.key)}` : ''} />
          <Highlight icon={Swords} title={third ? 'Su némesis' : 'Tu némesis'} person={people.nemesis}
            stat={people.nemesis && `${third ? 'Le ganó' : 'Te ganó'} ${people.nemesis.partidos - people.nemesis.victorias} de ${people.nemesis.partidos}`}
            href={people.nemesis ? `/u/${username}/contra/${encodeURIComponent(people.nemesis.key)}` : ''} />
        </div>
      )}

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

      {people?.partners?.length > 0 && (<><SectionRule>CON QUIÉN</SectionRule><Partners partners={people.partners} third={third} /></>)}
      {people?.rivals?.length > 0 && (<><SectionRule>CONTRA QUIÉN</SectionRule><Rivals rivals={people.rivals} third={third} /></>)}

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

      {people?.formats && Object.keys(people.formats).length > 1 && (<><SectionRule>EN QUÉ FORMATO</SectionRule><Formats formats={people.formats} /></>)}
      {people?.rounds?.length > 0 && (<><SectionRule>EN EL CUADRO</SectionRule><Rounds rounds={people.rounds} /></>)}
    </div>
  );
}
