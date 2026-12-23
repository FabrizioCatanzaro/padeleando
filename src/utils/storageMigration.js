// Las claves se llamaban padeliando_*: se copian una vez a padeleando_* para no perder la sesión ni las preferencias
const KEYS = ['user', 'theme', 'session_start', 'role_dismissed', 'firststeps_dismissed', 'level_dismissed', 'recent_searches']

export function migrateStorage(storage) {
  for (const k of KEYS) {
    const old = storage.getItem(`padeliando_${k}`)
    if (old == null) continue
    if (storage.getItem(`padeleando_${k}`) == null) storage.setItem(`padeleando_${k}`, old)
    storage.removeItem(`padeliando_${k}`)
  }
}

try { if (typeof localStorage !== 'undefined') migrateStorage(localStorage) } catch { /* sin almacenamiento */ }
