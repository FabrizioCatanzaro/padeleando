import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyLiveOp, fusionarVivos, MAX_GAMES } from '../src/utils/live.js';
import { crearCola, sumarOp, opsAbsolutas, esReintentable } from '../src/utils/liveQueue.js';

const base = { id: 'e1', setsFormat: 1, sets: [{ s1: 0, s2: 0 }], startedAt: 1, pausedAt: null, pausedMs: 0, version: 1 };
const mas = (team) => ({ type: 'game', team, delta: 1 });
const menos = (team) => ({ type: 'game', team, delta: -1 });
const dormir = (ms) => new Promise((r) => { setTimeout(r, ms); });

// Servidor de prueba: aplica los lotes y cuenta los envíos.
function armar({ demora = 5, fallas = [] } = {}) {
  const s = { entry: base, lotes: [], vistas: [], enVuelo: 0, maxEnVuelo: 0 };
  const cola = crearCola({
    espera: 20, reintento: 30,
    onCambio: (e, sinRed) => s.vistas.push({ e, sinRed }),
    enviar: async (ops) => {
      s.lotes.push(ops);
      s.enVuelo += 1; s.maxEnVuelo = Math.max(s.maxEnVuelo, s.enVuelo);
      await dormir(demora);
      s.enVuelo -= 1;
      const falla = fallas.shift();
      if (falla !== 'rechazo' && falla !== 'sin-red') s.entry = ops.reduce((e, op) => applyLiveOp(e, op) ?? e, s.entry);
      if (falla === 'rechazo') return { error: true };
      if (falla) return { reintentar: true };
      return { entry: s.entry };
    },
  });
  return { s, cola, ultima: () => s.vistas.at(-1) };
}

test('tope de 7 games', () => {
  assert.equal(MAX_GAMES, 7);
  assert.deepEqual(applyLiveOp({ ...base, sets: [{ s1: 7, s2: 5 }] }, mas(1)).sets, [{ s1: 7, s2: 5 }]);
});

test('sumarOp anula un +1 con un −1 del mismo equipo, pero no a través de un cambio de set', () => {
  assert.deepEqual(sumarOp([mas(1), mas(2)], menos(1)), [mas(2)]);
  assert.equal(sumarOp([mas(1), { type: 'next_set' }], menos(1)).length, 3);
});

test('varios toques seguidos se ven al instante y salen en un solo envío', async () => {
  const { s, cola, ultima } = armar();
  cola.agregar(base, mas(1)); cola.agregar(base, mas(1)); cola.agregar(base, mas(2));
  assert.deepEqual(ultima().e.sets, [{ s1: 2, s2: 1 }]);
  assert.equal(s.lotes.length, 0);
  await dormir(60);
  assert.equal(s.lotes.length, 1);
  assert.deepEqual(s.entry.sets, [{ s1: 2, s2: 1 }]);
  assert.equal(ultima().e, null);
});

test('tocar y corregir no manda nada', async () => {
  const { s, cola, ultima } = armar();
  cola.agregar(base, mas(1)); cola.agregar(base, menos(1));
  await dormir(40);
  assert.equal(s.lotes.length, 0);
  assert.equal(ultima().e, null);
});

test('un toque durante el envío no se pierde ni se pisa, y nunca hay dos envíos juntos', async () => {
  const { s, cola } = armar({ demora: 40 });
  cola.agregar(base, mas(1));
  await dormir(30);
  cola.agregar(base, mas(1));
  await dormir(160);
  assert.deepEqual(s.entry.sets, [{ s1: 2, s2: 0 }]);
  assert.equal(s.maxEnVuelo, 1);
  const juegos = s.vistas.filter((v) => v.e).map((v) => v.e.sets[0].s1);
  assert.deepEqual(juegos, [...juegos].sort(), 'el número no retrocede');
});

test('el reloj sale enseguida con lo que había pendiente', async () => {
  const { s, cola } = armar({ demora: 1 });
  cola.agregar(base, mas(1)); cola.agregar(base, { type: 'pause' });
  await dormir(12);
  assert.deepEqual(s.lotes.map((l) => l.map((o) => o.type)), [['game', 'pause']]);
});

