import { useNavigate } from 'react-router-dom'
import PlayerAvatar from '../shared/PlayerAvatar'

const CHIP = {
  win:  { letter: 'V', cls: 'text-green border-green/35 bg-green/10', word: 'ganado' },
  draw: { letter: 'E', cls: 'text-brand border-brand/35 bg-brand/10', word: 'empatado' },
  loss: { letter: 'D', cls: 'text-danger border-danger/30 bg-danger/10', word: 'perdido' },
}

// Los últimos diez resultados, el más nuevo a la izquierda.
export function RecentForm({ matches = [], third }) {
  const last = matches.slice(0, 10)
  if (last.length < 3) return null
  const wins = last.filter((m) => m.result === 'win').length
  return (
    <section aria-label="Forma reciente" className="mb-6">
      <div className="flex items-baseline justify-between mb-2.5">
        <h2 className="m-0 font-condensed font-bold text-[12px] tracking-[0.16em] text-muted">FORMA RECIENTE</h2>
        <span className="text-[11.5px] text-muted">{wins} de {last.length} {third ? 'ganados' : 'ganaste'}</span>
      </div>
      <ol className="m-0 p-0 list-none grid gap-1" style={{ gridTemplateColumns: `repeat(${last.length}, minmax(0, 1fr))` }}>
        {last.map((m) => {
          const c = CHIP[m.result] ?? CHIP.loss
          return (
            <li key={m.id} title={`${c.word} ${m.my_score}-${m.opp_score}`}
              className={`h-8 rounded-md border grid place-items-center font-condensed font-bold text-[11px] ${c.cls}`}>
              <span aria-hidden="true">{c.letter}</span>
              <span className="sr-only">{c.word} {m.my_score} a {m.opp_score}</span>
            </li>
          )
        })}
      </ol>
      <p className="m-0 mt-2 text-[11.5px] text-muted">Más reciente a la izquierda</p>
    </section>
  )
}

// Tres números clave, con el color en el punto del rótulo y el número en blanco.
export function KeyNumbers({ items }) {
  return (
    <div className="grid grid-cols-3 gap-2 mb-6">
      {items.map((it) => (
        <div key={it.label} className="bg-surface-alt rounded-xl px-3 py-3 flex flex-col gap-1.5 min-w-0">
          <span className="flex items-center gap-1.5 text-[11px] text-secondary truncate">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: it.tone }} />{it.label}
          </span>
          <span className="font-condensed font-extrabold text-[22px] leading-none text-white tabular-nums">{it.value}</span>
        </div>
      ))}
    </div>
  )
}

// Compañeros frecuentes como tarjetas que se deslizan.
export function PartnerStrip({ partners = [] }) {
  const navigate = useNavigate()
  if (!partners.length) return null
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x">
      {partners.map((p) => {
        const Tag = p.username ? 'button' : 'div'
        return (
          <Tag key={p.partner_key ?? p.name} type={p.username ? 'button' : undefined}
            onClick={p.username ? () => navigate(`/u/${p.username}`) : undefined}
            className={`snap-start shrink-0 w-[104px] flex flex-col items-center gap-1.5 rounded-xl border border-border-mid bg-surface px-2 py-3 font-sans ${
              p.username ? 'cursor-pointer hover:border-border-strong transition-colors' : ''}`}>
            <PlayerAvatar name={p.name} src={p.avatar_url} size={40} premium={p.is_premium} />
            <span className={`text-[12.5px] w-full text-center truncate ${p.username ? 'text-white' : 'text-muted'}`}>{p.name?.split(' ')[0]}</span>
            <span className="text-[11px] text-secondary">{p.partidos_juntos} juntos</span>
          </Tag>
        )
      })}
    </div>
  )
}
