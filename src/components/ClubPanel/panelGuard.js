import { createContext, useContext, useEffect } from 'react'

export const PanelGuardContext = createContext(null)

// Avisa al panel si la sección tiene cambios sin guardar
export function usePanelDirty(dirty) {
  const ctx = useContext(PanelGuardContext)
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    ctx?.setDirty(true)
    return () => { window.removeEventListener('beforeunload', warn); ctx?.setDirty(false) }
  }, [dirty, ctx])
}

export function usePanelGuard() {
  return useContext(PanelGuardContext)?.guard ?? ((fn) => fn())
}
