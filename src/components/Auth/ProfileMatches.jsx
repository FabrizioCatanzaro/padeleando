import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import { MatchList } from './MatchRow';
import { TipZone } from './ProfileCharts';
import { profileMatchHref } from '../../utils/friendlies';
import SortMenu from '../shared/SortMenu';

const PAGE = 15;

const FILTERS = [
  { id: 'all',  label: 'Todos' },
  { id: 'win',  label: 'Ganados' },
  { id: 'loss', label: 'Perdidos' },
];

const SORTS = [
  { id: 'date-desc', short: 'Fecha ↓', label: 'Fecha · más nuevo primero' },
  { id: 'date-asc',  short: 'Fecha ↑', label: 'Fecha · más viejo primero' },
];

const day = (m) => String(m.played_at ?? '').slice(0, 10);

const MONTH = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const monthLabel = (key) => (key ? MONTH.format(new Date(`${key}-15T12:00:00Z`)).toUpperCase() : 'SIN FECHA');

// Agrupa la lista ya ordenada por mes, conservando el orden.
function byMonth(list) {
  const out = [];
  for (const m of list) {
    const key = day(m).slice(0, 7);
    const last = out[out.length - 1];
    if (last && last.key === key) last.items.push(m);
    else out.push({ key, items: [m] });
  }
  return out;
}

// Balance de toda la carrera: sale de `stats`, no de la lista, que trae sólo
// los últimos partidos. La barra partida es una proporción real.
function Balance({ stats }) {
  const played = stats?.partidos ?? 0;
  if (!played) return null;
  const wins = stats.victorias ?? 0;
  const losses = Math.max(played - wins, 0);
  const pct = Math.round((wins / played) * 100);
  const extras = [
    stats.racha > 0 && `Racha actual: ${stats.racha}`,
    Number.isFinite(stats.racha_max) && stats.racha_max > 0 && `Mejor racha: ${stats.racha_max}`,
    Number.isFinite(stats.ajustados) && stats.ajustados > 0 && `Parejos (1 game): ${stats.ajustados_ganados}-${stats.ajustados - stats.ajustados_ganados}`,
  ].filter(Boolean);
  return (
    <section aria-label="Balance" className="rounded-2xl border border-border-mid bg-surface p-4 mb-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="text-[12px] text-secondary">Balance</div>
          <div className="font-condensed font-extrabold text-[26px] leading-none text-white mt-1.5 tabular-nums">
            {wins}<span className="text-muted font-medium"> – </span>{losses}
          </div>
        </div>
        <div className="text-right">
          <div className="font-condensed font-extrabold text-[20px] leading-none text-brand tabular-nums">{pct}%</div>
          <div className="text-[12px] text-secondary mt-1">victorias</div>
        </div>
      </div>
      <TipZone className="mt-3">
        <div className="flex h-2.5 rounded-full overflow-hidden gap-0.5">
          <span data-tip={`${wins} ganados · ${pct}%`} className="bg-win cursor-default hover:brightness-125" style={{ width: `${pct}%` }} />
          <span data-tip={`${losses} perdidos · ${100 - pct}%`} className="bg-loss flex-1 cursor-default hover:brightness-125" />
        </div>
      </TipZone>
      {extras.length > 0 && (
        <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 mt-2.5 text-[12px] text-secondary">
          {extras.map((e) => <span key={e}>{e}</span>)}
        </div>
      )}
    </section>
  );
}

