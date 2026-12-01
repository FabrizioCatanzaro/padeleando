const RONDAS = ['dieciseisavos', 'octavos', 'cuartos', 'semis', 'tercer', 'final'];
const cache = new WeakMap();

const tiempo = (v) => {
  if (v == null) return null;
  const t = typeof v === 'number' ? v : Date.parse(v);
  return Number.isFinite(t) ? t : null;
};

export const claveMatch = (id) => `m:${id}`;
export const claveCuadro = (id, cup = 'oro') => `b:${cup === 'plata' ? 'plata' : 'oro'}:${id}`;
export const claveVivo = (id) => `l:${id}`;

function nodosCuadro(bracket, cup) {
  if (!bracket) return [];
  return RONDAS.flatMap((r, ri) => {
    const lista = r === 'final' || r === 'tercer' ? (bracket[r] ? [bracket[r]] : []) : (bracket[r] ?? []);
    return lista.map((m, i) => ({ m, ri, i, cup }));
  });
}

// Inicio aproximado de un partido de la tabla: started_at, o el guardado menos la duración.
function inicioDeMatch(m) {
  const t = tiempo(m.started_at);
  if (t != null) return t;
  const guardado = tiempo(m.created_at ?? m.createdAt);
  return guardado == null ? null : guardado - (m.duration_seconds ?? 0) * 1000;
}

// Número de cada partido en el orden en que se jugó; un W.O. no se jugó y no lleva número.
export function matchNumbers(tournament) {
  if (!tournament) return new Map();
  const hit = cache.get(tournament);
  if (hit) return hit;

  const items = [];
  (tournament.matches ?? []).forEach((m, i) => {
    if (m.walkover) return;
    items.push({ key: claveMatch(m.id), ts: inicioDeMatch(m), grupo: 0, ri: 0, i });
  });
  [...nodosCuadro(tournament.bracket, 'oro'), ...nodosCuadro(tournament.bracket_plata, 'plata')].forEach(({ m, ri, i, cup }) => {
    if (m.winner_id == null || m.walkover) return;
    items.push({ key: claveCuadro(m.id, cup), ts: tiempo(m.started_at), grupo: 1, ri, i: i + (cup === 'plata' ? 1000 : 0) });
  });
  const vivos = Array.isArray(tournament.live_match) ? tournament.live_match : [];
  vivos.forEach((e, i) => {
    const ts = tiempo(e?.startedAt);
    if (e?.id && ts != null) items.push({ key: claveVivo(e.id), ts, grupo: 2, ri: 0, i });
  });

  // Por hora de inicio, en juego incluidos: el número no cambia al terminar. Los cruces viejos sin hora, al final.
  const banda = (it) => (it.ts == null && it.grupo === 1 ? 1 : 0);
  items.sort((a, b) => banda(a) - banda(b)
    || (banda(a) === 1 ? a.ri - b.ri : (a.ts ?? -Infinity) - (b.ts ?? -Infinity))
    || a.i - b.i);

  const out = new Map(items.map((it, n) => [it.key, n + 1]));
  cache.set(tournament, out);
  return out;
}

export const numeroDeMatch = (t, id) => matchNumbers(t).get(claveMatch(id)) ?? null;
export const numeroDeCuadro = (t, id, cup) => matchNumbers(t).get(claveCuadro(id, cup)) ?? null;
export const numeroDeVivo = (t, id) => matchNumbers(t).get(claveVivo(id)) ?? null;

// Del último jugado al primero; los W.O. al final, por fecha de carga.
export function porNumeroDesc(t) {
  return (a, b) => (numeroDeMatch(t, b.id) ?? 0) - (numeroDeMatch(t, a.id) ?? 0)
    || new Date(b.createdAt ?? b.created_at) - new Date(a.createdAt ?? a.created_at);
}
