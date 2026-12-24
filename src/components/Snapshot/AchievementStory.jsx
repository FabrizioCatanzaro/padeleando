import StoryFrame from './StoryFrame';
import { C, fonts } from './story-theme';
import Medal from '../Achievements/Medal';
import PlayerAvatar from '../shared/PlayerAvatar';
import { ACHIEVEMENT_TEXT, achievementDate, achievementTone } from '../../utils/achievements';

const ACCENT = { lima: C.brand, oro: '#f59e0b', cian: C.cyan, logo: C.brand };

export default function AchievementStory({ item, owner }) {
  const { name, rule } = ACHIEVEMENT_TEXT[item.key];
  const accent = ACCENT[achievementTone(item)];

  return (
    <StoryFrame eyebrow="LOGRO CONSEGUIDO" accent={accent}>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ position: 'relative' }}>
          <div style={{
            position: 'absolute', left: '50%', top: '42%', width: 900, height: 900, transform: 'translate(-50%, -50%)',
            borderRadius: '50%', background: `radial-gradient(circle, ${accent}33, transparent 66%)`,
          }} />
          <Medal item={item} width={460} className="relative" />
        </div>
        <div style={{ position: 'relative', fontFamily: fonts.display, fontWeight: 800, fontSize: 84, lineHeight: 1.08, color: C.white, marginTop: 64, textWrap: 'balance' }}>
          {name}
        </div>
        <div style={{ position: 'relative', fontSize: 38, lineHeight: 1.35, color: C.soft, marginTop: 26, maxWidth: 800, textWrap: 'balance' }}>
          {rule}
        </div>
        {item.date && (
          <div style={{ position: 'relative', fontSize: 32, fontWeight: 700, color: accent, marginTop: 26 }}>
            {achievementDate(item.date)}
          </div>
        )}
      </div>

      <div style={{
        display: 'flex', alignItems: 'center', gap: 28, position: 'relative',
        background: C.surface, border: `1px solid ${C.border}`, borderRadius: 28, padding: '28px 32px',
      }}>
        <PlayerAvatar name={owner.name} src={owner.avatar_url} size={104} premium={!!owner.is_premium} />
        <div style={{ minWidth: 0 }}>
          <div style={{ fontFamily: fonts.display, fontWeight: 700, fontSize: 38, lineHeight: 1.15, color: C.white, overflowWrap: 'anywhere' }}>{owner.name}</div>
          <div style={{ fontSize: 30, color: C.secondary, marginTop: 8 }}>@{owner.username}</div>
        </div>
      </div>
    </StoryFrame>
  );
}
