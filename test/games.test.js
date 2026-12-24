import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gamesDe, margenDe, esAjustado, resultadoDelGanador } from '../src/utils/games.js';

const tres = (sets, score1, score2) => ({ sets_format: 3, sets: sets.map(([s1, s2]) => ({ s1, s2 })), score1, score2 });
const parejo = tres([[6, 4], [7, 6]], 2, 0);
const paliza = tres([[6, 0], [6, 0]], 2, 0);

test('a 3 sets cuentan los games, no los sets', () => {
  assert.deepEqual(gamesDe(parejo), [13, 10]);
  assert.equal(margenDe(parejo), 3);
  assert.equal(margenDe(paliza), 12);
});

test('a 1 set, o a 3 sin parciales cargados, vale el marcador', () => {
  assert.deepEqual(gamesDe({ score1: '6', score2: '4', sets_format: 1, sets: [{ s1: 6, s2: 4 }] }), [6, 4]);
  assert.deepEqual(gamesDe({ score1: 2, score2: 1, sets_format: 3, sets: [] }), [2, 1]);
});

test('un 2-1 en sets no es ajustado si hubo diferencia de games', () => {
  assert.equal(esAjustado(tres([[6, 1], [5, 7], [6, 2]], 2, 1)), false);
  assert.equal(esAjustado(tres([[7, 6], [1, 6], [7, 5]], 2, 1)), false);
  assert.equal(esAjustado(tres([[7, 6], [5, 7], [6, 4]], 2, 1)), true);
  assert.equal(esAjustado({ score1: 6, score2: 5 }), true);
});

test('ganar con menos games da margen negativo', () => {
  assert.equal(margenDe(tres([[0, 6], [7, 6], [7, 6]], 2, 1)), -4);
});

test('el resultado se lee desde el ganador', () => {
  assert.equal(resultadoDelGanador(tres([[4, 6], [6, 7]], 0, 2)), '6-4 7-6');
  assert.equal(resultadoDelGanador({ score1: 3, score2: 6 }), '6-3');
});
