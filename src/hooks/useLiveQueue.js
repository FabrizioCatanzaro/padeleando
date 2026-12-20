import { useEffect, useRef, useState } from 'react';
import { crearCola } from '../utils/liveQueue';

// Entrada en vivo con los toques sin mandar encima; `onOps` es el envío del torneo o de la barra.
export default function useLiveQueue(entry, onOps) {
  const enviar = useRef(onOps);
  const [estado, setEstado] = useState({ entry: null, sinRed: false });
  const cola = useRef(null);

  useEffect(() => { enviar.current = onOps; });

  useEffect(() => {
    const id = entry.id;
    const c = crearCola({
      enviar: (ops) => enviar.current?.(id, ops),
      onCambio: (e, sinRed) => setEstado({ entry: e, sinRed }),
    });
    cola.current = c;
    const alOcultar = () => { if (document.hidden) c.vaciar(); };
    document.addEventListener('visibilitychange', alOcultar);
    return () => {
      document.removeEventListener('visibilitychange', alOcultar);
      c.desmontar();
    };
  }, [entry.id]);

  return {
    vista: estado.entry ?? entry,
    sinRed: estado.sinRed,
    agregar: (op) => cola.current?.agregar(entry, op),
    vaciar: () => cola.current?.vaciar() ?? Promise.resolve(true),
    descartar: () => cola.current?.descartar() ?? Promise.resolve(),
  };
}
