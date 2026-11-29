import AdBanner from './AdBanner'
import { useAdFree } from '../../hooks/useAdFree'

// `extra` va arriba de la publicidad en la columna derecha, y arriba del contenido debajo de 1280 px.
export default function AdRail({ children, className = '', extra = null }) {
  const adFree = useAdFree()
  if (adFree) return <div className={className}>{extra && <div className="mb-5">{extra}</div>}{children}</div>
  return (
    <div className={`xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-10 xl:items-start ${className}`}>
      <div className="min-w-0">{extra && <div className="xl:hidden mb-5">{extra}</div>}{children}</div>
      <aside aria-label="Publicidad" className="hidden xl:flex xl:flex-col xl:gap-5 sticky top-24">
        {extra}
        <AdBanner />
      </aside>
    </div>
  )
}