test('vaciar manda todo antes de terminar, de a 10 operaciones', async () => {
  const { s, cola } = armar();
  cola.agregar(base, { type: 'format', setsFormat: 3 });
  for (let i = 0; i < 6; i += 1) cola.agregar(base, mas(1));
  for (let i = 0; i < 5; i += 1) cola.agregar(base, mas(2));
  assert.equal(await cola.vaciar(), true);
  assert.deepEqual(s.lotes.map((l) => l.length), [10, 2]);
  assert.deepEqual(s.entry.sets, [{ s1: 6, s2: 5 }]);
});

test('sin red conserva el marcador y reintenta', async () => {
  const { s, cola, ultima } = armar({ fallas: ['sin-red'] });
  cola.agregar(base, mas(1)); cola.agregar(base, mas(2));
  assert.equal(await cola.vaciar(), false);
  assert.equal(ultima().sinRed, true);
  assert.deepEqual(ultima().e.sets, [{ s1: 1, s2: 1 }]);
  await dormir(80);
  assert.deepEqual(s.entry.sets, [{ s1: 1, s2: 1 }]);
  assert.deepEqual(ultima(), { e: null, sinRed: false });
});

test('si el lote entró pero se perdió la respuesta, el reintento no duplica games', async () => {
  const { s, cola } = armar({ fallas: ['respuesta-perdida'] });
  cola.agregar(base, mas(1)); cola.agregar(base, mas(1));
  await cola.vaciar();
  await dormir(80);
  assert.equal(s.lotes.length, 2);
  assert.deepEqual(s.entry.sets, [{ s1: 2, s2: 0 }]);
});

test('un rechazo del servidor descarta lo pendiente; descartar no manda nada', async () => {
  const a = armar({ fallas: ['rechazo'] });
  a.cola.agregar(base, mas(1));
  assert.equal(await a.cola.vaciar(), false);
  assert.equal(a.ultima().e, null);
  const b = armar();
  b.cola.agregar(base, mas(1)); b.cola.descartar();
  await b.cola.desmontar();
  assert.equal(b.s.lotes.length, 0);
});

test('cancelar durante un envío sin red no revive el marcador', async () => {
  const { s, cola, ultima } = armar({ fallas: ['sin-red'] });
  cola.agregar(base, mas(1));
  await dormir(22);
  await cola.descartar();
  await dormir(60);
  assert.equal(s.lotes.length, 1);
  assert.equal(ultima().e, null);
});

test('desmontar manda lo pendiente', async () => {
  const { s, cola } = armar();
  cola.agregar(base, mas(2));
  await cola.desmontar();
  assert.deepEqual(s.entry.sets, [{ s1: 0, s2: 1 }]);
});

test('opsAbsolutas lleva formato, sets y reloj; esReintentable separa red de rechazo', () => {
  const e = { ...base, setsFormat: 3, sets: [{ s1: 6, s2: 4 }, { s1: 1, s2: 0 }] };
  assert.deepEqual(opsAbsolutas(e, [mas(1), { type: 'pause' }]).map((o) => o.type), ['format', 'set', 'set', 'pause']);
  assert.equal(esReintentable(new Error('Failed to fetch')), true);
  assert.equal(esReintentable({ status: 409 }), true);
  assert.equal(esReintentable({ status: 404 }), false);
});

test('fusionarVivos: una respuesta vieja no pisa la nueva', () => {
  const prev = [{ id: 'a', version: 5 }, { id: 'b', version: 1 }];
  assert.deepEqual(fusionarVivos(prev, [{ id: 'a', version: 3 }, { id: 'b', version: 2 }, { id: 'c', version: 1 }]),
    [{ id: 'a', version: 5 }, { id: 'b', version: 2 }, { id: 'c', version: 1 }]);
  assert.deepEqual(fusionarVivos(null, null), []);
});
