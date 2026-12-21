import { Minus, Plus } from 'lucide-react'


// Cantidad con − y +; de 1 a 99, o 0 para quitar cuando se permite
export function Stepper({ value, onChange, min = 1, label = 'Cantidad', size = 'md' }) {
  const btn = `${size === 'sm' ? 'w-9 h-9' : 'w-11 h-11'} rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white disabled:opacity-40 disabled:cursor-not-allowed`
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <button type="button" className={btn} aria-label="Uno menos" disabled={value <= min} onClick={() => onChange(value - 1)}><Minus size={15} /></button>
      <span className={`${size === 'sm' ? 'w-7 text-[15px]' : 'w-9 text-[17px]'} text-center font-bold text-white tabular-nums`} aria-live="polite">{value}</span>
      <button type="button" className={btn} aria-label="Uno más" disabled={value >= 99} onClick={() => onChange(value + 1)}><Plus size={15} /></button>
    </div>
  )
}
