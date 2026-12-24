import { ACHIEVEMENT_TEXT, achievementTone } from '../../utils/achievements';
import { ACHIEVEMENT_ICONS } from './icons';

const HOLES = [[36, 11], [18, 19], [54, 19], [11, 36], [61, 36], [17, 52], [55, 52]];

// La medalla es una paleta: de color si se consiguió, gris si falta.
export default function Medal({ item, width = 72, className = '' }) {
  const tone = achievementTone(item);
  const won = item.earned;
  const { face } = ACHIEVEMENT_TEXT[item.key];
  const Icon = ACHIEVEMENT_ICONS[item.key];
  const fill = won ? `var(--color-medal-${tone})` : 'var(--color-surface)';
  const edge = won ? `var(--color-medal-${tone}-edge)` : 'var(--color-border-strong)';
  const ink = won ? `var(--color-medal-${tone}-ink)` : 'var(--color-dim)';

  return (
    <svg aria-hidden="true" width={width} height={Math.round((width * 100) / 72)} viewBox="0 0 72 100" className={`block shrink-0 ${className}`}>
      <rect x="29.5" y="68" width="13" height="29" rx="3.5" strokeWidth="1.5"
        fill={won ? 'var(--color-medal-grip)' : 'var(--color-surface-alt)'} stroke={won ? 'var(--color-medal-grip-edge)' : 'var(--color-border-strong)'} />
      <path d="M30 82L42 77M30 88L42 83M30 94L42 89" strokeWidth="1.5" stroke={won ? 'var(--color-medal-grip-tape)' : 'var(--color-border-strong)'} />
      <path d="M36 3C56 3 69 17 69 36C69 53 57 63 46 71H26C15 63 3 53 3 36C3 17 16 3 36 3Z" fill={fill} stroke={edge} strokeWidth={won ? 3 : 1.5} />
      {tone === 'logo' ? (
        <image href="/logo192.png" x="12" y="12" width="48" height="48" style={won ? undefined : { filter: 'grayscale(1)', opacity: 0.4 }} />
      ) : (
        <>
          <g fill={won ? ink : 'var(--color-border-strong)'} opacity={won ? 0.28 : 1}>
            {HOLES.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.1" />)}
          </g>
          {face ? (
            <text x="36" y={face.length > 2 ? 41.5 : 43} textAnchor="middle" fontFamily="Unbounded, sans-serif" fontWeight="800" fontSize={face.length > 2 ? 15 : 19} fill={ink}>{face}</text>
          ) : (
            <Icon x="21.6" y="21.6" size={28.8} strokeWidth={2} color={ink} />
          )}
        </>
      )}
    </svg>
  );
}
