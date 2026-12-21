import { useAuth } from '../context/useAuth'
import { useSummary } from './useSummary'
import { tournamentPath } from '../utils/tournamentPath'

export function useTournamentPath() {
  const { user } = useAuth()
  const managedGroups = useSummary()?.managed_groups
  return (t) => tournamentPath(t, { username: user?.username, managedGroups })
}
