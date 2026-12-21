// Día y hora de un partido, con el mismo texto en todas las tarjetas.
export const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const dos = (n) => String(n).padStart(2, '0');

// '2026-11-22' → 'dom 22/11'.
export function diaConMes(iso) {
  if (!iso) return '';
  const d = new Date(`${String(iso).slice(0, 10)}T00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return `${DIAS_CORTOS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
}

// 'dom 20/12 · 18:00 h', o null si no hay ningún dato.
export function textoCuando({ date, time } = {}) {
  return [diaConMes(date), time && `${String(time).slice(0, 5)} h`].filter(Boolean).join(' · ') || null;
}

// La hora real de inicio, en la hora local del que mira.
export function inicioReal(iso) {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return { date: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`, time: `${dos(d.getHours())}:${dos(d.getMinutes())}` };
}

// Manda lo que eligió el organizador; el inicio real solo aparece si no programó nada.
export function cuandoCruce(m) {
  const real = m?.winner_id != null ? inicioReal(m.started_at) : null;
  return textoCuando(m?.programado ?? {}) ?? textoCuando(real ?? {});
}

export function cuandoPartido(m) {
  const jugado = m.date || m.createdAt;
  if (m.scheduled_date || m.scheduled_at) return textoCuando({ date: m.scheduled_date || jugado, time: m.scheduled_at });
  return textoCuando({ date: jugado, time: inicioReal(m.started_at)?.time });
}

// Lo programado de un partido en vivo: del fixture o de su cruce del cuadro.
export function cuandoVivo(tournament, entry) {
  if (entry?.scheduledId) {
    const sm = (tournament?.scheduled_matches ?? []).find((s) => s.id === entry.scheduledId);
    return sm ? textoCuando({ date: sm.scheduled_date, time: sm.scheduled_at }) : null;
  }
  if (!entry?.bracketMatchId) return null;
  const cuadro = entry.cup === 'plata' ? tournament?.bracket_plata : tournament?.bracket;
  const cruce = Object.values(cuadro ?? {}).flat().find((m) => m?.id === entry.bracketMatchId);
  return textoCuando(cruce?.programado ?? {});
}
