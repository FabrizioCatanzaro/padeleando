import { copaMinPairs } from './copa.js';
import { FileText, CalendarClock, CircleCheckBig } from 'lucide-react';
import { textoCancha, cortaCancha, numeroCancha, canchaUnica } from './cancha.js';
import { textoCuando } from './cuando.js';
import { porJugar } from './cola.js';
import { gamesDe } from './games.js';

export const uid = () => Math.random().toString(36).slice(2, 9);

// Cuenta anónima que hereda torneos huérfanos cuando un dueño elimina su cuenta.
// No tiene perfil público (el backend responde 404), así que no debe linkearse.
export const DELETED_ACCOUNT_USERNAME = 'cuenta_eliminada';
export const isDeletedAccount = (username) => username === DELETED_ACCOUNT_USERNAME;

// ── Set helpers ───────────────────────────────────────────────────────────────
// Un set tiene ganador cuando alguien llegó a 6+ (o 7 en tiebreak) y va ganando.
export function setWinner(s) {
  if (!s || s.s1 === s.s2) return null;
  return s.s1 > s.s2 ? 1 : 2;
}

export function setsWon(sets) {
  return sets.reduce(([w1, w2], s) => {
    const w = setWinner(s);
    return w === 1 ? [w1 + 1, w2] : w === 2 ? [w1, w2 + 1] : [w1, w2];
  }, [0, 0]);
}

// El marcador guardado de un partido con sets: a 1 set son los juegos de ese set,
// a 3 son los sets ganados. La card y las posiciones leen score1/score2 con esa regla.
export function scoreFromSets(sets_format, sets = []) {
  if (sets_format === 1) {
    const s = sets[0] ?? { s1: 0, s2: 0 };
    return [Number(s.s1) || 0, Number(s.s2) || 0];
  }
  const nv = visibleSetsCount(sets_format, sets);
  return setsWon(sets.slice(0, nv));
}

// Un resultado por sets está completo cuando el set único tiene ganador o
// alguien se llevó dos de los tres.
export function setsResultReady(sets_format, sets = []) {
  if (sets_format === 1) return setWinner(sets[0]) != null;
  if (sets_format === 3) {
    const [w1, w2] = setsWon(sets.slice(0, visibleSetsCount(3, sets)));
    return w1 >= 2 || w2 >= 2;
  }
  return false;
}

// Cuántos sets mostrar en UI (reveal progresivo) o cuántos están jugados en un partido guardado.
export function visibleSetsCount(sets_format, sets) {
  if (sets_format === 1) return 1;
  if (sets_format !== 3 || !sets?.length) return 0;
  if (!setWinner(sets[0])) return 1;
  if (!sets[1] || !setWinner(sets[1])) return 2;
  const [w1, w2] = setsWon([sets[0], sets[1]]);
  return (w1 >= 2 || w2 >= 2) ? 2 : 3;
}

// Strings con solo fecha (YYYY-MM-DD) se parsean como UTC midnight en JS,
// lo que en Argentina (UTC-3) retrocede un día. Agregando T00:00 sin Z
// se fuerza el parseo en timezone local.
export const fmt = (d) => {
  const str = String(d);
  const date = new Date(str.length === 10 ? str + 'T00:00' : str);
  return date.toLocaleDateString("es-AR", {
    day: "2-digit", month: "2-digit", year: "numeric",
  });
};

// Postgres devuelve TIME como 'HH:MM:SS'; se muestra sin los segundos.
export const fmtHora = (t) => (t ? String(t).slice(0, 5) : '');

export const normalize = (s) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function bestMonthOf(monthlyStats) {
  const active = (monthlyStats ?? []).filter((m) => m.partidos > 0);
  if (!active.length) return null;
  const best = active.reduce((b, m) =>
    m.victorias > b.victorias || (m.victorias === b.victorias && m.partidos > b.partidos) ? m : b, active[0]);
  const [anio, mo] = best.month.split('-');
  const raw = new Date(parseInt(anio), parseInt(mo) - 1, 1).toLocaleDateString('es-AR', { month: 'long' });
  const mes = `${raw.charAt(0).toUpperCase()}${raw.slice(1)}`;
  return { ...best, mes, anio, label: `${mes} ${anio}` };
}

export function calcStandings(players, matches) {
  const s = {};
  players.forEach((p) => {
    s[p.id] = { id: p.id, name: p.name, linked_username: p.linked_username ?? null, pj: 0, pg: 0, pp: 0, ppwo: 0, sf: 0, sc: 0 };
  });
  matches.forEach((m) => {
    const { team1, team2, score1, score2, walkover } = m;
    if (score1 === "" || score2 === "") return;
    const s1 = parseInt(score1), s2 = parseInt(score2);
    if (Number.isNaN(s1) || Number.isNaN(s2)) return;
    if (s1 === s2) return;
    const [g1, g2] = gamesDe(m);
    [[team1, s1 > s2, g1, g2], [team2, s2 > s1, g2, g1]].forEach(([team, gano, gf, gc]) => {
      team.forEach((pid) => {
        const row = s[pid];
        if (!row) return;
        row.pj++;
        row.sf += gf;
        row.sc += gc;
        if (gano) row.pg++;
        else      row.pp++;
        if (!gano && walkover) row.ppwo++;
      });
    });
  });
  return Object.values(s).sort((a, b) => {
    const pctA = a.pj > 0 ? a.pg / a.pj : 0;
    const pctB = b.pj > 0 ? b.pg / b.pj : 0;
    return pctB - pctA || b.pg - a.pg || (b.sf - b.sc) - (a.sf - a.sc);
  });
}

