import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Repeat } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import { DIAS, ESTADO, fechaCorta } from './fijos'

// Turnos fijos del jugador: próximas fechas y aviso de que no va
export default function MisTurnosFijos() {
  const { showToast } = useToast()
  const [turns, setTurns] = useState([])

  useEffect(() => {
    let alive = true
    api.bookings.fixed().then((t) => { if (alive) setTurns(t) }).catch(() => {})
    return () => { alive = false }
  }, [])

  async function toggle(turn, d) {
    const avisar = d.state === 'activa'
    if (avisar && !window.confirm(`¿Avisar al club que no vas el ${fechaCorta(d.date)}?`)) return
    try {
      const res = avisar ? await api.bookings.absence(turn.id, d.date) : await api.bookings.undoAbsence(turn.id, d.date)
      setTurns((ts) => ts.map((t) => (t.id !== turn.id ? t : { ...t, dates: t.dates.map((x) => (x.date === d.date ? { ...x, state: res.state } : x)) })))
      showToast(avisar ? 'Listo, el club ya sabe que no vas' : 'Volviste a ese turno')
    } catch (e) { showToast(e.message, 'error') }
  }

  if (!turns.length) return null
  return (
    <section aria-labelledby="mis-fijos" className="mb-4 flex flex-col gap-2.5">
      <h3 id="mis-fijos" className="m-0 text-[12px] font-mono tracking-widest text-muted">TURNOS FIJOS</h3>
      {turns.map((t) => (
        <article key={t.id} className="rounded-lg border border-cyan/40 bg-cyan/5 px-3.5 py-3 flex flex-col gap-2.5">
          <div className="flex items-start gap-3">
            <Repeat size={16} aria-hidden="true" className="text-cyan shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-bold text-white">Todos los {DIAS[t.weekday - 1].plural} · {t.start_time} a {t.end_time}</div>
              <Link to={`/club/${t.club_id}`} className="text-[12px] text-secondary no-underline hover:text-white">{t.club_name} · {t.court_name}</Link>
            </div>
            <span className="shrink-0 text-[11px] font-bold text-cyan border border-cyan/50 rounded px-1.5 py-0.5">FIJO</span>
          </div>
          <ul className="list-none m-0 p-0 flex flex-col gap-1">
            {t.dates.map((d) => (
              <li key={d.date} className="flex items-center justify-between gap-3 text-[13px]">
                <span className={ESTADO[d.state].cls}>{fechaCorta(d.date)} <span className="text-secondary">· {d.state === 'activa' ? 'se paga en el club' : ESTADO[d.state].texto.toLowerCase()}</span></span>
                {(d.state === 'activa' || d.state === 'aviso') && (
                  <button type="button" onClick={() => toggle(t, d)}
                    className="shrink-0 bg-transparent border-0 p-0 text-[12px] font-semibold text-brand cursor-pointer hover:underline">
                    {d.state === 'activa' ? 'No voy' : 'Deshacer'}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  )
}
