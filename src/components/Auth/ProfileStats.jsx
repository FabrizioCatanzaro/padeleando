import { useNavigate } from 'react-router-dom';
import { Building2, ChevronRight } from 'lucide-react';
import SectionRule from '../shared/SectionRule';
import PlayerAvatar from '../shared/PlayerAvatar';
import ClubLogo from '../shared/ClubLogo';

// La mitad libre de la pestaña: sale de `stats`, `club_stats` y
// `frequent_partners`, que el servidor manda siempre. Nada de acá depende del
// plan, por eso lleva escrito "siempre visible": el visitante que ve el bloque
// premium tapado tiene que entender qué parte sí está viendo.
//
// Regla de las barras: sólo se llenan con una proporción real (victorias sobre
// partidos, títulos sobre torneos, partidos juntos sobre el total). Si no hay
// proporción, no hay barra.

const R = 40;
const CIRC = 2 * Math.PI * R;

function Ring({ pct }) {
  return (
    <svg width="96" height="96" viewBox="0 0 96 96" role="img" aria-label={`${pct}% de victorias`} className="shrink-0">
      <circle cx="48" cy="48" r={R} fill="none" stroke="var(--color-border-mid)" strokeWidth="8" />
      <circle cx="48" cy="48" r={R} fill="none" stroke="var(--color-brand)" strokeWidth="8" strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * CIRC} ${CIRC}`} transform="rotate(-90 48 48)" />
      <text x="48" y="54" textAnchor="middle" fill="var(--color-white)" fontFamily="Unbounded, sans-serif" fontWeight="800" fontSize="19">{pct}%</text>
    </svg>
  );
}

function Tile({ value, label, sub, tone, meter }) {
  return (
    <div className="bg-surface-alt rounded-xl px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
      <span className="flex items-center gap-1.5 text-[11px] text-secondary">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone }} />{label}
      </span>
      <span className="font-condensed font-extrabold text-[26px] leading-none text-white tabular-nums">{value}</span>
      {meter != null && (
        <span className="h-[3px] rounded-full bg-border-mid overflow-hidden" aria-hidden="true">
          <span className="block h-full" style={{ width: `${meter}%`, background: tone }} />
        </span>
      )}
      {sub ? <span className="text-[11.5px] text-muted">{sub}</span> : null}
    </div>
  );
}

function Bar({ pct, tone }) {
  return (
    <span className="block h-1 rounded-full bg-border-mid overflow-hidden" aria-hidden="true">
      <span className="block h-full" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: tone }} />
    </span>
  );
}

export default function ProfileStats({ stats, clubStats = [], partners = [], friendliesOnly = false, third = true, nivel = null }) {
  const navigate = useNavigate();
  const partidos  = stats?.partidos ?? 0;
  const victorias = stats?.victorias ?? 0;
  const perdidos  = Math.max(partidos - victorias, 0);
  const pct = partidos > 0 ? Math.round((victorias / partidos) * 100) : 0;
  const torneos = stats?.torneos ?? 0;
  const titulos = stats?.titulos ?? 0;

  return (
    <>
      <SectionRule action={<span className="shrink-0 text-[11px] tracking-[0.12em] text-dim">SIEMPRE VISIBLE</span>}>
        {third ? 'SU JUEGO' : 'TU JUEGO'}
      </SectionRule>

      <section aria-label="Efectividad" className="rounded-2xl border border-border-mid bg-surface p-4 flex items-center gap-4">
        <Ring pct={pct} />
        <div className="min-w-0 flex-1 flex flex-col gap-2">
          <span className="text-[11px] font-bold tracking-[0.1em] text-secondary">EFECTIVIDAD</span>
          <p className="m-0 text-[13.5px] text-content leading-relaxed">
            {partidos > 0
              ? <><b className="text-white">{victorias} {victorias === 1 ? 'ganado' : 'ganados'}</b> y {perdidos} {perdidos === 1 ? 'perdido' : 'perdidos'} en {partidos} {partidos === 1 ? 'partido' : 'partidos'}.</>
              : 'Todavía no hay partidos cargados.'}
          </p>
          <span className="text-[12px] text-secondary">
            {stats?.racha > 0 ? `Racha actual: ${stats.racha} al hilo` : 'Sin racha en curso'}
            {nivel && <> · <span style={{ color: nivel.color }}>{nivel.label}</span></>}
          </span>
        </div>
      </section>

      {friendliesOnly ? (
        <div className="grid grid-cols-2 gap-2 mt-2.5">
          <Tile value={clubStats.length} label="Clubes" sub={third ? 'donde jugó' : 'donde jugaste'} tone="var(--color-content)" />
          <Tile value={stats?.racha ?? 0} label="Racha actual" tone="var(--color-brand)" />
        </div>
      ) : (
        <>
          <SectionRule>EN TORNEOS</SectionRule>
          <div className="grid grid-cols-2 gap-2">
            <Tile value={torneos} label="Torneos jugados" tone="var(--color-content)"
              sub={stats?.torneos_este_mes > 0 ? `${stats.torneos_este_mes} este mes` : 'ninguno este mes'} />
            <Tile value={titulos} label="Títulos" tone="var(--color-premium)"
              meter={torneos > 0 ? Math.round((titulos / torneos) * 100) : null}
              sub={torneos > 0 && titulos > 0 ? `en ${Math.round((titulos / torneos) * 100)}% de ${third ? 'sus' : 'tus'} torneos` : null} />
          </div>
          <div className="mt-2 grid grid-cols-3 border border-border-mid rounded-xl overflow-hidden text-[12px] text-content">
            <div className="px-3 py-2.5"><b className="text-white">{stats?.titulos_liga ?? 0}</b> {stats?.titulos_liga === 1 ? 'liga' : 'ligas'}</div>
            <div className="px-3 py-2.5 border-l border-border-mid"><b className="text-white">{stats?.campeon_americano ?? 0}</b> {stats?.campeon_americano === 1 ? 'americano' : 'americanos'}</div>
            <div className="px-3 py-2.5 border-l border-border-mid"><b className="text-white">{stats?.campeon_copa ?? 0}</b> {stats?.campeon_copa === 1 ? 'copa' : 'copas'}</div>
          </div>
          <p className="m-0 mt-2 text-[11.5px] text-muted">{stats?.torneos_americanos ?? 0} americanos jugados.</p>
        </>
      )}

      {clubStats.length > 0 && (
        <>
          <SectionRule>POR CLUB</SectionRule>
          <div className="border border-border-mid rounded-xl overflow-hidden">
            {clubStats.map((c) => {
              const cp = c.partidos > 0 ? Math.round((c.victorias / c.partidos) * 100) : 0;
              return (
                <button key={c.id} type="button" onClick={() => navigate(`/club/${c.id}`)}
                  className="w-full flex items-center gap-3 px-4 py-3 border-0 border-b border-border last:border-b-0 bg-surface text-left cursor-pointer hover:bg-surface-alt focus-visible:bg-surface-alt transition-colors font-sans">
                  {c.photo_url
                    ? <ClubLogo name={c.name} src={c.photo_url} size={30} />
                    : (
                      <span className="shrink-0 w-[30px] h-[30px] rounded-lg bg-surface-alt border border-border-mid grid place-items-center">
                        <Building2 size={14} className="text-muted" />
                      </span>
                    )}
                  <span className="min-w-0 flex-1 flex flex-col gap-1.5">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-condensed font-bold text-[13.5px] text-white truncate">{c.name}</span>
                      <span className="shrink-0 font-condensed font-bold text-[13.5px] text-white tabular-nums">{cp}%</span>
                    </span>
                    <Bar pct={cp} tone="var(--color-chart-1)" />
                    <span className="text-[11.5px] text-muted truncate">
                      {c.partidos} {c.partidos === 1 ? 'partido' : 'partidos'} · {c.victorias} {c.victorias === 1 ? 'ganado' : 'ganados'}
                    </span>
                  </span>
                  <ChevronRight size={14} className="shrink-0 text-dim" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </>
      )}

      {partners.length > 0 && (
        <>
          <SectionRule>POR COMPAÑERO</SectionRule>
          <div className="border border-border-mid rounded-xl overflow-hidden">
            {/* Sin porcentaje de victorias: `frequent_partners` trae los partidos
                juntos, no cuántos ganaron. La barra es la parte del total jugada
                con cada uno. */}
            {partners.map((p) => {
              const go = p.username ? () => navigate(`/u/${p.username}`) : undefined;
              const share = partidos > 0 ? (p.partidos_juntos / partidos) * 100 : 0;
              const Tag = go ? 'button' : 'div';
              return (
                <Tag key={p.partner_key ?? p.name} type={go ? 'button' : undefined} onClick={go}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 border-0 border-b border-border last:border-b-0 bg-surface text-left font-sans ${
                    go ? 'cursor-pointer hover:bg-surface-alt focus-visible:bg-surface-alt transition-colors' : ''}`}>
                  <PlayerAvatar name={p.name} src={p.avatar_url} size={30} premium={p.is_premium} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-condensed font-bold text-[13.5px] text-white truncate">{p.name}</span>
                    <span className="block text-[11.5px] text-muted mt-0.5 truncate">{p.username ? `@${p.username}` : 'Sin cuenta en la app'}</span>
                  </span>
                  <span className="w-24 hidden min-[380px]:block"><Bar pct={share} tone="var(--color-chart-2)" /></span>
                  <span className="w-8 text-right font-condensed font-bold text-[14px] text-white tabular-nums">{p.partidos_juntos}</span>
                </Tag>
              );
            })}
          </div>
          <p className="m-0 mt-2 text-[11.5px] text-muted">La barra muestra qué parte de los partidos jugó con cada compañero.</p>
        </>
      )}
    </>
  );
}
