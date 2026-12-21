// Textos compartidos por las tarjetas del encabezado del torneo.
export const Lbl = ({ children, className = '' }) => (
  <span className={`font-sans font-semibold text-[11px] tracking-[0.09em] uppercase text-secondary ${className}`}>{children}</span>
);

export const Grande = ({ children }) => (
  <span className="font-condensed font-extrabold text-[30px] sm:text-[34px] leading-none text-white tracking-tight">{children}</span>
);
