import { useState } from 'react'
import { Link } from 'react-router-dom'
import { UserRoundPen, X, ChevronRight } from 'lucide-react'
import { avisoPerfil, leerAvisoOculto, ocultarAviso, OCULTAR_DIAS } from '../../../utils/perfilIncompleto'

export default function PerfilIncompleto({ profile }) {
  const [oculto, setOculto] = useState(leerAvisoOculto)
  const aviso = avisoPerfil(profile)
  if (!aviso || oculto) return null

  const { faltan, hechos, total, to } = aviso
  const cerrar = () => { ocultarAviso(); setOculto(true) }

  return (
    <section className="bg-surface border border-brand/30 rounded-xl p-4 sm:p-5 mb-7" aria-labelledby="perfil-aviso-title">
      <div className="flex items-start gap-3.5">
        <span className="w-9 h-9 shrink-0 rounded-[10px] flex items-center justify-center bg-brand/10 text-brand">
          <UserRoundPen size={18} strokeWidth={2.2} />
        </span>
        <div className="flex-1 min-w-0">
          <h2 id="perfil-aviso-title" className="m-0 font-sans font-bold text-[14px] text-white">
            {faltan.length === 1 ? 'Te falta 1 dato del perfil' : `Te faltan ${faltan.length} datos del perfil`}
          </h2>
          <p className="m-0 mt-0.5 font-sans text-[12.5px] text-secondary leading-relaxed">
            Los organizadores los usan cuando te inscribís a un torneo.
          </p>
        </div>
        <button type="button" onClick={cerrar} title={`Ocultar por ${OCULTAR_DIAS} días`} aria-label={`Ocultar el aviso por ${OCULTAR_DIAS} días`}
          className="shrink-0 bg-transparent border-0 p-1 -mr-1 -mt-1 text-dim hover:text-muted cursor-pointer transition-colors">
          <X size={16} />
        </button>
      </div>

      <div className="flex items-center gap-3 mt-4" aria-label={`${hechos} de ${total} datos completos`}>
        <div className="flex-1 h-1 rounded-full bg-base overflow-hidden">
          <div className="h-full bg-brand rounded-full" style={{ width: `${(hechos / total) * 100}%` }} />
        </div>
        <span className="font-mono text-[11px] text-muted shrink-0">{hechos}/{total}</span>
      </div>

      <ul className="flex flex-wrap gap-1.5 mt-3.5 p-0 m-0 list-none">
        {faltan.map((f) => (
          <li key={f.key}>
            <Link to={f.to}
              className="inline-flex items-center px-2.5 py-1 rounded-full border border-border-mid font-sans text-[12px] text-soft no-underline hover:border-border-strong hover:text-white transition-colors">
              {f.label}
            </Link>
          </li>
        ))}
      </ul>

      <Link to={to}
        className="inline-flex items-center gap-1 mt-4 font-sans font-bold text-[13px] text-brand no-underline hover:underline">
        Completar perfil <ChevronRight size={15} />
      </Link>
    </section>
  )
}
