import { test } from 'node:test'
import assert from 'node:assert/strict'
import { creditLeft, customerOption, chargeError, usesAccount, customerMoveText, whatsappSummary, whatsappLink } from '../src/utils/customers.js'

const diego = { id: 'd', name: 'Diego Martínez', balance: 46000, credit_limit: 60000 }

test('creditLeft, customerOption y chargeError', () => {
  assert.equal(creditLeft(diego), 14000)
  assert.equal(creditLeft({ ...diego, credit_limit: null }), null)
  assert.match(customerOption(diego), /^Diego Martínez · debe \$\s?46\.000$/)
  assert.equal(customerOption({ name: 'Pablo', balance: 0 }), 'Pablo')
  assert.equal(chargeError(diego, 14000), null)
  assert.match(chargeError(diego, 14001), /límite/)
  assert.match(chargeError(null, 10), /cliente/)
})

test('usesAccount y customerMoveText', () => {
  const methods = [{ id: 'c', kind: 'cash' }, { id: 'cc', kind: 'account' }]
  assert.equal(usesAccount(['c'], methods), false)
  assert.equal(usesAccount(['c', 'cc'], methods), true)
  assert.deepEqual(customerMoveText({ kind: 'payment', register_name: 'Recepción', method_name: 'Efectivo' }), { title: 'Pago en efectivo · Recepción', sign: -1 })
  assert.equal(customerMoveText({ kind: 'payment' }).title, 'Pago por fuera de la caja')
  assert.equal(customerMoveText({ kind: 'charge', note: 'Mesa 3' }).title, 'Mesa 3')
})

test('whatsappSummary y whatsappLink', () => {
  const t = whatsappSummary(diego, [{ kind: 'charge', note: 'Mesa 3', amount: 6000, created_at: 'x' }], 'Bela Padel', () => '22/12')
  assert.match(t, /^Hola Diego,/)
  assert.match(t, /22\/12 · Mesa 3: \$\s?6\.000/)
  assert.match(t, /Saldo: \$\s?46\.000$/)
  assert.equal(whatsappLink('+54 9 11 2503-1107', 'hola'), 'https://wa.me/5491125031107?text=hola')
  assert.equal(whatsappLink('11 2503 1107', 'a b'), 'https://wa.me/5491125031107?text=a%20b')
  assert.equal(whatsappLink('', 'x'), null)
})
