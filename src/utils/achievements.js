// Textos de los logros. Las claves, las metas y las reglas viven en lib/achievements.js de la API.
export const ACHIEVEMENT_GROUPS = [
  { id: 'partidos',    label: 'Partidos',     tone: 'lima' },
  { id: 'victorias',   label: 'Victorias',    tone: 'lima' },
  { id: 'torneos',     label: 'Torneos',      tone: 'lima' },
  { id: 'titulos',     label: 'Títulos',      tone: 'oro' },
  { id: 'cancha',      label: 'En la cancha', tone: 'lima' },
  { id: 'comunidad',   label: 'Comunidad',    tone: 'lima' },
  { id: 'organizador', label: 'Organizador',  tone: 'cian' },
  { id: 'especial',    label: 'Especial',     tone: 'logo' },
];

// face: número grabado en la medalla; los demás llevan ícono.
export const ACHIEVEMENT_TEXT = {
  primer_partido:    { name: 'Primer partido',     rule: '1 partido jugado' },
  habitual:          { name: 'Habitual',           rule: '10 partidos' },
  medio_centenar:    { name: 'Medio centenar',     rule: '50 partidos', face: '50' },
  centenario:        { name: 'Centenario',         rule: '100 partidos', face: '100' },
  sin_descanso:      { name: 'Sin descanso',       rule: '2 partidos por mes, 6 meses seguidos' },
  primera_victoria:  { name: 'Primera victoria',   rule: '1 partido ganado' },
  diegui:            { name: 'Diegui',             rule: '10 victorias', face: '10' },
  la_maquina:        { name: 'La máquina',         rule: '50 victorias' },
  leyenda:           { name: 'Leyenda',            rule: '100 victorias' },
  debutante:         { name: 'Debutante',          rule: '1 torneo jugado' },
  entusiasta:        { name: 'Entusiasta',         rule: '10 torneos' },
  fanatico:          { name: 'Fanático',           rule: '25 torneos' },
  campeon_liga:      { name: 'Campeón de Liga',    rule: 'Ganar una liga' },
  campeon_americano: { name: 'Campeón Americano',  rule: 'Ganar un americano' },
  campeon_copero:    { name: 'Campeón Copero',     rule: 'Ganar una copa' },
  tricampeon:        { name: 'Tricampeón',         rule: '3 títulos de cualquier formato', face: '×3' },
  triple_corona:     { name: 'Triple corona',      rule: 'Un título en cada formato' },
  super_americano:   { name: 'Super Americano',    rule: '5 torneos americanos ganados' },
  dinastia:          { name: 'Dinastía',           rule: '10 torneos americanos ganados' },
  en_racha:          { name: 'En racha',           rule: '5 victorias seguidas' },
  imparable:         { name: 'Imparable',          rule: '10 victorias seguidas' },
  mes_sonado:        { name: 'Mes soñado',         rule: 'Un mes sin perder, con 5 partidos o más' },
  zapatero:          { name: 'Zapatero',           rule: 'Ganar sin que el rival haga un game' },
  bicicleta:         { name: 'Bicicleta',          rule: 'Ganar 6-0 6-0' },
  remontada:         { name: 'Remontada',          rule: 'Perder el primer set y ganar 7-6 en el tercero' },
  master_clutch:     { name: 'Master en Clutch',   rule: '10 partidos ganados 7-6 en el tercer set' },
  sangre_fria:       { name: 'Sangre fría',        rule: '10 partidos ganados por un game' },
  primer_amistoso:   { name: 'Primer amistoso',    rule: '1 amistoso confirmado' },
  versatil:          { name: 'Versátil',           rule: 'Un amistoso y un torneo' },
  buen_companero:    { name: 'Buen compañero',     rule: '10 compañeros distintos' },
  trotaclubes:       { name: 'Trotaclubes',        rule: '3 clubes distintos' },
  primera_en_casa:   { name: 'Primera en casa',    rule: 'Finalizar 1 torneo' },
  gran_organizador:  { name: 'Gran organizador',   rule: 'Finalizar 10 torneos' },
  todoterreno:       { name: 'Todoterreno',        rule: 'Una liga, un americano y una copa' },
  casa_llena:        { name: 'Casa llena',         rule: 'Un torneo con 32 jugadores o más' },
  anfitrion:         { name: 'Anfitrión',          rule: '100 jugadores distintos en sus torneos' },
  padelero:          { name: 'Padelero',           rule: 'Apoyar a la app convirtiéndote en usuario premium' },
};

const TONES = Object.fromEntries(ACHIEVEMENT_GROUPS.map((g) => [g.id, g.tone]));
export const achievementTone = (item) => TONES[item.group] ?? 'lima';

// Un logro que el front todavía no conoce no se muestra.
const known = (data) => (data?.items ?? []).filter((i) => ACHIEVEMENT_TEXT[i.key]);

/** Grupos con sus logros, en el orden de la página. */
export function groupAchievements(data) {
  const items = known(data);
  return ACHIEVEMENT_GROUPS
    .map((g) => ({ ...g, items: items.filter((i) => i.group === g.id) }))
    .filter((g) => g.items.length > 0)
    .map((g) => ({ ...g, earned: g.items.filter((i) => i.earned).length }));
}

/** Los últimos conseguidos; en la misma fecha gana el más difícil, que va después en el catálogo. */
export function latestAchievements(data, n = 4) {
  return known(data)
    .map((item, i) => ({ item, i }))
    .filter(({ item }) => item.earned)
    .sort((a, b) => (b.item.date ?? '').localeCompare(a.item.date ?? '') || b.i - a.i)
    .slice(0, n)
    .map(({ item }) => item);
}

/** Los pendientes más cerca de conseguirse. */
export function nextAchievements(data, n = 3) {
  const ratio = (i) => i.progress[0] / i.progress[1];
  return known(data)
    .filter((i) => !i.earned && i.progress?.[0] > 0)
    .sort((a, b) => ratio(b) - ratio(a))
    .slice(0, n);
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function achievementDate(day) {
  if (!day) return null;
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${MESES[m - 1]} ${y}`;
}
