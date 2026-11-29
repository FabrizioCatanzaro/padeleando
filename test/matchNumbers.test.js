import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchNumbers, numeroDeMatch, numeroDeCuadro, numeroDeVivo } from '../src/utils/matchNumbers.js';

const T0 = Date.parse('2026-12-04T23:00:00Z');
const iso = (min) => new Date(T0 + min * 60_000).toISOString();
const m = (id, extra) => ({ id, created_at: iso(0), duration_seconds: null, ...extra });

test('ordena por hora de inicio real y numera desde 1', () => {
  const t = { matches: [m('b', { started_at: iso(30) }), m('a', { started_at: iso(0) }), m('c', { started_at: iso(60) })] };
  assert.equal(numeroDeMatch(t, 'a'), 1);
  assert.equal(numeroDeMatch(t, 'b'), 2);
  assert.equal(numeroDeMatch(t, 'c'), 3);
});

test('un partido viejo usa el guardado menos la duración', () => {
  const t = { matches: [
    m('largo', { created_at: iso(50), duration_seconds: 45 * 60 }),
    m('corto', { created_at: iso(30), duration_seconds: 10 * 60 }),
  ] };
  assert.equal(numeroDeMatch(t, 'largo'), 1);
  assert.equal(numeroDeMatch(t, 'corto'), 2);
});

test('un W.O. no lleva número y no corre la numeración', () => {
  const t = { matches: [m('a', { started_at: iso(0) }), m('wo', { walkover: true, started_at: iso(10) }), m('b', { started_at: iso(20) })] };
  assert.equal(numeroDeMatch(t, 'wo'), null);
  assert.equal(numeroDeMatch(t, 'b'), 2);
});

test('cuadro viejo sin hora va después de la previa, por ronda', () => {
  const bracket = {
    cuartos: [{ id: 'q1', winner_id: 'x' }, { id: 'q2', winner_id: 'y' }],
    semis: [{ id: 's1', winner_id: 'x' }],
    final: { id: 'f', winner_id: null },
  };
  const t = { matches: [m('p1', { created_at: iso(10) })], bracket };
  assert.deepEqual(
    ['q1', 'q2', 's1', 'f'].map((id) => numeroDeCuadro(t, id)),
    [2, 3, 4, null],
  );
  assert.equal(numeroDeMatch(t, 'p1'), 1);
});

test('cuadro nuevo con hora se mezcla con la tabla, y la plata tiene su propia clave', () => {
  const t = {
    matches: [m('g1', { started_at: iso(0) }), m('g2', { started_at: iso(40) })],
    bracket: { final: { id: 'f', winner_id: 'x', started_at: iso(80) }, semis: [{ id: 's', winner_id: 'x', started_at: iso(20) }] },
    bracket_plata: { final: { id: 'f', winner_id: 'z', started_at: iso(60) } },
  };
  assert.equal(numeroDeCuadro(t, 's'), 2);
  assert.equal(numeroDeMatch(t, 'g2'), 3);
  assert.equal(numeroDeCuadro(t, 'f', 'plata'), 4);
  assert.equal(numeroDeCuadro(t, 'f'), 5);
});

test('el que está en juego se numera por su inicio y conserva el número al terminar', () => {
  const vivo = { id: 'L1', startedAt: T0 + 10 * 60_000 };
  const antes = { matches: [m('a', { started_at: iso(0) }), m('c', { started_at: iso(20) })], live_match: [vivo, { id: 'L2', startedAt: null }] };
  assert.equal(numeroDeVivo(antes, 'L1'), 2);
  assert.equal(numeroDeVivo(antes, 'L2'), null, 'en cancha sin reloj no lleva número');
  const despues = { matches: [...antes.matches, m('L1m', { started_at: iso(10) })] };
  assert.equal(numeroDeMatch(despues, 'L1m'), 2);
});

test('cachea por objeto de torneo', () => {
  const t = { matches: [m('a', { started_at: iso(0) })] };
  assert.equal(matchNumbers(t), matchNumbers(t));
  assert.equal(matchNumbers(null).size, 0);
});
