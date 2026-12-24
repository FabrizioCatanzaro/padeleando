import { useMemo, useState } from 'react';
import { Gem } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { evolucionParejas } from '../../utils/evolucion';
import InfoTip from '../shared/InfoTip';
import PremiumModal from '../shared/PremiumModal';

const COLORES = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)'];
const TICK = { fill: 'var(--color-secondary)', fontSize: 11 };
const VISTAS = [['puesto', 'Puesto'], ['pts', 'Puntos']];

function Marco({ children }) {
  return (
    <section aria-label="Evolución de las parejas" className="bg-surface border border-border-mid rounded-lg p-4 mb-6">
      {children}
    </section>
  );
}

const Titulo = () => (
  <h3 className="m-0 flex items-center text-[13px] font-semibold text-white">
    Evolución de las parejas
    <InfoTip label="Evolución de las parejas">
      <span>El puesto o los puntos de cada pareja en la tabla después de cada fecha con resultados. Un partido postergado cuenta en su fecha original.</span>
    </InfoTip>
  </h3>
);

function Detalle({ active, payload, elegidas, nombre }) {
  const punto = active && payload?.[0]?.payload;
  if (!punto) return null;
  return (
    <div className="rounded-lg border border-border-strong bg-surface-alt px-3 py-2 font-sans text-[12px] flex flex-col gap-1">
      <span className="font-bold text-white">Fecha {punto.fecha}</span>
      {elegidas.map((id, i) => id && punto.filas[id] && (
        <span key={id} className="flex items-center gap-1.5 text-content">
          <span className="w-2.5 h-0.5 rounded-full" style={{ background: COLORES[i] }} />
          <strong className="text-white">{punto.filas[id].puesto}°</strong> · {punto.filas[id].pts} pts · {nombre(id)}
        </span>
      ))}
    </div>
  );
}

// Puesto o puntos de cada pareja fecha a fecha, en la liga en varios días.
export default function EvolucionParejas({ tournament, ownerIsPremium }) {
  const { puntos, parejas } = useMemo(() => evolucionParejas(tournament), [tournament]);
  const [vista, setVista] = useState('puesto');
  // Cada pareja conserva su lugar, y con él su color, mientras siga elegida.
  const [elegidas, setElegidas] = useState(() => [0, 1, 2].map((i) => parejas[i]?.id ?? null));
  const [planes, setPlanes] = useState(false);
  const nombre = (id) => parejas.find((p) => p.id === id)?.name ?? '';

  if (!ownerIsPremium) {
    return (
      <Marco>
        <Titulo />
        <p className="m-0 mt-1 text-[13px] text-secondary">Es una estadística avanzada: se activa con el plan Organizador del dueño de la categoría.</p>
        <button type="button" onClick={() => setPlanes(true)}
          className="mt-3 inline-flex items-center gap-2 min-h-10 px-3.5 rounded-lg border border-border-strong bg-transparent text-[13px] font-semibold text-white cursor-pointer">
          <Gem size={14} className="text-brand" /> Ver planes
        </button>
        {planes && <PremiumModal focus="organizador" onClose={() => setPlanes(false)} />}
      </Marco>
    );
  }
  if (puntos.length < 2) {
    return (
      <Marco>
        <Titulo />
        <p className="m-0 mt-1 text-[13px] text-secondary">El gráfico aparece cuando haya resultados en dos fechas.</p>
      </Marco>
    );
  }

  function elegir(id) {
    setElegidas((prev) => {
      if (prev.includes(id)) return prev.map((x) => (x === id ? null : x));
      const libre = prev.indexOf(null);
      return prev.map((x, i) => (i === (libre === -1 ? prev.length - 1 : libre) ? id : x));
    });
  }

  const enPuesto = vista === 'puesto';
  const resto = parejas.filter((p) => !elegidas.includes(p.id));
  const linea = { type: 'linear', isAnimationActive: false };

  return (
    <Marco>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-1">
        <Titulo />
        <div role="group" aria-label="Qué mostrar" className="flex gap-1.5">
          {VISTAS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
              className={`h-9 px-3 rounded-full text-[13px] cursor-pointer ${vista === v ? 'bg-brand text-black font-bold border-0' : 'bg-transparent text-content border border-border-strong'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="m-0 mb-3 text-[12px] text-secondary">Tocá hasta tres parejas para compararlas.</p>

      <ResponsiveContainer width="100%" height={enPuesto ? Math.min(360, Math.max(200, parejas.length * 26)) : 240}>
        <LineChart data={puntos} margin={{ top: 10, right: 14, left: -26, bottom: 0 }}>
          <CartesianGrid stroke="var(--color-border)" vertical={false} />
          <XAxis dataKey="fecha" tickFormatter={(n) => `F${n}`} tick={TICK} axisLine={false} tickLine={false} />
          <YAxis reversed={enPuesto} domain={enPuesto ? [1, parejas.length] : [0, 'auto']} allowDecimals={false}
            tickFormatter={(n) => (enPuesto ? `${n}°` : n)} tick={TICK} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ stroke: 'var(--color-border-strong)' }} content={<Detalle elegidas={elegidas} nombre={nombre} />} />
          {resto.map((p) => (
            <Line key={p.id} {...linea} dataKey={(d) => d.filas[p.id]?.[vista]} stroke="var(--color-border-strong)" strokeWidth={1.5} dot={false} activeDot={false} />
          ))}
          {elegidas.map((id, i) => id && (
            <Line key={id} {...linea} dataKey={(d) => d.filas[id]?.[vista]} name={nombre(id)} stroke={COLORES[i]} strokeWidth={2}
              dot={{ r: 4, fill: COLORES[i], stroke: 'var(--color-surface)', strokeWidth: 2 }} activeDot={{ r: 6, strokeWidth: 0, fill: COLORES[i] }} />
          ))}
        </LineChart>
      </ResponsiveContainer>

      <div role="group" aria-label="Parejas" className="mt-3 flex flex-wrap gap-1.5">
        {parejas.map((p) => {
          const i = elegidas.indexOf(p.id);
          return (
            <button key={p.id} type="button" aria-pressed={i >= 0} onClick={() => elegir(p.id)}
              className={`inline-flex items-center gap-2 min-h-9 px-3 rounded-full border bg-transparent text-[12px] text-left cursor-pointer ${i >= 0 ? 'border-border-strong text-white font-semibold' : 'border-border-mid text-secondary hover:text-white'}`}>
              <span className="w-2.5 h-2.5 shrink-0 rounded-full" style={{ background: i >= 0 ? COLORES[i] : 'var(--color-border-strong)' }} />
              {p.name}
            </button>
          );
        })}
      </div>

      <details className="mt-3 text-[12px] text-secondary">
        <summary className="cursor-pointer min-h-9 inline-flex items-center hover:text-white">Ver en tabla</summary>
        <div className="relative overflow-x-auto">
          <table className="w-full border-collapse tabular-nums">
            <thead>
              <tr><th scope="col" className="py-1.5 pr-3 text-left font-semibold">Pareja</th>
                {puntos.map((x) => <th key={x.fecha} scope="col" className="py-1.5 px-2 text-right font-semibold">F{x.fecha}</th>)}</tr>
            </thead>
            <tbody>
              {parejas.map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <th scope="row" className="py-1.5 pr-3 text-left font-normal text-content">{p.name}</th>
                  {puntos.map((x) => <td key={x.fecha} className="py-1.5 px-2 text-right text-content">{x.filas[p.id][vista]}{enPuesto ? '°' : ''}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Marco>
  );
}
