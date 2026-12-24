import { achievementTone } from '../../utils/achievements';

const BAR = { lima: 'bg-brand', oro: 'bg-premium', cian: 'bg-cyan', logo: 'bg-brand' };

export default function Progress({ item, className = '' }) {
  if (!item.progress) return null;
  const [count, goal] = item.progress;
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <span aria-hidden="true" className="block flex-1 h-1 rounded-full bg-border-strong overflow-hidden">
        <span className={`block h-full ${BAR[achievementTone(item)]}`} style={{ width: `${Math.round((count / goal) * 100)}%` }} />
      </span>
      <span className="text-[12px] text-secondary whitespace-nowrap">{count} de {goal}</span>
    </span>
  );
}
