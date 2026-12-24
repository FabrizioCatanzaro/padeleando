import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Repeat } from 'lucide-react'
import { api } from '../../../utils/api'
import { useToast } from '../../../context/useToast'
import Modal from '../../shared/Modal'
import { DIAS, fechaCorta } from './fijos'

const VISIBLES = 4
const NOTA = { aviso: 'Avisaste que no vas', salteada: 'Sin turno esa semana', liberada: 'El club liberó el turno', cerrado: 'El club cierra ese día' }

// Turnos fijos del jugador: próximas fechas y aviso de que no va
export default function MisTurnosFijos() {
  const { showToast } = useToast()
  const [turns, setTurns] = useState([])
  const [abiertos, setAbiertos] = useState({})
  const [confirmar, setConfirmar] = useState(null)

  useEffect(() => {
    let alive = true
    api.bookings.fixed().then((t) => { if (alive) setTurns(t) }).catch(() => {})
    return () => { alive = false }
  }, [])

  async function toggle(turn, d) {
    const avisar = d.state === 'activa'
    try {
      const res = avisar ? await api.bookings.absence(turn.id, d.date) : await api.bookings.undoAbsence(turn.id, d.date)
      setTurns((ts) => ts.map((t) => (t.id !== turn.id ? t : { ...t, dates: t.dates.map((x) => (x.date === d.date ? { ...x, state: res.state } : x)) })))
      showToast(avisar ? 'Listo, el club ya sabe que no vas' : 'Volviste a ese turno')
    } catch (e) { showToast(e.message, 'error') }
  }

  if (!turns.length) return null
  return (
    <section aria-labelledby="mis-fijos" className="flex flex-col gap-3">
      <h3 id="mis-fijos" className="m-0 font-condensed font-bold text-[17px] text-white">Turnos fijos</h3>
      {turns.map((t) => {
        const todas = abiertos[t.id]
        const fechas = todas ? t.dates : t.dates.slice(0, VISIBLES)
        return (
          <article key={t.id} className="rounded-xl border border-cyan/40 bg-cyan/5 p-3.5">
            <div className="flex items-start gap-3">
              <span className="w-10 h-10 rounded-lg bg-cyan/10 flex items-center justify-center shrink-0">
                <Repeat size={18} aria-hidden="true" className="text-cyan" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[16px] font-bold text-white">Todos los {DIAS[t.weekday - 1].plural}</span>
                  <span className="shrink-0 rounded-full border border-cyan/50 px-2.5 py-0.5 text-[12px] font-bold text-cyan">Fijo</span>
                </div>
                <div className="font-condensed font-black text-[19px] leading-tight text-white tabular-nums">{t.start_time} – {t.end_time}</div>
                <Link to={`/club/${t.club_id}`} className="block mt-0.5 text-[14px] text-secondary no-underline hover:text-white truncate">{t.club_name} · {t.court_name}</Link>
              </div>
            </div>
            <ul className="list-none m-0 mt-3 p-0 flex flex-col border-t border-cyan/20">
              {fechas.map((d) => {
                const fuera = d.state === 'salteada' || d.state === 'liberada' || d.state === 'cerrado'
                return (
                  <li key={d.date} className="flex items-center justify-between gap-3 min-h-12 border-b border-cyan/10 last:border-b-0">
                    <span className="min-w-0">
                      <span className={`block text-[15px] font-semibold capitalize ${fuera ? 'text-dim line-through' : 'text-white'}`}>{fechaCorta(d.date)}</span>
                      {NOTA[d.state] && <span className={`block text-[13px] ${d.state === 'aviso' ? 'text-premium' : 'text-dim'}`}>{NOTA[d.state]}</span>}
                    </span>
                    {(d.state === 'activa' || d.state === 'aviso') && (
                      <button type="button" onClick={() => (d.state === 'activa' ? setConfirmar({ t, d }) : toggle(t, d))}
                        className="shrink-0 min-h-9 px-3.5 rounded-full border border-border-strong bg-transparent text-[13px] font-semibold text-white cursor-pointer hover:border-soft">
                        {d.state === 'activa' ? 'No voy' : 'Voy igual'}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
            {t.dates.length > VISIBLES && (
              <button type="button" onClick={() => setAbiertos((a) => ({ ...a, [t.id]: !todas }))}
                className="mt-2 bg-transparent border-0 p-0 text-[14px] font-semibold text-brand cursor-pointer hover:underline">
                {todas ? 'Ver menos' : `Ver las ${t.dates.length} fechas`}
              </button>
            )}
          </article>
        )
      })}
      {confirmar && (
        <Modal title="¿No vas ese día?" confirmText="Avisar al club"
          message={`Le avisamos al club que no vas el ${fechaCorta(confirmar.d.date)}. Podés deshacerlo después.`}
          onCancel={() => setConfirmar(null)}
          onConfirm={() => { const { t, d } = confirmar; setConfirmar(null); toggle(t, d) }} />
      )}
    </section>
  )
}
