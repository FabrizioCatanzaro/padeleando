import { useEffect, useState } from 'react'
import { PADELEANDO_WHATSAPP } from '../../utils/contacto'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight, FileText, Info, Mail, ShieldCheck, UserPlus } from 'lucide-react'
import AdBanner from '../shared/AdBanner'
import AdInline from '../shared/AdInline'
import ShareAppModal from '../shared/ShareAppModal'
import { WhatsAppIcon } from '../shared/ShareModal'
import { GRUPOS } from './ayudaFaq'

const MAIL = 'soporte@padeleando.ar'
const WHATSAPP = PADELEANDO_WHATSAPP

const ENLACES = [
  { to: '/sobre-nosotros', label: 'Sobre nosotros', icon: Info },
  { to: '/contacto', label: 'Contacto', icon: Mail },
  { to: '/terminos', label: 'Términos y condiciones', icon: FileText },
  { to: '/privacidad', label: 'Política de privacidad', icon: ShieldCheck },
]

const ROW = 'w-full flex items-center gap-3 px-4 py-3 text-[14px] text-content font-sans no-underline bg-transparent border-0 cursor-pointer text-left hover:bg-surface-alt hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2'

const preguntaDelHash = () => decodeURIComponent(window.location.hash.slice(1))

function Pregunta({ item, abierta, onToggle }) {
  const panelId = `${item.id}-respuesta`
  return (
    <div id={item.id} className="border-b border-border last:border-0 scroll-mt-24">
      <h3 className="m-0">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={abierta}
          aria-controls={panelId}
          className="w-full flex justify-between items-start gap-4 py-4 bg-transparent border-0 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-4 rounded-sm"
        >
          <span className={`text-[15px] font-sans font-semibold leading-snug transition-colors ${abierta ? 'text-brand' : 'text-white'}`}>
            {item.q}
          </span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`shrink-0 mt-0.5 text-muted transition-transform motion-reduce:transition-none ${abierta ? 'rotate-180 text-brand' : ''}`}
          />
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-label={item.q}
        inert={!abierta}
        className={`grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none ${abierta ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <p className="m-0 pb-5 pr-8 text-[14px] text-content font-sans leading-relaxed max-w-[62ch]">{item.a}</p>
        </div>
      </div>
    </div>
  )
}

function Contacto() {
  return (
    <section aria-labelledby="ayuda-contacto" className="bg-surface border border-border-mid rounded-xl p-5">
      <h2 id="ayuda-contacto" className="m-0 font-condensed font-bold text-[17px] text-white leading-tight">
        ¿No encontraste tu respuesta?
      </h2>
      <p className="m-0 mt-2 text-[13px] text-secondary font-sans leading-relaxed">
        Escribinos. Respondemos dentro de las 48 horas hábiles.
      </p>
      <div className="mt-4 flex flex-col gap-2">
        <a
          href={WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 h-11 rounded-lg bg-brand text-base font-sans font-bold text-[14px] no-underline hover:brightness-105 transition focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
        >
          <WhatsAppIcon size={16} />
          Escribir por WhatsApp
        </a>
        <a
          href={`mailto:${MAIL}`}
          className="flex items-center justify-center gap-2 h-11 rounded-lg border border-border-strong text-content font-sans font-semibold text-[14px] no-underline hover:border-content hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2"
        >
          <Mail size={16} aria-hidden="true" />
          {MAIL}
        </a>
      </div>
    </section>
  )
}

function SobrePadeleando({ onInvitar }) {
  return (
    <nav aria-labelledby="ayuda-padeleando">
      <h2 id="ayuda-padeleando" className="m-0 mb-2 px-1 font-condensed font-bold text-[15px] text-white">
        Padeleando
      </h2>
      <ul className="m-0 p-0 list-none bg-surface border border-border-mid rounded-xl overflow-hidden divide-y divide-border">
        {ENLACES.map((e) => {
          const Icon = e.icon
          return (
            <li key={e.to}>
              <Link to={e.to} className={ROW}>
                <Icon size={16} aria-hidden="true" className="shrink-0 text-muted" />
                <span className="flex-1">{e.label}</span>
                <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
              </Link>
            </li>
          )
        })}
        <li>
          <button type="button" onClick={onInvitar} className={ROW}>
            <UserPlus size={16} aria-hidden="true" className="shrink-0 text-brand" />
            <span className="flex-1">Invitar amigos</span>
            <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted" />
          </button>
        </li>
      </ul>
    </nav>
  )
}

export default function AyudaView() {
  const [abiertas, setAbiertas] = useState(() => new Set([preguntaDelHash()].filter(Boolean)))
  const [invitar, setInvitar] = useState(false)

  useEffect(() => {
    const id = preguntaDelHash()
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }, [])

  function toggle(id) {
    setAbiertas((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="bg-base text-content font-sans pb-16 min-h-screen">
      <header className="border-b border-border">
        <div className="px-6 pt-6 pb-5 xl:max-w-6xl xl:mx-auto">
          <h1 className="m-0 font-condensed font-bold text-[30px] text-white leading-tight">Ayuda</h1>
          <p className="m-0 mt-1.5 text-[14px] text-secondary">
            Respuestas sobre cómo jugar, organizar y usar Padeleando.
          </p>
        </div>
      </header>

      <div className="px-6 xl:max-w-6xl xl:mx-auto xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-10 xl:items-start">
        <div className="max-w-2xl">
          {GRUPOS.map((g) => (
            <section key={g.id} aria-labelledby={`grupo-${g.id}`} className="mt-9">
              <h2 id={`grupo-${g.id}`} className="m-0 font-condensed font-bold text-[20px] text-white leading-tight">
                {g.titulo}
              </h2>
              <p className="m-0 mt-1 mb-2 text-[13px] text-muted">{g.bajada}</p>
              <div className="border-t border-border">
                {g.preguntas.map((item) => (
                  <Pregunta key={item.id} item={item} abierta={abiertas.has(item.id)} onToggle={() => toggle(item.id)} />
                ))}
              </div>
            </section>
          ))}
        </div>

        <aside className="mt-10 max-w-2xl flex flex-col gap-6 xl:mt-9 xl:max-w-none xl:sticky xl:top-24">
          <Contacto />
          <SobrePadeleando onInvitar={() => setInvitar(true)} />
          <div className="hidden xl:block"><AdBanner /></div>
        </aside>
      </div>

      <AdInline className="mt-10 px-6" />

      {invitar && <ShareAppModal onClose={() => setInvitar(false)} />}
    </div>
  )
}
