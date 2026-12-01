import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Trophy, FileText, Users, ChevronRight } from 'lucide-react';
import { fmtHora, tournamentCourts, MAX_PREVIA_MATCHES, isDeletedAccount } from '../../utils/helpers';
import { esTemporada } from '../../utils/fechas';
import { levelLabel } from '../../utils/category';
import { formatPrice } from '../../utils/signup';
import { premioTitulo } from '../../utils/copa';
import { partesDelReglamento } from '../../utils/rules';
import PlayerAvatar from '../shared/PlayerAvatar';

function formatoTxt(t) {
  if (t.format === 'americano') {
    return `Cada pareja juega ${MAX_PREVIA_MATCHES} partidos de previa. Después, todas pasan al cuadro según su posición.`;
  }
  if (t.format === 'copa') {
    return t.copa_config?.mode === 'cuadro'
      ? 'Cuadro de eliminación directa desde la primera ronda.'
      : 'Fase de grupos y después playoffs con los clasificados.';
  }
  const dias = esTemporada(t) ? 'en varias fechas' : 'en un solo día';
  const puntos = `Victoria ${t.points_win ?? 3} ${(t.points_win ?? 3) === 1 ? 'punto' : 'puntos'}`;
  const playoffs = t.winner_format === 'playoffs' ? `, con playoffs${t.playoff_size ? ` de ${t.playoff_size}` : ''}` : '';
  return `Liga todos contra todos ${dias}${playoffs}. ${puntos}.`;
}

const FORMATO = { americano: 'Americano', liga: 'Liga', copa: 'Copa' };
const Dato = ({ k, v, sub }) => (
  <div className="p-3.5 rounded-xl bg-surface-alt border border-border flex flex-col gap-1 min-w-0">
    <span className="font-sans font-semibold text-[11px] tracking-[0.09em] uppercase text-secondary">{k}</span>
    <span className="text-[14px] font-bold text-white">{v}</span>
    {sub && <span className="text-[13px] text-secondary">{sub}</span>}
  </div>
);
const Tarjeta = ({ titulo, icon: Icon, children }) => (
  <section className="bg-surface border border-border-mid rounded-2xl p-5 flex flex-col gap-4">
    <h2 className="m-0 inline-flex items-center gap-2 font-condensed font-bold text-[15px] text-white">
      {Icon && <Icon size={16} className="text-brand" aria-hidden="true" />}{titulo}
    </h2>
    {children}
  </section>
);

// Lo que el que se quiere sumar necesita saber del torneo, en una sola solapa.
export default function InfoTab({ tournament: t, signup, owner, onInscribirme }) {
  const nivel = levelLabel(signup?.level ?? t.level ?? null);
  const canchas = tournamentCourts(t);
  const precio = formatPrice(signup?.price, signup?.unit);
  const premios = t.prizes ?? [];
  const fecha = t.event_date ? new Date(`${String(t.event_date).slice(0, 10)}T00:00`).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }) : null;
  const jugadores = t.roster_hidden ? null : t.players.filter((p) => !p.removed).length;

  return (
    <div className="flex flex-col gap-5">
      <Tarjeta titulo="Sobre el torneo">
        <p className="m-0 text-[15px] leading-relaxed text-content max-w-[62ch]">{formatoTxt(t)}</p>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          <Dato k="Formato" v={FORMATO[t.format] ?? 'Torneo'} sub={t.mode === 'pairs' || t.format !== 'liga' ? 'Parejas fijas' : 'Equipos libres'} />
          {nivel && <Dato k="Categoría" v={nivel} />}
          {precio && <Dato k="Inscripción" v={precio.replace(/ por .*/, '')} sub={precio.includes(' por ') ? precio.replace(/^\S+ /, '') : null} />}
          {canchas > 0 && <Dato k="Canchas" v={String(canchas)} />}
          {jugadores != null && jugadores > 0 && <Dato k="Anotados" v={`${jugadores} ${jugadores === 1 ? 'jugador' : 'jugadores'}`} />}
        </div>
        {signup?.open && onInscribirme && (
          <button type="button" onClick={onInscribirme}
            className="self-start inline-flex items-center gap-2 min-h-11 px-4 rounded-xl border-0 bg-brand text-base font-condensed font-bold text-[13px] tracking-wide cursor-pointer hover:opacity-90">
            Inscribirme <ChevronRight size={15} />
          </button>
        )}
      </Tarjeta>

      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta titulo="Cuándo y dónde" icon={CalendarDays}>
          <div className="flex flex-col gap-2 text-[14px] text-content">
            <span className="font-semibold text-white first-letter:uppercase">{fecha ?? (esTemporada(t) ? 'En varias fechas' : 'Fecha a confirmar')}{t.event_time ? ` · ${fmtHora(t.event_time)}` : ''}</span>
            {t.club_id ? (
              <Link to={`/club/${t.club_id}`} className="inline-flex items-start gap-2 text-content no-underline hover:text-white">
                <MapPin size={16} className="text-secondary mt-0.5 shrink-0" aria-hidden="true" />
                <span><span className="font-semibold underline decoration-border-strong underline-offset-4">{t.club_name ?? 'Club'}</span>
                  {t.club_location_name && <span className="block text-[13px] text-secondary">{t.club_location_name}</span>}</span>
              </Link>
            ) : <span className="text-secondary">Club a confirmar</span>}
          </div>
        </Tarjeta>
        {owner?.username && !isDeletedAccount(owner.username) && (
          <Tarjeta titulo="Organiza" icon={Users}>
            <Link to={`/u/${owner.username}`} className="flex items-center gap-3 no-underline text-content hover:text-white">
              <PlayerAvatar name={owner.name ?? owner.username} src={owner.avatar_url ?? null} size={44} premium={!!owner.isPremium} />
              <span className="flex flex-col">
                <span className="text-[15px] font-bold text-white">{owner.name ?? owner.username}</span>
                <span className="text-[13px] text-secondary">@{owner.username}</span>
              </span>
            </Link>
          </Tarjeta>
        )}
      </div>

      {premios.length > 0 && (
        <Tarjeta titulo="Premios" icon={Trophy}>
          <ul className="m-0 p-0 list-none grid gap-2.5 sm:grid-cols-2">
            {premios.map((p) => (
              <li key={p.id} className="p-3.5 rounded-xl bg-surface-alt border border-border flex flex-col gap-1">
                <span className="text-[13px] font-bold text-brand">{premioTitulo(p)}</span>
                <span className="text-[14px] text-content">{p.description}</span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      {signup?.rules && (
        <Tarjeta titulo="Reglamento" icon={FileText}>
          <p className="m-0 text-[14px] text-content leading-relaxed whitespace-pre-wrap break-words max-w-[70ch]">
            {partesDelReglamento(signup.rules).map((p, i) => (p.link
              ? <a key={i} href={p.t} target="_blank" rel="noopener noreferrer" className="text-brand underline break-all">{p.t}</a>
              : <span key={i}>{p.t}</span>))}
          </p>
        </Tarjeta>
      )}
    </div>
  );
}
