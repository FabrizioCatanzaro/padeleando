import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import Btn from '../shared/Btn'
import ReservasConfig from '../Club/ReservasConfig/ReservasConfig'
import { reservasForm, reservasPayload, reservasError } from '../Club/ReservasConfig/reservasForm'
import PreciosEditor from '../Club/Precios/PreciosEditor'
import EncargadosEditor from '../Club/Encargados/EncargadosEditor'

const SECS = [
  { id: 'reservas', label: 'Reservas' }, { id: 'precios', label: 'Precios' },
  { id: 'encargados', label: 'Encargados' }, { id: 'datos', label: 'Datos del club' },
]

function Card({ children }) {
  return <section className="rounded-xl border border-border-mid bg-surface p-5 max-w-[880px]">{children}</section>
}

// Configuración del club en el panel: reservas, precios, encargados y el acceso a los datos
export default function Configuracion({ club, me, onChange }) {
  const [params, setParams] = useSearchParams()
  const sec = SECS.some((s) => s.id === params.get('sec')) ? params.get('sec') : 'reservas'
  const courts = (club.courts_list ?? []).filter((c) => c.active)

  return (
    <div className="flex flex-col gap-5">
      <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Configuración</h1>
      <div role="tablist" aria-label="Configuración" className="flex gap-1.5 overflow-x-auto pb-1">
        {SECS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={sec === s.id} onClick={() => setParams({ tab: 'config', sec: s.id }, { replace: true })}
            className={`shrink-0 min-h-10 px-3.5 rounded-full border text-[14px] font-semibold cursor-pointer ${sec === s.id ? 'bg-brand text-base border-brand' : 'bg-transparent text-content border-border-strong hover:border-soft'}`}>
            {s.label}
          </button>
        ))}
      </div>
      {sec === 'reservas' && <ReservasCard club={club} onChange={onChange} />}
      {sec === 'precios' && (
        <Card>
          {courts.length
            ? <PreciosEditor club={club} courts={courts} onSaved={onChange} />
            : <p className="m-0 text-sm text-secondary">Primero cargá las canchas en Datos del club.</p>}
        </Card>
      )}
      {sec === 'encargados' && <Card><EncargadosEditor club={club} me={me} /></Card>}
      {sec === 'datos' && (
        <Card>
          <p className="m-0 text-[14px] text-content leading-relaxed">Nombre, ubicación, horarios, canchas, servicios y fotos se editan en la página del club.</p>
          <Link to={`/club/${club.id}/editar`} className="inline-flex items-center gap-2 mt-4 min-h-10 px-4 rounded-lg bg-brand text-base text-[14px] font-bold no-underline">
            Editar datos del club <ExternalLink size={14} aria-hidden="true" />
          </Link>
        </Card>
      )}
    </div>
  )
}

function ReservasCard({ club, onChange }) {
  const { showToast } = useToast()
  const [form, setForm] = useState(() => reservasForm(club))
  const [saved, setSaved] = useState(() => JSON.stringify(reservasForm(club)))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const dirty = JSON.stringify(form) !== saved

  async function save() {
    const err = reservasError(form)
    if (err) { setError(err); return }
    setSaving(true); setError(null)
    try {
      const res = await api.clubs.bookingSettings(club.id, reservasPayload(form))
      onChange(res)
      setSaved(JSON.stringify(form))
      showToast('Configuración guardada')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }

  return (
    <Card>
      <ReservasConfig club={club} form={form} onChange={setForm} />
      <div className="flex items-center gap-3 flex-wrap border-t border-border-mid pt-4 mt-6">
        <Btn variant="primary" onClick={save} loading={saving} disabled={!dirty}>Guardar</Btn>
        {dirty && <Btn onClick={() => setForm(JSON.parse(saved))}>Descartar</Btn>}
        <span className="text-[13px] text-secondary">{dirty ? 'Cambios sin guardar' : 'Todo guardado'}</span>
        {error && <span role="alert" className="text-[13px] text-danger">{error}</span>}
      </div>
    </Card>
  )
}
