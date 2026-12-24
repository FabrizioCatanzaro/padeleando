// Games de un partido. A 3 sets, score1/score2 son sets ganados: los games salen de los parciales.
const n = (v) => Number(v) || 0;

/** [games del equipo 1, games del equipo 2]. */
export function gamesDe(m) {
  const sets = Array.isArray(m?.sets) ? m.sets : [];
  if (m?.sets_format === 3 && sets.length > 0) {
    return sets.reduce(([a, b], s) => [a + n(s.s1), b + n(s.s2)], [0, 0]);
  }
  return [n(m?.score1), n(m?.score2)];
}

/** Games que sacó de ventaja el ganador. Negativo si ganó en sets con menos games. */
export function margenDe(m) {
  const [a, b] = gamesDe(m);
  return n(m.score1) > n(m.score2) ? a - b : b - a;
}

/** Se definió por un solo game de diferencia (o menos, a 3 sets). */
export const esAjustado = (m) => Math.abs(margenDe(m)) <= 1;

/** El resultado visto por el ganador: '6-4', o los parciales '6-4 7-6'. */
export function resultadoDelGanador(m) {
  const gana1 = n(m.score1) > n(m.score2);
  const par = (a, b) => (gana1 ? `${a}-${b}` : `${b}-${a}`);
  const sets = Array.isArray(m.sets) ? m.sets : [];
  if (m.sets_format === 3 && sets.length > 0) return sets.map((s) => par(n(s.s1), n(s.s2))).join(' ');
  return par(n(m.score1), n(m.score2));
}