/**
 * Fila de tabla de una pareja: sólo los partidos donde el equipo son
 * exactamente sus dos jugadores. Antes se tomaba la fila individual del
 * jugador 1, que también contaba los partidos que jugó con otro compañero
 * (por ejemplo, en la pareja que reemplazó a una retirada).
 */
export function calcPairStats(pair, matches) {
  // (Americano. En Liga ver pairRowStats.)
  const key = (ids) => [...ids].map(String).sort().join('|');
  const k = key([pair.p1, pair.p2]);
  const row = { pj: 0, pg: 0, pp: 0, ppwo: 0, sf: 0, sc: 0 };
  for (const m of matches ?? []) {
    const s1 = parseInt(m.score1), s2 = parseInt(m.score2);
    if (Number.isNaN(s1) || Number.isNaN(s2) || s1 === s2) continue;
    const side = key(m.team1) === k ? 1 : key(m.team2) === k ? 2 : 0;
    if (!side) continue;
    const [g1, g2] = gamesDe(m);
    const gf = side === 1 ? g1 : g2, gc = side === 1 ? g2 : g1;
    const gano = side === 1 ? s1 > s2 : s2 > s1;
    row.pj++; row.sf += gf; row.sc += gc;
    if (gano) row.pg++; else row.pp++;
    if (!gano && m.walkover) row.ppwo++;
  }
  return row;
}

/**
 * Fila de tabla de una pareja según el formato. Americano: los partidos de esa
 * dupla (calcPairStats). Liga: las parejas cambian en medio del torneo y la
 * tabla sigue al jugador, así que se usa la fila individual del jugador 1.
 * @param individualRows - salida de calcStandings
 */
export function pairRowStats(tournament, pair, individualRows) {
  if (tournament.format === 'americano') return calcPairStats(pair, tournament.matches);
  return individualRows.find((r) => r.id === pair.p1)
      ?? individualRows.find((r) => r.id === pair.p2)
      ?? { pj: 0, pg: 0, pp: 0, sf: 0, sc: 0 };
}

/**
 * Todos los partidos de un torneo, incluidos los del cuadro del americano, que
 * no son filas de `matches` sino nodos del bracket, sin los W.O. Cualquier
 * estadística que cuente partidos tiene que pasar por acá; la tabla de
 * posiciones no (ahí el W.O. sí suma, 6-0).
 */
export function getAllMatches(tournament) {
  const { bracket, pairs: tournamentPairs } = tournament;
  // Un W.O. no se jugó: cuenta en la tabla y en el cuadro, pero no en ninguna
  // estadística (decisión de Fabri, 2026-11-08).
  const previaMatches = (tournament.matches ?? []).filter((m) => !m.walkover);
  if (!bracket || !tournamentPairs?.length) return previaMatches;
  const bracketMatches = [];
  [
    ...bracketNodes(bracket),
    ...bracketNodes(tournament.bracket_plata).map((m) => ({ ...m, id: `plata:${m.id}` })),
  ].forEach(m => {
    if (m.winner_id == null || m.walkover) return;
    const pair1 = tournamentPairs.find(p => p.id === m.pair1_id);
    const pair2 = tournamentPairs.find(p => p.id === m.pair2_id);
    if (!pair1 || !pair2) return;
    bracketMatches.push({
      id: m.id,
      team1: [pair1.p1, pair1.p2],
      team2: [pair2.p1, pair2.p2],
      score1: String(m.score1),
      score2: String(m.score2),
      sets_format: m.sets_format ?? null,
      sets: m.sets ?? [],
      duration_seconds: m.duration_seconds ?? 0,
    });
  });
  return [...previaMatches, ...bracketMatches];
}

/** Partidos con resultado cargado. Un marcador igualado no es un partido válido. */
export function playedMatches(matches) {
  return matches.filter((m) => {
    const s1 = +m.score1, s2 = +m.score2;
    return m.score1 !== '' && m.score1 != null && m.score2 !== '' && m.score2 != null
      && !Number.isNaN(s1) && !Number.isNaN(s2) && s1 !== s2;
  });
}

/**
 * Duplas que jugaron juntas, ordenadas por efectividad. En modo libre son las
 * combinaciones que se dieron; en parejas fijas, las parejas del torneo.
 */
export function calcPartnerships(players, played) {
  const byKey = {};
  played.forEach((m) => {
    const s1 = +m.score1, s2 = +m.score2;
    const [g1, g2] = gamesDe(m);
    [[m.team1, s1 > s2, g1, g2], [m.team2, s2 > s1, g2, g1]].forEach(([team, gano, gf, gc]) => {
      const key = [...team].sort().join('-');
      if (!byKey[key]) byKey[key] = { wins: 0, played: 0, sf: 0, sc: 0, ids: team };
      byKey[key].played++;
      byKey[key].sf += gf;
      byKey[key].sc += gc;
      if (gano) byKey[key].wins++;
    });
  });
  return Object.entries(byKey)
    .map(([key, v]) => ({
      key,
      label: v.ids.map((id) => players.find((p) => p.id === id)?.name ?? '?').join(' & '),
      winRate: v.played > 0 ? Math.round((v.wins / v.played) * 100) : 0,
      wins: v.wins, played: v.played, diff: v.sf - v.sc,
    }))
    .sort((a, b) => b.winRate - a.winRate || b.wins - a.wins || b.diff - a.diff);
}

