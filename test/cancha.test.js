import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoCancha, cortaCancha, numeroCancha } from '../src/utils/cancha.js';

test('textoCancha no repite "Cancha"', () => {
  assert.equal(textoCancha('Cancha 2'), 'Cancha 2');
  assert.equal(textoCancha('Central'), 'Cancha Central');
  assert.equal(textoCancha('3'), 'Cancha 3');
  assert.equal(textoCancha(null), null);
});

test('cortaCancha para chips', () => {
  assert.equal(cortaCancha('Cancha 2'), 'C2');
  assert.equal(cortaCancha('Central'), 'Central');
  assert.equal(cortaCancha('3'), 'C3');
  assert.equal(cortaCancha('-'), null);
});

test('numeroCancha para el casillero', () => {
  assert.equal(numeroCancha('Cancha 2', 1), '2');
  assert.equal(numeroCancha('Central', 2), '2');
  assert.equal(numeroCancha('3', 3), '3');
});
