// Mirror de PROFILE_CHECKLIST (lib/profile.js de la API): etiqueta y sección de /perfil/editar.
export const DATOS_PERFIL = {
  nationality: { label: 'Nacionalidad', section: 'datos' },
  birth_date: { label: 'Fecha de nacimiento', section: 'datos' },
  gender: { label: 'Género', section: 'datos' },
  document: { label: 'Documento', section: 'datos' },
  whatsapp: { label: 'WhatsApp', section: 'whatsapp' },
  hand: { label: 'Mano hábil', section: 'juego' },
  side: { label: 'Lado de la cancha', section: 'juego' },
  emergency: { label: 'Contacto de emergencia', section: 'emergencia' },
}

export const OCULTAR_DIAS = 7
const KEY = 'padeleando:perfil-aviso'
const DIA_MS = 24 * 60 * 60 * 1000

export function avisoPerfil(profile) {
  const faltan = (profile?.missing ?? []).filter((k) => DATOS_PERFIL[k])
  if (faltan.length === 0) return null
  const total = profile.total ?? faltan.length
  return {
    faltan: faltan.map((k) => ({ key: k, ...DATOS_PERFIL[k], to: `/perfil/editar#${DATOS_PERFIL[k].section}` })),
    hechos: Math.max(0, total - faltan.length),
    total,
    to: `/perfil/editar#${DATOS_PERFIL[faltan[0]].section}`,
  }
}

export function avisoOculto(guardado, now = Date.now()) {
  const ts = Number(guardado)
  return Number.isFinite(ts) && ts > 0 && now - ts < OCULTAR_DIAS * DIA_MS
}

export function leerAvisoOculto() {
  try { return avisoOculto(localStorage.getItem(KEY)) } catch { return false }
}

export function ocultarAviso() {
  try { localStorage.setItem(KEY, String(Date.now())) } catch { /* modo privado */ }
}
