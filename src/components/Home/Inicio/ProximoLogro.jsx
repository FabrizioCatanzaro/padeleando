import { Link } from 'react-router-dom'
import { nextAchievements } from '../../../utils/achievements'
import NextAchievement from '../../Achievements/NextAchievement'

export default function ProximoLogro({ data, username }) {
  const next = nextAchievements(data, 1)[0]
  if (!next || !username) return null
  return (
    <section aria-label="Tu próximo logro" className="mb-7">
      <Link to={`/u/${username}/logros`} className="block rounded-xl no-underline hover:brightness-110 transition">
        <NextAchievement item={next} />
      </Link>
    </section>
  )
}
