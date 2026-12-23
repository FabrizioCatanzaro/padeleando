import { test } from 'node:test'
import assert from 'node:assert/strict'
import { migrateStorage } from '../src/utils/storageMigration.js'

test('copia las claves viejas sin pisar las nuevas', () => {
  const m = new Map([['padeliando_user', '{"id":"u1"}'], ['padeliando_theme', 'light'], ['padeleando_theme', 'dark']])
  const s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }
  migrateStorage(s)
  assert.equal(m.get('padeleando_user'), '{"id":"u1"}')
  assert.equal(m.get('padeleando_theme'), 'dark')
  assert.equal(m.has('padeliando_user'), false)
  assert.equal(m.has('padeliando_theme'), false)
})
