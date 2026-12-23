import { useEffect, useState } from 'react'
import { Link2, Send, UserPlus, X } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import { STAFF_PERMS, permsTexto } from '../../../utils/clubStaff'
import { INPUT } from '../../ProfileEdit/fields'
import PlayerAvatar from '../../shared/PlayerAvatar'
import Switch from '../../shared/Switch'
import Btn from '../../shared/Btn'

const fecha = (iso) => new Date(iso).toLocaleDateString('es-AR', { day: 'numeric', month: 'numeric' })
const hace = (iso) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000)
  return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`
}
const textBtn = 'bg-transparent border-0 p-0 cursor-pointer text-[13px] font-semibold'

// Equipo del club: dueño, encargados con sus permisos e invitaciones pendientes
export default function EncargadosEditor({ club, me }) {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    api.clubs.staff.list(club.id)
      .then((d) => { if (alive) setData(d) })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id])

  const reload = () => api.clubs.staff.list(club.id).then(setData).catch((e) => showToast(e.message, 'error'))

  async function togglePerm(member, key) {
    const perms = member.perms.includes(key) ? member.perms.filter((p) => p !== key) : [...member.perms, key]
    if (!perms.length) { showToast('Un encargado necesita al menos un permiso', 'error'); return }
    setData((d) => ({ ...d, staff: d.staff.map((m) => (m.user_id === member.user_id ? { ...m, perms } : m)) }))
    try {
      await api.clubs.staff.update(club.id, member.user_id, perms)
    } catch (e) {
      showToast(e.message, 'error'); reload()
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`¿Quitar a ${member.name} del equipo?`)) return
    try {
      await api.clubs.staff.remove(club.id, member.user_id)
      setData((d) => ({ ...d, staff: d.staff.filter((m) => m.user_id !== member.user_id) }))
    } catch (e) { showToast(e.message, 'error') }
  }

  async function cancelInvite(inv) {
    try { setData(await api.clubs.staff.cancelInvite(club.id, inv.id)) } catch (e) { showToast(e.message, 'error') }
  }

  async function resend(inv) {
    try { await api.clubs.staff.resend(club.id, inv.id); showToast('Invitación reenviada') } catch (e) { showToast(e.message, 'error') }
  }

  if (error) return <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>
  if (!data) return <div className="h-32" aria-busy="true" />

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="enc-equipo">
        <h3 id="enc-equipo" className="m-0 mb-2.5 text-[12px] font-mono tracking-widest text-muted">EQUIPO · {data.staff.length + 1}</h3>
        <ul className="list-none m-0 p-0 flex flex-col gap-2">
          <li className="rounded-lg border border-border-mid bg-base px-3.5 py-3 flex items-center gap-3">
            <PlayerAvatar name={club.is_owner ? me?.name : 'Dueño'} src={club.is_owner ? me?.avatar_url : null} size={36} />
            <span className="min-w-0">
              <span className="block text-[14px] font-bold text-white">{club.is_owner ? 'Vos' : 'Dueño del club'}</span>
              <span className="block text-[12px] text-secondary">Dueño · todos los permisos</span>
            </span>
          </li>
          {data.staff.map((m) => (
            <li key={m.user_id} className="rounded-lg border border-border-mid bg-base px-3.5 py-3">
              <div className="flex items-center gap-3">
                <PlayerAvatar name={m.name} src={m.avatar_url} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-bold text-white truncate">{m.user_id === me?.id ? 'Vos' : m.name}</span>
                  <span className="block text-[12px] text-secondary">@{m.username} · encargado desde el {fecha(m.added_at)}</span>
                </span>
                <button type="button" onClick={() => removeMember(m)} className={`${textBtn} text-muted hover:text-danger`}>Quitar</button>
              </div>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {STAFF_PERMS.map((p) => (
                  <div key={p.key} className="flex items-center justify-between gap-2 rounded-md border border-border-mid px-2.5 py-2 text-[13px] text-content">
                    <span id={`perm-${m.user_id}-${p.key}`}>{p.label}</span>
                    <Switch checked={m.perms.includes(p.key)} onChange={() => togglePerm(m, p.key)} labelledBy={`perm-${m.user_id}-${p.key}`} />
                  </div>
                ))}
              </div>
            </li>
          ))}
          {data.invites.map((inv) => (
            <li key={inv.id} className="rounded-lg border border-dashed border-border-strong px-3.5 py-3 flex items-center gap-3 flex-wrap">
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-bold text-white truncate">
                  {inv.is_link ? 'Link de invitación' : inv.invited_identifier}
                </span>
                <span className="block text-[12px] text-secondary">Invitación enviada {hace(inv.created_at)} · {permsTexto(inv.perms)}</span>
              </span>
              {!inv.is_link && <button type="button" onClick={() => resend(inv)} className={`${textBtn} text-brand hover:underline`}>Reenviar</button>}
              <button type="button" onClick={() => cancelInvite(inv)} className={`${textBtn} text-muted hover:text-danger`}>Cancelar</button>
            </li>
          ))}
        </ul>
      </section>

      {data.can_add
        ? <InviteForm clubId={club.id} onInvited={reload} />
        : <p className="m-0 text-[13px] text-secondary">Los encargados son parte del plan Club.{data.staff?.length ? " Los que ya cargaste vuelven a entrar cuando lo actives." : ""}</p>}

      <p className="m-0 text-[12px] text-dim">Cada reserva y movimiento guarda quién lo hizo.</p>
    </div>
  )
}

function InviteForm({ clubId, onInvited }) {
  const { showToast } = useToast()
  const [identifier, setIdentifier] = useState('')
  const [perms, setPerms] = useState(['reservas'])
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  const toggle = (k) => setPerms((ps) => (ps.includes(k) ? ps.filter((p) => p !== k) : [...ps, k]))

  async function send() {
    if (!identifier.trim()) { setError('Escribí un usuario o un email'); return }
    setBusy('send'); setError(null)
    try {
      const res = await api.clubs.staff.invite(clubId, { identifier: identifier.trim(), perms })
      showToast(`Invitación enviada a ${res.invited?.name ?? identifier.trim()}`)
      setIdentifier(''); onInvited()
    } catch (e) { setError(e.message) } finally { setBusy(null) }
  }

  async function copyLink() {
    setBusy('link'); setError(null)
    try {
      const { url } = await api.clubs.staff.invite(clubId, { link: true, perms })
      await navigator.clipboard.writeText(url)
      showToast('Link copiado. Sirve una sola vez.')
      onInvited()
    } catch (e) { setError(e.message) } finally { setBusy(null) }
  }

  return (
    <section aria-labelledby="enc-invitar" className="rounded-lg border border-border-mid p-4">
      <h3 id="enc-invitar" className="m-0 flex items-center gap-2 font-condensed font-bold text-[14px] text-white">
        <UserPlus size={16} aria-hidden="true" /> Invitar encargado
      </h3>
      <label className="block mt-3">
        <span className="block text-[12px] text-soft mb-1.5">Usuario o email</span>
        <input className={INPUT} value={identifier} onChange={(e) => setIdentifier(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') send() }} placeholder="@usuario o mail@ejemplo.com" autoComplete="off" />
      </label>
      <fieldset className="border-0 p-0 m-0 mt-4 min-w-0">
        <legend className="text-[12px] text-soft mb-1.5">Qué puede hacer</legend>
        <div className="flex flex-col divide-y divide-border-mid border border-border-mid rounded-md">
          {STAFF_PERMS.map((p) => (
            <div key={p.key} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <span className="min-w-0">
                <span id={`inv-${p.key}`} className="block text-[14px] text-white">{p.label}</span>
                <span className="block text-[12px] text-secondary">{p.hint}</span>
              </span>
              <Switch checked={perms.includes(p.key)} onChange={() => toggle(p.key)} labelledBy={`inv-${p.key}`} />
            </div>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="m-0 mt-3 text-[13px] text-danger flex items-center gap-1.5"><X size={14} aria-hidden="true" />{error}</p>}
      <div className="mt-4 flex gap-2 flex-wrap">
        <Btn variant="primary" icon={Send} loading={busy === 'send'} disabled={!!busy || !perms.length} onClick={send}>Enviar invitación</Btn>
        <Btn icon={Link2} loading={busy === 'link'} disabled={!!busy || !perms.length} onClick={copyLink}>Copiar link de invitación</Btn>
      </div>
    </section>
  )
}
