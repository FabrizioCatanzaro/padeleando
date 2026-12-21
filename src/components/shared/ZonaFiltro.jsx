import { useEffect, useId, useState } from 'react'
import { MapPin, ChevronDown, X, UserRound } from 'lucide-react'
import DropdownSelect from './DropdownSelect'
import { fetchProvincias, fetchLocalidades } from '../../utils/georef'
import { placeLabel, sameZona } from '../../utils/ubicacion'

const FIELD = 'w-full h-11 px-3 rounded-lg border border-border-strong bg-surface-alt text-white font-sans text-[14px] outline-none focus:border-brand'
const PILL_ON = 'border-brand/50 bg-brand/10 text-brand'
const PILL_OFF = 'border-border-mid bg-surface text-content hover:text-white'

function useOpciones(provinceId) {
  const [provincias, setProvincias] = useState([])
  const [localidades, setLocalidades] = useState({ id: null, list: [] })
  useEffect(() => {
    let cancelled = false
    fetchProvincias().then((l) => { if (!cancelled) setProvincias(l) }).catch(() => {})
    return () => { cancelled = true }
  }, [])
  useEffect(() => {
    if (!provinceId) return
    let cancelled = false
    fetchLocalidades(provinceId).then((l) => { if (!cancelled) setLocalidades({ id: provinceId, list: l }) }).catch(() => {})
    return () => { cancelled = true }
  }, [provinceId])
  return {
    provincias: provincias.map((p) => ({ value: p.id, label: p.nombre })),
    localidades: [{ value: '', label: 'Todas las localidades' }, ...(localidades.id === provinceId ? localidades.list : []).map((l) => ({ value: l, label: l }))],
    nombre: (id) => provincias.find((p) => p.id === id)?.nombre ?? '',
  }
}

export function ZonaSelects({ zona, onChange, buttonClass = FIELD, labels = false }) {
  const uid = useId()
  const { provincias, localidades, nombre } = useOpciones(zona?.province_id ?? null)
  return (
    <>
      <div className="min-w-0">
        {labels && <label htmlFor={`${uid}-p`} className="block mb-1.5 font-sans text-[12px] font-bold text-secondary">Provincia</label>}
        <DropdownSelect id={`${uid}-p`} label="Provincia" value={zona?.province_id ?? ''} options={provincias} searchable
          placeholder="Provincia" buttonClass={buttonClass}
          onChange={(id) => onChange({ province_id: id, province: nombre(id), locality: null })} />
      </div>
      <div className="min-w-0">
        {labels && <label htmlFor={`${uid}-l`} className="block mb-1.5 font-sans text-[12px] font-bold text-secondary">Localidad</label>}
        <DropdownSelect id={`${uid}-l`} label="Localidad" value={zona?.locality ?? ''} options={localidades} searchable
          disabled={!zona?.province_id} placeholder="Localidad" buttonClass={buttonClass}
          onChange={(l) => onChange({ ...zona, locality: l || null })} />
      </div>
    </>
  )
}

// Filtro de provincia y localidad: chip con panel (hoja en el celular) o, con `inline`, selects a la vista desde 640 px.
export default function ZonaFiltro({ zona, onChange, perfilZona = null, off = false, inline = false, pill = 'h-10 rounded-lg' }) {
  const [open, setOpen] = useState(false)
  const activa = Boolean(zona) && !off
  const label = activa ? placeLabel(zona) : 'Ubicación'

  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const inlineBtn = `h-10 min-w-36 max-w-52 px-3 rounded-lg border font-sans text-[13px] font-bold outline-none ${activa ? PILL_ON : PILL_OFF}`

  return (
    <>
      {inline && (
        <div className="hidden sm:flex items-center gap-2">
          <ZonaSelects zona={activa ? zona : null} onChange={onChange} buttonClass={inlineBtn} />
        </div>
      )}
      <div className={`relative ${inline ? 'sm:hidden flex-1 min-w-0' : ''}`}>
        <button type="button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((v) => !v)}
          className={`${pill} w-full px-3 border font-sans text-[12.5px] font-bold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${activa ? PILL_ON : PILL_OFF}`}>
          <MapPin size={14} aria-hidden="true" className="shrink-0" />
          <span className="truncate">{label}</span>
          <ChevronDown size={13} aria-hidden="true" className="shrink-0 ml-auto" />
        </button>
        {open && (
          <>
            <div aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 z-1000 bg-black/60 sm:bg-transparent" />
            <div role="dialog" aria-label="Ubicación"
              className="fixed inset-x-0 bottom-0 z-1001 rounded-t-2xl border-t border-border-strong bg-surface pb-[calc(16px+env(safe-area-inset-bottom))] sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80 sm:rounded-xl sm:border sm:bg-surface-alt sm:pb-0 sm:shadow-2xl">
              <div className="flex items-center justify-between px-4 pt-3 sm:hidden">
                <h2 className="m-0 font-sans text-[17px] font-extrabold text-white">Ubicación</h2>
                <button type="button" aria-label="Cerrar" onClick={() => setOpen(false)} className="w-11 h-11 -mr-2 flex items-center justify-center bg-transparent border-0 text-secondary cursor-pointer"><X size={18} /></button>
              </div>
              <div className="flex flex-col gap-3 p-4">
                <ZonaSelects zona={zona} onChange={onChange} labels />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {perfilZona && !sameZona(perfilZona, zona) ? (
                    <button type="button" onClick={() => onChange(perfilZona)}
                      className="min-h-10 bg-transparent border-0 p-0 font-sans text-[13px] font-bold text-brand cursor-pointer inline-flex items-center gap-1.5 hover:underline">
                      <UserRound size={14} aria-hidden="true" />Usar la zona de mi perfil
                    </button>
                  ) : <span />}
                  <div className="flex gap-2">
                    {zona && (
                      <button type="button" onClick={() => onChange(null)}
                        className="h-10 px-3.5 rounded-lg border border-border-strong bg-transparent text-content font-sans text-[13px] font-bold cursor-pointer hover:text-white">Todo el país</button>
                    )}
                    <button type="button" onClick={() => setOpen(false)}
                      className="h-10 px-4 rounded-lg border-0 bg-brand text-black font-sans text-[13px] font-extrabold cursor-pointer">Listo</button>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
