import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canchaUnica } from '../src/utils/cancha.js';

test('con una sola cancha, un partido sin cancha va a la 1', () => {
  assert.equal(canchaUnica(null, 1), 1);
  assert.equal(canchaUnica(undefined, 1), 1);
});

test('con varias canchas o ninguna no inventa una', () => {
  assert.equal(canchaUnica(null, 3), null);
  assert.equal(canchaUnica(null, 0), null);
});

test('respeta la cancha elegida', () => {
  assert.equal(canchaUnica(1, 1), 1);
  assert.equal(canchaUnica(2, 3), 2);
});
