import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import SaveBar from './SaveBar'
import { usePanelGuard } from './panelGuard'
import ReservasConfig from '../Club/ReservasConfig/ReservasConfig'
import { reservasForm, reservasPayload, reservasError } from '../Club/ReservasConfig/reservasForm'
import PreciosEditor from '../Club/Precios/PreciosEditor'
import EncargadosEditor from '../Club/Encargados/EncargadosEditor'
import ClubDatosForm from '../Club/ClubEdit/ClubDatosForm'
import CajaBarConfig from './Shop/CajaBarConfig'
import CierresEditor from '../Club/Cierres/CierresEditor'

const SECS = [
  { id: 'reservas', label: 'Reservas' }, { id: 'especiales', label: 'Días especiales' }, { id: 'precios', label: 'Precios' }, { id: 'caja', label: 'Caja y bar' },
  { id: 'encargados', label: 'Encargados' }, { id: 'datos', label: 'Datos del club' },
]

function Card({ children }) {
  return <section className="rounded-xl border border-border-mid bg-surface p-5 max-w-[880px]">{children}</section>
}

// Configuración del club en el panel: reservas, precios, caja y bar, encargados y datos
export default function Configuracion({ club, me, onChange }) {
  const [params, setParams] = useSearchParams()
  const sec = SECS.some((s) => s.id === params.get('sec')) ? params.get('sec') : 'reservas'
  const courts = (club.courts_list ?? []).filter((c) => c.active)
  const guard = usePanelGuard()

  return (
    <div className="flex flex-col gap-5">
      <h1 className="m-0 font-condensed font-bold text-[24px] text-white">Configuración</h1>
      <div role="tablist" aria-label="Configuración" className="flex gap-1.5 overflow-x-auto pb-1">
        {SECS.map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={sec === s.id} onClick={() => { if (s.id !== sec) guard(() => setParams({ tab: 'config', sec: s.id }, { replace: true })) }}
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
      {sec === 'especiales' && <CierresEditor club={club} onChange={onChange} />}
      {sec === 'caja' && <CajaBarConfig club={club} />}
      {sec === 'encargados' && <Card><EncargadosEditor club={club} me={me} /></Card>}
      {sec === 'datos' && <ClubDatosForm club={club} isAdmin={me?.role === 'admin'} onChange={onChange} />}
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
      <SaveBar dirty={dirty} saving={saving} error={error} onSave={save} onDiscard={() => { setForm(JSON.parse(saved)); setError(null) }} />
    </Card>
  )
}
