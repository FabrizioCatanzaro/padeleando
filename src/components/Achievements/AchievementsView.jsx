import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Share2 } from 'lucide-react';
import { api } from '../../utils/api';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useAuth } from '../../context/useAuth';
import { ACHIEVEMENT_TEXT, achievementDate, achievementTone, groupAchievements, nextAchievements } from '../../utils/achievements';
import Loader from '../Loader/Loader';
import LazyNotFound from '../NotFound/LazyNotFound';
import Medal from './Medal';
import Progress from './Progress';

const ShareAchievementModal = lazy(() => import('./ShareAchievementModal'));

const DATE_TONE = { lima: 'text-brand', oro: 'text-premium', cian: 'text-cyan', logo: 'text-brand' };

const ITEM = 'w-full flex items-center gap-3.5 py-3 sm:py-0 sm:flex-col sm:gap-3 sm:text-center';

function Item({ item, onShare }) {
  const { name, rule } = ACHIEVEMENT_TEXT[item.key];
  const share = item.earned && onShare;
  const Box = share ? 'button' : 'div';
  const date = item.earned ? achievementDate(item.date) : null;
  return (
    <li className="border-b border-border sm:border-0">
      <Box
        {...(share && { type: 'button', onClick: () => onShare(item), title: 'Compartir como historia' })}
        className={`${ITEM} ${share ? 'group bg-transparent border-0 px-0 text-left font-sans cursor-pointer' : ''}`}
      >
        <Medal item={item} className="w-[46px] h-auto sm:w-[76px]" />
        <span className="flex-1 min-w-0 w-full flex flex-col sm:items-center gap-1">
          <span className={`text-[15px] font-bold ${item.earned ? 'text-white' : 'text-secondary'}`}>{name}</span>
          <span className="text-[13px] leading-snug text-secondary sm:max-w-[165px]">{rule}</span>
          <Progress item={item} className="mt-1 w-full sm:w-[130px]" />
          {date && <span className={`text-[12px] ${DATE_TONE[achievementTone(item)]}`}>{date}</span>}
          {!item.earned && <span className="sr-only">Pendiente</span>}
        </span>
        {share && (
          <span className="shrink-0 inline-flex items-center gap-1.5 text-[12px] text-secondary group-hover:text-brand group-focus-visible:text-brand transition-colors">
            <Share2 size={14} aria-hidden="true" /><span className="sr-only sm:not-sr-only">Compartir</span>
          </span>
        )}
      </Box>
    </li>
  );
}

export default function AchievementsView() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sharing, setSharing] = useState(null);
  const [res, setRes] = useState({ username: null, data: null, error: null });

  useEffect(() => {
    let alive = true;
    api.groups.byUsername(username)
      .then((data) => { if (alive) setRes({ username, data, error: null }); })
      .catch((e) => {
        if (!alive) return;
        if (e.status === 404 && e.data?.moved_to) { navigate(`/u/${e.data.moved_to}/logros`, { replace: true }); return; }
        setRes({ username, data: null, error: e.status === 404 ? 'notfound' : e.message });
      });
    return () => { alive = false; };
  }, [username, navigate]);

  const current = res.username === username;
  const data = current ? res.data : null;
  const error = current ? res.error : null;
  useDocumentTitle(data ? `Logros · ${data.owner.name}` : null);

  if (error === 'notfound') return <LazyNotFound subject="profile" />;
  if (error) return <div className="text-danger p-10">{error}</div>;
  if (!data) return <Loader minHeight="100vh" />;

  const own = user?.username === data.owner.username;
  const achievements = data.achievements;
  const groups = groupAchievements(achievements);
  const near = own ? nextAchievements(achievements) : [];

  return (
    <div className="bg-base text-content font-sans p-4 sm:p-6 pb-15 min-h-screen max-w-6xl">
      <Link to={`/u/${username}`} className="inline-flex items-center gap-1.5 text-[13px] text-secondary hover:text-white no-underline mb-4">
        <ArrowLeft size={14} aria-hidden="true" />Volver al perfil
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="m-0 font-condensed font-bold text-[26px] sm:text-[34px] leading-none text-white">Logros</h1>
          <p className="m-0 mt-2 text-[13px] text-secondary">{data.owner.name} · @{data.owner.username}</p>
        </div>
        {achievements && (
          <p className="m-0 text-[14px] text-content">
            <strong className="font-condensed text-[22px] text-brand">{achievements.earned}</strong> de {achievements.total} de jugador
          </p>
        )}
      </div>

      {near.length > 0 && (
        <section aria-label="Los que tenés más cerca" className="mt-6 rounded-2xl border border-border-mid bg-surface p-4 sm:p-5">
          <h2 className="m-0 mb-4 text-[14px] font-semibold text-secondary">Los que tenés más cerca</h2>
          <ul className="grid gap-4 sm:grid-cols-3 sm:gap-8 m-0 p-0 list-none">
            {near.map((item) => (
              <li key={item.key} className="flex items-center gap-3.5 min-w-0">
                <Medal item={item} width={44} />
                <div className="flex-1 min-w-0">
                  <span className="block mb-1.5 text-[14px] font-bold text-white">{ACHIEVEMENT_TEXT[item.key].name}</span>
                  <Progress item={item} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.length === 0 && (
        <div className="mt-6 border border-dashed border-border-strong rounded-xl p-8 text-center">
          <p className="text-muted text-sm m-0">Todavía no consiguió logros.</p>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`logros-${g.id}`} className="mt-8 sm:mt-11">
          <div className="flex items-center gap-3 mb-1 sm:mb-6">
            <h2 id={`logros-${g.id}`} className="m-0 font-condensed font-bold text-[13px] text-white">{g.label}</h2>
            <span className="flex-1 h-px bg-border-mid" />
            <span className="text-[13px] text-secondary">{own ? `${g.earned} de ${g.items.length}` : g.earned}</span>
          </div>
          <ul className="m-0 p-0 list-none sm:grid sm:grid-cols-[repeat(auto-fill,minmax(145px,1fr))] sm:gap-x-4 sm:gap-y-8">
            {g.items.map((item) => <Item key={item.key} item={item} onShare={own ? setSharing : null} />)}
          </ul>
        </section>
      ))}

      {sharing && (
        <Suspense fallback={null}>
          <ShareAchievementModal item={sharing} owner={data.owner} onClose={() => setSharing(null)} />
        </Suspense>
      )}
    </div>
  );
}
