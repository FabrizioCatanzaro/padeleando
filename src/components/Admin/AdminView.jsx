import { lazy, Suspense } from 'react'
import SectionTabs from '../Shell/SectionTabs'
import { useSummary } from '../../hooks/useSummary'
import { Spinner } from './parts/ui'

const Resumen        = lazy(() => import('./Resumen'))
const Usuarios       = lazy(() => import('./Usuarios'))
const Torneos        = lazy(() => import('./Torneos'))
const Clubes         = lazy(() => import('./Clubes'))
const Notificaciones = lazy(() => import('./Notificaciones'))

const VIEWS = { resumen: Resumen, usuarios: Usuarios, torneos: Torneos, clubes: Clubes, notificaciones: Notificaciones }

export default function AdminView({ tab = 'resumen', section }) {
  const summary = useSummary()
  const tabs = [
    { label: 'Resumen', to: '/admin', end: true, badge: summary?.admin_pending ?? 0 },
    { label: 'Usuarios', to: '/admin/users' },
    { label: 'Torneos', to: '/admin/tournaments' },
    { label: 'Clubes', to: '/admin/clubs' },
    { label: 'Notificaciones', to: '/admin/notifications' },
  ]
  const View = VIEWS[tab] ?? Resumen
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-7 pt-6 sm:pt-8 pb-10">
      <SectionTabs title="Administración" tabs={tabs} />
      <Suspense fallback={<Spinner />}>
        <View section={section} />
      </Suspense>
    </div>
  )
}
