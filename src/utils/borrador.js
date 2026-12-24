// Trabajo sin confirmar que sobrevive a cambiar de solapa. `firma` lo descarta si el torneo cambió.
export function leerBorrador(clave, firma) {
  try {
    const g = JSON.parse(localStorage.getItem(clave));
    return g && g.firma === firma ? g.datos : null;
  } catch { return null; }
}

export function guardarBorrador(clave, firma, datos) {
  try { localStorage.setItem(clave, JSON.stringify({ firma, datos })); } catch { /* sin almacenamiento */ }
}

export function borrarBorrador(clave) {
  try { localStorage.removeItem(clave); } catch { /* sin almacenamiento */ }
}

// Fecha a medio armar (liga por fechas y copa con grupos).
export const claveFecha = (id) => `padeleando:fecha:${id}`;

// Cambia si cambian las parejas, los grupos o los cruces ya armados; cargar un resultado no la cambia.
export const firmaFecha = (t) => [
  (t.fechas ?? []).length,
  (t.matches ?? []).length + (t.scheduled_matches ?? []).length,
  (t.pairs ?? []).filter((p) => p.status !== 'withdrawn').map((p) => `${p.id}:${p.zona ?? ''}`).sort().join(','),
].join('|');

export const fechaSinConfirmar = (t) => !!leerBorrador(claveFecha(t.id), firmaFecha(t));
export const descartarFecha = (t) => borrarBorrador(claveFecha(t.id));
