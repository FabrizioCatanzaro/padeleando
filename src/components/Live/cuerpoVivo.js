import { getPairLabel, courtIdDe } from '../../utils/helpers';

// Etiqueta de un equipo (dos ids): la pareja si existe, si no los dos nombres.
export function etiquetaEquipo(t, team) {
  const pair = t.pairs?.find((p) => (p.p1 === team[0] && p.p2 === team[1]) || (p.p1 === team[1] && p.p2 === team[0]));
  if (pair) return getPairLabel(pair.id, t.pairs, t.players);
  return team.map((id) => t.players.find((p) => p.id === id)?.name ?? '?').join(' & ');
}

export const apellidos = (label) => String(label ?? '').split(' & ').map((n) => n.trim().split(' ').slice(-1)[0]).join(' / ');

// Cuerpo de POST /live para un partido del fixture; `court` pisa la cancha programada.
export function cuerpoDesdeProgramado(t, sm, court = sm.court ?? null) {
  return {
    team1Ids: sm.team1, team2Ids: sm.team2,
    team1Label: etiquetaEquipo(t, sm.team1), team2Label: etiquetaEquipo(t, sm.team2),
    court, courtId: courtIdDe(t, court) ?? null, scheduledId: sm.id, setsFormat: 1,
  };
}

// Fixture sin jugar y sin estar en juego, en el orden en que se va a jugar.
export function porJugar(t) {
  const enJuego = new Set((Array.isArray(t.live_match) ? t.live_match : []).map((e) => e?.scheduledId).filter(Boolean));
  const orden = (x) => `${x.scheduled_date ?? '9999'} ${x.scheduled_at ?? '99'} ${String(x.position ?? 0).padStart(4, '0')}`;
  return (t.scheduled_matches ?? []).filter((sm) => !enJuego.has(sm.id)).sort((a, b) => orden(a).localeCompare(orden(b)));
}