/**
 * Nombres de un empate, recortados para que entren en una tarjeta: los primeros
 * `maxNames` y el resto resumido. Una pareja ocupa el doble que un jugador.
 */
export const TIED_NAMES_PLAYERS = 3;
export const TIED_NAMES_PAIRS   = 2;

export function tiedLabel(names, maxNames = TIED_NAMES_PLAYERS) {
  const rest = names.length - maxNames;
  return names.slice(0, maxNames).join(' / ') + (rest > 0 ? ` y ${rest} más` : '');
}

/** mm:ss a partir de segundos. */
export function fmtMMSS(segundos) {
  const total = Math.round(segundos);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

/** Duración larga: "45 m", "2 h 05 m". */
export function fmtDuracion(segundos) {
  const min = Math.round(segundos / 60);
  if (min < 60) return `${min} m`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} m`;
}

/**
 * Desempate de la tabla de posiciones, decidido por Fabri el 2026-11-08:
 * victorias, diferencia de games, % de victorias, games a favor y, si todo
 * empata, el id. Sin ese último criterio el orden quedaba a merced del
 * orden en que Postgres devolvía las filas, que difiere entre queries: dos
 * parejas empatadas en todo salían #8/#9 en la tabla y #9/#8 en el cuadro.
 * Debe coincidir con computeStandings del backend, que asigna los seeds.
 */
export function compareStandingRows(a, b) {
  return (b.pts ?? 0) - (a.pts ?? 0)
      || b.pg - a.pg
      || (b.sf - b.sc) - (a.sf - a.sc)
      || winRate(b) - winRate(a)
      || b.sf - a.sf
      || String(a.id).localeCompare(String(b.id));
}

/** Puntos que suma cada resultado en la tabla de una liga. */
export function puntosDe(t) {
  return { win: t?.points_win ?? 3, loss: t?.points_loss ?? 0 };
}

/** Fila de tabla con sus puntos; la derrota por W.O. no suma. */
export function conPuntos(row, t) {
  const { win, loss } = puntosDe(t);
  return { ...row, pts: row.pg * win + Math.max(0, row.pp - (row.ppwo ?? 0)) * loss };
}

/** Proporción de partidos ganados de una fila de tabla; 0 si no jugó. */
export function winRate(row) {
  return row.pj > 0 ? row.pg / row.pj : 0;
}

/**
 * Las filas que comparten el primer puesto: empatadas en victorias,
 * diferencia, % de victorias y games a favor. Es el criterio de campeón de la
 * Liga en toda la app (tabla, encabezado, estadísticas, Modo TV).
 */
export function topStandingRows(rows) {
  const sorted = [...rows].filter((r) => r.pj > 0).sort(compareStandingRows);
  const top = sorted[0];
  if (!top || top.pg <= 0) return [];
  const sinId = (r) => ({ ...r, id: '' });
  return sorted.filter((r) => compareStandingRows(sinId(r), sinId(top)) === 0);
}

/** Returns the pair label for a given pair ID, or "?" */
export function getPairLabel(pairId, pairs, players) {
  const pair = pairs?.find((p) => p.id === pairId);
  if (!pair) return "?";
  const name1 = players.find((p) => p.id === pair.p1)?.name ?? "?";
  const name2 = players.find((p) => p.id === pair.p2)?.name ?? "?";
  return `${name1} & ${name2}`;
}

/** Expand a pair ID to [p1Id, p2Id] */
export function expandPair(pairId, pairs) {
  const pair = pairs?.find((p) => p.id === pairId);
  return pair ? [pair.p1, pair.p2] : [];
}

/**
 * Convierte un partido de la API al formato interno del frontend.
 * API:      { team1_p1, team1_p2, team2_p1, team2_p2, played_at }
 * Frontend: { team1: [id,id], team2: [id,id], date }
 */
export function adaptMatch(m) {
  return {
    ...m,
    // La API devuelve created_at; sin este alias los sort por createdAt daban NaN
    // y el orden quedaba a merced del ORDER BY del backend.
    createdAt:   m.created_at ?? m.createdAt ?? null,
    team1:       [m.team1_p1, m.team1_p2],
    team2:       [m.team2_p1, m.team2_p2],
    date:        m.played_at?.slice(0, 10) ?? m.date ?? '',
    sets:        m.sets ?? [],
    sets_format: m.sets_format ?? null,
    court:       m.court ?? null,
  };
}
 
/**
 * Convierte una pareja de la API al formato interno del frontend.
 * API:      { p1_id, p2_id }
 * Frontend: { p1, p2 }
 */
export function adaptPair(p) {
  return { ...p, p1: p.p1_id, p2: p.p2_id };
}
 

export function tournamentDate(t) {
  if (t.event_date) return String(t.event_date).slice(0, 10);
  const dates = (t.matches ?? []).map((m) => m.date || m.played_at).filter(Boolean).map((d) => String(d).slice(0, 10));
  if (dates.length > 0) return dates.reduce((min, d) => (d < min ? d : min));
  return String(t.createdAt ?? t.created_at ?? '').slice(0, 10);
}

export function getTournamentWinners(t) {
  const nameOf = (id) => t.players.find((p) => p.id === id)?.name ?? '?';

  // Con cuadro (americano, copa o liga con playoffs) el campeón es el de la final.
  if (t.format === 'americano' || t.format === 'copa' || t.bracket) {
    const winnerId = t.bracket?.final?.winner_id;
    if (!winnerId) return [];
    const pair = t.pairs?.find((p) => p.id === winnerId);
    // Sin la pareja en memoria queda el nombre guardado en el bracket, sin ids.
    if (!pair) return t.bracket?.final?.winner_name
      ? [{ ids: [], name: t.bracket.final.winner_name }]
      : [];
    return [{ ids: [pair.p1, pair.p2], name: `${nameOf(pair.p1)} & ${nameOf(pair.p2)}` }];
  }

  if (t.status !== 'finished') return [];

  const standings = calcStandings(t.players, t.matches);
  const isPairs   = t.mode === 'pairs' && t.pairs?.length > 0;

  // Una pareja retirada no puede salir campeona.
  const rows = isPairs
    ? t.pairs.filter((pair) => pair.status !== 'withdrawn').map((pair) => {
        const stats = conPuntos(pairRowStats(t, pair, standings), t);
        return { ...stats, ids: [pair.p1, pair.p2], name: `${nameOf(pair.p1)} & ${nameOf(pair.p2)}` };
      })
    : standings.map((s) => ({ ...conPuntos(s, t), ids: [s.id], name: s.name }));

  return topStandingRows(rows).map((r) => ({ ids: r.ids, name: r.name }));
}

/**
 * Label del ganador de un torneo. Derivado de getTournamentWinners para que el
 * conteo de campeones no tenga que volver a parsear este string: los nombres
 * con " & " o " / " rompían ese parseo.
 */
export function getTournamentWinnerLabel(t) {
  const winners = getTournamentWinners(t);
  return winners.length > 0 ? winners.map((w) => w.name).join(' / ') : null;
}

/**
 * Nivel de padelero derivado del volumen y el % de victorias. Vivía duplicado
 * en ProfileView y ProfileStory, con etiquetas en distinta capitalización.
 * Devuelve el label capitalizado; la historia lo pasa a mayúsculas.
 */
export function calcNivel(partidos, pct) {
  if (partidos < 5) return null;
  if (pct >= 65) return { label: 'Maestro',    color: '#f0d04a' };
  if (pct >= 50) return { label: 'Avanzado',   color: '#4af07a' };
  if (pct >= 35) return { label: 'Intermedio', color: '#4ab8f0' };
  return { label: 'Amateur', color: '#888888' };
}

export function patchBracketNames(bracket, pairs, players) {
  if (!bracket) return bracket;
  const nameByPair = {};
  for (const pair of pairs) {
    const p1 = players.find(p => p.id === pair.p1);
    const p2 = players.find(p => p.id === pair.p2);
    nameByPair[pair.id] = `${p1?.name ?? '?'} & ${p2?.name ?? '?'}`;
  }
  function patchMatch(m) {
    if (!m) return m;
    return {
      ...m,
      pair1_name:  m.pair1_id  ? (nameByPair[m.pair1_id]  ?? m.pair1_name)  : m.pair1_name,
      pair2_name:  m.pair2_id  ? (nameByPair[m.pair2_id]  ?? m.pair2_name)  : m.pair2_name,
      winner_name: m.winner_id ? (nameByPair[m.winner_id] ?? m.winner_name) : m.winner_name,
    };
  }
  return {
    ...bracket,
    standings: (bracket.standings ?? []).map(s => ({
      ...s,
      pair_name: s.pair_id ? (nameByPair[s.pair_id] ?? s.pair_name) : s.pair_name,
    })),
    ...(bracket.dieciseisavos ? { dieciseisavos: bracket.dieciseisavos.map(patchMatch) } : {}),
    octavos: (bracket.octavos ?? []).map(patchMatch),
    cuartos: (bracket.cuartos ?? []).map(patchMatch),
    semis:   (bracket.semis   ?? []).map(patchMatch),
    final:   patchMatch(bracket.final),
    ...(bracket.tercer ? { tercer: patchMatch(bracket.tercer) } : {}),
  };
}

/** Nodos de un cuadro en orden de ronda, con `phase`; incluye dieciseisavos de la copa y el tercer puesto. */
export function bracketNodes(bracket) {
  if (!bracket) return [];
  return [
    ...['dieciseisavos', 'octavos', 'cuartos', 'semis'].flatMap((k) => (bracket[k] ?? []).map((m) => ({ ...m, phase: k }))),
    ...(bracket.final ? [{ ...bracket.final, phase: 'final' }] : []),
    ...(bracket.tercer ? [{ ...bracket.tercer, phase: 'tercer' }] : []),
  ];
}

// Club asociado a una categoría o jornada, en la forma que espera ClubSelector.
// Contempla la solicitud pendiente de alta de club. Sin club → null.
export function entityClub(e) {
  if (!e) return null;
  if (e.club_id) {
    return { id: e.club_id, name: e.club_name, location_name: e.club_location_name, courts: e.club_courts, photo_url: e.club_photo_url };
  }
  if (e.pending_club_request_id) {
    return { pending: true, request_id: e.pending_club_request_id, name: e.pending_club_name };
  }
  return null;
}

// Cantidad de canchas que aporta un club para un torneo.
// Sin club → 1 (default). Club sin canchas cargadas → 0 (los partidos quedan con cancha "-").
export function clubCourts(club) {
  if (!club) return 1;
  const n = Number(club.courts);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Canchas de un torneo. `number_of_courts` es una copia del club hecha al
// asignarlo: si el club sumó canchas después, la copia quedó vieja, así que
// manda lo que el club tiene hoy. Sin ese dato en el payload, la copia.
export function tournamentCourts(tournament) {
  if (!tournament) return 1;
  const conNombre = canchasConNombre(tournament);
  if (conNombre.length > 0) return conNombre.length;
  const fromClub = Number(tournament.club_courts);
  if (tournament.club_id && Number.isFinite(fromClub) && fromClub > 0) return fromClub;
  // Sin canchas del club, valen las que cargó el organizador en Gestión.
  return Number(tournament.number_of_courts ?? (tournament.club_id ? 0 : 1));
}

/** Cancha del partido o, si el torneo tiene una sola, esa. */
export function canchaPorDefecto(tournament, court) {
  return canchaUnica(court, tournamentCourts(tournament));
}

/** Canchas activas del club con nombre: [{ id, name }]. Vacío si el club no las cargó. */
export function canchasConNombre(tournament) {
  return Array.isArray(tournament?.club_court_list) ? tournament.club_court_list : [];
}

/** Nombre de la cancha número n: el del club o el número. */
export function courtName(tournament, n) {
  return canchasConNombre(tournament)[n - 1]?.name ?? String(n);
}

/** Id de la cancha del club para el número n; null si no tiene nombre. */
export function courtIdDe(tournament, n) {
  return n == null ? null : (canchasConNombre(tournament)[n - 1]?.id ?? null);
}

// Etiqueta de cancha a mostrar para un partido.
// - Si el torneo se juega en un club sin canchas cargadas → '-'.
// - Si el partido tiene cancha asignada → su número.
// - Si no, null (no se muestra badge).
export function courtLabel(tournament, court) {
  if (tournamentCourts(tournament) === 0) return '-';
  return court != null ? courtName(tournament, court) : null;
}

// "Cancha 2" o el nombre del club, sin repetir "Cancha".
export const canchaTexto = (t, court) => textoCancha(courtLabel(t, court));
// Para chips: "C2", o el nombre si no es un número.
export const canchaCorta = (t, court) => cortaCancha(courtLabel(t, court));
// Para un casillero chico: el número, o el nombre si es corto.
export const canchaNumero = (t, court) => numeroCancha(courtLabel(t, court), court);

/**
 * Arma el texto plano del fixture de un torneo para compartir (WhatsApp, etc.).
 *
 *   NOMBRE TORNEO - Categoría
 *   Club | 📅 26/07/2026
 *
 *   Partido #1 (12:34 min)
 *   📍 Cancha 2: Ana & Bea [6] - 4 Caro & Dani
 *
 * El marcador del ganador va entre corchetes. Los partidos se numeran del más
 * viejo al más nuevo (igual que el #N de las tarjetas).
 *
 * @param {object} tournament  torneo ya normalizado por adaptTournament
 * @param {array}  matches     partidos a incluir (por defecto, los del torneo)
 * @param {object} opts        { bold, categoryName } → bold envuelve torneo,
 *                             categoría y "Partido #N" en * (negrita de WhatsApp)
 */
export function buildFixtureText(
  tournament,
  matches = tournament?.matches ?? [],
  { bold = false, categoryName } = {},
) {
  const { players = [], pairs = [], mode } = tournament ?? {};

  const teamLabel = (team = []) => {
    if (mode === 'pairs') {
      const pair = pairs?.find(
        (p) => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0])
      );
      if (pair) return getPairLabel(pair.id, pairs, players);
    }
    return team.map((id) => players.find((p) => p.id === id)?.name ?? '?').join(' & ');
  };

  // Del más viejo al más nuevo: el #1 del fixture es el primer partido jugado.
  const playedAt = (m) => new Date(m.createdAt ?? m.created_at ?? m.date ?? 0).getTime();
  const played = matches
    .filter((m) => m.score1 !== '' && m.score1 != null && m.score2 !== '' && m.score2 != null)
    .slice()
    .sort((a, b) => playedAt(a) - playedAt(b));

  const b = (s) => (bold ? `*${s}*` : s);

  const category = categoryName ?? tournament?.group_name ?? null;
  const title = `🎾 ${[tournament?.name, category].filter(Boolean).map(b).join(' - ')}`;
  const place = tournament?.club_name ? `📍 ${tournament.club_name}` : null;
  // Por fechas, cada partido lleva su día: la fecha de creación no dice nada.
  const dia   = tournament?.event_date ?? (tournament?.fechas?.length ? null : tournament?.createdAt);
  const when  = dia ? `📅 ${fmt(dia)}` : null;
  const header = [title, [place, when].filter(Boolean).join(' | ')].filter(Boolean).join('\n');

  const proximos = proximosTexto(tournament, teamLabel, b);
  if (played.length === 0 && proximos.length === 0) return `${header}\n\nTodavía no hay partidos jugados ni programados.`;

  const blocks = played.map((m, i) => {
    // Con 1 set mostramos el score del set, no los sets ganados (que sería 1-0)
    const s1 = m.sets_format === 1 ? (m.sets?.[0]?.s1 ?? m.score1) : m.score1;
    const s2 = m.sets_format === 1 ? (m.sets?.[0]?.s2 ?? m.score2) : m.score2;
    const win1 = parseInt(s1) > parseInt(s2);

    const score = win1 ? `[${s1}] - ${s2}` : `${s1} - [${s2}]`;
    const court = canchaTexto(tournament, m.court);
    const prefix = court ? `${court}: ` : '';

    // Parciales al final, sólo en partidos al mejor de 3 sets
    const nv = m.sets_format === 3 ? visibleSetsCount(m.sets_format, m.sets) : 0;
    const partials = nv > 0
      ? ` (${(m.sets ?? []).slice(0, nv).map((s) => `${s.s1}-${s.s2}`).join(', ')})`
      : '';

    // Duración sólo si el partido se cronometró
    const secs = m.duration_seconds;
    const dur = secs != null
      ? ` (${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')} min)`
      : '';

    return `${b(`Partido #${i + 1}`)}${dur}\n${prefix}${teamLabel(m.team1)} ${score} ${teamLabel(m.team2)}${partials}`;
  });

  if (proximos.length === 0) return `${header}\n\n${blocks.join('\n\n')}`;
  const partes = [header, b('PRÓXIMOS PARTIDOS'), ...proximos];
  if (blocks.length > 0) partes.push(b('RESULTADOS'), ...blocks);
  return partes.join('\n\n');
}

