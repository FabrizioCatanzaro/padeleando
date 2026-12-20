import { pesos } from './format';

export default function PaymentOptions({ opciones, value, onChange }) {
  return (
    <fieldset className="m-0 p-0 border-0 min-w-0 flex flex-col gap-2.5">
      <legend className="p-0 mb-2.5 font-sans font-bold text-[15px] text-white">¿Cómo querés pagar?</legend>
      {opciones.map((o) => {
        const on = value === o.id;
        return (
          <label key={o.id}
            className={`flex items-start gap-3 rounded-xl p-3.5 border cursor-pointer transition-colors has-focus-visible:ring-2 has-focus-visible:ring-brand/60 ${on ? 'border-brand bg-brand/8' : 'border-border-strong bg-surface hover:border-soft'}`}>
            <input type="radio" name="reg-pago" value={o.id} checked={on} onChange={() => onChange(o.id)}
              className="w-5 h-5 mt-px shrink-0 accent-brand cursor-pointer outline-none" />
            <span className="flex-1 min-w-0 flex flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3 text-[15px] font-bold text-white">
                {o.titulo}<span className="shrink-0 tabular-nums">{pesos(o.monto)}</span>
              </span>
              <span className="text-[13px] text-soft leading-snug">{o.detalle}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
