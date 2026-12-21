import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tournamentPath } from '../src/utils/tournamentPath.js'

const t = { id: 't1', group_id: 'g1', owner_username: 'fabri' }

test('el dueño entra a la vista de organizador', () => {
  assert.equal(tournamentPath(t, { username: 'fabri' }), '/cat/g1/torneo/t1')
})

test('el coorganizador entra a la vista de organizador', () => {
  assert.equal(tournamentPath(t, { username: 'otro', managedGroups: ['g1'] }), '/cat/g1/torneo/t1')
})

test('el resto entra a la vista pública', () => {
  assert.equal(tournamentPath(t), '/view/t1')
  assert.equal(tournamentPath(t, { username: 'otro', managedGroups: ['g2'] }), '/view/t1')
})

test('sin sesión ni dueño en la fila no se asume gestión', () => {
  assert.equal(tournamentPath({ id: 't1', group_id: 'g1' }), '/view/t1')
  assert.equal(tournamentPath({ id: 't1' }, { username: 'otro', managedGroups: [] }), '/view/t1')
})
