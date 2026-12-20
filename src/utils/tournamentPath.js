/** Quien gestiona el torneo entra a la vista de organizador; el resto, a la pública. */
export function tournamentPath(t, { username = null, managedGroups = null } = {}) {
  const manages = (username && t.owner_username === username) || managedGroups?.includes(t.group_id)
  return manages && t.group_id ? `/cat/${t.group_id}/torneo/${t.id}` : `/view/${t.id}`
}
