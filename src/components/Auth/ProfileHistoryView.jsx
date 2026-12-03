import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Trophy } from 'lucide-react';
import { api } from '../../utils/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import Loader from '../Loader/Loader';
import LazyNotFound from '../NotFound/LazyNotFound';
import SectionRule from '../shared/SectionRule';
import ProfileMatches from './ProfileMatches';
import { MatchList } from './MatchRow';
import { Donut } from './ProfileCharts';
import { profileMatchHref } from '../../utils/friendlies';

// Páginas del perfil que leen el historial completo: todos los partidos
// (/u/:username/partidos), las finales (/u/:username/finales) y los partidos
// con un compañero o contra un rival (/u/:username/con|contra/:key).
export default function ProfileHistoryView({ mode = 'partidos' }) {
  const { username, key } = useParams();
  const navigate = useNavigate();
  // El resultado guarda de qué usuario es: al cambiar de perfil, lo viejo no se muestra.
  const [res, setRes] = useState({ username: null, data: null, error: null });

  useEffect(() => {
    let alive = true;
    api.groups.matchesByUsername(username)
      .then((d) => { if (alive) setRes({ username, data: d, error: null }); })
      .catch((e) => { if (alive) setRes({ username, data: null, error: e.status === 404 ? 'notfound' : e.message }); });
    return () => { alive = false; };
  }, [username]);

  const current = res.username === username;
  const data = current ? res.data : null;
  const error = current ? res.error : null;

  const finals = useMemo(() => (data?.matches ?? []).filter((m) => m.bracket_round === 'final'), [data]);
  // Con un compañero o contra un rival: el nombre sale del primer partido que lo nombra.
  const person = useMemo(() => {
    if (!data || (mode !== 'con' && mode !== 'contra')) return null;
    const k = String(key);
    const list = data.matches.filter((m) => (mode === 'con'
      ? String(m.partner_key) === k
      : String(m.opp1_key) === k || String(m.opp2_key) === k));
    const first = list[0];
    const name = !first ? null : mode === 'con' ? first.partner_name
      : String(first.opp1_key) === k ? first.opp1_name : first.opp2_name;
    return { list, name };
  }, [data, mode, key]);
  const name = data?.owner?.name;
  const title = mode === 'finales' ? 'Finales'
    : mode === 'con' ? `Partidos con ${person?.name ?? 'un compañero'}`
    : mode === 'contra' ? `Partidos contra ${person?.name ?? 'un rival'}`
    : 'Todos los partidos';
  useDocumentTitle(name ? `${title} · ${name}` : null);

  if (error === 'notfound') return <LazyNotFound subject="profile" />;
  if (error) return <div className="text-danger p-10">{error}</div>;
  if (!data) return <Loader minHeight="100vh" />;

  const matches = data.matches ?? [];
  const victorias = matches.filter((m) => m.result === 'win').length;

  return (
    <div className="bg-base text-content font-sans p-4 sm:p-6 pb-15 max-w-3xl">
      <Link to={`/u/${username}`} className="inline-flex items-center gap-1.5 text-[13px] text-secondary hover:text-white no-underline mb-4">
        <ArrowLeft size={14} aria-hidden="true" />Volver al perfil
      </Link>
      <h1 className="m-0 font-condensed font-bold text-[22px] sm:text-[26px] text-white">
        {title}
      </h1>
      <p className="m-0 mt-1.5 mb-6 text-[13px] text-secondary">{name} · @{data.owner.username}</p>

      {person ? (
        person.list.length === 0
          ? <div className="border border-dashed border-border-strong rounded-xl p-8 text-center"><p className="text-muted text-sm m-0">No hay partidos para mostrar.</p></div>
          : <ProfileMatches matches={person.list} stats={{ partidos: person.list.length, victorias: person.list.filter((m) => m.result === 'win').length }} />
      ) : mode === 'partidos' ? (
        <ProfileMatches matches={matches} stats={{ partidos: matches.length, victorias }} />
      ) : finals.length === 0 ? (
        <div className="border border-dashed border-border-strong rounded-xl p-8 text-center">
          <p className="text-muted text-sm m-0">Todavía no jugó una final.</p>
        </div>
      ) : (
        <>
          <section aria-label="Resumen de finales" className="rounded-2xl border border-border-mid bg-surface p-4 flex items-center gap-4 mb-6">
            <Donut won={finals.filter((m) => m.result === 'win').length} lost={finals.filter((m) => m.result !== 'win').length}
              label={`${finals.filter((m) => m.result === 'win').length} finales ganadas de ${finals.length}`} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[13px] text-premium font-semibold">
                <Trophy size={14} aria-hidden="true" />
                {finals.filter((m) => m.result === 'win').length} {finals.filter((m) => m.result === 'win').length === 1 ? 'ganada' : 'ganadas'}
              </div>
              <p className="m-0 mt-1.5 text-[13px] text-content">
                Jugó {finals.length} {finals.length === 1 ? 'final' : 'finales'}, contando las copas de plata.
              </p>
            </div>
          </section>
          <SectionRule>FINALES JUGADAS</SectionRule>
          <MatchList matches={finals} onOpen={(m) => navigate(profileMatchHref(m))} />
        </>
      )}
    </div>
  );
}
