import { useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { isDark } from '../../utils/bookingPrice'
import { INPUT } from '../ProfileEdit/fields'
import Btn from '../shared/Btn'
import { busyCells } from './agendaBlocks'

// Elige cancha, inicio y duración; después sigue el modal de "Marcar como reservado"
export default function NuevaReservaModal({ courts, slots, blocks, now, onClose, onPick }) {
  const [courtId, setCourtId] = useState(courts[0]?.id)
  const court = courts.find((c) => c.id === courtId)
  const busy = busyCells(blocks, courtId)
  const libre = (i) => !busy.has(i) && `${slots[i].date} ${slots[i].time}` > now && !isDark(court, slots[i].time)
  const starts = slots.map((s, i) => i).filter(libre)
  const [start, setStart] = useState(starts[0] ?? -1)
  const [n, setN] = useState(2)
  const startIdx = starts.includes(start) ? start : starts[0] ?? -1
  let max = 0
  while (startIdx >= 0 && startIdx + max < slots.length && max < 8 && libre(startIdx + max)) max++
  const count = Math.min(n, max)

  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-center justify-center bg-photo-shade/75" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="nr-title"
        className="w-full sm:max-w-sm bg-surface border border-border-mid rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 id="nr-title" className="m-0 font-condensed font-bold text-[18px] text-white">Nueva reserva</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="w-9 h-9 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center"><X size={16} /></button>
        </div>
        <label className="block">
          <span className="block text-[12px] text-soft mb-1.5">Cancha</span>
          <select className={INPUT} value={courtId} onChange={(e) => setCourtId(e.target.value)}>
            {courts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {starts.length ? (
          <>
            <label className="block">
              <span className="block text-[12px] text-soft mb-1.5">Empieza</span>
              <select className={INPUT} value={startIdx} onChange={(e) => setStart(Number(e.target.value))}>
                {starts.map((i) => <option key={i} value={i}>{slots[i].time}{slots[i].nextDay ? ' (madrugada)' : ''}</option>)}
              </select>
            </label>
            <div>
              <span className="block text-[12px] text-soft mb-1.5">Duración</span>
              <div className="flex items-center justify-between h-11 rounded-lg border border-border-mid px-1.5">
                <button type="button" aria-label="Restar media hora" disabled={count <= 1} onClick={() => setN(count - 1)}
                  className="w-8 h-8 rounded-md border-0 bg-border-mid text-white cursor-pointer flex items-center justify-center disabled:opacity-35"><Minus size={14} /></button>
                <span className="text-[14px] text-white font-semibold">{count * 30} min</span>
                <button type="button" aria-label="Sumar media hora" disabled={count >= max} onClick={() => setN(count + 1)}
                  className="w-8 h-8 rounded-md border-0 bg-border-mid text-white cursor-pointer flex items-center justify-center disabled:opacity-35"><Plus size={14} /></button>
              </div>
            </div>
          </>
        ) : <p className="m-0 text-[13px] text-secondary">No quedan horarios libres en esta cancha.</p>}
        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <Btn onClick={onClose}>Cancelar</Btn>
          <Btn variant="primary" disabled={startIdx < 0} onClick={() => onPick(court, slots.slice(startIdx, startIdx + count))}>Seguir</Btn>
        </div>
      </div>
    </div>
  )
}
