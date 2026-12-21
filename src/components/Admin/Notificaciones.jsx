import { useCallback, useEffect, useRef, useState } from 'react'
import { Bell, Mail, Bold, Italic, Link2, User, X, Check } from 'lucide-react'
import { api } from '../../utils/api'
import { renderRichText } from '../../utils/richText'
import { SEGMENT_PLANS, SEGMENT_ROLES, segmentBody, segmentReady, broadcastAudience, plural } from '../../utils/admin'
import Switch from '../shared/Switch'
import { CARD, H2, BTN, BTN_PRIMARY, INPUT, TABLE, TH, TD, Spinner, ErrorText } from './parts/ui'

const TARGETS = [
  { value: 'all', label: 'Todos' },
  { value: 'plan', label: 'Por plan' },
  { value: 'role', label: 'Por rol' },
  { value: 'user', label: 'Personas puntuales' },
]
const EMPTY = { title: '', body: '', target: 'all', plans: [], roles: [], users: [], email: false }
const LABEL = 'font-sans text-[14px] font-semibold text-white'
const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
const fmt = (d) => new Date(d).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

function Toggle({ on, onClick, children }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`inline-flex items-center gap-1.5 min-h-10 px-3.5 rounded-full border font-sans text-[13px] font-semibold cursor-pointer transition-colors ${
        on ? 'bg-brand/10 border-brand/50 text-brand' : 'bg-transparent border-border-strong text-content hover:border-soft'}`}>
      {on && <Check size={13} strokeWidth={3} aria-hidden="true" />}{children}
    </button>
  )
}

