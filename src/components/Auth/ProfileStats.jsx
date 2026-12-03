import { Link, useNavigate } from 'react-router-dom';
import { Building2, ChevronRight, Gem, Lock } from 'lucide-react';
import SectionRule from '../shared/SectionRule';
import PlayerAvatar from '../shared/PlayerAvatar';
import ClubLogo from '../shared/ClubLogo';
import { shortDay } from '../Landing/landingFormat';
import { Donut, SeasonChart, TipZone } from './ProfileCharts';

// La parte gratis de la pestaña: la ve cualquiera, sin importar el plan.
// Regla de las barras: sólo se llenan con una proporción real. Si no hay
// proporción, no hay barra.

function Tile({ value, label, sub, tone, meter }) {
  return (
    <div className="bg-surface-alt rounded-xl px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
      <span className="flex items-center gap-1.5 text-[11px] text-secondary">
        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: tone }} />{label}
      </span>
      <span className="font-condensed font-extrabold text-[24px] leading-none text-white tabular-nums">{value}</span>
      {meter != null && (
        <span className="h-[3px] rounded-full bg-border-mid overflow-hidden" aria-hidden="true">
          <span className="block h-full" style={{ width: `${meter}%`, background: tone }} />
        </span>
      )}
      {sub ? <span className="text-[11.5px] text-muted">{sub}</span> : null}
    </div>
  );
}

