import { test } from 'node:test';
import assert from 'node:assert/strict';
import { claimText, claimHref, notifTitle, notifSummary } from '../src/utils/notifText.js';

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
