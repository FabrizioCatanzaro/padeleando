import { useEffect, useState } from 'react'
import { Plus, Repeat } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import PlayerAvatar from '../../shared/PlayerAvatar'
import Btn from '../../shared/Btn'
import { todayLocalStr } from '../scheduleGrid'
import TurnoFijoModal from './TurnoFijoModal'
import { DIAS, ESTADO, fechaCorta } from './fijos'

// Turnos fijos del club: alta, próximas fechas, avisos de falta y fin del turno
export default function TurnosFijos({ club }) {
  const { showToast } = useToast()
  const [turns, setTurns] = useState(null)
  const [error, setError] = useState(null)
  const [nuevo, setNuevo] = useState(false)
  const [editando, setEditando] = useState(null)
  const [reload, setReload] = useState(0)
  const [today] = useState(() => todayLocalStr())

  useEffect(() => {
    let alive = true
    api.clubs.fixedTurns.list(club.id)
      .then((t) => { if (alive) { setTurns(t); setError(null) } })
      .catch((e) => { if (alive) setError(e.message) })
    return () => { alive = false }
  }, [club.id, reload])

  async function dateAction(turn, date, action) {
    try {
      const res = await api.clubs.fixedTurns.date(club.id, turn.id, date, action)
      setTurns((ts) => ts.map((t) => (t.id !== turn.id ? t : {
        ...t,
        dates: t.dates.map((d) => (d.date === date ? { ...d, state: res.state } : d)),
        avisos: t.avisos.filter((a) => a !== date || res.state === 'aviso'),
      })))
      if (action === 'release') showToast(`Se liberó el ${fechaCorta(date)} para otras reservas`)
    } catch (e) { showToast(e.message, 'error') }
  }

  async function end(turn) {
    if (!window.confirm(`¿Terminar el turno fijo de ${turn.user_name ?? turn.guest_name}? Las fechas desde hoy quedan libres.`)) return
    try {
      await api.clubs.fixedTurns.end(club.id, turn.id)
      setTurns((ts) => ts.filter((t) => t.id !== turn.id))
      showToast('Turno fijo terminado')
    } catch (e) { showToast(e.message, 'error') }
  }

  if (error) return <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>
  if (!turns) return <div className="h-32" aria-busy="true" />

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="m-0 text-[13px] text-secondary max-w-[52ch]">Turnos que se repiten cada semana. Bloquean la grilla y se cobran en el club.</p>
        <Btn variant="primary" size="sm" icon={Plus} onClick={() => setNuevo(true)}>Nuevo turno fijo</Btn>
      </div>

      {turns.length === 0 && <p className="m-0 text-[13px] text-dim">Todavía no hay turnos fijos.</p>}

      {turns.map((t) => {
        const quien = t.guest_name ?? t.user_name ?? 'Sin nombre'
        return (
          <article key={t.id} className="rounded-xl border border-border-mid bg-surface p-3.5 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 shrink-0 rounded-lg bg-cyan/15 border border-cyan/40 text-cyan flex items-center justify-center"><Repeat size={16} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="font-sans font-bold text-[15px] text-white">Todos los {DIAS[t.weekday - 1].plural} · {t.start_time} a {t.end_time}</div>
                <div className="text-[12px] text-secondary mt-0.5 flex items-center gap-1.5 flex-wrap">
                  <span>{t.court_name}</span><span aria-hidden="true">·</span>
                  {t.user_id && <PlayerAvatar name={t.user_name} src={t.user_avatar_url} size={16} />}
                  <span className="text-content">{quien}</span>
                  {t.user_username && <span>@{t.user_username}</span>}
                  {t.guest_contact && <span>· {t.guest_contact}</span>}
                  {t.ends_on && <span>· hasta el {fechaCorta(t.ends_on)}</span>}
                </div>
              </div>
              <span className="shrink-0 flex items-center gap-3">
                <button type="button" onClick={() => setEditando(t)} className="bg-transparent border-0 p-0 text-[13px] font-semibold text-brand cursor-pointer hover:underline">Editar</button>
                <button type="button" onClick={() => end(t)} className="bg-transparent border-0 p-0 text-[13px] font-semibold text-muted cursor-pointer hover:text-danger">Terminar</button>
              </span>
            </div>

            {t.avisos.map((d) => (
              <div key={d} className="flex items-center justify-between gap-3 rounded-lg border border-premium/40 bg-premium/10 px-3 py-2 text-[13px] text-premium flex-wrap">
                <span>{quien} avisó que no viene el {fechaCorta(d)}</span>
                <Btn size="sm" onClick={() => dateAction(t, d, 'release')}>Liberar ese turno</Btn>
              </div>
            ))}

            <ul className="list-none m-0 p-0 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {t.dates.map((d) => (
                <li key={d.date} className="flex items-center justify-between gap-2 rounded-lg border border-border-mid px-2.5 py-1.5">
                  <span className="min-w-0">
                    <span className={`block text-[13px] font-semibold ${ESTADO[d.state].cls}`}>{fechaCorta(d.date)}</span>
                    <span className="block text-[11px] text-secondary">{ESTADO[d.state].texto}</span>
                  </span>
                  <button type="button" onClick={() => dateAction(t, d.date, d.state === 'activa' ? 'skip' : d.state === 'aviso' ? 'release' : 'restore')}
                    className="shrink-0 bg-transparent border-0 p-0 text-[12px] font-semibold text-brand cursor-pointer hover:underline">
                    {d.state === 'activa' ? 'Saltear' : d.state === 'aviso' ? 'Liberar' : 'Sumar'}
                  </button>
                </li>
              ))}
            </ul>
          </article>
        )
      })}

      {nuevo && (
        <TurnoFijoModal club={club} today={today} onClose={() => setNuevo(false)}
          onCreated={() => { setNuevo(false); setReload((n) => n + 1); showToast('Turno fijo creado') }} />
      )}
      {editando && (
        <TurnoFijoModal club={club} today={today} turn={editando} onClose={() => setEditando(null)}
          onCreated={() => { setEditando(null); setReload((n) => n + 1); showToast('Turno fijo actualizado') }} />
      )}
    </div>
  )
}
