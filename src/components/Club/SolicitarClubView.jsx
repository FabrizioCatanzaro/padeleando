import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, MapPin, Camera, Check, ChevronDown, Loader2 } from 'lucide-react'
import { api } from '../../utils/api'
import { useToast } from '../../context/useToast'
import { ubicacionDesdeMapa } from '../../utils/georef'
import { clubToForm, formToClub, hasPlace } from './clubForm'
import { ZonaSelects } from '../shared/ZonaFiltro'
import { SwitchRow } from '../shared/Switch'
import ClubScheduleFields from './ClubScheduleFields'

const MapPicker = lazy(() => import('../shared/MapPicker'))
const MapPreview = lazy(() => import('../shared/MapPreview'))

const CARD = 'flex flex-col gap-3.5 p-5 rounded-2xl border border-border-mid bg-surface'
const H2 = 'm-0 font-sans text-[15px] font-extrabold text-white'
const HINT = 'm-0 font-sans text-[12.5px] text-secondary leading-snug'
const INPUT = 'w-full h-11 px-3.5 rounded-lg border border-border-strong bg-surface-alt text-white font-sans text-[14px] outline-none placeholder:text-muted focus:border-brand'
const LABEL = 'block mb-1.5 font-sans text-[12px] font-bold text-secondary'

const FOTOS = [
  { key: 'photo_front', title: 'Frente del club', hint: 'Cartel o entrada, que se vea el nombre.' },
  { key: 'photo_proof', title: 'Algo que te vincule', hint: 'Factura, cartel interno u otro comprobante.' },
  { key: 'photo_social', title: 'Una red del club', hint: 'Captura de una red que administres.' },
]

const PASOS = [
  ['Revisamos los datos.', 'Chequeamos que el club no exista y que la ubicación sea correcta.'],
  ['Te avisamos.', 'Te llega una notificación y un mail cuando lo aprobemos o rechacemos.'],
  ['Queda a tu nombre.', 'Si sos el dueño, gestionás el club desde "Tus clubes".'],
]

function FotoSlot({ foto, file, onPick }) {
  return (
    <label className="flex flex-col gap-2 cursor-pointer">
      <span className={`relative flex items-center justify-center gap-2 h-28 rounded-xl border font-sans text-[12px] font-bold ${file ? 'border-border-strong bg-surface-alt text-content' : 'border-dashed border-border-strong text-secondary hover:text-white'}`}>
        {file
          ? <><span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-green text-black flex items-center justify-center"><Check size={14} strokeWidth={3} aria-hidden="true" /></span><span className="px-3 truncate">{file.name}</span></>
          : <><Camera size={18} aria-hidden="true" />Subir foto</>}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
      </span>
      <span className="font-sans text-[13px] font-bold text-white">{foto.title}</span>
      <span className="font-sans text-[11.5px] text-secondary leading-snug">{foto.hint}</span>
    </label>
  )
}

