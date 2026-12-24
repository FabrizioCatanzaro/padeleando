import { calcStandings, pairRowStats, conPuntos, compareStandingRows, getPairLabel, playedMatches } from './helpers.js';

const dia = (v) => String(v ?? '').slice(0, 10);

// La fecha de un partido suelto: la última que ya había empezado cuando se jugó.
function fechaDe(m, fechas) {
  if (m.round != null) return m.round;
  const d = dia(m.date ?? m.createdAt);
  return (fechas.filter((f) => dia(f.start_date) <= d).at(-1) ?? fechas[0])?.number;
}

/**
 * Puesto y puntos de cada pareja después de cada fecha con resultados, con el
 * mismo orden que la tabla. `parejas` va en el orden de la última fecha.
 * @returns {{ puntos: Array<{fecha: number, filas: Object}>, parejas: Array<{id, name}> }}
 */
export function evolucionParejas(t) {
  const fechas = [...(t.fechas ?? [])].sort((a, b) => a.number - b.number);
  const activas = (t.pairs ?? []).filter((p) => p.status !== 'withdrawn');
  const jugados = playedMatches(t.matches ?? []).map((m) => ({ m, n: fechaDe(m, fechas) }));
  const numeros = [...new Set(jugados.map((x) => x.n).filter((n) => n != null))].sort((a, b) => a - b);

  let ultima = [];
  const puntos = numeros.map((fecha) => {
    const matches = jugados.filter((x) => x.n <= fecha).map((x) => x.m);
    const individual = calcStandings(t.players, matches);
    ultima = activas
      .map((p) => ({ ...conPuntos(pairRowStats({ ...t, matches }, p, individual), t), id: p.id }))
      .sort(compareStandingRows);
    const sinId = (r) => ({ ...r, id: '' });
    const filas = {};
    ultima.forEach((r, i) => {
      const previa = ultima[i - 1];
      // Empatadas en todo comparten el puesto.
      const puesto = previa && compareStandingRows(sinId(previa), sinId(r)) === 0 ? filas[previa.id].puesto : i + 1;
      filas[r.id] = { puesto, pts: r.pts };
    });
    return { fecha, filas };
  });
  return { puntos, parejas: ultima.map((r) => ({ id: r.id, name: getPairLabel(r.id, t.pairs, t.players) })) };
}