const RONDA_TEXTO = { dieciseisavos: '16avos', octavos: 'Octavos', cuartos: 'Cuartos', semis: 'Semifinal', tercer: 'Tercer puesto', final: 'Final' };

/** ¿Hay algo para compartir en el calendario? */
export const hayCalendario = (t) => (t?.matches ?? []).some((m) => m.score1 !== '' && m.score1 != null) || proximosDe(t).length > 0;

// Lo que falta jugar: el fixture y los cruces del cuadro que tienen día o las dos parejas.
function proximosDe(t) {
  const fixture = porJugar(t ?? {}).map((sm) => ({
    grupo: sm.round != null ? `${t.format === 'americano' ? 'Ronda' : 'Fecha'} ${sm.round}` : null,
    team1: sm.team1, team2: sm.team2, court: sm.court, postponed: sm.postponed,
    cuando: textoCuando({ date: sm.scheduled_date, time: sm.scheduled_at }),
  }));
  const enJuego = new Set((Array.isArray(t?.live_match) ? t.live_match : []).map((e) => e?.bracketMatchId).filter(Boolean));
  const cuadro = [[t?.bracket, ''], [t?.bracket_plata, ' · Copa de plata']].flatMap(([br, copa]) => bracketNodes(br)
    .filter((m) => m.winner_id == null && !enJuego.has(m.id) && (m.programado?.date || m.programado?.time || (m.pair1_name && m.pair2_name)))
    .map((m) => ({
      grupo: `${RONDA_TEXTO[m.phase]}${copa}`, nombres: [m.pair1_name ?? 'A confirmar', m.pair2_name ?? 'A confirmar'],
      court: m.programado?.court ?? null, cuando: textoCuando(m.programado ?? {}),
    })));
  return [...fixture, ...cuadro];
}

