import { useState, useEffect, useCallback, useRef } from "react";
import { GripVertical, RefreshCw, TriangleAlert } from "lucide-react";
import Btn from "../shared/Btn";
import PlataTip from "./PlataTip";
import { grupoNombre, crucesPrimeraRonda } from "../../utils/copa";

const origen = (s) => (s.zona == null ? null : s.via === 'extra' ? `Mejor ${s.pos}° · ${grupoNombre(s.zona)}` : `${s.pos}° ${grupoNombre(s.zona)}`);

const BORDE = 80;
const BORDE_ABAJO = 150;

// Lista ordenable: se arrastra desde la manija (mouse o dedo) o se mueve con las flechas del teclado.
function Siembra({ titulo, info, lista, onMover }) {
  const porSeed = (n) => lista[n - 1];
  const listRef = useRef(null);
  const dragRef = useRef(null);
  const [drag, setDrag] = useState(null);

  const largo = lista.length;
  const vivoRef = useRef({ largo, onMover });
  useEffect(() => { vivoRef.current = { largo, onMover }; });

  function recalcular(y) {
    const d = dragRef.current;
    if (!d) return;
    d.y = y;
    let dy = y - d.startY;
    let i = d.i;
    const { largo: n, onMover: mover } = vivoRef.current;
    while (dy > d.paso / 2 && i < n - 1) { mover(i, i + 1); i++; dy -= d.paso; d.startY += d.paso; }
    while (dy < -d.paso / 2 && i > 0) { mover(i, i - 1); i--; dy += d.paso; d.startY -= d.paso; }
    d.i = i;
    setDrag({ i, dy });
  }

  function tick() {
    const d = dragRef.current;
    if (!d) return;
    const v = d.y < BORDE ? -10 : d.y > window.innerHeight - BORDE_ABAJO ? 10 : 0;
    if (v !== 0) {
      const antes = window.scrollY;
      window.scrollBy(0, v);
      const movido = window.scrollY - antes;
      if (movido !== 0) { d.startY -= movido; recalcular(d.y); }
    }
    d.raf = requestAnimationFrame(tick);
  }

  function empezar(e, i) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const filas = listRef.current.children;
    const paso = filas.length > 1 ? filas[1].getBoundingClientRect().top - filas[0].getBoundingClientRect().top : filas[0].offsetHeight;
    // Escucha en window: al reordenar, la fila cambia de lugar en el DOM y perdería la captura del puntero.
    const mover = (ev) => { if (ev.pointerId === e.pointerId) recalcular(ev.clientY); };
    const soltar = (ev) => { if (ev.pointerId === e.pointerId) terminar(); };
    window.addEventListener('pointermove', mover);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
    const quitar = () => {
      window.removeEventListener('pointermove', mover);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
    };
    dragRef.current = { i, startY: e.clientY, y: e.clientY, paso, raf: requestAnimationFrame(tick), quitar };
    setDrag({ i, dy: 0 });
  }

  function terminar() {
    const d = dragRef.current;
    if (d) { cancelAnimationFrame(d.raf); d.quitar(); }
    dragRef.current = null;
    setDrag(null);
  }

  useEffect(() => () => { const d = dragRef.current; if (d) { cancelAnimationFrame(d.raf); d.quitar(); } }, []);

  function teclado(e, i) {
    const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
    if (d === 0 || i + d < 0 || i + d >= largo) return;
    e.preventDefault();
    onMover(i, i + d);
    const boton = e.currentTarget;
    requestAnimationFrame(() => listRef.current?.children[i + d]?.querySelector('button')?.focus() ?? boton.focus());
  }

  return (
    <section className="mb-6">
      <h3 className="m-0 mb-2 text-[13px] font-semibold text-white">{titulo}{info} <span className="text-secondary font-normal">· {largo} parejas</span></h3>
      <ol ref={listRef} className="m-0 p-0 list-none flex flex-col gap-1.5">
        {lista.map((s, i) => {
          const arrastrando = drag?.i === i;
          return (
            <li
              key={s.pair_id}
              style={arrastrando ? { transform: `translateY(${drag.dy}px)` } : undefined}
              className={`relative flex items-center gap-2 pr-3 min-h-11 bg-surface border rounded-md select-none ${
                arrastrando ? 'z-10 border-brand shadow-[0_8px_24px_rgba(0,0,0,0.45)]' : 'border-border-mid'
              }`}
            >
              <button
                type="button"
                aria-label={`Mover a ${s.pair_name}, puesto ${i + 1}. Arrastrá o usá las flechas.`}
                onPointerDown={(e) => empezar(e, i)}
                onKeyDown={(e) => teclado(e, i)}
                className={`self-stretch inline-flex items-center justify-center w-10 shrink-0 bg-transparent border-0 rounded-l-md touch-none outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                  arrastrando ? 'text-brand cursor-grabbing' : 'text-muted hover:text-white cursor-grab'
                }`}
              >
                <GripVertical size={17} aria-hidden="true" />
              </button>
              <span className="w-6 shrink-0 text-[12px] font-mono text-brand">{i + 1}</span>
              <span className="flex-1 min-w-0">
                <span className="block truncate text-[14px] text-white">{s.pair_name}</span>
                {origen(s) && <span className="block text-[12px] text-secondary">{origen(s)}</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <h4 className="m-0 mt-4 mb-2 text-[12px] font-semibold text-brand">Primera ronda</h4>
      <ul className="m-0 p-0 list-none grid grid-cols-1 sm:grid-cols-2 gap-1.5">
        {crucesPrimeraRonda(largo).map(([a, b]) => {
          const mismo = b != null && porSeed(a).zona != null && porSeed(a).zona === porSeed(b).zona;
          return (
            <li key={a} className="px-3 py-2 rounded-md bg-surface-alt text-[13px] text-content">
              <span className="font-mono text-dim">{a}</span> {porSeed(a).pair_name}
              {b == null
                ? <span className="block text-[12px] text-secondary">Pasa directo a la ronda siguiente</span>
                : <span className="block"><span className="text-secondary">vs </span><span className="font-mono text-dim">{b}</span> {porSeed(b).pair_name}</span>}
              {mismo && <span className="flex items-center gap-1 mt-0.5 text-[12px] text-premium"><TriangleAlert size={12} aria-hidden="true" /> Mismo grupo</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// El orden que deja el organizador se guarda en el navegador: el sorteo del servidor cambia en cada pedido.
const claveOrden = (id) => `padeleando:cuadro:${id}`;
const ids = (l) => (l ?? []).map((s) => s.pair_id);
const mismoGrupo = (a, b) => a.length === b.length && a.every((x) => b.includes(x));

function leerOrden(id) {
  try { return JSON.parse(localStorage.getItem(claveOrden(id))); } catch { return null; }
}
function guardarOrden(id, prop) {
  try { localStorage.setItem(claveOrden(id), JSON.stringify({ oro: ids(prop.oro), plata: prop.plata ? ids(prop.plata) : null })); } catch { /* sin almacenamiento */ }
}
function borrarOrden(id) {
  try { localStorage.removeItem(claveOrden(id)); } catch { /* sin almacenamiento */ }
}

function reordenar(lista, orden) {
  if (!lista || !orden || !mismoGrupo(ids(lista), orden)) return lista;
  return orden.map((pid) => lista.find((s) => s.pair_id === pid));
}

function conOrdenGuardado(id, data) {
  if (!data || data.error) return data;
  const g = leerOrden(id);
  if (!g) return data;
  return { ...data, oro: reordenar(data.oro, g.oro), plata: data.plata ? reordenar(data.plata, g.plata) : data.plata };
}

// Arma los playoffs (copa con grupos) o el cuadro (copa de cuadro): propuesta, orden y confirmación.
export default function ArmarCuadro({ tournament, isOwner, onPropuesta, onArmar }) {
  const zonas = tournament.copa_config?.mode === 'zonas';
  const activas = tournament.pairs.filter((p) => p.status !== 'withdrawn').length;
  const sinParejas = !zonas && activas < 2;
  const [prop, setProp] = useState(null);
  const [cargando, setCargando] = useState(isOwner);
  const [armando, setArmando] = useState(false);

  // Las acciones llegan nuevas en cada render: se leen de una ref para no repetir el pedido.
  const propuestaRef = useRef(onPropuesta);
  useEffect(() => { propuestaRef.current = onPropuesta; });
  const tid = tournament.id;
  const cargar = useCallback(async () => {
    setCargando(true);
    borrarOrden(tid);
    const data = await propuestaRef.current();
    setProp(data);
    setCargando(false);
  }, [tid]);

  useEffect(() => {
    if (!isOwner || sinParejas) return;
    let vivo = true;
    propuestaRef.current().then((data) => { if (vivo) { setProp(conOrdenGuardado(tid, data)); setCargando(false); } });
    return () => { vivo = false; };
  }, [isOwner, sinParejas, tid]);

  useEffect(() => { if (prop && !prop.error) guardarOrden(tid, prop); }, [prop, tid]);

  if (isOwner && sinParejas) {
    return (
      <div className="bg-surface border border-border-mid rounded-xl p-4 text-[14px] text-content">
        {activas === 0 ? 'Todavía no hay parejas confirmadas.' : 'Hay 1 pareja confirmada.'} El cuadro se arma con 2 o más.
        <span className="block text-secondary text-[13px] mt-1">Sumalas por inscripción o desde Gestión.</span>
      </div>
    );
  }
  if (!isOwner) {
    return (
      <div className="bg-surface border border-border-mid rounded-xl p-4 text-[14px] text-content">
        {zonas ? 'Los playoffs se arman cuando termine la fase de grupos.' : 'El cuadro se arma con las parejas confirmadas.'}
      </div>
    );
  }
  if (cargando) return <div className="min-h-[300px] text-[13px] text-secondary">Calculando los cruces...</div>;
  if (!prop || prop.error) {
    return (
      <div className="bg-surface border border-border-mid rounded-xl p-4 text-[14px] text-content">
        {prop?.error ?? (zonas ? 'Todavía no se pueden armar los playoffs.' : 'Todavía no se puede armar el cuadro.')}
        <Btn size="sm" icon={RefreshCw} onClick={cargar} className="ml-3">Reintentar</Btn>
      </div>
    );
  }

  const mover = (clave) => (desde, hasta) => setProp((p) => {
    const lista = [...p[clave]];
    const [s] = lista.splice(desde, 1);
    lista.splice(hasta, 0, s);
    return { ...p, [clave]: lista };
  });
  const bloqueo = prop.sin_grupo > 0
    ? `Hay ${prop.sin_grupo} ${prop.sin_grupo === 1 ? 'pareja' : 'parejas'} sin grupo. Ubicalas en la solapa Grupos.`
    : prop.pendientes > 0
      ? `Faltan ${prop.pendientes} ${prop.pendientes === 1 ? 'partido' : 'partidos'} de la fase de grupos. Los cruces todavía pueden cambiar.`
      : null;

  async function armar() {
    setArmando(true);
    const ok = await onArmar(prop.oro.map((s) => s.pair_id), prop.plata?.map((s) => s.pair_id));
    if (ok !== false) borrarOrden(tid);
    setArmando(false);
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="m-0 font-condensed font-semibold text-[15px] text-white">{zonas ? 'Armar playoffs' : 'Armar cuadro'}</h2>
          <p className="m-0 mt-1 text-[13px] text-secondary">
            {zonas ? 'Siembra por posición en el grupo. Arrastrá las parejas para cambiar el orden antes de confirmar.' : 'Orden sorteado. Arrastrá a los cabezas de serie arriba: el 1 y el 2 solo se cruzan en la final.'}
          </p>
        </div>
        <Btn size="sm" icon={RefreshCw} onClick={cargar}>{zonas ? 'Recalcular' : 'Sortear de nuevo'}</Btn>
      </div>
      {bloqueo && <p role="note" className="m-0 mb-4 px-3 py-2.5 rounded-md border border-premium/40 text-[13px] text-premium">{bloqueo}</p>}
      <Siembra titulo={zonas ? 'Copa de oro' : 'Cuadro'} lista={prop.oro} onMover={mover('oro')} />
      {prop.plata && <Siembra titulo="Copa de plata" info={<PlataTip />} lista={prop.plata} onMover={mover('plata')} />}
      <Btn variant="primary" size="lg" full onClick={armar} disabled={!!bloqueo} loading={armando}>
        {zonas ? 'ARMAR PLAYOFFS' : 'ARMAR CUADRO'}
      </Btn>
      <p className="m-0 mt-2 text-[12px] text-secondary">
        {zonas ? 'Con los playoffs armados la fase de grupos queda fija.' : 'Después del primer resultado los cruces quedan fijos.'}
      </p>
    </div>
  );
}
