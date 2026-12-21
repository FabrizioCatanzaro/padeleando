import Btn from '../shared/Btn'
import { usePanelDirty } from './panelGuard'

// Barra fija abajo: avisa los cambios sin guardar, como en Editar perfil
export default function SaveBar({ dirty, saving, error, onSave, onDiscard, label = 'Guardar' }) {
  usePanelDirty(dirty)
  return (
    <div className="sticky bottom-[calc(12px+env(safe-area-inset-bottom))] z-20 mt-6 rounded-xl border border-border-strong bg-surface/95 backdrop-blur shadow-lg">
      <div className="px-4 py-3 flex items-center gap-3 flex-wrap">
        <div className="min-w-0 flex-1 text-[13px]" aria-live="polite">
          {error
            ? <span role="alert" className="text-danger">{error}</span>
            : dirty
              ? <span className="flex items-center gap-2 text-content"><span aria-hidden="true" className="w-2 h-2 rounded-full bg-brand shrink-0" />Cambios sin guardar</span>
              : <span className="text-secondary">Sin cambios</span>}
        </div>
        {dirty && onDiscard && <Btn onClick={onDiscard} disabled={saving}>Descartar</Btn>}
        <Btn variant="primary" onClick={onSave} loading={saving} disabled={!dirty}>{label}</Btn>
      </div>
    </div>
  )
}