function Bar({ pct, tone, tip }) {
  return (
    <span data-tip={tip} className="block h-1.5 rounded-full bg-border-mid overflow-hidden cursor-default">
      <span className="block h-full" style={{ width: `${Math.min(100, Math.max(0, pct))}%`, background: tone }} />
    </span>
  );
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function DonutCard({ title, won, lost, text, link, linkLabel, empty }) {
  return (
    <section aria-label={title} className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-3 min-w-0">
      <h3 className="m-0 font-condensed font-bold text-[13px] text-white">{title}</h3>
      {empty ? (
        <p className="m-0 text-[13px] text-muted">{empty}</p>
      ) : (
        <div className="flex items-center gap-4">
          <Donut won={won} lost={lost} size={104} />
          <div className="min-w-0 flex flex-col gap-2">
            <span className="flex items-center gap-2 text-[12.5px] text-content"><span className="w-2 h-2 rounded-sm bg-win shrink-0" />{plural(won, 'ganado', 'ganados')}</span>
            <span className="flex items-center gap-2 text-[12.5px] text-content"><span className="w-2 h-2 rounded-sm bg-loss shrink-0" />{plural(lost, 'perdido', 'perdidos')}</span>
            {text && <span className="text-[12px] text-secondary">{text}</span>}
          </div>
        </div>
      )}
      {link && !empty && (
        <Link to={link} className="mt-auto inline-flex items-center gap-1 text-[13px] text-brand no-underline hover:brightness-110 min-h-11">
          {linkLabel}<ChevronRight size={14} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

function SpanItem({ label, t }) {
  if (!t) return null;
  const href = t.tournament_id ? `/cat/${t.group_id}/torneo/${t.tournament_id}` : null;
  const body = (
    <>
      <span className="block text-[11.5px] text-secondary">{label}</span>
      <span className="block font-condensed font-bold text-[15px] text-white mt-1">{shortDay(t.date)} {t.date?.slice(0, 4)}</span>
      <span className="block text-[12px] text-muted mt-0.5 truncate">{t.name ?? 'Categoría privada'}</span>
    </>
  );
  return href
    ? <Link to={href} className="min-w-0 flex-1 px-4 py-3 no-underline hover:bg-surface-alt transition-colors">{body}</Link>
    : <div className="min-w-0 flex-1 px-4 py-3">{body}</div>;
}

function SeasonNotice({ canSeeAdvanced, isOwnProfile, ownerPremium, onUnlock }) {
  if (canSeeAdvanced) return null;
  if (isOwnProfile) {
    return (
      <div className="flex items-center gap-3 flex-wrap rounded-xl border border-premium/35 bg-premium/5 px-3.5 py-3">
        <Gem size={16} className="text-premium shrink-0" aria-hidden="true" />
        <span className="flex-1 min-w-[180px] text-[12.5px] text-content">Mirá los 12 meses de tu temporada con Jugador+.</span>
        <button type="button" onClick={onUnlock}
          className="h-11 px-4 rounded-lg border-0 bg-brand text-base font-condensed font-bold text-[11px] tracking-wide cursor-pointer hover:brightness-110">
          DESBLOQUEAR JUGADOR+
        </button>
      </div>
    );
  }
  return (
    <p className="m-0 flex items-center gap-2 text-[12px] text-muted">
      <Lock size={12} className="shrink-0" aria-hidden="true" />
      {ownerPremium ? 'Los 12 meses de su temporada son privados.' : 'Con Jugador+ se ven los 12 meses de la temporada.'}
    </p>
  );
}

export default function ProfileStats({
  stats, clubStats = [], partners = [], friendliesOnly = false, third = true,
  username, monthlyStats = [], trayectoria = null, canSeeAdvanced = false,
  isOwnProfile = false, ownerPremium = false, onUnlock,
}) {
  const navigate = useNavigate();
  const partidos  = stats?.partidos ?? 0;
  const victorias = stats?.victorias ?? 0;
  const perdidos  = Math.max(partidos - victorias, 0);
  const torneos = stats?.torneos ?? 0;
  const titulos = stats?.titulos ?? 0;
  const finJ = stats?.finales_jugadas ?? 0;
  const finG = stats?.finales_ganadas ?? 0;
  const months = canSeeAdvanced ? 12 : 4;
  const clubsWithRate = clubStats.some((c) => Number.isFinite(c.victorias));

  return (
    <>
      <SectionRule action={<span className="shrink-0 text-[11px] tracking-[0.12em] text-dim">SIEMPRE VISIBLE</span>}>
        {third ? 'SU JUEGO' : 'TU JUEGO'}
      </SectionRule>

      <div className={`grid gap-2.5 ${friendliesOnly ? '' : 'sm:grid-cols-2'}`}>
        <DonutCard title="Rendimiento histórico" won={victorias} lost={perdidos}
          text={`en ${plural(partidos, 'partido', 'partidos')}`}
          link={`/u/${username}/partidos`} linkLabel="Ver todos los partidos"
          empty={partidos === 0 ? 'Todavía no hay partidos cargados.' : null} />
        {!friendliesOnly && (
          <DonutCard title="Finales" won={finG} lost={finJ - finG}
            text={`${finG} de ${plural(finJ, 'final', 'finales')}`}
            link={`/u/${username}/finales`} linkLabel="Ver las finales"
            empty={finJ === 0 ? `Todavía no ${third ? 'jugó' : 'jugaste'} una final.` : null} />
        )}
      </div>

      {!friendliesOnly && trayectoria?.primer_torneo && (
        <div className="mt-2.5 flex border border-border-mid rounded-xl overflow-hidden bg-surface divide-x divide-border-mid">
          <SpanItem label="Primer torneo" t={trayectoria.primer_torneo} />
          <SpanItem label="Último torneo" t={trayectoria.ultimo_torneo} />
        </div>
      )}

      <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {!friendliesOnly && (
          <Tile value={torneos} label="Torneos" tone="var(--color-content)"
            sub={stats?.torneos_este_mes > 0 ? `${stats.torneos_este_mes} este mes` : 'ninguno este mes'} />
        )}
        {!friendliesOnly && (
          <Tile value={titulos} label="Títulos" tone="var(--color-premium)"
            meter={torneos > 0 ? Math.round((titulos / torneos) * 100) : null}
            sub={`${stats?.titulos_liga ?? 0} ligas · ${stats?.campeon_americano ?? 0} americanos · ${stats?.campeon_copa ?? 0} copas`} />
        )}
        <Tile value={stats?.racha_max ?? 0} label="Mejor racha" tone="var(--color-brand)" sub="victorias al hilo" />
        <Tile value={stats?.racha ?? 0} label="Racha actual" tone="var(--color-brand)" sub={stats?.racha > 0 ? 'en curso' : 'sin racha'} />
      </div>

      <SectionRule action={<span className="shrink-0 text-[11px] text-dim">{canSeeAdvanced ? 'últimos 12 meses' : 'últimos 4 meses'}</span>}>
        TEMPORADA
      </SectionRule>
      <div className="rounded-2xl border border-border-mid bg-surface p-4 flex flex-col gap-3">
        <SeasonChart monthlyStats={monthlyStats} months={months} height={canSeeAdvanced ? 72 : 88} />
        <SeasonNotice canSeeAdvanced={canSeeAdvanced} isOwnProfile={isOwnProfile} ownerPremium={ownerPremium} onUnlock={onUnlock} />
      </div>

      {clubStats.length > 0 && (
        <>
          <SectionRule>POR CLUB</SectionRule>
          <TipZone><div className="border border-border-mid rounded-xl overflow-hidden">
            {clubStats.map((c) => {
              const cp = clubsWithRate && c.partidos > 0 ? Math.round((c.victorias / c.partidos) * 100) : null;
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
                      {cp != null && <span className="shrink-0 font-condensed font-bold text-[13.5px] text-white tabular-nums">{cp}%</span>}
                    </span>
                    {cp != null && <Bar pct={cp} tone="var(--color-win)" tip={`${c.victorias} ganados · ${c.partidos - c.victorias} perdidos`} />}
                    <span className="text-[11.5px] text-muted truncate">
                      {plural(c.partidos, 'partido', 'partidos')}{cp != null ? ` · ${plural(c.victorias, 'ganado', 'ganados')}` : ''}
                    </span>
                  </span>
                  <ChevronRight size={14} className="shrink-0 text-dim" aria-hidden="true" />
                </button>
              );
            })}
          </div></TipZone>
          {!clubsWithRate && <p className="m-0 mt-2 text-[11.5px] text-muted">El % de victorias por club es de Jugador+.</p>}
        </>
      )}

      {partners.length > 0 && (
        <>
          <SectionRule>POR COMPAÑERO</SectionRule>
          <TipZone><div className="border border-border-mid rounded-xl overflow-hidden">
            {/* Sin % de victorias: `frequent_partners` trae los partidos juntos.
                La barra es la parte del total jugada con cada uno. */}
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
                  <span className="w-24 hidden min-[380px]:block"><Bar pct={share} tone="var(--color-secondary)" tip={`${p.partidos_juntos} de ${partidos} partidos · ${Math.round(share)}%`} /></span>
                  <span className="w-8 text-right font-condensed font-bold text-[14px] text-white tabular-nums">{p.partidos_juntos}</span>
                </Tag>
              );
            })}
          </div></TipZone>
          <p className="m-0 mt-2 text-[11.5px] text-muted">La barra muestra qué parte de los partidos jugó con cada compañero.</p>
        </>
      )}
    </>
  );
}
