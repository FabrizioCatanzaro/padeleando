import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textoCuando, cuandoCruce, cuandoPartido, cuandoVivo } from '../src/utils/cuando.js';

const local = (y, m, d, h, min) => new Date(y, m - 1, d, h, min).toISOString();
const programado = { date: '2026-12-20', time: '18:00', court: 2 };

test('textoCuando: día y hora, uno solo, o nada', () => {
  assert.equal(textoCuando({ date: '2026-12-20', time: '18:00:00' }), 'dom 20/12 · 18:00 h');
  assert.equal(textoCuando({ date: '2026-12-20' }), 'dom 20/12');
  assert.equal(textoCuando({ time: '09:30' }), '09:30 h');
  assert.equal(textoCuando({ date: null, time: null }), null);
});

test('cuandoCruce: manda lo programado, también después de jugar; sin eso, el inicio real', () => {
  assert.equal(cuandoCruce({ winner_id: null, programado }), 'dom 20/12 · 18:00 h');
  assert.equal(cuandoCruce({ winner_id: 'p1', programado, started_at: local(2026, 12, 21, 18, 12) }), 'dom 20/12 · 18:00 h');
  assert.equal(cuandoCruce({ winner_id: 'p1', programado: { date: '2026-12-20', time: null }, started_at: local(2026, 12, 21, 18, 12) }), 'dom 20/12');
  assert.equal(cuandoCruce({ winner_id: 'p1', programado: { court: 2 }, started_at: local(2026, 12, 21, 18, 12) }), 'lun 21/12 · 18:12 h');
  assert.equal(cuandoCruce({ winner_id: 'p1', programado, started_at: null }), 'dom 20/12 · 18:00 h');
  assert.equal(cuandoCruce({ winner_id: null, programado, started_at: local(2026, 12, 21, 18, 12) }), 'dom 20/12 · 18:00 h');
  assert.equal(cuandoCruce({ winner_id: null, programado: null }), null);
});

test('cuandoPartido: lo programado gana sobre el día y la hora de carga', () => {
  const carga = { date: '2026-12-20', started_at: local(2026, 12, 20, 12, 52) };
  assert.equal(cuandoPartido({ ...carga, scheduled_date: '2026-12-27', scheduled_at: '21:00:00' }), 'dom 27/12 · 21:00 h');
  assert.equal(cuandoPartido({ ...carga, scheduled_date: '2026-12-27', scheduled_at: null }), 'dom 27/12');
  assert.equal(cuandoPartido({ ...carga, scheduled_date: null, scheduled_at: '21:00:00' }), 'dom 20/12 · 21:00 h');
});

test('cuandoPartido: sin programar, el día jugado y la hora si se sabe', () => {
  assert.equal(cuandoPartido({ date: '2026-12-19', started_at: local(2026, 12, 19, 16, 5) }), 'sáb 19/12 · 16:05 h');
  assert.equal(cuandoPartido({ date: '2026-12-19', started_at: null }), 'sáb 19/12');
});

test('cuandoVivo: busca en el fixture o en el cruce de su cuadro', () => {
  const t = {
    scheduled_matches: [{ id: 's1', scheduled_date: '2026-12-19', scheduled_at: '20:00:00' }],
    bracket: { standings: [{ pair_id: 'p' }], cuartos: [{ id: 'c1', programado }], final: { id: 'f' } },
    bracket_plata: { final: { id: 'f', programado: { date: '2026-12-22', time: null } } },
  };
  assert.equal(cuandoVivo(t, { scheduledId: 's1' }), 'sáb 19/12 · 20:00 h');
  assert.equal(cuandoVivo(t, { bracketMatchId: 'c1', cup: 'oro' }), 'dom 20/12 · 18:00 h');
  assert.equal(cuandoVivo(t, { bracketMatchId: 'f', cup: 'oro' }), null);
  assert.equal(cuandoVivo(t, { bracketMatchId: 'f', cup: 'plata' }), 'mar 22/12');
  assert.equal(cuandoVivo({}, { scheduledId: 's1' }), null);
  assert.equal(cuandoVivo({}, {}), null);
});
