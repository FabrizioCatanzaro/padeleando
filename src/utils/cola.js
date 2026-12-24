// Qué partido del fixture sigue. El orden lo espeja GET /me/live en la API. Tests: test/cola.test.js.
const dos = (n) => String(n).padStart(2, '0');
const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};

// 0: se juega ahora · 1: quedó de una fecha que ya pasó · 2: de una fecha que no empezó · 3: postergado.
function turno(t, sm, hoy) {
  if (sm.postponed && !(sm.scheduled_date && sm.scheduled_date <= hoy)) return 3;
  const fecha = (t.fechas ?? []).find((f) => f.number === sm.round);
  if (!fecha?.start_date) return 0;
  if (fecha.start_date > hoy) return 2;
  return (fecha.end_date ?? fecha.start_date) < hoy ? 1 : 0;
}

/** Fixture sin jugar y sin estar en juego: primero la fecha (o ronda) más baja, después día, hora y posición. */
export function porJugar(t, hoy = hoyLocal()) {
  const enJuego = new Set((Array.isArray(t.live_match) ? t.live_match : []).map((e) => e?.scheduledId).filter(Boolean));
  const orden = (x) => [
    turno(t, x, hoy), dos(x.round ?? 99), x.scheduled_date ?? '9999', x.scheduled_at ?? '99', String(x.position ?? 0).padStart(4, '0'),
  ].join(' ');
  return (t.scheduled_matches ?? []).filter((sm) => !enJuego.has(sm.id)).sort((a, b) => orden(a).localeCompare(orden(b)));
}

/**
 * El siguiente partido de cada cancha libre. Solo ofrece la fecha más baja que falta empezar.
 * @returns {{ porCancha: Map<number, object>, falta: number|null }} `falta`: la fecha que hay que empezar antes de seguir.
 */
export function siguientesPorCancha(t, libres, hoy = hoyLocal()) {
  const cola = porJugar(t, hoy);
  const porCancha = new Map();
  if (cola.length === 0) return { porCancha, falta: null };
  const actual = cola[0].round ?? null;
  const tanda = cola.filter((x) => (x.round ?? null) === actual && turno(t, x, hoy) === turno(t, cola[0], hoy));
  const usados = new Set();
  const asignar = (c, sm) => { if (sm) { usados.add(sm.id); porCancha.set(c, sm); } };
  for (const c of libres) asignar(c, tanda.find((x) => x.court === c));
  for (const c of libres) if (!porCancha.has(c)) asignar(c, tanda.find((x) => x.court == null && !usados.has(x.id)));
  // Los que esperan una cancha ocupada pueden pasar a una libre.
  if (actual != null) {
    for (const c of libres) if (!porCancha.has(c)) asignar(c, tanda.find((x) => !usados.has(x.id) && !libres.includes(x.court)));
  }
  return { porCancha, falta: actual != null && tanda.length < cola.length ? actual : null };
}
