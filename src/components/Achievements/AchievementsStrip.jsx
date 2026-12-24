import { Link } from 'react-router-dom';
import SectionRule from '../shared/SectionRule';
import { ACHIEVEMENT_TEXT, latestAchievements, nextAchievements } from '../../utils/achievements';
import Medal from './Medal';
import Progress from './Progress';

// Franja del perfil: los últimos cuatro y, para el dueño, el que está más cerca.
export default function AchievementsStrip({ data, username, own }) {
  const latest = latestAchievements(data);
  const next = own ? nextAchievements(data, 1)[0] : null;
  if (!latest.length && !next) return null;
  const count = data.items.filter((i) => i.earned).length;

  return (
    <section aria-label="Logros">
      <SectionRule action={
        <Link to={`/u/${username}/logros`} className="shrink-0 text-[12px] text-brand hover:brightness-110 no-underline py-2">
          {own ? `${data.earned} de ${data.total} · Ver todos` : count === 1 ? 'Ver el logro' : `Ver los ${count}`}
        </Link>
      }>LOGROS</SectionRule>
      {latest.length > 0 && (
        <ul className="grid grid-cols-4 gap-2 m-0 p-0 list-none">
          {latest.map((item) => (
            <li key={item.key} className="flex flex-col items-center gap-2 text-center min-w-0">
              <Medal item={item} width={60} />
              <span className="text-[12.5px] leading-tight font-semibold text-white">{ACHIEVEMENT_TEXT[item.key].name}</span>
            </li>
          ))}
        </ul>
      )}
      {next && (
        <div className="flex items-center gap-3.5 mt-4 rounded-xl border border-border-mid bg-surface px-3.5 py-3">
          <Medal item={next} width={38} />
          <div className="flex-1 min-w-0">
            <p className="m-0 mb-1.5 text-[13.5px] text-content">
              Tu próximo logro: <strong className="text-white">{ACHIEVEMENT_TEXT[next.key].name}</strong>
            </p>
            <Progress item={next} />
          </div>
        </div>
      )}
    </section>
  );
}
