import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ACHIEVEMENT_TEXT, achievementDate, groupAchievements, latestAchievements, nextAchievements,
} from '../src/utils/achievements.js';

const item = (key, group, extra = {}) => ({ key, group, earned: false, date: null, progress: null, ...extra });
const data = {
  items: [
    item('primer_partido', 'partidos', { earned: true, date: '2026-03-01' }),
    item('habitual', 'partidos', { earned: true, date: '2026-05-02' }),
    item('centenario', 'partidos', { progress: [40, 100] }),
    item('primera_victoria', 'victorias', { earned: true, date: '2026-03-01' }),
    item('la_maquina', 'victorias', { progress: [45, 50] }),
    item('fanatico', 'torneos', { progress: [0, 25] }),
    item('campeon_copero', 'titulos', { earned: true }),
    item('del_futuro', 'partidos', { earned: true, date: '2026-12-01' }),
  ],
};
const keys = (l) => l.map((i) => i.key);

test('hay textos para los 37 logros', () => {
  assert.equal(Object.keys(ACHIEVEMENT_TEXT).length, 37);
});

test('grupos: en orden, sin vacíos ni logros desconocidos', () => {
  const g = groupAchievements(data);
  assert.deepEqual(g.map((x) => [x.id, x.earned, x.items.length]), [
    ['partidos', 2, 3], ['victorias', 1, 2], ['torneos', 0, 1], ['titulos', 1, 1],
  ]);
  assert.deepEqual(groupAchievements(undefined), []);
});

test('últimos: por fecha, y los que no tienen fecha al final', () => {
  assert.deepEqual(keys(latestAchievements(data)), ['habitual', 'primera_victoria', 'primer_partido', 'campeon_copero']);
});

test('próximos: los más cerca, sin los que no empezaron', () => {
  assert.deepEqual(keys(nextAchievements(data)), ['la_maquina', 'centenario']);
});

test('fecha', () => {
  assert.equal(achievementDate('2026-10-05'), '5 oct 2026');
  assert.equal(achievementDate(null), null);
});
