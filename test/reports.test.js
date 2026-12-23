import { test } from 'node:test'
import assert from 'node:assert/strict'
import { presetRange, rangeError, compareText, openMinutesByHour, occupancyStats, dayBars, fileName } from '../src/utils/reports.js'

test('rangos rápidos y errores', () => {
  assert.deepEqual(presetRange('mes', '2026-12-23'), { from: '2026-12-01', to: '2026-12-23' })
  assert.deepEqual(presetRange('7d', '2026-12-23'), { from: '2026-12-17', to: '2026-12-23' })
  assert.deepEqual(presetRange('pasado', '2026-03-05'), { from: '2026-02-01', to: '2026-02-28' })
  assert.match(rangeError('2026-12-10', '2026-12-24', '2026-12-23'), /hoy/)
  assert.match(rangeError('2026-08-01', '2026-12-23', '2026-12-23'), /93/)
  assert.equal(rangeError('2026-12-01', '2026-12-23', '2026-12-23'), null)
})

test('comparación con el período anterior', () => {
  assert.deepEqual(compareText({ sales: 112, prev_sales: 100 }, '2026-11-01', '2026-11-23', 'mes'), { text: '+12 % que noviembre a esta fecha', up: true })
  assert.equal(compareText({ sales: 90, prev_sales: 100 }, '2026-12-10', '2026-12-16', '7d').text, '−10 % que del 10/12 al 16/12')
  assert.equal(compareText({ sales: 10, prev_sales: 0 }, '2026-11-01', '2026-11-23', 'mes'), 'Sin ventas en el período anterior')
})

test('ocupación con el horario, la franja pico y cada cancha', () => {
  const grid = Array(7).fill({ open: true, from: '18:00', to: '00:00' })
  assert.equal(openMinutesByHour(grid, '2026-12-21', '2026-12-22')[23], 120)
  const hours = Array(24).fill(0); hours[19] = 120; hours[20] = 120
  const s = occupancyStats({ from: '2026-12-21', to: '2026-12-22', occupancy: { hours, minutes: 240 }, courts: [{ id: 'c1', minutes: 240 }, { id: 'c2', minutes: 0 }] }, grid, 2)
  assert.equal(s.pct, 17)
  assert.deepEqual(s.peak, { from: 18, to: 22, pct: 25 })
  assert.deepEqual(s.courts.map((c) => c.pct), [33, 0])
  assert.equal(occupancyStats({ from: '2026-12-21', to: '2026-12-21', occupancy: { hours, minutes: 0 }, courts: [] }, Array(7).fill({ open: false }), 2), null)
})

test('barras y nombre del archivo', () => {
  assert.deepEqual(dayBars([{ courts: 50, bar: 50 }, { courts: 0, bar: 50 }]).map((d) => [d.courtsPct, d.barPct]), [[50, 50], [0, 50]])
  assert.equal(fileName('Bela Padel Center - Canning', '2026-12-01', '2026-12-23'), 'Reporte Bela Padel Center - Canning 2026-12-01 a 2026-12-23.xlsx')
})

test('hojas del Excel', async () => {
  const { reportSheets, excelDate } = await import('../src/utils/reportExcel.js')
  assert.equal(excelDate('2026-12-23').value, 46379)
  const r = { from: '2026-12-01', to: '2026-12-02', prev_from: '2026-11-01', prev_to: '2026-11-02',
    totals: { sales: 300, courts: 200, bar: 100, profit: 40, no_cost_qty: 0, prev_sales: 100 },
    days: [{ date: '2026-12-01', courts: 200, bar: 0 }, { date: '2026-12-02', courts: 0, bar: 100 }],
    methods: [{ name: 'Efectivo', amount: 300 }], products: [{ name: 'Agua', category: 'Bebidas', qty: 2, total: 100, profit: 40 }], categories: [],
    courts: [{ id: 'c1', name: 'Cancha 1', turns: 1, minutes: 90, revenue: 200 }], occupancy: { hours: Array(24).fill(0), turns: 1, fixed_turns: 0, minutes: 90 },
    cash: { closed: 0, with_difference: 0, difference: 0 }, closes: [], detail: [] }
  const sheets = reportSheets(r, { club: 'Club', stats: null })
  assert.deepEqual(sheets.map((s) => s.sheet), ['Resumen', 'Por día', 'Medios de pago', 'Productos', 'Categorías', 'Canchas', 'Ocupación por hora', 'Cierres de caja', 'Movimientos'])
  const dia = sheets[1].data
  assert.equal(dia.length, 4)
  assert.equal(dia[3][3].value, 300)
  assert.equal(sheets[2].data[1][2].value, 1)
})