function proximosTexto(t, teamLabel, b) {
  let ultimo = null;
  return proximosDe(t).map((p) => {
    const titulo = p.grupo !== ultimo && p.grupo ? `${b(p.grupo)}\n` : '';
    ultimo = p.grupo;
    const datos = [p.postponed && 'Postergado', p.cuando, canchaTexto(t, p.court)].filter(Boolean).join(' · ');
    const [n1, n2] = p.nombres ?? [teamLabel(p.team1), teamLabel(p.team2)];
    return `${titulo}${datos ? `${datos}\n` : ''}${n1} vs ${n2}`;
  });
}

export function adaptScheduled(m) {
  return {
    ...m,
    team1: [m.team1_p1, m.team1_p2],
    team2: [m.team2_p1, m.team2_p2],
    createdAt: m.created_at ?? m.createdAt ?? null,
    court: m.court ?? null,
    scheduled_at: m.scheduled_at ?? null,
    is_scheduled: true,
  };
}

export function winnerLabelOf(tournament) {
  if (!tournament || tournament.status !== 'finished') return null;
  if (tournament.format === 'americano' || tournament.bracket) {
    return tournament.bracket?.final?.winner_name ?? null;
  }
  const standings = calcStandings(tournament.players, tournament.matches);
  const filas = (tournament.mode === 'pairs' && tournament.pairs?.length > 0)
    ? tournament.pairs.filter((pair) => pair.status !== 'withdrawn').map((pair) => {
      const stats = conPuntos(pairRowStats(tournament, pair, standings), tournament);
      const n1 = tournament.players.find((p) => p.id === pair.p1)?.name ?? '?';
      const n2 = tournament.players.find((p) => p.id === pair.p2)?.name ?? '?';
      return { ...stats, id: pair.id, name: `${n1} & ${n2}` };
    })
    : standings.map((s) => conPuntos(s, tournament));
  // calcStandings ordena por % de victorias: el campeón sale de topStandingRows,
  // que usa el mismo orden que la tabla (antes nombraba campeón a otro jugador).
  const top = topStandingRows(filas);
  return top.length ? top.map((r) => r.name).join(' / ') : null;
}

