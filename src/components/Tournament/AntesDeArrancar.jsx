import { Check, ChevronRight } from 'lucide-react';

// Los pasos que faltan para que el torneo arranque, con el atajo de cada uno.
export default function AntesDeArrancar({ pasos }) {
  const hechos = pasos.filter((p) => p.hecho).length;
  return (
    <section aria-label="Antes de arrancar" className="bg-surface border border-border-mid rounded-2xl p-4 sm:p-5 mb-5 flex flex-col gap-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 font-condensed font-bold text-[15px] text-white">Antes de arrancar</h2>
        <span className="text-[13px] text-secondary">{hechos} de {pasos.length} listos</span>
      </div>
      <ol className="m-0 p-0 list-none grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {pasos.map((p, i) => (
          <li key={p.id} className={`p-3 sm:p-3.5 rounded-xl border flex items-center sm:flex-col sm:items-start gap-3 sm:gap-1.5 ${p.hecho ? 'border-green/30 bg-green/5' : 'border-border-mid bg-surface-alt'}`}>
            <span className={`w-6 h-6 shrink-0 rounded-full inline-flex items-center justify-center font-condensed font-extrabold text-[11px] sm:mb-1 ${p.hecho ? 'bg-green text-(color:--color-base)' : 'border border-border-strong text-secondary'}`}>
              {p.hecho ? <Check size={12} strokeWidth={3.5} /> : i + 1}
            </span>
            <span className="flex-1 min-w-0 flex flex-col gap-0.5 sm:gap-1.5">
              <span className="text-[14px] font-bold text-white">{p.titulo}</span>
              <span className="text-[12px] text-secondary leading-snug">{p.detalle}</span>
            </span>
            {!p.hecho && p.accion && (
              <button type="button" onClick={p.accion.fn}
                className="shrink-0 sm:self-start sm:mt-1 inline-flex items-center gap-1 min-h-10 bg-transparent border-0 p-0 text-[13px] font-bold text-brand cursor-pointer hover:underline">
                {p.accion.label} <ChevronRight size={14} />
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
