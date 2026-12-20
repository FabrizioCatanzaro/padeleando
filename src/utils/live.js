// Espejo de lib/live.js de la API: las operaciones se aplican antes de que responda el servidor.
// Un set de padel termina 7-5 o 7-6: nadie pasa de 7.
export const MAX_GAMES = 7;

export function setWinner(s) {
  if (!s || s.s1 === s.s2) return null;
  return s.s1 > s.s2 ? 1 : 2;
}

function visibles(format, sets) {
  if (format !== 3) return 1;
  if (!setWinner(sets[0])) return 1;
  if (!sets[1] || !setWinner(sets[1])) return 2;
  return setWinner(sets[0]) === setWinner(sets[1]) ? 2 : 3;
}

// Sets del partido en juego: los cerrados con su ganador y el que se juega.
export function setsVivo(entry) {
  const sets = entry?.sets?.length ? entry.sets : [{ s1: 0, s2: 0 }];
  const ultimo = sets.length - 1;
  return sets.map((s, i) => ({ s1: s.s1, s2: s.s2, actual: i === ultimo, gana: i === ultimo ? null : setWinner(s) }));
}

// Una respuesta vieja no pisa una más nueva: de cada partido queda la versión más alta.
export function fusionarVivos(prev, next) {
  const antes = new Map((Array.isArray(prev) ? prev : []).filter((e) => e?.id).map((e) => [e.id, e]));
  return (Array.isArray(next) ? next : []).map((e) => {
    const p = antes.get(e?.id);
    return p && (p.version ?? 0) > (e.version ?? 0) ? p : e;
  });
}

export const liveEntries = (t) => (Array.isArray(t?.live_match) ? t.live_match.filter((e) => e && e.id) : []);

// Marcador que se guarda: a 1 set son los games, a 3 los sets ganados.
export function liveScore(entry) {
  const sets = entry?.sets?.length ? entry.sets : [{ s1: 0, s2: 0 }];
  if (entry?.setsFormat !== 3) return [sets[0].s1, sets[0].s2];
  return sets.slice(0, visibles(3, sets)).reduce(([a, b], s) => {
    const w = setWinner(s);
    return [a + (w === 1 ? 1 : 0), b + (w === 2 ? 1 : 0)];
  }, [0, 0]);
}

// El resultado listo para guardar, o null si todavía no hay ganador.
export function liveResult(entry) {
  const [score1, score2] = liveScore(entry);
  if (score1 === score2) return null;
  const sets = entry.sets ?? [];
  return {
    score1, score2,
    sets_format: entry.setsFormat === 3 ? 3 : 1,
    sets: sets.slice(0, visibles(entry.setsFormat, sets)),
    court: entry.court ?? null,
  };
}

export function elapsedSeconds(entry, now = Date.now()) {
  if (entry?.startedAt == null) return null;
  const end = entry.pausedAt ?? now;
  return Math.max(0, Math.floor((end - entry.startedAt - (entry.pausedMs ?? 0)) / 1000));
}

export const fmtReloj = (s) => (s == null ? '' : `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`);

export function applyLiveOp(entry, op, now = Date.now()) {
  const e = { ...entry, sets: (entry.sets?.length ? entry.sets : [{ s1: 0, s2: 0 }]).map((s) => ({ ...s })) };
  switch (op?.type) {
    case 'game': {
      const s = e.sets[e.sets.length - 1];
      const k = op.team === 1 ? 's1' : 's2';
      s[k] = Math.min(Math.max(s[k] + op.delta, 0), MAX_GAMES);
      break;
    }
    case 'set':
      e.sets[op.index] = { s1: op.s1, s2: op.s2 };
      break;
    case 'next_set':
      if (e.setsFormat !== 3 || e.sets.length >= 3 || !setWinner(e.sets[e.sets.length - 1])) return null;
      e.sets.push({ s1: 0, s2: 0 });
      break;
    case 'format':
      e.setsFormat = op.setsFormat;
      e.sets = e.sets.slice(0, op.setsFormat === 3 ? 3 : 1);
      break;
    case 'start':
      if (e.startedAt == null) e.startedAt = now;
      break;
    case 'pause':
      if (e.startedAt == null || e.pausedAt != null) return null;
      e.pausedAt = now;
      break;
    case 'resume':
      if (e.pausedAt == null) return null;
      e.pausedMs = (e.pausedMs ?? 0) + now - e.pausedAt;
      e.pausedAt = null;
      break;
    case 'court':
      e.court = op.court ?? null;
      e.courtId = op.courtId ?? null;
      break;
    default:
      return null;
  }
  e.version = (e.version ?? 1) + 1;
  return e;
}

// Se puede pasar al set siguiente: a 3 sets, el actual tiene ganador y nadie ganó dos.
export function puedeSiguienteSet(entry) {
  if (entry?.setsFormat !== 3 || (entry.sets?.length ?? 0) >= 3) return false;
  const actual = entry.sets[entry.sets.length - 1];
  if (!setWinner(actual)) return false;
  const [a, b] = liveScore(entry);
  return a < 2 && b < 2;
}
