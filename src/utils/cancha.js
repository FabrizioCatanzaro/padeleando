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
