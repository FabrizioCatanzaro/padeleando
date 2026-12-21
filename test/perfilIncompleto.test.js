import { test } from 'node:test'
import assert from 'node:assert/strict'
import { avisoPerfil, avisoOculto, OCULTAR_DIAS } from '../src/utils/perfilIncompleto.js'

test('sin datos faltantes no hay aviso', () => {
  assert.equal(avisoPerfil(null), null)
  assert.equal(avisoPerfil({ missing: [], total: 8 }), null)
  assert.equal(avisoPerfil({ missing: ['otro'], total: 8 }), null)
})

test('el aviso lleva a la sección del primer dato que falta', () => {
  const a = avisoPerfil({ missing: ['hand', 'side', 'emergency'], total: 8 })
  assert.equal(a.hechos, 5)
  assert.equal(a.total, 8)
  assert.equal(a.to, '/perfil/editar#juego')
  assert.deepEqual(a.faltan.map((f) => f.label), ['Mano hábil', 'Lado de la cancha', 'Contacto de emergencia'])
  assert.equal(a.faltan[2].to, '/perfil/editar#emergencia')
})

test('ocultar dura 7 días', () => {
  const now = Date.UTC(2026, 11, 20)
  const dia = 24 * 60 * 60 * 1000
  assert.equal(avisoOculto(null, now), false)
  assert.equal(avisoOculto('basura', now), false)
  assert.equal(avisoOculto(String(now - dia), now), true)
  assert.equal(avisoOculto(String(now - OCULTAR_DIAS * dia), now), false)
})
