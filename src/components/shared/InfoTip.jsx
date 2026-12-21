import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp } from 'lucide-react'

const MARGEN = 12

// Ayuda junto a un dato: se abre al pasar el mouse, y con un toque o Enter queda fija.
export default function InfoTip({ label, children, width = 300 }) {
  const btn = useRef(null)
  const pop = useRef(null)
  const cierre = useRef(null)
  const [pos, setPos] = useState(null)
  const [fija, setFija] = useState(false)
  const abierta = !!pos

  function abrir() {
    clearTimeout(cierre.current)
    const r = btn.current.getBoundingClientRect()
    const w = Math.min(width, window.innerWidth - MARGEN * 2)
    const left = Math.min(Math.max(r.left + r.width / 2 - w / 2, MARGEN), window.innerWidth - w - MARGEN)
    const arriba = r.top > window.innerHeight / 2
    setPos(arriba
      ? { left, width: w, bottom: window.innerHeight - r.top + 6, maxHeight: r.top - 18 }
      : { left, width: w, top: r.bottom + 6, maxHeight: window.innerHeight - r.bottom - 18 })
  }
  function cerrar() { clearTimeout(cierre.current); setPos(null); setFija(false) }
  // El margen deja llegar con el mouse hasta el enlace de adentro.
  function salir(e) {
    if (e.pointerType !== 'mouse' || fija) return
    cierre.current = setTimeout(cerrar, 200)
  }

  useEffect(() => {
    if (!abierta) return undefined
    const fuera = (e) => !btn.current?.contains(e.target) && !pop.current?.contains(e.target)
    const cerrarTodo = () => { setPos(null); setFija(false) }
    const onDown = (e) => { if (fuera(e)) cerrarTodo() }
    const onScroll = (e) => { if (!pop.current?.contains(e.target)) cerrarTodo() }
    const onKey = (e) => { if (e.key === 'Escape') { cerrarTodo(); btn.current?.focus() } }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', cerrarTodo)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', cerrarTodo)
    }
  }, [abierta])

  useEffect(() => () => clearTimeout(cierre.current), [])

  return (
    <>
      <button ref={btn} type="button" aria-label={`Más información: ${label}`} aria-expanded={abierta} aria-haspopup="dialog"
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') abrir() }} onPointerLeave={salir}
        onClick={() => { if (fija) { cerrar(); return } abrir(); setFija(true) }}
        className={`shrink-0 inline-flex items-center justify-center w-8 h-8 -my-2 bg-transparent border-0 rounded-full cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-brand ${abierta ? 'text-brand' : 'text-muted hover:text-white'}`}>
        <CircleHelp size={15} aria-hidden="true" />
      </button>
      {pos && createPortal(
        <div ref={pop} role="dialog" aria-label={label} style={pos}
          onPointerEnter={() => clearTimeout(cierre.current)} onPointerLeave={salir}
          className="fixed z-[1100] overflow-y-auto rounded-xl border border-border-strong bg-surface-alt px-3.5 py-3 shadow-2xl font-sans text-[13px] leading-relaxed text-content flex flex-col gap-2">
          <span className="font-bold text-[13.5px] text-white">{label}</span>
          {children}
        </div>, document.body)}
    </>
  )
}
