import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evolucionParejas } from '../src/utils/evolucion.js';

const ids = ['A', 'B', 'C', 'D'];
const t = {
  format: 'liga', liga_mode: 'temporada', mode: 'pairs', points_win: 3, points_loss: 0,
  players: ids.flatMap((x) => [{ id: `${x}1`, name: `${x}1` }, { id: `${x}2`, name: `${x}2` }]),
  pairs: ids.map((x) => ({ id: x, p1: `${x}1`, p2: `${x}2`, status: 'active' })),
  fechas: [{ number: 1, start_date: '2026-12-01' }, { number: 2, start_date: '2026-12-08' }, { number: 3, start_date: '2026-12-15' }],
};
const m = (x, y, s1, s2, extra) => ({ team1: [`${x}1`, `${x}2`], team2: [`${y}1`, `${y}2`], score1: s1, score2: s2, ...extra });

test('puesto y puntos acumulados después de cada fecha', () => {
  const { puntos, parejas } = evolucionParejas({ ...t, matches: [
    m('A', 'B', 6, 0, { round: 1 }), m('C', 'D', 6, 4, { round: 1 }),
    m('C', 'A', 6, 1, { round: 2 }), m('B', 'D', 6, 2, { round: 2 }),
  ] });
  assert.deepEqual(puntos.map((p) => p.fecha), [1, 2]);
  assert.deepEqual(puntos[0].filas.A, { puesto: 1, pts: 3 });
  assert.deepEqual(puntos[1].filas.C, { puesto: 1, pts: 6 });
  assert.equal(parejas[0].id, 'C');
});

test('un empate total comparte el puesto y una fecha sin resultados no aparece', () => {
  const { puntos } = evolucionParejas({ ...t, matches: [m('A', 'B', 6, 2, { round: 1 }), m('C', 'D', 6, 2, { round: 1 })] });
  assert.equal(puntos.length, 1);
  assert.deepEqual(['A', 'C', 'B', 'D'].map((x) => puntos[0].filas[x].puesto), [1, 1, 3, 3]);
});

test('un partido sin fecha entra en la que estaba en curso, y la pareja retirada no sale', () => {
  const pairs = t.pairs.map((p) => (p.id === 'D' ? { ...p, status: 'withdrawn' } : p));
  const { puntos, parejas } = evolucionParejas({ ...t, pairs, matches: [m('A', 'B', 6, 2, { date: '2026-12-10' })] });
  assert.equal(puntos[0].fecha, 2);
  assert.equal(parejas.length, 3);
});
