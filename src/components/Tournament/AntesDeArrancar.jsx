import { Check, ChevronRight } from 'lucide-react';

// Los pasos que faltan para que el torneo arranque. Completos, queda una línea y solo en Gestión.
export default function AntesDeArrancar({ pasos, enGestion = false }) {
  const hechos = pasos.filter((p) => p.hecho).length;
  const completo = hechos === pasos.length;

  if (completo) {
    if (!enGestion) return null;
    return (
      <p className="m-0 mb-5 flex items-center gap-2 text-[13px] text-secondary">
        <Check size={15} strokeWidth={3} className="shrink-0 text-green" aria-hidden="true" />
        <span><strong className="text-white">Todo listo para arrancar.</strong> Completaste los {pasos.length} pasos.</span>
      </p>
    );
  }

  return (
    <section aria-label="Antes de arrancar" className="bg-surface border border-border-mid rounded-xl px-3.5 py-2 mb-5 flex flex-wrap items-center gap-x-5 gap-y-0.5">
      <h2 className="m-0 py-1.5 w-full lg:w-auto font-condensed font-bold text-[14px] text-white">
        Antes de arrancar <span className="font-sans font-normal text-[12px] text-secondary">· {hechos} de {pasos.length}</span>
      </h2>
      <ol className="m-0 p-0 list-none flex flex-wrap items-center gap-x-5 gap-y-0.5">
        {pasos.map((p, i) => (
          <li key={p.id} title={p.detalle} className="flex items-center gap-1.5 min-h-9 text-[13px]">
            {p.hecho
              ? <Check size={14} strokeWidth={3} className="shrink-0 text-green" aria-label="Listo" />
              : <span className="w-[18px] h-[18px] shrink-0 rounded-full border border-border-strong inline-flex items-center justify-center text-[10px] font-bold text-secondary">{i + 1}</span>}
            <span className={p.hecho ? 'text-secondary' : 'font-semibold text-white'}>{p.titulo}</span>
            {!p.hecho && p.accion && (
              <button type="button" onClick={p.accion.fn} aria-label={`${p.accion.label}: ${p.titulo}`}
                className="inline-flex items-center gap-0.5 min-h-9 bg-transparent border-0 p-0 text-[13px] font-bold text-brand cursor-pointer hover:underline">
                {p.accion.label} <ChevronRight size={13} />
              </button>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
