import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  haceCuanto, pesos, inboxItems, feedLine, userActivity, formatLabel, tournamentState,
  settlementLabel, broadcastAudience, segmentBody, segmentReady, actionText,
} from '../src/utils/admin.js';

const NOW = Date.parse('2026-12-20T23:00:00Z');
const ago = (ms) => new Date(NOW - ms).toISOString();
const H = 3_600_000, D = 24 * H;

test('haceCuanto escribe el tiempo en palabras', () => {
  assert.equal(haceCuanto(null, NOW), 'nunca');
  assert.equal(haceCuanto(ago(30_000), NOW), 'ahora');
  assert.equal(haceCuanto(ago(12 * 60_000), NOW), 'hace 12 min');
  assert.equal(haceCuanto(ago(5 * H), NOW), 'hace 5 h');
  assert.equal(haceCuanto(ago(D + H), NOW), 'ayer');
  assert.equal(haceCuanto(ago(6 * D), NOW), 'hace 6 días');
  assert.equal(haceCuanto(ago(8 * D), NOW), 'hace 1 semana');
  assert.equal(haceCuanto(ago(65 * D), NOW), 'hace 2 meses');
});

test('pesos redondea con separador de miles', () => {
  assert.equal(pesos(186000), '$ 186.000');
  assert.equal(pesos('4800.4'), '$ 4.800');
  assert.equal(pesos(null), '$ 0');
});

test('inboxItems arma la bandeja en orden y omite lo vacío', () => {
  assert.deepEqual(inboxItems(null), []);
  const empty = { requests: { count: 0 }, claims: { count: 0 }, refunds_failed: [], overdue: [] };
  assert.deepEqual(inboxItems(empty, NOW), []);
  const items = inboxItems({
    requests: { count: 2, edits: 1, oldest: ago(3 * D) },
    claims: { count: 1, oldest: ago(2 * H), club: 'Padel Point' },
    refunds_failed: [{ id: 't1', group_id: 'g1', name: 'Suma 11', count: 1 }],
    overdue: [{ username: 'sur', due: '4800.00', due_at: ago(9 * D) }],
  }, NOW);
  assert.deepEqual(items.map((i) => i.key), ['requests', 'claims', 'refunds', 'overdue']);
  assert.equal(items[0].title, '2 solicitudes de club');
  assert.match(items[0].detail, /1 alta nueva y 1 edición · la más vieja, hace 3 días/);
  assert.equal(items[1].detail, 'Por Padel Point · hace 2 h');
  assert.equal(items[2].to, '/view/t1');
  assert.match(items[3].detail, /@sur debe \$ 4\.800 desde hace 9 días/);
  assert.equal(items[3].to, '/admin/tournaments?q=sur');
});

test('feedLine separa quién y qué hizo', () => {
  assert.deepEqual(feedLine({ kind: 'user', name: 'Ana' }), { who: 'Ana', text: 'creó su cuenta' });
  assert.deepEqual(feedLine({ kind: 'tournament', username: 'sofib', name: 'Suma 11' }), { who: '@sofib', text: 'creó el torneo Suma 11' });
  assert.equal(feedLine({ kind: 'otro' }), null);
});

test('userActivity prioriza organizar, después jugar', () => {
  assert.deepEqual(userActivity({ groups_count: 2, tournaments_count: 14, clubs_count: 1 }), { main: 'Organiza 2 categorías', sub: '14 torneos · 1 club' });
  assert.deepEqual(userActivity({ groups_count: 0, playing_groups: 1, friendlies_count: 3 }), { main: 'Juega en 1 categoría', sub: '3 amistosos' });
  assert.equal(userActivity({ groups_count: 0, playing_groups: 0, friendlies_count: 0, clubs_count: 0 }).main, 'Sin actividad');
});

test('formatLabel nombra la copa por su variante', () => {
  assert.equal(formatLabel({ format: 'copa', copa_mode: 'zonas' }), 'Copa · grupos');
  assert.equal(formatLabel({ format: 'copa', copa_mode: 'cuadro' }), 'Copa · cuadro');
  assert.equal(formatLabel({ format: 'americano' }), 'Americano');
  assert.equal(formatLabel({ format: 'liga', mode: 'free' }), 'Liga');
});

test('tournamentState respeta el orden vivo, finalizado, inscripción, curso', () => {
  assert.equal(tournamentState({ is_live: true, status: 'active' }).label, 'En vivo');
  assert.equal(tournamentState({ status: 'finished' }).label, 'Finalizado');
  assert.equal(tournamentState({ status: 'active', signup_open: true, registrations: 12, signup_capacity: 16 }).label, 'Inscripción · 12 de 16');
  assert.equal(tournamentState({ status: 'active', matches_played: 3 }).label, 'En curso');
  assert.equal(tournamentState({ status: 'active', matches_played: 0 }).label, 'Sin arrancar');
});

test('settlementLabel prioriza la liquidación sobre el cobro', () => {
  assert.equal(settlementLabel({ settlement: 'overdue', signup_online: true }).label, 'Liquidación vencida');
  assert.equal(settlementLabel({ signup_online: true }).label, 'Online');
  assert.equal(settlementLabel({}), null);
});

test('broadcastAudience lee los envíos viejos y los nuevos', () => {
  assert.equal(broadcastAudience({ target: 'all', recipients: 6 }), 'Todos · 6');
  assert.equal(broadcastAudience({ target: 'premium', recipients: 2 }), 'Con plan · 2');
  assert.equal(broadcastAudience({ target: 'role', recipients: 3, segment: { roles: ['organizadores', 'clubes'] } }), 'Organizadores, Dueños de club · 3');
  assert.equal(broadcastAudience({ target: 'user', recipients: 1, target_user_name: 'Ana' }), 'Ana');
  assert.equal(broadcastAudience({ target: 'user', recipients: 2 }), '2 personas');
});

test('segmentBody y segmentReady', () => {
  assert.deepEqual(segmentBody('all'), { target: 'all' });
  assert.deepEqual(segmentBody('user', { users: [{ id: 'a' }] }), { target: 'user', user_ids: ['a'] });
  assert.equal(segmentReady(segmentBody('plan', { plans: [] })), false);
  assert.equal(segmentReady(segmentBody('role', { roles: ['clubes'] })), true);
  assert.equal(segmentReady({ target: 'all' }), true);
});

test('actionText describe cada acción registrada', () => {
  assert.equal(actionText({ action: 'grant_plan', detail: { plan: 'combo', days: 30 } }), 'Otorgó combo por 30 días');
  assert.equal(actionText({ action: 'extend_plan', detail: { days: 30 } }), 'Extendió el plan 30 días');
  assert.equal(actionText({ action: 'set_gender' }), 'Corrigió el género');
});
