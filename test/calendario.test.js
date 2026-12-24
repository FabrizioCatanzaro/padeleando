import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFixtureText, hayCalendario, calcStandings, calcPairStats, getAllMatches } from '../src/utils/helpers.js';

const players = ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id.toUpperCase() }));
const pairs = [{ id: 'p1', p1: 'a', p2: 'b' }, { id: 'p2', p1: 'c', p2: 'd' }];
const base = {
  name: 'Copa', mode: 'pairs', format: 'copa', players, pairs, matches: [], scheduled_matches: [], fechas: [],
  createdAt: '2026-12-01T12:00:00Z', event_date: '2026-12-20',
};
const programado = { id: 's1', team1: ['a', 'b'], team2: ['c', 'd'], round: 1, scheduled_date: '2026-12-20', scheduled_at: '18:00:00', court: null };
const jugado = { id: 'm1', team1: ['a', 'b'], team2: ['c', 'd'], score1: '2', score2: '0', sets_format: 3, sets: [{ s1: 6, s2: 4 }, { s1: 7, s2: 6 }] };

test('sin club no aparece null', () => {
  const t = { ...base, scheduled_matches: [programado] };
  assert.doesNotMatch(buildFixtureText(t, []), /null|undefined|📍/);
});

test('con club se muestra el lugar', () => {
  assert.match(buildFixtureText({ ...base, club_name: 'El Club' }, []), /📍 El Club/);
});

test('los programados salen con día y hora, y los jugados aparte', () => {
  const t = { ...base, scheduled_matches: [programado], matches: [jugado] };
  const txt = buildFixtureText(t, t.matches);
  assert.match(txt, /PRÓXIMOS PARTIDOS\n\nFecha 1\ndom 20\/12 · 18:00 h/);
  assert.match(txt, /RESULTADOS\n\nPartido #1/);
});

test('un cruce del cuadro programado también entra', () => {
  const bracket = { semis: [], final: { id: 'final', pair1_id: 'p1', pair2_id: null, pair1_name: 'A & B', pair2_name: null, winner_id: null, programado: { date: '2026-12-21', time: '20:00' } } };
  const t = { ...base, bracket };
  assert.equal(hayCalendario(t), true);
  assert.match(buildFixtureText(t, []), /Final\nlun 21\/12 · 20:00 h\nA & B vs A confirmar/);
});

test('sin partidos no hay calendario', () => assert.equal(hayCalendario(base), false));

test('a 3 sets la tabla cuenta games y la victoria sale de los sets', () => {
  const raro = { ...jugado, score1: '2', score2: '1', sets: [{ s1: 7, s2: 6 }, { s1: 0, s2: 6 }, { s1: 7, s2: 6 }] };
  const fila = calcPairStats(pairs[0], [raro]);
  assert.deepEqual([fila.pg, fila.pp, fila.sf, fila.sc], [1, 0, 14, 18]);
  const a = calcStandings(players, [raro]).find((r) => r.id === 'a');
  assert.deepEqual([a.pg, a.sf, a.sc], [1, 14, 18]);
});

test('los partidos del cuadro conservan los parciales', () => {
  const bracket = { semis: [], final: { id: 'final', pair1_id: 'p1', pair2_id: 'p2', winner_id: 'p1', score1: 2, score2: 0, sets_format: 3, sets: jugado.sets } };
  assert.equal(getAllMatches({ ...base, bracket })[0].sets.length, 2);
});
