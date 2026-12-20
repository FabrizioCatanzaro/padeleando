export function textoCancha(label) {
  if (label == null) return null;
  return /^cancha\b/i.test(label) ? label : `Cancha ${label}`;
}

export function cortaCancha(label) {
  if (label == null || label === '-') return null;
  const m = label.match(/^cancha\s+(.+)$/i);
  if (m) return `C${m[1]}`;
  return label.length <= 3 ? `C${label}` : label;
}

export function numeroCancha(label, n) {
  if (label == null) return null;
  const m = label.match(/^cancha\s+(.{1,3})$/i);
  if (m) return m[1];
  return label.length <= 3 ? label : String(n);
}

/** Con una sola cancha, todo partido sin cancha va a la 1. */
export function canchaUnica(court, total) {
  if (court != null) return court;
  return total === 1 ? 1 : null;
}
