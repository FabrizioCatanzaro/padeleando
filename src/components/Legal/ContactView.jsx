import { Link } from 'react-router-dom'
import { Bug, CircleHelp, Instagram, Mail, Megaphone, ShieldCheck } from 'lucide-react'
import AdRail from '../shared/AdRail'
import { WhatsAppIcon } from '../shared/ShareModal'
import { LegalHeader } from './LegalParts'

const SOPORTE = 'soporte@padeleando.ar'
const PUBLICIDAD = 'publicidad@padeleando.ar'
const mailto = (to, asunto) => `mailto:${to}?subject=${encodeURIComponent(asunto)}`

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2'

const CANALES = [
  { icon: Mail, nombre: 'Email', valor: SOPORTE, href: `mailto:${SOPORTE}` },
  { icon: Instagram, nombre: 'Instagram', valor: '@padeleando.ar', href: 'https://www.instagram.com/padeleando.ar/', externo: true },
]

const MOTIVOS = [
  {
    icon: Bug,
    titulo: 'Algo no funciona',
    texto: 'Contanos qué pasó, en qué página y desde qué dispositivo. Si podés, sumá una captura.',
    accion: { label: SOPORTE, href: mailto(SOPORTE, 'Algo no funciona') },
  },
  {
    icon: Megaphone,
    titulo: 'Publicitar en Padeleando',
    texto: 'Mostrá tu marca a jugadores, organizadores y clubes, en todas las páginas de la app.',
    accion: { label: PUBLICIDAD, href: mailto(PUBLICIDAD, 'Publicidad en Padeleando') },
  },
  {
    icon: ShieldCheck,
    titulo: 'Tus datos personales',
    texto: 'Pedí una copia de tus datos, que los corrijamos o que los borremos.',
    accion: { label: 'Ver cómo pedirlo', to: '/privacidad#derechos' },
  },
  {
    icon: CircleHelp,
    titulo: 'Cómo usar la app',
    texto: 'Inscripciones, formatos, cobros y planes: la respuesta puede estar en la ayuda.',
    accion: { label: 'Ver la ayuda', to: '/ayuda' },
  },
]

function Accion({ accion }) {
  const cls = `text-[14px] font-semibold text-brand no-underline hover:underline break-all rounded-sm ${FOCUS}`
  return accion.to
    ? <Link to={accion.to} className={cls}>{accion.label}</Link>
    : <a href={accion.href} className={cls}>{accion.label}</a>
}

export default function ContactView() {
  return (
    <div className="bg-base text-content font-sans pb-16 min-h-screen">
      <LegalHeader title="Contacto">
        Respondemos dentro de las 48 horas hábiles. Para algo urgente, escribinos por WhatsApp.
      </LegalHeader>

      <AdRail className="px-6 pt-8 xl:max-w-6xl xl:mx-auto">
        <div className="max-w-[68ch]">
          <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
            <a
              href="https://wa.me/5491125031107"
              target="_blank"
              rel="noopener noreferrer"
              className={`flex flex-col justify-between gap-6 rounded-xl bg-brand p-5 no-underline text-base hover:brightness-105 transition sm:row-span-2 ${FOCUS}`}
            >
              <WhatsAppIcon size={28} />
              <span>
                <span className="block font-condensed font-bold text-[20px] leading-tight">Escribinos por WhatsApp</span>
                <span className="block mt-1 text-[15px] font-semibold opacity-80">+54 9 11 2503-1107</span>
              </span>
            </a>
            {CANALES.map((c) => {
              const Icon = c.icon
              return (
                <a
                  key={c.nombre}
                  href={c.href}
                  target={c.externo ? '_blank' : undefined}
                  rel={c.externo ? 'noopener noreferrer' : undefined}
                  className={`flex items-center gap-3.5 rounded-xl border border-border-mid bg-surface p-4 no-underline hover:border-border-strong transition-colors group ${FOCUS}`}
                >
                  <Icon size={20} aria-hidden="true" className="shrink-0 text-muted group-hover:text-white transition-colors" />
                  <span className="min-w-0">
                    <span className="block text-[13px] text-muted">{c.nombre}</span>
                    <span className="block text-[15px] font-semibold text-white truncate">{c.valor}</span>
                  </span>
                </a>
              )
            })}
          </div>

          <section aria-labelledby="segun-lo-que-necesites" className="mt-12">
            <h2 id="segun-lo-que-necesites" className="m-0 font-condensed font-bold text-[20px] text-white">
              Según lo que necesites
            </h2>
            <ul className="m-0 mt-4 p-0 list-none border-t border-border">
              {MOTIVOS.map((m) => {
                const Icon = m.icon
                return (
                  <li key={m.titulo} className="flex gap-4 py-5 border-b border-border">
                    <Icon size={20} aria-hidden="true" className="shrink-0 mt-0.5 text-brand" />
                    <div className="min-w-0">
                      <h3 className="m-0 text-[15px] font-semibold text-white">{m.titulo}</h3>
                      <p className="m-0 mt-1 text-[14px] text-content leading-relaxed">{m.texto}</p>
                      <div className="mt-2"><Accion accion={m.accion} /></div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>
      </AdRail>
    </div>
  )
}
