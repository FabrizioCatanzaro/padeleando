// Espejo de lib/clubStaff.js de la API
export const STAFF_PERMS = [
  { key: 'reservas', label: 'Reservas', hint: 'Agenda, confirmar, turnos fijos' },
  { key: 'caja', label: 'Caja y bar', hint: 'Cobros, mesas y cierre de caja' },
  { key: 'stock', label: 'Stock y compras', hint: 'Productos, proveedores y compras' },
  { key: 'reportes', label: 'Reportes', hint: 'Ventas, ocupación y Excel' },
  { key: 'config', label: 'Configuración', hint: 'Precios, pagos y encargados' },
]

export const permsTexto = (perms = []) =>
  STAFF_PERMS.filter((p) => perms.includes(p.key)).map((p) => p.label).join(', ')

export const clubPuede = (club, perm) => !!club && (club.is_owner || (club.viewer_perms ?? []).includes(perm))
