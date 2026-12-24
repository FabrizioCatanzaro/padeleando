import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimText, claimHref, notifTitle, notifSummary, matchText, matchHref, achievementText } from '../src/utils/notifText.js';

const base = { type: 'join_request_decided', actor_username: 'org', body: 'Ana', tournament_id: 't1', tournament_name: 'Fecha 3', group_name: '7ma' };

test('reclamo aprobado', () => {
  const n = { ...base, title: 'accepted' };
  assert.match(claimText(n), /^@org aprobó tu solicitud: el lugar de Ana en Fecha 3 \(7ma\) ya es tuyo\./);
  assert.equal(notifTitle(n), 'Solicitud aprobada');
  assert.equal(claimHref(n), '/view/t1');
});

test('reclamo rechazado', () => {
  const n = { ...base, title: 'rejected' };
  assert.equal(notifSummary(n), '@org rechazó tu solicitud para ocupar el lugar de Ana en Fecha 3 (7ma).');
  assert.equal(notifTitle(n), 'Solicitud rechazada');
});

test('sin jugador ni torneo', () => {
  assert.equal(claimText({ type: 'join_request_decided', title: 'rejected' }), 'Alguien rechazó tu solicitud para ocupar un lugar en un torneo.');
  assert.equal(claimHref({}), null);
});

const partido = (d) => ({ type: 'match_scheduled', tournament_id: 't1', tournament_name: 'Copa', group_name: '7ma', body: JSON.stringify(d) });

test('avisos de partido', () => {
  const d = { kind: 'programado', date: '2026-12-26', time: '18:00', court: '2', rival: 'Ana & Bea' };
  assert.equal(matchText(partido(d)), 'Tu partido contra Ana & Bea en Copa (7ma) ya está programado: sáb 26/12 · 18:00 h · Cancha 2.');
  assert.equal(matchText(partido({ ...d, kind: 'cambio', phase: 'tercer', court: 'Central', rival: null })), 'Tu partido por el tercer puesto en Copa (7ma) cambió: sáb 26/12 · 18:00 h · Cancha Central.');
  assert.equal(matchText(partido({ kind: 'cambio', phase: 'semis' })), 'Tu partido de la semifinal en Copa (7ma) quedó sin día, hora ni cancha.');
  assert.equal(matchText(partido({ ...d, kind: 'postergado' })), 'Tu partido contra Ana & Bea en Copa (7ma) se postergó.');
  assert.equal(matchText(partido({ kind: 'fecha', round: 3, date: '2026-12-26', rival: 'Ana & Bea' })), 'Se armó la fecha 3 de Copa (7ma). Jugás contra Ana & Bea, desde el sáb 26/12.');
  assert.equal(matchText(partido({ kind: 'cancha', court: '2', rival: 'Ana & Bea' })), 'Te toca jugar en la Cancha 2 contra Ana & Bea. Copa (7ma).');
  assert.equal(notifTitle(partido(d)), 'Tu partido');
  assert.equal(matchHref(partido(d)), '/view/t1');
});

test('avisos de logros', () => {
  const n = (d) => ({ type: 'achievement_unlocked', body: JSON.stringify(d) });
  assert.equal(achievementText(n({ keys: ['habitual'] })), 'Conseguiste el logro Habitual: 10 partidos.');
  assert.equal(achievementText(n({ keys: ['habitual', 'diegui', 'zapatero'] })), 'Conseguiste 3 logros: Habitual, Diegui y Zapatero.');
  assert.equal(achievementText(n({ keys: ['habitual', 'diegui'], first: true })), 'Ya tenés 2 logros por todo lo que hiciste en Padeleando.');
  assert.equal(achievementText(n({ keys: ['desconocido'] })), 'Conseguiste un logro nuevo.');
  assert.equal(achievementText({ type: 'achievement_unlocked', body: null }), 'Conseguiste un logro nuevo.');
  assert.equal(notifTitle(n({})), 'Logros');
});
