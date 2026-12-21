import { Link, useSearchParams } from 'react-router-dom'
import { MailX, AlertTriangle } from 'lucide-react'

const TEXTO = {
  bookings: 'Ya no te mandamos mails de tus reservas. Los avisos dentro de la app siguen llegando.',
  reminders: 'Ya no te mandamos el recordatorio 24 h antes de cada turno.',
}

// Confirmación de la baja que viene desde el link de un mail
export default function MailBajaView() {
  const [params] = useSearchParams()
  const error = params.get('error')
  const texto = TEXTO[params.get('tipo')] ?? TEXTO.bookings
  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6 py-12">
      <div className="max-w-md text-center flex flex-col items-center gap-4">
        <span className={`w-14 h-14 rounded-full flex items-center justify-center border ${error ? 'bg-danger/10 border-danger/40 text-danger' : 'bg-brand/15 border-brand/30 text-brand'}`}>
          {error ? <AlertTriangle size={24} aria-hidden="true" /> : <MailX size={24} aria-hidden="true" />}
        </span>
        <h1 className="m-0 font-condensed font-bold text-2xl text-white">{error ? 'El link no es válido' : 'Listo, mails desactivados'}</h1>
        <p className="m-0 text-sm text-secondary leading-relaxed">
          {error ? 'Podés desactivarlos desde Editar perfil › Avisos.' : `${texto} Podés volver a activarlos en Editar perfil › Avisos.`}
        </p>
        <Link to="/perfil/editar#avisos" className="text-sm font-bold text-brand no-underline hover:underline">Ir a Avisos</Link>
      </div>
    </div>
  )
}
