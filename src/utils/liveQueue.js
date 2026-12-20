// Cola del marcador en vivo: los toques se ven al instante y se mandan juntos tras una pausa.
import { applyLiveOp } from './live.js';

export const ESPERA_MS = 1500;
export const REINTENTO_MS = 5000;
const MAX_OPS = 10;
const RELOJ = new Set(['start', 'pause', 'resume']);

// Un +1 y un −1 del mismo equipo en el mismo set se anulan.
export function sumarOp(ops, op) {
  if (op.type === 'game') {
    for (let i = ops.length - 1; i >= 0 && ops[i].type === 'game'; i -= 1) {
      if (ops[i].team === op.team && ops[i].delta === -op.delta) return ops.filter((_, j) => j !== i);
    }
  }
  return [...ops, op];
}

// Sin respuesta no se sabe si el lote entró: se reenvía el marcador absoluto, que no duplica games.
export function opsAbsolutas(entry, ops) {
  return [
    { type: 'format', setsFormat: entry.setsFormat === 3 ? 3 : 1 },
    ...entry.sets.map((s, index) => ({ type: 'set', index, s1: s.s1, s2: s.s2 })),
    ...ops.filter((op) => RELOJ.has(op.type)),
  ];
}

export const esReintentable = (err) => !err?.status || err.status === 409 || err.status >= 500;

// `enviar` responde { entry }, { reintentar } o { error }; `onCambio` recibe null cuando vale la entrada del servidor.
export function crearCola({ enviar, onCambio, espera = ESPERA_MS, reintento = REINTENTO_MS }) {
  let actual = null;
  let pendientes = [];
  let vuelo = null;
  let timer = null;
  let sinRed = false;
  let montada = true;

  const avisar = () => onCambio(actual, sinRed);
  const parar = () => { clearTimeout(timer); timer = null; };
  function programar(ms) {
    parar();
    timer = setTimeout(() => {
      timer = null;
      if (vuelo) programar(espera);
      else mandar();
    }, ms);
  }

  function limpiar() {
    parar();
    pendientes = [];
    actual = null;
    sinRed = false;
    avisar();
  }

  function mandar() {
    parar();
    if (pendientes.length === 0) return Promise.resolve(true);
    const lote = pendientes.slice(0, MAX_OPS);
    pendientes = pendientes.slice(MAX_OPS);
    vuelo = Promise.resolve(enviar(lote)).catch(() => ({ error: true })).then((r) => {
      vuelo = null;
      if (r?.reintentar && actual) {
        pendientes = opsAbsolutas(actual, [...lote, ...pendientes]);
        sinRed = true;
        avisar();
        if (montada) programar(reintento);
        return false;
      }
      if (!r?.entry) { limpiar(); return false; }
      sinRed = false;
      if (pendientes.length === 0) { limpiar(); return true; }
      actual = pendientes.reduce((e, op) => applyLiveOp(e, op) ?? e, r.entry);
      avisar();
      if (!timer) programar(0);
      return true;
    });
    return vuelo;
  }

  return {
    agregar(entry, op) {
      const siguiente = applyLiveOp(actual ?? entry, op);
      if (!siguiente) return;
      actual = siguiente;
      pendientes = sumarOp(pendientes, op);
      if (pendientes.length === 0 && !vuelo) { limpiar(); return; }
      avisar();
      programar(RELOJ.has(op.type) ? 0 : espera);
    },
    // Manda todo ya: antes de terminar, al salir de la pantalla o al ocultar la pestaña.
    async vaciar() {
      while (vuelo || pendientes.length > 0) {
        if (!(await (vuelo ?? mandar()))) return false;
      }
      return true;
    },
    // Para cancelar el partido: espera el envío en curso para no cruzarse con el borrado.
    async descartar() {
      const enCurso = vuelo;
      limpiar();
      await enCurso;
    },
    montar() { montada = true; },
    desmontar() { montada = false; return this.vaciar(); },
  };
}