export function countPlayed(t) {
  if (!t) return 0;
  const bracketPlayed = [...bracketNodes(t.bracket), ...bracketNodes(t.bracket_plata)]
    .filter((m) => m.winner_id != null).length;
  return playedMatches(t.matches ?? []).length + bracketPlayed;
}

export const PHASE_LABEL = {
  previa: 'FASE PREVIA', dieciseisavos: '16AVOS', octavos: 'OCTAVOS', cuartos: 'CUARTOS', semis: 'SEMIS', final: 'FINAL', tercer: 'TERCER PUESTO',
};
export const BRACKET_PHASES = new Set(['dieciseisavos', 'octavos', 'cuartos', 'semis', 'final', 'tercer']);

/** Etiqueta de la fase del cuadro, o null si el partido no es del cuadro. */
export const bracketPhaseLabel = (phase) =>
  (BRACKET_PHASES.has(phase) ? PHASE_LABEL[phase] : null);

/** Clave estable de una pareja a partir de sus dos jugadores, sin importar el orden. */
export const pairKeyOf = (players) =>
  [...(players ?? [])].filter(Boolean).map(String).sort().join('|');


export function countPairMatches(rows = []) {
  const out = new Map();
  for (const m of rows) {
    for (const equipo of [m.team1, m.team2]) {
      const k = pairKeyOf(equipo);
      if (!k) continue;
      out.set(k, (out.get(k) ?? 0) + 1);
    }
  }
  return out;
}