export default function Notificaciones() {
  const [f, setF] = useState(EMPTY)
  const [reach, setReach] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [historyKey, setHistoryKey] = useState(0)
  const bodyRef = useRef(null)
  const patch = (p) => { setF((x) => ({ ...x, ...p })); setConfirming(false); setNotice(null) }

  const segment = segmentBody(f.target, f)
  const ready = segmentReady(segment)
  const segKey = JSON.stringify(segment)
  useEffect(() => {
    if (!ready) { setReach(null); return }
    let alive = true
    const t = setTimeout(() => api.admin.estimate(JSON.parse(segKey)).then((r) => { if (alive) setReach(r.recipients) }).catch(() => { if (alive) setReach(null) }), 250)
    return () => { alive = false; clearTimeout(t) }
  }, [segKey, ready])

  function edit(transform) {
    const ta = bodyRef.current
    if (!ta) return
    const { selectionStart: s, selectionEnd: e } = ta
    const { text, from, to } = transform(f.body.slice(s, e))
    patch({ body: f.body.slice(0, s) + text + f.body.slice(e) })
    requestAnimationFrame(() => { ta.focus(); ta.setSelectionRange(s + from, s + to) })
  }
  const wrap = (mark) => edit((sel) => { const t = sel || 'texto'; return { text: `${mark}${t}${mark}`, from: mark.length, to: mark.length + t.length } })
  const link = () => edit((sel) => { const t = sel || 'texto'; return { text: `[${t}](url)`, from: t.length + 3, to: t.length + 6 } })
  const nombre = () => edit(() => ({ text: '{nombre}', from: 8, to: 8 }))

  const message = { title: f.title.trim(), body: f.body.trim(), channel: f.email ? 'app_email' : 'app' }
  const complete = message.title && message.body && ready && reach > 0

  async function test() {
    setBusy('test'); setError(null)
    try { await api.admin.testBroadcast(message); setNotice(f.email ? 'Te llegó la prueba a la campana y al email.' : 'Te llegó la prueba a la campana.') }
    catch (e) { setError(e.message) }
    finally { setBusy(null) }
  }
  async function send() {
    setBusy('send'); setError(null)
    try {
      const r = await api.admin.broadcast({ ...message, ...segment })
      setF(EMPTY); setConfirming(false)
      setNotice(`Enviado a ${plural(r.recipients, 'persona', 'personas')}.`)
      setHistoryKey((k) => k + 1)
    } catch (e) { setError(e.message) }
    finally { setBusy(null) }
  }

  const sample = (f.target === 'user' && f.users[0]?.name?.split(' ')[0]) || 'Sofía'
  const preview = message.body.replace(/\{nombre\}/gi, sample)
  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-5 items-start">
        <form onSubmit={(e) => e.preventDefault()} className={`${CARD} flex-1 min-w-0 w-full p-5 sm:p-6 flex flex-col gap-5`} aria-labelledby="adm-nm">
          <h2 id="adm-nm" className={H2}>Mensaje nuevo</h2>

          <fieldset className="border-0 m-0 p-0 flex flex-col gap-3">
            <legend className={`${LABEL} mb-3 p-0`}>A quién le llega</legend>
            <div role="radiogroup" aria-label="Destinatarios" className="flex flex-wrap gap-2">
              {TARGETS.map((t) => (
                <button key={t.value} type="button" role="radio" aria-checked={f.target === t.value} onClick={() => patch({ target: t.value })}
                  className={`min-h-10 px-3.5 rounded-full border font-sans text-[13px] font-semibold cursor-pointer transition-colors ${
                    f.target === t.value ? 'bg-brand border-brand text-(color:--color-base)' : 'bg-transparent border-border-strong text-content hover:border-soft'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            {f.target === 'plan' && (
              <div className="flex flex-wrap gap-2 p-3 bg-surface-alt rounded-xl">
                {SEGMENT_PLANS.map((p) => <Toggle key={p.value} on={f.plans.includes(p.value)} onClick={() => patch({ plans: toggle(f.plans, p.value) })}>{p.label}</Toggle>)}
              </div>
            )}
            {f.target === 'role' && (
              <div className="flex flex-wrap gap-2 p-3 bg-surface-alt rounded-xl">
                {SEGMENT_ROLES.map((r) => <Toggle key={r.value} on={f.roles.includes(r.value)} onClick={() => patch({ roles: toggle(f.roles, r.value) })}>{r.label}</Toggle>)}
              </div>
            )}
            {f.target === 'user' && <UserPicker users={f.users} onChange={(users) => patch({ users })} />}
            <p className="m-0 font-sans text-[14px] text-content" aria-live="polite">
              {!ready ? 'Elegí a quién le llega.' : reach == null ? 'Calculando…' : reach === 0 ? 'Nadie cumple esas condiciones.' : <>Le llega a <strong className="text-brand">{plural(reach, 'persona', 'personas')}</strong> con el email verificado.</>}
            </p>
          </fieldset>

          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-55 flex items-center justify-between gap-3 px-4 py-3 border border-border rounded-xl">
              <span className="flex items-center gap-2.5 font-sans text-[14px] font-semibold text-white"><Bell size={17} aria-hidden="true" />En la campana</span>
              <span className="font-sans text-[13px] text-secondary">Siempre</span>
            </div>
            <div className="flex-1 min-w-55 flex items-center justify-between gap-3 px-4 py-3 border border-border rounded-xl">
              <span id="adm-mail" className="flex items-center gap-2.5 font-sans text-[14px] font-semibold text-white"><Mail size={17} aria-hidden="true" />También por email</span>
              <Switch checked={f.email} onChange={(v) => patch({ email: v })} labelledBy="adm-mail" />
            </div>
          </div>

          <label className={`${LABEL} flex flex-col gap-2`}>
            Título
            <input value={f.title} onChange={(e) => patch({ title: e.target.value })} maxLength={120} className={INPUT} />
          </label>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="adm-body" className={LABEL}>Mensaje</label>
              <div className="flex gap-1">
                <button type="button" className={`${BTN} px-2.5!`} aria-label="Negrita" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap('**')}><Bold size={15} /></button>
                <button type="button" className={`${BTN} px-2.5!`} aria-label="Itálica" onMouseDown={(e) => e.preventDefault()} onClick={() => wrap('*')}><Italic size={15} /></button>
                <button type="button" className={BTN} onMouseDown={(e) => e.preventDefault()} onClick={link}><Link2 size={15} aria-hidden="true" />Link</button>
                <button type="button" className={BTN} onMouseDown={(e) => e.preventDefault()} onClick={nombre}><User size={15} aria-hidden="true" />Nombre</button>
              </div>
            </div>
            <textarea id="adm-body" ref={bodyRef} rows={5} value={f.body} onChange={(e) => patch({ body: e.target.value })} className={`${INPUT} py-2.5 leading-relaxed resize-y`} />
            <p className="m-0 font-sans text-[13px] text-secondary">{'{nombre}'} se cambia por el nombre de cada persona.</p>
          </div>

          <ErrorText>{error}</ErrorText>
          {notice && <p role="status" className="m-0 font-sans text-[14px] text-green">{notice}</p>}
          <div className="flex flex-wrap gap-2.5 justify-end border-t border-border pt-5">
            <button type="button" className={BTN} disabled={!message.title || !message.body || !!busy} onClick={test}>{busy === 'test' ? 'Enviando…' : 'Enviarme una prueba'}</button>
            <button type="button" className={BTN_PRIMARY} disabled={!complete || !!busy} onClick={() => setConfirming(true)}>Revisar y enviar</button>
          </div>
          {confirming && (
            <div role="alertdialog" aria-labelledby="adm-cf" className="border border-brand rounded-2xl p-5 bg-brand/5 flex flex-col gap-3">
              <div id="adm-cf" className={H2}>¿Enviar ahora?</div>
              <p className="m-0 font-sans text-[14px] text-content leading-relaxed">
                Le llega a {plural(reach, 'persona', 'personas')} {f.email ? 'en la campana y por email' : 'en la campana'}. No se puede deshacer.
              </p>
              <div className="flex gap-2.5 justify-end">
                <button type="button" className={BTN} onClick={() => setConfirming(false)}>Volver</button>
                <button type="button" className={BTN_PRIMARY} disabled={!!busy} onClick={send}>{busy === 'send' ? 'Enviando…' : `Enviar a ${plural(reach, 'persona', 'personas')}`}</button>
              </div>
            </div>
          )}
        </form>

        <aside aria-label="Vista previa" className="w-full lg:w-[380px] lg:shrink-0 flex flex-col gap-4">
          <div className="font-sans text-[14px] font-semibold text-secondary">Así le llega a {sample}</div>
          <div className={`${CARD} p-3.5`}>
            <div className="flex gap-3 items-start bg-surface-alt rounded-xl p-3.5">
              <span className="w-9 h-9 rounded-full bg-brand text-(color:--color-base) grid place-items-center shrink-0"><Bell size={16} aria-hidden="true" /></span>
              <div className="min-w-0 font-sans text-[14px] leading-snug">
                <div className="text-white font-bold">{message.title || 'Título del mensaje'}</div>
                <div className="text-content mt-1 whitespace-pre-wrap break-words">{preview ? renderRichText(preview) : 'El mensaje aparece acá.'}</div>
                <div className="text-muted text-[12px] mt-1.5">Padeleando · ahora</div>
              </div>
            </div>
          </div>
          {f.email && (
            <div className={`${CARD} overflow-hidden`}>
              <div className="px-5 py-4 font-condensed font-extrabold text-[14px] text-white">Padeleando</div>
              <div className="h-[3px] bg-brand" />
              <div className="p-5 font-sans text-[14px] text-content leading-relaxed">
                <div className="font-condensed font-semibold text-[17px] text-white mb-2.5">{message.title || 'Título del mensaje'}</div>
                <div className="whitespace-pre-wrap break-words">{preview ? renderRichText(preview) : 'El mensaje aparece acá.'}</div>
              </div>
              <div className="px-5 py-3 border-t border-border font-sans text-[12px] text-muted">soporte@padeleando.ar</div>
            </div>
          )}
        </aside>
      </div>

      <Historial key={historyKey} />
    </div>
  )
}

function UserPicker({ users, onChange }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const buscando = q.trim().length >= 2
  useEffect(() => {
    if (!buscando) return
    let alive = true
    const t = setTimeout(() => api.admin.users({ q, limit: 8 }).then((d) => { if (alive) setResults(d.users) }).catch(() => {}), 300)
    return () => { alive = false; clearTimeout(t) }
  }, [q, buscando])
  return (
    <div className="relative flex flex-wrap items-center gap-2 p-2.5 bg-surface-alt rounded-xl">
      {users.map((u) => (
        <span key={u.id} className="inline-flex items-center gap-1 rounded-full bg-border pl-3 pr-1 py-1 font-sans text-[13px] text-white">
          {u.name}
          <button type="button" aria-label={`Quitar a ${u.name}`} onClick={() => onChange(users.filter((x) => x.id !== u.id))}
            className="w-7 h-7 grid place-items-center rounded-full bg-transparent border-0 text-secondary hover:text-danger cursor-pointer"><X size={14} /></button>
        </span>
      ))}
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Agregar persona" placeholder="Buscar por nombre, @usuario o email"
        className="flex-1 min-w-48 min-h-9 bg-transparent border-0 outline-none font-sans text-[14px] text-white placeholder:text-muted" />
      {buscando && results.length > 0 && (
        <ul className="absolute left-0 right-0 top-full mt-1 z-20 m-0 p-1 list-none bg-surface border border-border-strong rounded-xl shadow-xl">
          {results.map((u) => {
            const ya = users.some((x) => x.id === u.id)
            return (
              <li key={u.id}>
                <button type="button" disabled={ya} onClick={() => { onChange([...users, u]); setQ(''); setResults([]) }}
                  className="w-full text-left px-3 py-2.5 rounded-lg bg-transparent border-0 font-sans text-[14px] text-white cursor-pointer hover:bg-surface-alt disabled:opacity-40 disabled:cursor-default">
                  {u.name} <span className="text-secondary">@{u.username} · {u.email}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function Historial() {
  const [rows, setRows] = useState(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const load = useCallback((p) => api.admin.broadcasts({ page: p }).then((d) => {
    setRows((prev) => (p === 1 ? d.broadcasts : [...(prev ?? []), ...d.broadcasts])); setTotal(d.total); setPage(p)
  }).catch(() => setRows((prev) => prev ?? [])), [])
  useEffect(() => { load(1) }, [load])

  return (
    <section className="mt-8" aria-labelledby="adm-hist">
      <h2 id="adm-hist" className={`${H2} mb-3.5`}>Enviados {total > 0 && <span className="font-sans text-[14px] text-muted">{total}</span>}</h2>
      {!rows ? <Spinner minHeight="min-h-30" /> : rows.length === 0 ? <p className="m-0 font-sans text-[14px] text-secondary">Todavía no se envió ningún mensaje.</p> : (
        <div className={`${CARD} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[720px]`}>
              <thead><tr>
                <th scope="col" className={TH} style={{ width: '36%' }}>Mensaje</th>
                <th scope="col" className={TH} style={{ width: '22%' }}>A quién</th>
                <th scope="col" className={TH} style={{ width: '14%' }}>Canal</th>
                <th scope="col" className={TH} style={{ width: '14%' }}>Leído</th>
                <th scope="col" className={TH} style={{ width: '14%' }}>Fecha</th>
              </tr></thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id}>
                    <th scope="row" className={`${TD} text-left font-normal`}>
                      <button type="button" aria-expanded={open === b.id} onClick={() => setOpen(open === b.id ? null : b.id)}
                        className="bg-transparent border-0 p-0 text-left font-sans text-[14px] font-bold text-white cursor-pointer hover:text-brand">{b.title}</button>
                      {open === b.id && <div className="mt-2 font-sans text-[13px] text-content whitespace-pre-wrap">{renderRichText(b.body)}</div>}
                    </th>
                    <td className={TD}>{broadcastAudience(b)}</td>
                    <td className={TD}>{b.channel === 'app_email' ? 'Campana y email' : 'Campana'}</td>
                    <td className={TD}>
                      {b.read == null ? <span className="text-muted">Sin dato</span> : (
                        <>{b.read} de {b.recipients}
                          <div aria-hidden="true" className="h-1 bg-border rounded mt-1.5"><div className="h-1 bg-cyan rounded" style={{ width: `${Math.round((b.read / Math.max(1, b.recipients)) * 100)}%` }} /></div>
                        </>
                      )}
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>{fmt(b.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length < total && (
            <div className="px-4 py-3 border-t border-border"><button type="button" className={BTN} onClick={() => load(page + 1)}>Ver más</button></div>
          )}
        </div>
      )}
    </section>
  )
}
