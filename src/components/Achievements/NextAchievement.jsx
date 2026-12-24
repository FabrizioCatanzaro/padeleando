import { ACHIEVEMENT_TEXT } from '../../utils/achievements';
import Medal from './Medal';
import Progress from './Progress';

export default function NextAchievement({ item, className = '' }) {
  return (
    <div className={`flex items-center gap-3.5 rounded-xl border border-border-mid bg-surface px-3.5 py-3 ${className}`}>
      <Medal item={item} width={38} />
      <div className="flex-1 min-w-0">
        <p className="m-0 mb-1.5 text-[13.5px] text-content">
          Tu próximo logro: <strong className="text-white">{ACHIEVEMENT_TEXT[item.key].name}</strong>
        </p>
        <Progress item={item} />
      </div>
    </div>
  );
}