export function adaptTournament(t) {
  const players = (t.players ?? []).map(p => ({ ...p, name: p.linked_name ?? p.name }));
  const pairs   = (t.pairs   ?? []).map(adaptPair);
  return {
    ...t,
    createdAt: t.created_at ?? t.createdAt,
    mode: t.format === 'americano' || t.format === 'copa' ? 'pairs' : t.mode,
    players,
    pairs,
    matches: (t.matches ?? []).map(adaptMatch),
    scheduled_matches: (t.scheduled_matches ?? []).map(adaptScheduled),
    fechas: t.fechas ?? [],
    bracket: patchBracketNames(t.bracket, pairs, players),
    ...(t.bracket_plata ? { bracket_plata: patchBracketNames(t.bracket_plata, pairs, players) } : {}),
  };
}

export const localDateStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// input[type=date] acepta años de más de 4 dígitos; se acota para no guardar fechas como "52026"
export const isSaneEventDate = (v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v) && Number(v.slice(0, 4)) >= 1900 && Number(v.slice(0, 4)) <= 2100;

// Límites de parejas del formato americano. Espejo de lib/americano.js del back.
export const AMERICANO_MIN_PAIRS = 4;
export const AMERICANO_MAX_PAIRS = 32;

const RONDAS_DEL_CUADRO = { 8: ['cuartos', 'semifinales'], 16: ['octavos', 'cuartos'], 32: ['16avos', 'octavos'] };

/** Parejas del americano que pasan directo a la segunda ronda del cuadro, o null si no hay. */
export function americanoDirectas(n) {
  if (n < AMERICANO_MIN_PAIRS || n > AMERICANO_MAX_PAIRS) return null;
  let cuadro = 4;
  while (cuadro < n) cuadro *= 2;
  if (cuadro === n) return null;
  const [primera, segunda] = RONDAS_DEL_CUADRO[cuadro];
  return { directas: cuadro - n, primera, segunda };
}

// En la fase previa de un americano, cada pareja juega 2 partidos.
export const MAX_PREVIA_MATCHES = 2;

/**
 * Parejas que todavía no jugaron sus 2 partidos de la previa. Un partido es de
 * la pareja sólo si el equipo son exactamente sus dos jugadores. Espejo de
 * previaPendingPairs del back (lib/tournamentLogic.js), que es el que manda.
 */
export function previaPendingPairs(tournament) {
  const key = (ids) => ids.map(String).sort().join('|');
  const count = new Map((tournament.pairs ?? []).map((p) => [key([p.p1, p.p2]), 0]));
  for (const m of tournament.matches ?? []) {
    for (const team of [m.team1, m.team2]) {
      const k = key(team ?? []);
      if (count.has(k)) count.set(k, count.get(k) + 1);
    }
  }
  return (tournament.pairs ?? [])
    .filter((p) => p.status !== 'withdrawn')
    .filter((p) => count.get(key([p.p1, p.p2])) < MAX_PREVIA_MATCHES);
}

/** La previa terminó cuando quedan menos de 2 parejas con partidos pendientes. */
export function isPreviaComplete(tournament) {
  return (tournament.pairs ?? []).some((p) => p.status !== 'withdrawn')
    && previaPendingPairs(tournament).length < 2;
}

