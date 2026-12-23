import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { X, Check } from 'lucide-react'
import { api } from '../../utils/api'
import { useAuth } from '../../context/useAuth'
import { isPaidPlan, planName, PLAN_ORDER } from '../../utils/plan'
import { fecha, haceCuanto, actionText, trialText } from '../../utils/admin'
import { formatMoney } from '../../utils/money'
import { refreshSummary } from '../../hooks/useSummary'
import PlayerAvatar from '../shared/PlayerAvatar'
import Modal from '../shared/Modal'
import DropdownSelect from '../shared/DropdownSelect'
import { PlanChip } from './Usuarios'
import { BTN, BTN_DANGER, INPUT, H2, Spinner, ErrorText } from './parts/ui'
import ClubGrantForm from './ClubGrantForm'

const DURATIONS = [7, 14, 30, 90, 180, 365]
const GENDERS = [
  { value: '', label: 'Sin cargar' },
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'no_decir', label: 'Prefiere no decirlo' },
]
const GENDER_LABEL = Object.fromEntries(GENDERS.map((g) => [g.value, g.label]))
const LABEL = 'block font-sans text-[13px] font-semibold text-white mb-1.5'

// Ficha del usuario: columna a la derecha desde 1280 px; hoja desde abajo en pantallas más chicas.
export default function UserSheet({ id, onClose, onChanged }) {
  const { user: me } = useAuth()
  const [u, setU] = useState(null)
  const [error, setError] = useState(null)
  const [modal, setModal] = useState(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState(null)
  const [clubForm, setClubForm] = useState(false)

  const load = useCallback(() => api.admin.user(id).then((d) => { setU(d); setError(null) }).catch((e) => setError(e.message)), [id])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !modal) onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [modal, onClose])

  async function reloadUser(msg) {
    setNotice(msg)
    await Promise.all([load(), onChanged?.()])
    refreshSummary()
  }

  async function run(fn, msg) {
    setBusy(true)
    try {
      await fn()
      setModal(null)
      setNotice(msg)
      await Promise.all([load(), onChanged?.()])
      refreshSummary()
    } catch (e) { setModal((m) => (m ? { ...m, error: e.message } : m)) }
    finally { setBusy(false) }
  }

  const sub = u?.subscription
  const paid = isPaidPlan(sub?.plan)
  const courtesy = paid && sub.billing_period === 'trial'
  const manual = paid && !sub.mercado_pago && (sub.billing_period === 'monthly' || sub.billing_period === 'annual')
  const ownsClub = u?.clubs?.length > 0
  const nuevoAbono = manual && sub.plan === 'club' && u.club_plan_price && u.club_plan_price !== Number(sub.amount) ? u.club_plan_price : null

  return (
    <>
      <button type="button" aria-label="Cerrar ficha" onClick={onClose} className="xl:hidden fixed inset-0 z-900 bg-black/60 border-0 cursor-default" />
      <aside aria-label={u ? `Ficha de ${u.name}` : 'Ficha del usuario'}
        className="fixed z-950 inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-border-strong bg-surface p-5 pb-[calc(20px+env(safe-area-inset-bottom))]
          xl:z-auto xl:max-h-none xl:w-90 xl:shrink-0 xl:rounded-2xl xl:border xl:border-border xl:sticky xl:top-22 xl:pb-5">
        {!u ? (error ? <ErrorText>{error}</ErrorText> : <Spinner minHeight="min-h-60" />) : (
          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <PlayerAvatar name={u.name} src={u.avatar_url} size={56} />
              <button type="button" onClick={onClose} aria-label="Cerrar ficha" className={`${BTN} px-2.5!`}><X size={16} /></button>
            </div>
            <div>
              <div className="font-condensed font-semibold text-[19px] text-white leading-tight">{u.name}</div>
              <div className="font-sans text-[14px] text-secondary mt-1 break-all">@{u.username} · {u.email}</div>
              <div className="font-sans text-[13px] text-muted mt-1">Alta {fecha(u.created_at)} · activo {haceCuanto(u.last_seen_at)}</div>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {u.email_verified_at
                  ? <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] bg-cyan/10 text-cyan font-sans text-[12px] font-bold"><Check size={12} strokeWidth={3} />Email verificado</span>
                  : <span className="rounded-full px-2.5 py-[3px] bg-danger/10 text-danger font-sans text-[12px] font-bold">Sin verificar</span>}
                {u.google_email && <span className="rounded-full px-2.5 py-[3px] bg-surface-alt text-content font-sans text-[12px] font-bold">Google conectado</span>}
                {u.role === 'admin' && <span className="rounded-full px-2.5 py-[3px] bg-brand/10 text-brand font-sans text-[12px] font-bold">Admin</span>}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Num n={u.groups_count + u.playing_groups} label="categorías" />
              <Num n={u.tournaments_count} label="torneos" />
              <Num n={u.matches} label="partidos" />
            </div>
            {notice && <p role="status" className="m-0 font-sans text-[13px] text-green">{notice}</p>}

            <section className="border-t border-border pt-4">
              <h2 className={`${H2} text-[14px]! mb-2.5`}>Plan</h2>
              {paid ? (
                <>
                  <PlanChip plan={sub.plan} billing={sub.billing_period} />
                  <div className="font-sans text-[13px] text-secondary mt-2">
                    {manual ? `Abono ${sub.amount ? `de ${formatMoney(sub.amount)} ` : ''}${sub.billing_period === 'annual' ? 'anual' : 'mensual'} desde el ${fecha(sub.starts_at)} · vence el ${fecha(sub.ends_at)}`
                      : sub.mercado_pago ? 'Suscripción de Mercado Pago, se renueva sola' : courtesy ? `Vence el ${fecha(sub.ends_at)} · no se renueva sola` : sub.ends_at ? `Hasta el ${fecha(sub.ends_at)}` : 'Sin vencimiento'}
                  </div>
                </>
              ) : <div className="font-sans text-[14px] text-secondary">Gratis</div>}
              {ownsClub && <div className="font-sans text-[13px] text-muted mt-1.5">Dueño de {u.clubs.map((c) => c.name).join(', ')} · {trialText(u.club_trial_ends_at)}</div>}
              {nuevoAbono && <div className="font-sans text-[13px] text-premium mt-1.5">Con las canchas y precios de hoy el abono es de {formatMoney(nuevoAbono)}: se cobra así desde la próxima renovación.</div>}
              <div className="flex flex-wrap gap-2 mt-3">
                {courtesy && <button type="button" className={BTN} disabled={busy} onClick={() => run(() => api.admin.extendPlan(u.id, 30), 'Plan extendido 30 días.')}>Extender 30 días</button>}
                {manual && <button type="button" className={BTN} disabled={busy} onClick={() => run(() => api.admin.renewPlan(u.id), sub.billing_period === 'annual' ? 'Abono renovado un año.' : 'Abono renovado un mes.')}>{sub.billing_period === 'annual' ? 'Renovar un año' : 'Renovar un mes'}{nuevoAbono ? ` por ${formatMoney(nuevoAbono)}` : ''}</button>}
                {ownsClub && !clubForm && <button type="button" className={BTN} onClick={() => setClubForm(true)}>{sub?.plan === 'club' ? 'Cargar otro abono' : 'Dar el plan Club'}</button>}
                <button type="button" className={BTN} onClick={() => setModal({ kind: 'grant', plan: sub?.plan && sub.plan !== 'premium' ? sub.plan : 'combo', days: 30, preapproval: '' })}>{paid ? 'Cambiar plan' : 'Otorgar plan'}</button>
                {paid && <button type="button" className={BTN_DANGER} onClick={() => setModal({ kind: 'revoke' })}>Revocar</button>}
              </div>
            </section>

            {clubForm && (
              <section className="border-t border-border pt-4">
                <h2 className={`${H2} text-[14px]! mb-2.5`}>Abono del plan Club</h2>
                <ClubGrantForm userId={u.id} onCancel={() => setClubForm(false)}
                  onDone={async (msg) => { setClubForm(false); await reloadUser(msg) }} />
              </section>
            )}

            <section className="border-t border-border pt-4 flex flex-col gap-3.5 font-sans text-[14px]">
              <h2 className={`${H2} text-[14px]!`}>Cuenta</h2>
              <Row title="Género" hint={`${GENDER_LABEL[u.gender ?? ''] ?? u.gender}${u.gender ? ' · no lo puede cambiar' : ''}`}
                action={<button type="button" className={BTN} onClick={() => setModal({ kind: 'gender', value: u.gender ?? '' })}>Corregir</button>} />
              <Row title="Nombre de usuario" hint={u.username_change_at ? `Puede cambiarlo el ${fecha(u.username_change_at)}` : 'Puede cambiarlo ahora'}
                action={u.username_change_at && <button type="button" className={BTN} onClick={() => setModal({ kind: 'username' })}>Habilitar</button>} />
              {u.clubs.length > 0 && <Row title="Clubes" hint={u.clubs.map((c) => c.name).join(', ')} />}
              <div className="flex flex-wrap gap-4 font-bold">
                <Link to={`/u/${u.username}`} className="text-brand no-underline hover:underline">Ver perfil público</Link>
                {u.tournaments_count > 0 && <Link to={`/admin/tournaments?q=${encodeURIComponent(u.username)}`} className="text-brand no-underline hover:underline">Ver sus torneos</Link>}
              </div>
            </section>

            {u.actions.length > 0 && (
              <section className="border-t border-border pt-4">
                <h2 className={`${H2} text-[14px]! mb-2.5`}>Cambios de admin</h2>
                <ul className="m-0 p-0 list-none flex flex-col gap-2 font-sans text-[13px] text-content">
                  {u.actions.map((a, i) => (
                    <li key={i}>{actionText(a)} <span className="text-muted">· {a.admin_username ? `@${a.admin_username}` : 'admin'} · {haceCuanto(a.created_at)}</span></li>
                  ))}
                </ul>
              </section>
            )}

            {u.id !== me?.id && (
              <section className="border-t border-border pt-4">
                <h2 className={`${H2} text-[14px]! text-danger! mb-1.5`}>Borrar cuenta</h2>
                <p className="m-0 mb-3 font-sans text-[13px] text-secondary leading-relaxed">Sus categorías y torneos pasan a una cuenta anónima. No se puede deshacer.</p>
                <button type="button" className={BTN_DANGER} onClick={() => setModal({ kind: 'delete', confirm: '' })}>Borrar cuenta…</button>
              </section>
            )}
          </div>
        )}
      </aside>

      {u && modal?.kind === 'grant' && (
        <Modal title={paid ? 'Cambiar plan' : 'Otorgar plan'} confirmText={busy ? 'Guardando…' : 'Otorgar'} confirmDisabled={busy}
          onCancel={() => setModal(null)}
          onConfirm={() => run(() => api.admin.grantPremium(u.id, modal.days, modal.preapproval.trim() || undefined, modal.plan), `Plan ${planName(modal.plan)} otorgado.`)}>
          <p className="m-0 mb-4">Para <span className="text-white font-semibold">{u.name}</span>. Reemplaza el plan que tenga activo.</p>
          <label className={LABEL} htmlFor="adm-plan">Plan</label>
          <select id="adm-plan" value={modal.plan} onChange={(e) => setModal({ ...modal, plan: e.target.value })} className={`${INPUT} mb-4`}>
            {PLAN_ORDER.map((p) => <option key={p} value={p}>{planName(p)}</option>)}
          </select>
          <label className={LABEL} htmlFor="adm-mp">Suscripción de Mercado Pago <span className="text-muted font-normal">(opcional)</span></label>
          <input id="adm-mp" value={modal.preapproval} onChange={(e) => setModal({ ...modal, preapproval: e.target.value })} placeholder="preapproval_id" className={INPUT} />
          <p className="m-0 mt-1.5 mb-4 text-[13px] text-muted">Con el id, el plan se renueva con Mercado Pago. Sin el id, es una cortesía por los días que elijas.</p>
          {!modal.preapproval.trim() && (
            <>
              <label className={LABEL} htmlFor="adm-days">Duración</label>
              <select id="adm-days" value={modal.days} onChange={(e) => setModal({ ...modal, days: Number(e.target.value) })} className={INPUT}>
                {DURATIONS.map((d) => <option key={d} value={d}>{d === 365 ? '1 año' : `${d} días`}</option>)}
              </select>
            </>
          )}
          <ErrorText>{modal.error}</ErrorText>
        </Modal>
      )}

      {u && modal?.kind === 'revoke' && (
        <Modal title="Revocar plan" confirmText={busy ? 'Revocando…' : 'Revocar'} confirmDanger confirmDisabled={busy}
          onCancel={() => setModal(null)} onConfirm={() => run(() => api.admin.revokePremium(u.id), 'Plan revocado.')}>
          <p className="m-0"><span className="text-white font-semibold">{u.name}</span> vuelve a Gratis ahora. Lo que ya creó sigue igual.</p>
          <ErrorText>{modal.error}</ErrorText>
        </Modal>
      )}

      {u && modal?.kind === 'gender' && (
        <Modal title="Corregir género" confirmText={busy ? 'Guardando…' : 'Guardar'} confirmDisabled={busy || (u.gender ?? '') === modal.value}
          onCancel={() => setModal(null)} onConfirm={() => run(() => api.admin.setGender(u.id, modal.value || null), 'Género corregido.')}>
          <p className="m-0 mb-4">El usuario no lo puede cambiar después de guardarlo. Corregilo solo si te lo pidió.</p>
          <DropdownSelect id="adm-gender" label="Género" value={modal.value} onChange={(v) => setModal({ ...modal, value: v })} options={GENDERS} />
          <ErrorText>{modal.error}</ErrorText>
        </Modal>
      )}

      {u && modal?.kind === 'username' && (
        <Modal title="Habilitar cambio de usuario" confirmText={busy ? 'Habilitando…' : 'Habilitar'} confirmDisabled={busy}
          onCancel={() => setModal(null)} onConfirm={() => run(() => api.admin.allowUsernameChange(u.id), `@${u.username} ya puede cambiar su nombre de usuario.`)}>
          <p className="m-0">Puede cambiar @{u.username} ahora, sin esperar los 90 días. La espera vuelve a correr desde ese cambio.</p>
          <ErrorText>{modal.error}</ErrorText>
        </Modal>
      )}

      {u && modal?.kind === 'delete' && (
        <Modal title="Borrar cuenta" confirmText={busy ? 'Borrando…' : 'Borrar cuenta'} confirmDanger
          confirmDisabled={busy || modal.confirm.trim().toUpperCase() !== 'BORRAR'}
          onCancel={() => setModal(null)}
          onConfirm={() => run(() => api.admin.deleteUser(u.id), 'Cuenta borrada.').then(onClose)}>
          <p className="m-0 mb-3">Se borra la cuenta de <span className="text-white font-semibold">{u.name}</span> (@{u.username}). Sus categorías y torneos pasan a una cuenta anónima. Sus partidos en categorías ajenas quedan sin vincular.</p>
          <label className={LABEL} htmlFor="adm-del">Escribí BORRAR para confirmar</label>
          <input id="adm-del" value={modal.confirm} onChange={(e) => setModal({ ...modal, confirm: e.target.value })} placeholder="BORRAR" className={INPUT} />
          <ErrorText>{modal.error}</ErrorText>
        </Modal>
      )}
    </>
  )
}

function Num({ n, label }) {
  return (
    <div className="bg-surface-alt rounded-xl py-3 px-1">
      <div className="font-condensed font-semibold text-[19px] text-white leading-none">{n}</div>
      <div className="font-sans text-[12px] text-secondary mt-1">{label}</div>
    </div>
  )
}

function Row({ title, hint, action }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0"><div className="text-white">{title}</div><div className="text-[13px] text-secondary">{hint}</div></div>
      {action}
    </div>
  )
}
