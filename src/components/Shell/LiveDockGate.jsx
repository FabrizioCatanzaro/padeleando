import { lazy, Suspense } from 'react'
import { useLocation } from 'react-router-dom'
import { useSummary } from '../../hooks/useSummary'
import { showsBottomNav } from './navConfig'

const LiveDock = lazy(() => import('./LiveDock'))

// Solo se descarga la barra cuando el resumen dice que hay partidos en vivo en tus torneos.
export default function LiveDockGate() {
  const summary = useSummary()
  const { pathname } = useLocation()
  if (!summary?.live || !showsBottomNav(pathname)) return null
  return <Suspense fallback={null}><LiveDock /></Suspense>
}
