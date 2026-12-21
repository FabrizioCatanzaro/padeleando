import { useEffect, useState } from 'react'
import { Search, Loader2 } from 'lucide-react'

export const CARD = 'bg-surface border border-border rounded-2xl'
export const H2 = 'm-0 font-condensed font-semibold text-[15px] text-white'
export const BTN = 'inline-flex items-center justify-center gap-2 min-h-10 px-3.5 rounded-[10px] border border-border-strong bg-surface-alt text-white font-sans font-bold text-[13px] no-underline cursor-pointer transition-colors hover:border-soft disabled:opacity-40 disabled:cursor-not-allowed'
export const BTN_PRIMARY = 'inline-flex items-center justify-center gap-2 min-h-10 px-4 rounded-[10px] border-0 bg-brand text-(color:--color-base) font-sans font-bold text-[13px] no-underline cursor-pointer transition hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed'
export const BTN_DANGER = `${BTN} text-danger! border-danger/40 hover:border-danger`
export const INPUT = 'w-full min-h-10 bg-surface border border-border-strong rounded-[10px] px-3 text-white font-sans text-[14px] placeholder:text-muted outline-none focus:border-brand transition-colors'

const TONES = {
  brand:  'bg-brand/10 text-brand',
  live:   'bg-danger/10 text-danger',
  danger: 'bg-danger/10 text-danger',
  warn:   'bg-premium/10 text-premium',
  signup: 'bg-cyan/10 text-cyan',
  on:     'bg-brand/10 text-brand',
  off:    'bg-surface-alt text-secondary',
  plan:   'bg-premium/10 text-premium',
}

export function Chip({ tone = 'off', dot = false, children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-[3px] font-sans text-[12px] font-bold ${TONES[tone] ?? TONES.off} ${className}`}>
      {dot && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

// Fila de filtros con su contador: uno activo a la vez.
export function FilterChips({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-2 min-h-10 px-3.5 rounded-full border font-sans text-[13px] font-semibold cursor-pointer transition-colors ${
              on ? 'bg-brand border-brand text-(color:--color-base)' : 'bg-transparent border-border-strong text-content hover:border-soft hover:text-white'}`}>
            {o.dot && <span aria-hidden="true" className="w-2 h-2 rounded-full bg-danger" />}
            {o.label}
            {o.count != null && <span className={on ? '' : 'text-muted'}>{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

// Buscador con espera: avisa el texto 300 ms después de la última tecla.
export function SearchBox({ value, onChange, placeholder, label }) {
  const [text, setText] = useState(value)
  useEffect(() => {
    if (text === value) return
    const t = setTimeout(() => onChange(text), 300)
    return () => clearTimeout(t)
  }, [text, value, onChange])
  return (
    <label className="relative flex-1 min-w-[240px]">
      <span className="sr-only">{label}</span>
      <Search size={17} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={placeholder} className={`${INPUT} pl-10`} />
    </label>
  )
}

export function SelectBox({ label, value, onChange, options }) {
  return (
    <label className="flex items-center gap-2 font-sans text-[13px] text-secondary">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="min-h-10 bg-surface border border-border-strong rounded-[10px] px-3 text-white font-sans text-[14px] outline-none focus:border-brand cursor-pointer">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  )
}

export function Pager({ page, limit, total, onPage }) {
  if (total <= limit) return (
    <div className="px-4 py-3 border-t border-border font-sans text-[13px] text-secondary">{total === 0 ? 'Sin resultados' : `${total} en total`}</div>
  )
  const from = (page - 1) * limit + 1
  const to = Math.min(total, page * limit)
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-border font-sans text-[13px] text-secondary">
      <span>{from}–{to} de {total}</span>
      <div className="flex gap-2">
        <button type="button" className={BTN} disabled={page <= 1} onClick={() => onPage(page - 1)}>Anterior</button>
        <button type="button" className={BTN} disabled={to >= total} onClick={() => onPage(page + 1)}>Siguiente</button>
      </div>
    </div>
  )
}

export function Spinner({ minHeight = 'min-h-[40vh]' }) {
  return <div className={`${minHeight} flex justify-center pt-10`}><Loader2 size={20} className="animate-spin text-muted" aria-label="Cargando" /></div>
}

export function ErrorText({ children }) {
  if (!children) return null
  return <p role="alert" className="m-0 mb-3 font-sans text-[13px] text-danger">{children}</p>
}

export const TABLE = 'w-full border-separate border-spacing-0 font-sans text-[14px] text-content [&_tbody_tr:last-child>*]:border-b-0'
export const TH = 'px-4 py-3 text-left font-sans text-[12px] font-bold text-muted border-b border-border whitespace-nowrap'
export const TD = 'px-4 py-3 border-b border-border align-middle'
