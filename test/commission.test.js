import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quote, priceForNet, mpFee, mpRate } from '../src/utils/commission.js';

test('comisión de Mercado Pago con IVA según el plazo', () => {
  assert.equal(mpFee(100000, '0'), 7611);
  assert.equal(mpFee(100000, '35'), 1803);
  assert.equal(mpFee(100000, 'otro'), 7611);
});

test('precio para recibir un monto justo: con Mercado Pago, el neto da lo pedido', () => {
  for (const payer of ['player', 'organizer']) for (const organizerPlan of [false, true])
    for (const plazo of ['0', '35']) for (const net of [1000, 8000, 20000, 60000]) {
      const price = priceForNet(net, { payer, organizerPlan, mp: mpRate(plazo) });
      const q = quote({ price, payer, organizerPlan });
      assert.ok(Math.abs(q.net - mpFee(q.total, plazo) - net) <= 2, `${payer} ${organizerPlan} ${plazo} ${net}`);
    }
});

test('sin Mercado Pago, priceForNet queda como antes', () => {
  assert.equal(priceForNet(2000), 2000);
  assert.equal(priceForNet(18800, { payer: 'organizer' }), 20000);
});
