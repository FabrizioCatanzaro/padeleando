import { useId } from 'react';

export default function Switch({ checked, onChange, disabled = false, label, labelledBy, describedBy, className = '' }) {
  return (
    <button
      type="button" role="switch" aria-checked={!!checked} aria-label={labelledBy ? undefined : label}
      aria-labelledby={labelledBy} aria-describedby={describedBy} disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`group relative inline-flex items-center w-11 h-6.5 shrink-0 rounded-full border cursor-pointer transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand/60 focus-visible:ring-offset-2 focus-visible:ring-offset-base disabled:opacity-40 disabled:cursor-not-allowed ${
        checked ? 'bg-brand border-brand' : 'bg-base border-border-strong hover:border-soft'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-[2px] w-5 h-5 rounded-full shadow-sm transition-transform duration-200 ease-out motion-reduce:transition-none ${
          checked ? 'translate-x-[18px] bg-base' : 'translate-x-0 bg-muted'
        }`}
      />
    </button>
  );
}

// Fila entera clickeable: título y ayuda que cambian con el estado, el interruptor a la derecha.
export function SwitchRow({ checked, onChange, title, hint, disabled = false, className = '' }) {
  const id = useId();
  return (
    <div
      onClick={(e) => { if (!disabled && e.target.closest('button') == null) onChange(!checked); }}
      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
      } ${checked ? 'border-brand/40 bg-brand/5' : 'border-border-mid'} ${className}`}
    >
      <span className="flex flex-col gap-0.5 min-w-0">
        <span id={`${id}-t`} className="text-[14px] font-semibold text-white">{title}</span>
        {hint && <span id={`${id}-h`} className="text-[12px] text-secondary leading-snug">{hint}</span>}
      </span>
      <Switch checked={checked} onChange={onChange} disabled={disabled} labelledBy={`${id}-t`} describedBy={hint ? `${id}-h` : undefined} />
    </div>
  );
}
