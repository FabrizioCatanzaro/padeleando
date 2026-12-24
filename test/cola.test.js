import { test } from 'node:test';
import assert from 'node:assert/strict';
import { porJugar, siguientesPorCancha } from '../src/utils/cola.js';

const HOY = '2026-12-24';
const sm = (id, round, extra = {}) => ({ id, round, court: null, position: 0, scheduled_date: null, scheduled_at: null, ...extra });
const ids = (l) => l.map((x) => x.id);
const pares = ({ porCancha }) => Object.fromEntries([...porCancha].map(([c, x]) => [c, x.id]));

test('porJugar: la fecha manda sobre el día, la hora y la posición', () => {
  const t = { scheduled_matches: [sm('f2', 2, { scheduled_at: '10:00', scheduled_date: HOY }), sm('f1b', 1, { position: 2 }), sm('f1a', 1, { position: 1 })] };
  assert.deepEqual(ids(porJugar(t, HOY)), ['f1a', 'f1b', 'f2']);
});

test('porJugar: saca los que están en juego y deja al final los postergados', () => {
  const t = {
    live_match: [{ scheduledId: 'x' }],
    scheduled_matches: [sm('x', 1), sm('post', 1, { postponed: true }), sm('hoy', 1, { postponed: true, scheduled_date: HOY }), sm('f2', 2)],
  };
  assert.deepEqual(ids(porJugar(t, HOY)), ['hoy', 'f2', 'post']);
});

test('porJugar: la fecha en curso va antes que un partido que quedó de una fecha vieja', () => {
  const t = {
    fechas: [{ number: 1, start_date: '2026-12-10', end_date: '2026-12-12' }, { number: 2, start_date: '2026-12-24' }, { number: 3, start_date: '2026-12-31' }],
    scheduled_matches: [sm('f1', 1), sm('f3', 3), sm('f2', 2)],
  };
  assert.deepEqual(ids(porJugar(t, HOY)), ['f2', 'f1', 'f3']);
});

test('una cancha libre no ofrece la fecha 2 mientras quede la fecha 1', () => {
  const t = { scheduled_matches: [sm('f2', 2, { court: 2 }), sm('f1', 1, { court: 1 })] };
  // La cancha 1 está ocupada: el partido que la espera pasa a la 2.
  assert.deepEqual(pares(siguientesPorCancha(t, [2], HOY)), { 2: 'f1' });
  const libres = siguientesPorCancha(t, [1, 2], HOY);
  assert.deepEqual(pares(libres), { 1: 'f1' });
  assert.equal(libres.falta, 1);
});

test('con la fecha 1 empezada, sigue la 2 y respeta las canchas asignadas', () => {
  const t = { live_match: [{ scheduledId: 'f1' }], scheduled_matches: [sm('f1', 1), sm('a', 2), sm('b', 2, { court: 1, position: 9 })] };
  const r = siguientesPorCancha(t, [1, 3], HOY);
  assert.deepEqual(pares(r), { 1: 'b', 3: 'a' });
  assert.equal(r.falta, null);
});

test('sin fechas, un partido asignado a otra cancha no se mueve solo', () => {
  const t = { scheduled_matches: [sm('a', null, { court: 1 }), sm('b', null)] };
  assert.deepEqual(pares(siguientesPorCancha(t, [2, 3], HOY)), { 2: 'b' });
  assert.deepEqual(siguientesPorCancha({}, [1], HOY).falta, null);
});
