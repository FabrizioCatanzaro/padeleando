// Espejo de padeliando-api/src/lib/commission.js: el servidor decide lo que se cobra.
export const RATES = {
  free:        { pct: 0.06, min: 500 },
  organizador: { pct: 0.03, min: 300 },
};

export const rateFor = (organizerPlan) => (organizerPlan ? RATES.organizador : RATES.free);

export function feePerPlayer(pricePerPlayer, organizerPlan = false) {
  const { pct, min } = rateFor(organizerPlan);
  return Math.round(Math.max(pricePerPlayer * pct, min));
}

export function quote({ price, unit = 'player', kind = 'solo', payer = 'player', organizerPlan = false, waived = false }) {
  const players = kind === 'pair' ? 2 : 1;
  const perPlayer = unit === 'pair' ? price / 2 : price;
  const base = Math.round(perPlayer * players);
  const fee = waived ? 0 : feePerPlayer(perPlayer, organizerPlan) * players;
  if (payer === 'organizer') return { players, base, fee, total: base, net: base - fee };
  return { players, base, fee, total: base + fee, net: base };
}

/** El precio que ve el jugador: el final, en la unidad que cargó el organizador. */
export function playerPrice({ price, unit = 'player', online = false, payer = 'player', organizerPlan = false }) {
  if (!online || !(price > 0)) return price;
  return quote({ price, unit, kind: unit === 'pair' ? 'pair' : 'solo', payer, organizerPlan }).total;
}

/** Seña por jugador en pesos enteros, o null si no hay o no es menor que el precio. `deposit`: { type, value }. */
export function depositPerPlayer({ price, unit = 'player', deposit = null }) {
  if (!deposit?.type || !(deposit.value > 0) || !(price > 0)) return null;
  const perPlayer = unit === 'pair' ? price / 2 : price;
  const fixed = unit === 'pair' ? deposit.value / 2 : deposit.value;
  const amount = Math.round(deposit.type === 'percent' ? perPlayer * deposit.value / 100 : fixed);
  return amount > 0 && amount < perPlayer ? amount : null;
}

// Tasas publicadas para Checkout (mercadopago.com.ar/herramientas-para-vender/check-out, 20/12/2026). Cambian según la provincia.
export const MP_PLAZOS = [
  { id: '0',  label: 'Al instante', pct: 0.0629 },
  { id: '10', label: '10 días',     pct: 0.0439 },
  { id: '18', label: '18 días',     pct: 0.0339 },
  { id: '35', label: '35 días',     pct: 0.0149 },
];
const IVA = 0.21;

export const mpRate = (plazoId) => (MP_PLAZOS.find((p) => p.id === plazoId) ?? MP_PLAZOS[0]).pct * (1 + IVA);

/** Lo que descuenta Mercado Pago de un cobro, con IVA. Aproximado. */
export const mpFee = (total, plazoId) => Math.round(total * mpRate(plazoId));

/** Precio por jugador a cargar para recibir `net` por jugador. `mp` es la tasa de Mercado Pago con IVA. */
export function priceForNet(net, { payer = 'player', organizerPlan = false, mp = 0 } = {}) {
  if (!(net > 0)) return null;
  const { pct, min } = rateFor(organizerPlan);
  if (mp > 0) {
    // El jugador paga el cargo: Mercado Pago cobra sobre precio + cargo. Lo paga el organizador: sobre el precio.
    const conPct = payer === 'player' ? net / (1 - mp * (1 + pct)) : net / (1 - pct - mp);
    const conMin = payer === 'player' ? (net + mp * min) / (1 - mp) : (net + min) / (1 - mp);
    return Math.ceil(conPct * pct >= min ? conPct : conMin);
  }
  if (payer === 'player') return Math.round(net);
  const byPct = Math.ceil(net / (1 - pct));
  return byPct * pct >= min ? byPct : Math.round(net + min);
}
