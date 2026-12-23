import { test } from 'node:test'
import assert from 'node:assert/strict'
import { closureOn, gridWithClosures, closureRange, closureNotice, closureFormError } from '../src/utils/clubClosures.js'

const grid = Array(7).fill({ open: true, from: '09:00', to: '23:00' })
const cs = [
  { starts_on: '2026-12-25', ends_on: '2026-12-25', kind: 'closed', reason: 'Navidad' },
  { starts_on: '2026-12-31', ends_on: '2026-12-31', kind: 'hours', open_time: '10:00', close_time: '18:00', reason: 'Fin de año' },
]

test('cierre del día y horario con los cierres', () => {
  assert.equal(closureOn(cs, '2026-12-24'), null)
  assert.equal(gridWithClosures(grid, cs, '2026-12-25')[4].open, false)
  assert.deepEqual(gridWithClosures(grid, cs, '2026-12-31')[3], { open: true, from: '10:00', to: '18:00' })
  assert.equal(gridWithClosures(grid, [], '2026-12-25'), grid)
})

test('textos y errores del formulario', () => {
  assert.equal(closureRange({ starts_on: '2026-12-21', ends_on: '2027-01-03' }), '21/12 al 3/1')
  assert.equal(closureNotice(cs[0]), 'Cerrado por Navidad')
  assert.equal(closureNotice(cs[1]), 'Abre de 10:00 a 18:00 por Fin de año')
  assert.match(closureFormError({ starts_on: '2026-12-26', ends_on: '2026-12-25', kind: 'closed', reason: 'x' }, '2026-12-23'), /antes/)
  assert.match(closureFormError({ starts_on: '2026-12-25', ends_on: '2026-12-25', kind: 'hours', reason: 'x' }, '2026-12-23'), /hora/)
  assert.equal(closureFormError({ starts_on: '2026-12-25', ends_on: '2026-12-25', kind: 'closed', reason: 'Navidad' }, '2026-12-23'), null)
})