// Historial completo. Los contadores de los chips salen de la lista entera, no
// de la filtrada: si dijeran lo mismo que el filtro activo no servirían para
// elegir. Los azulejos, en cambio, describen el filtro puesto.
export default function ProfileMatches({ matches = [], stats }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState('all');
  const [group,  setGroup]  = useState('all');
  const [sort,   setSort]   = useState('date-desc');
  const [shown,  setShown]  = useState(PAGE);

  const counts = useMemo(() => ({
    all:  matches.length,
    win:  matches.filter((m) => m.result === 'win').length,
    loss: matches.filter((m) => m.result === 'loss').length,
  }), [matches]);

  // Una categoría privada llega sin nombre ni id: no puede ser una opción del
  // menú, pero sus partidos siguen contando en "todas".
  const groupOptions = useMemo(() => {
    const seen = new Map();
    for (const m of matches) {
      if (m.group_id && m.group_name && !seen.has(String(m.group_id))) {
        seen.set(String(m.group_id), { id: String(m.group_id), short: m.group_name, label: m.group_name });
      }
    }
    return [{ id: 'all', short: 'Categoría', label: 'Todas las categorías' }, ...seen.values()];
  }, [matches]);

  const list = useMemo(() => {
    const out = matches.filter((m) =>
      (filter === 'all' || m.result === filter) &&
      (group  === 'all' || String(m.group_id) === group));
    return out.sort((a, b) => (sort === 'date-asc' ? 1 : -1) * (day(a) > day(b) ? 1 : day(a) < day(b) ? -1 : 0));
  }, [matches, filter, group, sort]);

  const reset = (fn) => (v) => { fn(v); setShown(PAGE); };

  if (matches.length === 0) {
    return (
      <div className="border border-dashed border-border-strong rounded-xl p-8 text-center">
        <p className="text-muted text-sm font-sans m-0">Todavía no hay partidos cargados.</p>
      </div>
    );
  }

  return (
    <>
      <Balance stats={stats} />
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => reset(setFilter)(f.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11.5px] font-sans cursor-pointer transition-colors border ${
              filter === f.id
                ? 'bg-white border-white text-base font-semibold'
                : 'bg-transparent border-border-strong text-muted hover:text-soft hover:border-soft'
            }`}
          >
            {f.label} <span className="opacity-55 font-semibold">{counts[f.id]}</span>
          </button>
        ))}
        <span className="flex-1 min-w-0" />
        {groupOptions.length > 1 && (
          <SortMenu
            value={group}
            onChange={reset(setGroup)}
            options={groupOptions}
            icon={LayoutGrid}
            heading="CATEGORÍA"
            title="Filtrar por categoría"
            variant="chip"
          />
        )}
        <SortMenu
          value={sort}
          onChange={reset(setSort)}
          options={SORTS}
          heading="ORDENAR POR"
          title="Ordenar partidos"
          variant="chip"
        />
      </div>

      <p className="m-0 mb-3 text-[12px] text-muted">
        {matches.length < (stats?.partidos ?? 0)
          ? `Los últimos ${matches.length} de ${stats.partidos} partidos`
          : `${matches.length} ${matches.length === 1 ? 'partido' : 'partidos'}`}
      </p>

      {list.length === 0 ? (
        <div className="border border-dashed border-border-strong rounded-xl p-8 text-center">
          <p className="text-muted text-sm font-sans m-0">Ningún partido coincide con este filtro.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {byMonth(list.slice(0, shown)).map((g) => {
            const w = g.items.filter((m) => m.result === 'win').length;
            const l = g.items.filter((m) => m.result === 'loss').length;
            return (
              <section key={g.key || 'none'} aria-label={monthLabel(g.key)}>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className="m-0 font-condensed font-bold text-[11.5px] tracking-[0.14em] text-muted">{monthLabel(g.key)}</h3>
                  <span className="text-[11.5px] text-muted tabular-nums">{w}-{l}</span>
                </div>
                <MatchList matches={g.items} onOpen={(m) => navigate(profileMatchHref(m))} />
              </section>
            );
          })}
        </div>
      )}

      {list.length > shown && (
        <div className="flex justify-center mt-4">
          <button
            type="button"
            onClick={() => setShown((s) => s + PAGE)}
            className="bg-transparent border border-border-mid text-muted px-3.5 py-2 rounded-lg text-xs font-mono cursor-pointer hover:border-border-strong hover:text-soft transition-colors"
          >
            VER MÁS ({list.length - shown} restantes)
          </button>
        </div>
      )}
    </>
  );
}
