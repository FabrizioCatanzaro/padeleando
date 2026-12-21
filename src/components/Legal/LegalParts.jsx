import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronLeft } from 'lucide-react'
import AdBanner from '../shared/AdBanner'

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2'

export function LegalHeader({ title, children }) {
  return (
    <header className="border-b border-border">
      <div className="px-6 pt-5 pb-6 xl:max-w-6xl xl:mx-auto">
        <Link to="/ayuda" className={`inline-flex items-center gap-1 -ml-1 text-[13px] text-muted no-underline hover:text-white transition-colors rounded-sm ${FOCUS}`}>
          <ChevronLeft size={16} aria-hidden="true" />
          Ayuda
        </Link>
        <h1 className="m-0 mt-3 font-condensed font-bold text-[28px] sm:text-[32px] text-white leading-[1.1]">{title}</h1>
        {children && <p className="m-0 mt-2 text-[15px] text-secondary leading-snug max-w-[60ch]">{children}</p>}
      </div>
    </header>
  )
}

export function Resumen({ puntos }) {
  return (
    <section aria-labelledby="resumen" className="mt-8 rounded-xl border border-border-mid bg-surface p-5 sm:p-6">
      <h2 id="resumen" className="m-0 font-condensed font-bold text-[17px] text-white">En pocas palabras</h2>
      <ul className="m-0 mt-4 p-0 list-none flex flex-col gap-3">
        {puntos.map((p) => (
          <li key={p} className="flex gap-3 text-[15px] text-content leading-relaxed">
            <span aria-hidden="true" className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-5 pt-4 border-t border-border text-[13px] text-muted leading-relaxed">
        Es un resumen. Lo que vale es el texto completo, que sigue abajo.
      </p>
    </section>
  )
}

function useSeccionActiva(ids) {
  const [activa, setActiva] = useState(ids[0])
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActiva(visible[0].target.id)
      },
      { rootMargin: '-96px 0px -65% 0px' },
    )
    ids.forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [ids])
  return activa
}

function Indice({ secciones, activa }) {
  return (
    <ol className="m-0 p-0 list-none">
      {secciones.map((s, i) => {
        const on = s.id === activa
        return (
          <li key={s.id}>
            <a
              href={`#${s.id}`}
              aria-current={on ? 'location' : undefined}
              className={`flex gap-3 py-1.5 pl-3 border-l-2 text-[13px] leading-snug no-underline transition-colors ${on ? 'border-brand text-white' : 'border-border text-muted hover:text-content'} ${FOCUS}`}
            >
              <span className="w-4 shrink-0 tabular-nums text-right">{i + 1}</span>
              <span>{s.title}</span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}

export function Documento({ title, vigencia, bajada, resumen, secciones }) {
  const ids = useMemo(() => secciones.map((s) => s.id), [secciones])
  const activa = useSeccionActiva(ids)

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [])

  return (
    <div className="bg-base text-content font-sans pb-16 min-h-screen">
      <LegalHeader title={title}>{bajada}</LegalHeader>

      <div className="px-6 xl:max-w-6xl xl:mx-auto xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-12 xl:items-start">
        <article className="max-w-[68ch]">
          <p className="m-0 mt-6 text-[13px] text-muted">Vigente desde el {vigencia}</p>

          <Resumen puntos={resumen} />

          <details className="xl:hidden mt-6 rounded-xl border border-border-mid group">
            <summary className={`flex items-center justify-between gap-3 px-5 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-condensed font-bold text-[15px] text-white rounded-xl ${FOCUS}`}>
              Índice
              <ChevronDown size={18} aria-hidden="true" className="text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <div className="px-5 pb-4">
              <Indice secciones={secciones} activa={activa} />
            </div>
          </details>

          {secciones.map((s, i) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-t`} className="mt-10 scroll-mt-24">
              <h2 id={`${s.id}-t`} className="m-0 flex gap-3 font-condensed font-bold text-[19px] text-white leading-snug">
                <span className="text-muted tabular-nums">{i + 1}.</span>
                <span>{s.title}</span>
              </h2>
              <div className="mt-3 flex flex-col gap-3 text-[15px] text-content leading-[1.7] [&_a]:text-brand [&_a:hover]:underline [&_strong]:text-white [&_strong]:font-semibold">
                {s.body}
              </div>
            </section>
          ))}
        </article>

        <aside className="hidden xl:flex xl:flex-col xl:gap-6 sticky top-24 mt-8">
          <nav aria-label="Índice">
            <p className="m-0 mb-3 font-condensed font-bold text-[15px] text-white">Índice</p>
            <Indice secciones={secciones} activa={activa} />
          </nav>
          <AdBanner />
        </aside>
      </div>
    </div>
  )
}

export function Lista({ items }) {
  return (
    <ul className="m-0 pl-5 flex flex-col gap-1.5 list-disc marker:text-muted">
      {items.map((it) => <li key={typeof it === 'string' ? it : it.key}>{it}</li>)}
    </ul>
  )
}

export function Tabla({ columnas, filas }) {
  return (
    <div className="rounded-xl border border-border-mid overflow-hidden">
      <div className="hidden sm:grid grid-cols-[1.2fr_0.8fr_1.4fr] gap-4 px-4 py-2.5 bg-surface text-[12px] font-semibold text-muted">
        {columnas.map((c) => <span key={c}>{c}</span>)}
      </div>
      <dl className="m-0 divide-y divide-border">
        {filas.map(([dato, ...resto]) => (
          <div key={dato} className="grid gap-1 px-4 py-3 sm:grid-cols-[1.2fr_0.8fr_1.4fr] sm:gap-4 text-[14px] leading-snug">
            <dt className="text-white font-medium">{dato}</dt>
            {resto.map((v, j) => (
              <dd key={j} className="m-0 text-content">
                <span className="sm:hidden text-muted">{columnas[j + 1]}: </span>
                {v}
              </dd>
            ))}
          </div>
        ))}
      </dl>
    </div>
  )
}
