import { test } from 'node:test'
import assert from 'node:assert/strict'
import { localidadMasCercana, placeLabel, placeParams, leerZona, zonaDePerfil, sameZona, distanciaKm } from '../src/utils/ubicacion.js'

test('elige la localidad con el centro más cercano', () => {
  const lista = [
    { nombre: 'Merlo', centroide: { lat: -34.665, lon: -58.727 } },
    { nombre: 'San Antonio de Padua', centroide: { lat: -34.669, lon: -58.700 } },
    { nombre: 'Sin centro' },
  ]
  assert.equal(localidadMasCercana(lista, -34.668, -58.703), 'San Antonio de Padua')
  assert.equal(localidadMasCercana(lista, -34.66, -58.73), 'Merlo')
  assert.equal(localidadMasCercana([], 0, 0), null)
  assert.ok(Math.abs(distanciaKm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }) - 111.2) < 0.5)
})

test('etiqueta y parámetros de una zona', () => {
  const z = { province_id: '06', province: 'Buenos Aires', locality: 'Merlo' }
  assert.equal(placeLabel(z), 'Merlo, Buenos Aires')
  assert.equal(placeLabel({ ...z, locality: null }), 'Buenos Aires')
  assert.equal(placeLabel(null), '')
  assert.deepEqual(placeParams(z), { province_id: '06', locality: 'Merlo' })
  assert.deepEqual(placeParams(null), {})
  assert.equal(sameZona(z, { ...z }), true)
  assert.equal(sameZona(z, null), false)
  assert.equal(sameZona(null, undefined), true)
})

test('lee lo guardado con cuidado', () => {
  assert.deepEqual(leerZona('{"todo":true}'), { todo: true })
  assert.deepEqual(leerZona('{"province_id":"06","province":"Buenos Aires","locality":"Merlo"}'), { province_id: '06', province: 'Buenos Aires', locality: 'Merlo' })
  assert.deepEqual(leerZona('{"province_id":"06","province":"Buenos Aires","locality":""}').locality, null)
  assert.equal(leerZona('{"province_id":"BA","province":"x"}'), null)
  assert.equal(leerZona('no json'), null)
  assert.equal(leerZona(null), null)
})

test('la zona del perfil busca la provincia por nombre, sin tildes', () => {
  const provincias = [{ id: '06', nombre: 'Buenos Aires' }, { id: '14', nombre: 'Córdoba' }]
  assert.deepEqual(zonaDePerfil({ province: 'cordoba', locality: 'Río Cuarto' }, provincias), { province_id: '14', province: 'Córdoba', locality: 'Río Cuarto' })
  assert.equal(zonaDePerfil({ province: 'Mendoza' }, provincias), null)
  assert.equal(zonaDePerfil(null, provincias), null)
})
