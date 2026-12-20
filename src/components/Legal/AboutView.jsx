import { Link } from 'react-router-dom'
import { Building2, ClipboardList, UserRound } from 'lucide-react'
import AdRail from '../shared/AdRail'
import { LegalHeader } from './LegalParts'

const ROLES = [
  {
    icon: UserRound,
    rol: 'Jugadores',
    texto: 'Inscribite a torneos y pagá desde la app. Seguí los resultados en vivo. Jugá amistosos y sumá cada partido a tu perfil, con tus estadísticas, rachas y compañeros.',
  },
  {
    icon: ClipboardList,
    rol: 'Organizadores',
    texto: 'Armá ligas, americanos y copas. Cargá los resultados en vivo y la tabla se arma sola. Cobrá las inscripciones con Mercado Pago y compartí cada torneo con un link.',
  },
  {
    icon: Building2,
    rol: 'Clubes',
    texto: 'Mostrá tus canchas, servicios y horarios. Recibí reservas y seguí los torneos que se juegan en tu club.',
  },
]

const BTN = 'inline-flex items-center justify-center h-11 px-5 rounded-lg font-sans font-bold text-[14px] no-underline transition focus-visible:outline-2 focus-visible:outline-brand focus-visible:outline-offset-2'

export default function AboutView() {
  return (
    <div className="bg-base text-content font-sans pb-16 min-h-screen">
      <LegalHeader title="Sobre Padeleando">
        Una plataforma para jugar, organizar y seguir torneos de pádel.
      </LegalHeader>

      <AdRail className="px-6 pt-9 xl:max-w-6xl xl:mx-auto">
        <article className="max-w-[68ch]">
          <p className="m-0 font-condensed font-bold text-[22px] sm:text-[26px] text-white leading-[1.3]">
            Padeleando nació para que organizar un torneo de pádel no dependa de una planilla, un cuaderno y un
            grupo de WhatsApp.
          </p>
          <p className="m-0 mt-5 text-[16px] text-content leading-[1.7]">
            Está pensada para jugadores amateurs, organizadores y clubes que quieren llevar sus torneos de forma
            simple. Todo se hace desde el celular, en la cancha, entre partido y partido.
          </p>

          <section aria-labelledby="que-podes-hacer" className="mt-12">
            <h2 id="que-podes-hacer" className="m-0 font-condensed font-bold text-[20px] text-white">
              Qué podés hacer
            </h2>
            <dl className="m-0 mt-4 border-t border-border">
              {ROLES.map((r) => {
                const Icon = r.icon
                return (
                  <div key={r.rol} className="grid gap-2 py-5 border-b border-border sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-6">
                    <dt className="flex items-center gap-2.5 self-start font-sans font-semibold text-[15px] text-white">
                      <Icon size={18} aria-hidden="true" className="text-brand shrink-0" />
                      {r.rol}
                    </dt>
                    <dd className="m-0 text-[15px] text-content leading-relaxed">{r.texto}</dd>
                  </div>
                )
              })}
            </dl>
          </section>

          <section aria-labelledby="quien-la-hace" className="mt-12">
            <h2 id="quien-la-hace" className="m-0 font-condensed font-bold text-[20px] text-white">
              Quién la hace
            </h2>
            <p className="m-0 mt-3 text-[15px] text-content leading-[1.7]">
              Padeleando se desarrolla y se mantiene a pulmón, para devolverle algo a la comunidad del pádel, que
              tanto me dio. Si tenés una idea, encontraste un error o querés saludar, escribime.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/contacto" className={`${BTN} bg-brand text-base hover:brightness-105`}>Escribinos</Link>
              <Link to="/ayuda" className={`${BTN} border border-border-strong text-content hover:border-content hover:text-white`}>Ver la ayuda</Link>
            </div>
          </section>
        </article>
      </AdRail>
    </div>
  )
}
