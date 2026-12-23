// Hojas del Excel de Reportes, en el formato de write-excel-file
const MONEY = '"$"#,##0'
const PCT = '0%'
const DATE = 'dd/mm/yyyy'
const H = (value) => ({ value, fontWeight: 'bold' })
const money = (v) => (v == null ? null : { value: Number(v), type: Number, format: MONEY })
const int = (v) => ({ value: Number(v ?? 0), type: Number })
const pct = (v) => (v == null ? null : { value: v / 100, type: Number, format: PCT })
const str = (v) => (v == null || v === '' ? null : { value: String(v), type: String })
const hours = (min) => ({ value: Math.round((min / 60) * 10) / 10, type: Number, format: '0.0' })

/** "2026-12-23" → número de serie de Excel con formato de fecha. */
export function excelDate(d) {
  const [y, m, day] = d.split('-').map(Number)
  return { value: Date.UTC(y, m - 1, day) / 86400000 + 25569, type: Number, format: DATE }
}
const at = (s) => (s ? str(s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) + s.slice(10)) : null)

const sheet = (name, header, rows, widths, total) => ({
  sheet: name, stickyRowsCount: 1,
  data: [header.map(H), ...rows, ...(total ? [total.map((c) => (c && typeof c === 'object' ? { ...c, fontWeight: 'bold' } : c == null ? null : H(c)))] : [])],
  columns: widths.map((width) => ({ width })),
})

export function reportSheets(report, { club, stats }) {
  const t = report.totals
  const sum = (list, k) => list.reduce((a, x) => a + Number(x[k] ?? 0), 0)
  const resumen = {
    sheet: 'Resumen',
    data: [
      [H('Club'), str(club)], [H('Desde'), excelDate(report.from)], [H('Hasta'), excelDate(report.to)], [],
      [H('Ventas'), money(t.sales)], [H('Canchas'), money(t.courts)], [H('Bar y tienda'), money(t.bar)],
      [H('Ganancia del bar y la tienda'), money(t.profit)],
      ...(t.no_cost_qty ? [[H('Unidades sin costo cargado'), int(t.no_cost_qty)]] : []),
      ...(t.prev_sales != null ? [[H(`Ventas del ${at(report.prev_from).value} al ${at(report.prev_to).value}`), money(t.prev_sales)]] : []),
      [],
      [H('Turnos'), int(report.occupancy.turns)], [H('Turnos fijos'), int(report.occupancy.fixed_turns)],
      [H('Horas de cancha ocupadas'), hours(report.occupancy.minutes)],
      ...(stats?.pct != null ? [[H('Ocupación'), pct(stats.pct)]] : []),
      [],
      [H('Cierres de caja'), int(report.cash.closed)], [H('Cierres con diferencia'), int(report.cash.with_difference)],
      [H('Diferencia total'), money(report.cash.difference)],
    ],
    columns: [{ width: 32 }, { width: 18 }],
  }
  const occByCourt = new Map((stats?.courts ?? []).map((c) => [c.id, c.pct]))
  return [
    resumen,
    sheet('Por día', ['Fecha', 'Canchas', 'Bar y tienda', 'Total'],
      report.days.map((d) => [excelDate(d.date), money(d.courts), money(d.bar), money(d.courts + d.bar)]),
      [12, 14, 14, 14], ['Total', money(t.courts), money(t.bar), money(t.sales)]),
    sheet('Medios de pago', ['Medio', 'Monto', '% de las ventas'],
      report.methods.map((m) => [str(m.name), money(m.amount), pct(t.sales ? (m.amount / t.sales) * 100 : 0)]),
      [26, 14, 16], ['Total', money(sum(report.methods, 'amount')), null]),
    sheet('Productos', ['Producto', 'Categoría', 'Unidades', 'Total', 'Ganancia', 'Sin cargar'],
      report.products.map((p) => [str(p.name), str(p.category), int(p.qty), money(p.total), money(p.profit), str(p.unlisted ? 'Sí' : 'No')]),
      [32, 18, 10, 14, 14, 11], ['Total', null, int(sum(report.products, 'qty')), money(t.bar), money(t.profit), null]),
    sheet('Categorías', ['Categoría', 'Unidades', 'Total'],
      report.categories.map((c) => [str(c.name), int(c.qty), money(c.total)]), [22, 10, 14]),
    sheet('Canchas', ['Cancha', 'Turnos', 'Horas ocupadas', 'Ocupación', 'Ingresos'],
      report.courts.map((c) => [str(c.name), int(c.turns), hours(c.minutes), pct(occByCourt.get(c.id) ?? null), money(c.revenue)]),
      [16, 10, 15, 12, 14], ['Total', int(sum(report.courts, 'turns')), hours(sum(report.courts, 'minutes')), pct(stats?.pct ?? null), money(t.courts)]),
    sheet('Ocupación por hora', ['Hora', 'Horas ocupadas', ...(stats ? ['Ocupación'] : [])],
      report.occupancy.hours.map((m, h) => [str(`${String(h).padStart(2, '0')}:00`), hours(m), ...(stats ? [pct(stats.byHour?.[h] ?? null)] : [])])
        .filter((r, h) => report.occupancy.hours[h] || stats?.open?.[h]), [10, 15, 12]),
    sheet('Cierres de caja', ['Caja', 'Abrió', 'Apertura', 'Cerró', 'Cierre', 'Fondo', 'Esperado', 'Contado', 'Diferencia', 'Nota'],
      report.closes.map((c) => [str(c.register), str(c.opened_by), at(c.opened_at), str(c.closed_by), at(c.closed_at), money(c.opening_float), money(c.expected), money(c.counted), money(c.difference), str(c.note)]),
      [14, 18, 17, 18, 17, 12, 12, 12, 12, 30]),
    sheet('Movimientos', ['Fecha', 'Hora', 'Tipo', 'Detalle', 'Consumos', 'Canchas', 'Bar y tienda', 'Total', 'Medios de pago'],
      (report.detail ?? []).map((d) => [excelDate(d.date), str(d.time), str(d.kind), str(d.label), str(d.summary), money(d.courts), money(d.bar), money(d.total), str(d.methods)]),
      [12, 7, 24, 26, 40, 12, 12, 12, 36]),
  ]
}