// Un americano debajo del mínimo de parejas es un "borrador": se puede crear y seguir
// cargando parejas, pero no se puede jugar (ni calendario, ni partidos, ni cuadro).
export function isAmericanoDraft({ format, pairCount }) {
  return format === 'americano' && (pairCount ?? 0) < AMERICANO_MIN_PAIRS;
}

// Mínimo de jugadores de una Liga (un partido usa 4). Igual que el americano,
// una Liga por debajo del mínimo es "borrador": se puede crear y seguir
// cargando jugadores, pero no se pueden cargar partidos.
export const LIGA_MIN_PLAYERS = 4;

export function isLigaDraft({ format, playerCount }) {
  return format === 'liga' && (playerCount ?? 0) < LIGA_MIN_PLAYERS;
}

// Borrador de cualquier formato. `playerCount` cuenta sólo jugadores activos
// (sin los `removed: true` que arrastra un partido ya jugado).
export function isDraftTournament({ format, pairCount, playerCount, copaConfig = null }) {
  if (format === 'copa') return (pairCount ?? 0) < copaMinPairs(copaConfig);
  return isAmericanoDraft({ format, pairCount }) || isLigaDraft({ format, playerCount });
}


export function isLive(t) {
  return t?.status !== 'finished' && Array.isArray(t?.live_match) && t.live_match.length > 0;
}


export function tournamentDisplayStatus({ status, hasLiveMatch, hasPlayed, isDraft = false }) {
  if (status === 'finished') return 'finished';
  if (isDraft) return 'draft';
  if (hasLiveMatch || hasPlayed) return 'active';
  return 'upcoming';
}

// Sin `icon` el badge dibuja un punto del color del estado; `pulse` lo hace latir.
export const TOURNAMENT_STATUS_META = {
  draft:    { label: 'BORRADOR',     color: 'brand',   icon: FileText      },
  upcoming: { label: 'PRÓXIMAMENTE', color: 'cyan',    icon: CalendarClock },
  active:   { label: 'EN CURSO',     color: 'green'    },
  live:     { label: 'EN VIVO',      color: 'danger',  pulse: true },
  finished: { label: 'FINALIZADO',   color: 'default', icon: CircleCheckBig },
};


export function managementWarnings(tournament) {
  if (!tournament) return [];
  const { players = [], pairs = [], format, mode } = tournament;
  const activePlayers = players.filter((p) => !p.removed);
  const warnings = [];

  if (format === 'americano') {
    const missing = AMERICANO_MIN_PAIRS - pairs.length;
    if (missing > 0) warnings.push({ id: 'americano-min-pairs', missing });
  }

  if (format === 'liga') {
    const missing = LIGA_MIN_PLAYERS - activePlayers.length;
    if (missing > 0) warnings.push({ id: 'liga-min-players', missing });
  }

  if (format === 'copa') {
    const missing = copaMinPairs(tournament.copa_config) - pairs.filter((p) => p.status !== 'withdrawn').length;
    if (missing > 0) warnings.push({ id: 'copa-min-pairs', missing });
  }

  if (mode === 'pairs') {
    const assigned = new Set(pairs.flatMap((p) => [p.p1, p.p2]));
    const free = activePlayers.filter((p) => !assigned.has(p.id));
    if (free.length > 0) warnings.push({ id: 'players-without-pair', players: free });
  }

  return warnings;
}

export const emptyForm = () => ({
  team1: ["", ""],
  team2: ["", ""],
  score1: 0,
  score2: 0,
  date: localDateStr(),
  duration_seconds: null,
  sets_format: null,
  sets: [],
  court: null,
});

// ── "Mis partidos" (auditoría UI, 2026-11-09) ──────────────────────────────
/** Ids de los jugadores del torneo vinculados a la cuenta `username`. */
export function myPlayerIds(tournament, username) {
  if (!username) return new Set();
  return new Set((tournament?.players ?? [])
    .filter((p) => p.linked_username === username)
    .map((p) => String(p.id)));
}

/** ¿Juega alguno de `ids` en el partido? */
export function isMyMatch(match, ids) {
  if (!ids?.size) return false;
  return [...(match.team1 ?? []), ...(match.team2 ?? [])].some((id) => ids.has(String(id)));
}

// ── Partidos agrupados por fecha (auditoría UI, 2026-11-09) ────────────────
const DIAS_LARGOS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** '2026-08-12' o ISO → 'Martes 12/8'. */
export function fechaLarga(d) {
  if (!d) return 'Sin fecha';
  const str = String(d);
  const date = new Date(str.length === 10 ? `${str}T00:00` : str);
  if (Number.isNaN(date.getTime())) return 'Sin fecha';
  return `${DIAS_LARGOS[date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}`;
}

/**
 * Agrupa partidos por día, del último al primero: el programado o, si no, el jugado.
 * @returns {{ key: string, label: string, items: object[] }[]}
 */
export function groupMatchesByDate(matches = []) {
  const groups = new Map();
  for (const m of matches) {
    const raw = m.scheduled_date || m.date || m.createdAt || m.created_at || null;
    const key = raw ? String(raw).slice(0, 10) : '';
    if (!groups.has(key)) groups.set(key, { key, label: fechaLarga(raw), items: [] });
    groups.get(key).items.push(m);
  }
  return [...groups.values()].sort((a, b) => b.key.localeCompare(a.key));
}