export default function SolicitarClubView() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [form, setForm] = useState(() => ({ ...clubToForm(), name: new URLSearchParams(window.location.search).get('nombre')?.slice(0, 80) ?? '' }))
  const [showMap, setShowMap] = useState(false)
  const [detecting, setDetecting] = useState(false)
  const [more, setMore] = useState(false)
  const [owner, setOwner] = useState(false)
  const [relationship, setRelationship] = useState('dueno')
  const [phone, setPhone] = useState('')
  const [fotos, setFotos] = useState({})
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const patch = (p) => setForm((f) => ({ ...f, ...p }))

  function onMapConfirm(lat, lon, displayName) {
    patch({ lat, lon, ...(displayName ? { location_name: displayName } : {}) })
    setShowMap(false)
    setDetecting(true)
    ubicacionDesdeMapa(lat, lon)
      .then((u) => { if (u?.province_id) patch({ ...u, placeFromMap: true }) })
      .catch(() => {})
      .finally(() => setDetecting(false))
  }

  function onPlace(z) {
    patch({
      province_id: z?.province_id ?? null, province: z?.province ?? null, locality: z?.locality ?? null,
      department: z?.province_id === form.province_id ? form.department : null, placeFromMap: false,
    })
  }

  const fotosFaltan = FOTOS.filter((f) => !fotos[f.key]).length
  const falta = form.name.trim().length < 2 ? 'Falta el nombre del club'
    : form.lat == null ? 'Falta marcar el club en el mapa'
      : !hasPlace(form) ? 'Falta la provincia y la localidad'
        : owner && !phone.trim() ? 'Falta tu teléfono'
          : owner && fotosFaltan ? `Faltan ${fotosFaltan} ${fotosFaltan === 1 ? 'foto' : 'fotos'} del reclamo`
            : null

  async function enviar() {
    if (falta || saving) return
    setSaving(true)
    setError(null)
    try {
      const body = formToClub(form)
      if (owner) {
        const fd = new FormData()
        fd.append('data', JSON.stringify({ ...body, owner: true, relationship, phone: phone.trim() }))
        FOTOS.forEach((f) => fd.append(f.key, fotos[f.key]))
        await api.clubs.requests.createWithClaim(fd)
      } else {
        await api.clubs.requests.create(body)
      }
      showToast('Solicitud enviada. Te avisamos cuando la revisemos.')
      navigate('/padeleros/clubes')
    } catch (e) {
      setError(e.message)
      setSaving(false)
    }
  }

  return (
    <div className="relative min-h-screen font-sans">
      <div className="max-w-5xl mx-auto px-4 sm:px-7 pt-4 sm:pt-8 pb-40">
        <Link to="/padeleros/clubes" className="inline-flex items-center gap-1.5 min-h-11 font-sans text-[13px] font-bold text-secondary no-underline hover:text-white">
          <ChevronLeft size={16} aria-hidden="true" />Clubes
        </Link>
        <h1 className="m-0 mt-1 font-condensed font-bold text-[22px] sm:text-[28px] text-white">Solicitar un club</h1>
        <p className="m-0 mt-1.5 font-sans text-[13px] sm:text-[14px] text-secondary">Completá los datos del club que no encontrás. Un administrador lo revisa antes de publicarlo.</p>

        <div className="flex flex-wrap items-start gap-6 mt-6">
          <div className="flex flex-col gap-4 flex-[999_1_520px] min-w-0">
            <section className={CARD}>
              <label htmlFor="sc-nombre" className={H2}>Nombre del club</label>
              <input id="sc-nombre" className={INPUT} value={form.name} maxLength={80} placeholder="ej: La Esquina Padel"
                onChange={(e) => patch({ name: e.target.value })} />
            </section>

            <section className={CARD}>
              <div>
                <h2 className={H2}>Ubicación</h2>
                <p className={`${HINT} mt-1`}>Marcá el club en el mapa. Completamos la provincia y la localidad.</p>
              </div>
              {form.lat != null ? (
                <div className="flex flex-col gap-2">
                  <div className="rounded-xl overflow-hidden border border-border-mid">
                    <Suspense fallback={<div className="h-48 bg-surface-alt" />}><MapPreview lat={form.lat} lon={form.lon} height={192} /></Suspense>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="m-0 flex-1 min-w-0 font-sans text-[13px] text-content truncate">{form.location_name || 'Ubicación marcada'}</p>
                    <button type="button" onClick={() => setShowMap(true)} className="min-h-11 bg-transparent border-0 font-sans text-[13px] font-bold text-brand cursor-pointer hover:underline">Cambiar</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => setShowMap(true)}
                  className="h-28 rounded-xl border border-dashed border-border-strong bg-transparent text-content font-sans text-[14px] font-bold cursor-pointer inline-flex items-center justify-center gap-2 hover:text-white hover:border-soft">
                  <MapPin size={18} className="text-brand" aria-hidden="true" />Buscar la dirección o marcar en el mapa
                </button>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <ZonaSelects labels onChange={onPlace}
                  zona={form.province_id ? { province_id: form.province_id, province: form.province, locality: form.locality } : null} />
              </div>
              <p className={`${HINT} flex flex-wrap items-center gap-2`}>
                {detecting && <><Loader2 size={13} className="animate-spin" aria-hidden="true" />Buscando la provincia y la localidad…</>}
                {!detecting && form.placeFromMap && <><span className="font-bold text-[10.5px] px-2 py-0.5 rounded-full border border-cyan/40 text-cyan">Desde el mapa</span>Si no es correcta, cambiala.</>}
              </p>
            </section>

            <section className={CARD}>
              <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)}
                className="flex items-center gap-3 w-full bg-transparent border-0 p-0 text-left cursor-pointer">
                <span className="flex-1">
                  <span className={H2}>Más datos <span className="text-[12px] font-semibold text-muted">· opcional</span></span>
                  <span className={`${HINT} block mt-1`}>Teléfono, WhatsApp, canchas y horarios.</span>
                </span>
                <ChevronDown size={18} aria-hidden="true" className={`text-secondary transition-transform ${more ? 'rotate-180' : ''}`} />
              </button>
              {more && (
                <div className="flex flex-col gap-3.5 pt-1">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div><label htmlFor="sc-tel" className={LABEL}>Teléfono</label><input id="sc-tel" className={INPUT} value={form.contact_phone} onChange={(e) => patch({ contact_phone: e.target.value })} placeholder="+54 11 ..." /></div>
                    <div><label htmlFor="sc-wa" className={LABEL}>WhatsApp</label><input id="sc-wa" className={INPUT} value={form.contact_whatsapp} onChange={(e) => patch({ contact_whatsapp: e.target.value })} placeholder="+54 9 11 ..." /></div>
                    <div><label htmlFor="sc-canchas" className={LABEL}>Canchas</label><input id="sc-canchas" className={INPUT} type="number" min="0" max="50" value={form.courts} onChange={(e) => patch({ courts: e.target.value })} placeholder="ej: 4" /></div>
                  </div>
                  <div><label htmlFor="sc-ig" className={LABEL}>Instagram</label><input id="sc-ig" className={INPUT} value={form.instagram} onChange={(e) => patch({ instagram: e.target.value })} placeholder="@club" /></div>
                  <div>
                    <span className={LABEL}>Horarios</span>
                    <ClubScheduleFields grid={form.scheduleGrid} onChange={(scheduleGrid) => patch({ scheduleGrid })} />
                  </div>
                </div>
              )}
            </section>

            <section className={`${CARD} ${owner ? 'border-brand/40' : ''}`}>
              <SwitchRow checked={owner} onChange={setOwner} title="Soy el dueño o encargado"
                hint={owner ? 'Subí 3 fotos. Cuando el admin apruebe, el club queda a tu nombre.' : 'Prendelo si el club es tuyo: alta y reclamo en un solo paso.'} />
              {owner && (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div role="radiogroup" aria-label="Tu relación con el club">
                      <span className={LABEL}>Sos</span>
                      <div className="flex gap-2">
                        {[['dueno', 'Dueño'], ['encargado', 'Encargado']].map(([v, l]) => (
                          <button key={v} type="button" role="radio" aria-checked={relationship === v} onClick={() => setRelationship(v)}
                            className={`flex-1 h-11 rounded-lg border font-sans text-[13px] font-bold cursor-pointer ${relationship === v ? 'border-brand bg-brand/10 text-brand' : 'border-border-strong bg-transparent text-content'}`}>{l}</button>
                        ))}
                      </div>
                    </div>
                    <div><label htmlFor="sc-mi-tel" className={LABEL}>Tu teléfono</label><input id="sc-mi-tel" className={INPUT} value={phone} maxLength={40} onChange={(e) => setPhone(e.target.value)} placeholder="Para que podamos contactarte" /></div>
                  </div>
                  <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
                    {FOTOS.map((f) => <FotoSlot key={f.key} foto={f} file={fotos[f.key]} onPick={(file) => setFotos((x) => ({ ...x, [f.key]: file }))} />)}
                  </div>
                </>
              )}
            </section>
          </div>

          <aside className="flex-[1_1_280px] max-w-sm flex flex-col gap-4 p-5 rounded-2xl border border-border">
            <h2 className="m-0 font-sans text-[11px] font-bold tracking-[2px] text-muted">CÓMO SIGUE</h2>
            {PASOS.map(([t, d], i) => (
              <div key={t} className="flex gap-3">
                <span className="shrink-0 w-6.5 h-6.5 rounded-full bg-surface-alt text-brand font-sans text-[12px] font-extrabold flex items-center justify-center">{i + 1}</span>
                <p className="m-0 font-sans text-[13px] text-content leading-relaxed"><b className="text-white">{t}</b> {d}</p>
              </div>
            ))}
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <div className="max-w-5xl mx-auto px-4 sm:px-7 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
          <span role={error ? 'alert' : undefined} className={`sm:mr-auto font-sans text-[12.5px] text-center sm:text-left ${error ? 'text-danger' : 'text-secondary'}`}>{error ?? falta ?? 'Todo listo para enviar.'}</span>
          <div className="flex gap-2">
            <Link to="/padeleros/clubes" className="hidden sm:inline-flex h-11 px-4 rounded-xl border border-border-strong text-content font-sans text-[14px] font-bold items-center no-underline hover:text-white">Cancelar</Link>
            <button type="button" onClick={enviar} disabled={Boolean(falta) || saving}
              className="flex-1 sm:flex-none h-12 sm:h-11 px-5 rounded-xl border-0 bg-brand text-black font-sans text-[14px] font-extrabold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2">
              {saving && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}Enviar solicitud
            </button>
          </div>
        </div>
      </div>

      {showMap && (
        <Suspense fallback={null}>
          <MapPicker initialLat={form.lat} initialLon={form.lon} onConfirm={onMapConfirm} onClose={() => setShowMap(false)} />
        </Suspense>
      )}
    </div>
  )
}
