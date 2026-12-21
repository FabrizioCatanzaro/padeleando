import { useEffect, useState } from 'react'
import { api } from '../../../utils/api'
import { formatMoney } from '../../../utils/money'
import { whenText } from '../../../utils/cash'
import Btn from '../../shared/Btn'

const ordenar = (ids, names) => {
  const pos = [...names.keys()]
  return ids.sort((a, b) => (pos.indexOf(a) + 1 || 99) - (pos.indexOf(b) + 1 || 99))
}
const diffCls = (d) => (d === 0 ? 'text-green' : d < 0 ? 'text-danger' : 'text-premium')
const diffTxt = (d) => (d === 0 ? 'Sin diferencia' : `${d < 0 ? 'Faltan' : 'Sobran'} ${formatMoney(Math.abs(d))}`)

// Cierres anteriores de una caja, de a 20
export default function Historial({ club, register, names }) {
  const [rows, setRows] = useState(null)
  const [mas, setMas] = useState(false)
  const [abierto, setAbierto] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.cash.history(club.id, { register: register.id })
      .then((r) => { if (alive) { setRows(r); setMas(r.length === 20) } })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id, register.id])

  async function cargarMas() {
    const r = await api.clubs.cash.history(club.id, { register: register.id, before: rows.at(-1).closed_at })
    setRows((x) => [...x, ...r]); setMas(r.length === 20)
  }

  if (error) return <p className="m-0 text-sm text-danger">{error}</p>
  if (!rows) return <div className="min-h-[40vh]" />
  if (!rows.length) return <p className="m-0 text-[15px] text-secondary">Todavía no hay cierres de {register.name}.</p>

  return (
    <div className="flex flex-col gap-2.5 max-w-3xl">
      {rows.map((r) => {
        const open = abierto === r.id
        return (
          <article key={r.id} className="rounded-xl border border-border-mid bg-surface">
            <button type="button" aria-expanded={open} onClick={() => setAbierto(open ? null : r.id)}
              className="w-full grid grid-cols-[minmax(0,1fr)_auto] gap-3 items-center p-4 bg-transparent border-0 text-left cursor-pointer">
              <span className="min-w-0">
                <span className="block text-[15px] font-bold text-white">Cerrada {whenText(r.closed_at)}</span>
                <span className="block text-[13px] text-secondary truncate">Por {r.closed_by_name ?? 'alguien del club'} · {r.movements} movimientos</span>
              </span>
              <span className={`text-[14px] font-bold text-right ${diffCls(r.difference)}`}>{diffTxt(r.difference)}</span>
            </button>
            {open && (
              <div className="px-4 pb-4 flex flex-col gap-3">
                <div className="rounded-lg border border-border overflow-hidden">
                  {ordenar(Object.keys(r.counted ?? {}), names).map((id) => {
                    const d = (r.counted[id] ?? 0) - (r.expected?.[id] ?? 0)
                    return (
                      <div key={id} className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 px-3 py-2.5 border-t border-border first:border-t-0 text-[14px]">
                        <span className="text-content truncate">{names.get(id) ?? 'Medio borrado'}</span>
                        <span className="text-white tabular-nums">{formatMoney(r.counted[id])}</span>
                        <span className={`tabular-nums w-20 text-right ${d === 0 ? 'text-secondary' : diffCls(d)}`}>{d === 0 ? '—' : `${d < 0 ? '−' : '+'}${formatMoney(Math.abs(d))}`}</span>
                      </div>
                    )
                  })}
                </div>
                <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[14px]">
                  <dt className="text-secondary">Abierta</dt><dd className="m-0 text-content text-right">{whenText(r.opened_at)} · {r.opened_by_name ?? '—'}</dd>
                  <dt className="text-secondary">Fondo inicial</dt><dd className="m-0 text-content text-right tabular-nums">{formatMoney(r.opening_float)}</dd>
                  <dt className="text-secondary">Retiraron</dt><dd className="m-0 text-content text-right tabular-nums">{formatMoney(r.withdrawn)}</dd>
                  <dt className="text-secondary">Quedó de fondo</dt><dd className="m-0 text-content text-right tabular-nums">{formatMoney(r.next_float)}</dd>
                </dl>
                {r.close_note && <p className="m-0 text-[14px] text-content bg-base rounded-lg px-3 py-2.5">“{r.close_note}”</p>}
              </div>
            )}
          </article>
        )
      })}
      {mas && <Btn className="self-start min-h-11" onClick={cargarMas}>Ver más</Btn>}
    </div>
  )
}
