import SnapshotModal from '../Snapshot/SnapshotModal';
import AchievementStory from '../Snapshot/AchievementStory';

export default function ShareAchievementModal({ item, owner, onClose }) {
  return (
    <SnapshotModal
      filename={`logro-${item.key.replaceAll('_', '-')}.png`}
      onClose={onClose}
      story={<AchievementStory item={item} owner={owner} />}
    />
  );
}
