import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyLiveOp, liveScore, liveResult, elapsedSeconds, fmtReloj, puedeSiguienteSet, liveEntries } from '../src/utils/live.js';

const NOW = 1_800_000_000_000;
const base = { id: 'e1', setsFormat: 1, sets: [{ s1: 0, s2: 0 }], startedAt: NOW, pausedAt: null, pausedMs: 0, version: 1 };

test('game suma y resta sin bajar de cero', () => {
  const e1 = applyLiveOp(base, { type: 'game', team: 1, delta: 1 });
  assert.deepEqual(e1.sets, [{ s1: 1, s2: 0 }]);
  assert.equal(e1.version, 2);
  assert.deepEqual(applyLiveOp(base, { type: 'game', team: 2, delta: -1 }).sets, [{ s1: 0, s2: 0 }]);
  assert.deepEqual(base.sets, [{ s1: 0, s2: 0 }]);
});

test('liveResult: sin ganador no hay resultado; a 3 sets cuenta sets', () => {
  assert.equal(liveResult({ ...base, sets: [{ s1: 3, s2: 3 }] }), null);
  assert.deepEqual(liveResult({ ...base, sets: [{ s1: 6, s2: 4 }] }), { score1: 6, score2: 4, sets_format: 1, sets: [{ s1: 6, s2: 4 }], court: null });
  const tres = { ...base, setsFormat: 3, sets: [{ s1: 6, s2: 4 }, { s1: 6, s2: 3 }] };
  assert.deepEqual(liveScore(tres), [2, 0]);
  assert.equal(liveResult(tres).score1, 2);
});

test('pausa y reanuda', () => {
  const p = applyLiveOp(base, { type: 'pause' }, NOW + 60_000);
  assert.equal(elapsedSeconds(p, NOW + 999_000), 60);
  const r = applyLiveOp(p, { type: 'resume' }, NOW + 120_000);
  assert.equal(elapsedSeconds(r, NOW + 180_000), 120);
  assert.equal(applyLiveOp(r, { type: 'resume' }), null);
  assert.equal(fmtReloj(125), '02:05');
});

test('siguiente set solo a 3 sets, con ganador y sin partido terminado', () => {
  const tres = { ...base, setsFormat: 3, sets: [{ s1: 6, s2: 4 }] };
  assert.equal(puedeSiguienteSet(tres), true);
  assert.equal(puedeSiguienteSet({ ...tres, sets: [{ s1: 4, s2: 4 }] }), false);
  assert.equal(puedeSiguienteSet({ ...tres, sets: [{ s1: 6, s2: 4 }, { s1: 6, s2: 2 }] }), false);
  assert.equal(puedeSiguienteSet(base), false);
  assert.equal(applyLiveOp(tres, { type: 'next_set' }).sets.length, 2);
});

test('liveEntries ignora lo que no tiene id', () => {
  assert.deepEqual(liveEntries({ live_match: [null, { id: 'a' }, { x: 1 }] }), [{ id: 'a' }]);
  assert.deepEqual(liveEntries({}), []);
});

test('setsVivo marca el set en juego y el ganador de los cerrados', async () => {
  const { setsVivo } = await import('../src/utils/live.js');
  assert.deepEqual(setsVivo({ sets: [{ s1: 4, s2: 6 }, { s1: 6, s2: 3 }] }), [
    { s1: 4, s2: 6, actual: false, gana: 2 },
    { s1: 6, s2: 3, actual: true, gana: null },
  ]);
  assert.deepEqual(setsVivo({}), [{ s1: 0, s2: 0, actual: true, gana: null }]);
});
