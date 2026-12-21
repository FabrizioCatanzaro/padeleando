import { X } from 'lucide-react'

// Marco de las ventanas de la caja: hoja abajo en celular, centrada en escritorio
export default function ModalShell({ title, sub, onClose, onSubmit, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-1000 flex items-end sm:items-center justify-center bg-photo-shade/75"
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form onSubmit={onSubmit} role="dialog" aria-modal="true" aria-labelledby="caja-modal-t"
        className={`w-full ${wide ? 'sm:max-w-xl' : 'sm:max-w-md'} max-h-[92vh] overflow-y-auto overflow-x-hidden bg-surface border border-border-mid rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(20px+env(safe-area-inset-bottom))] flex flex-col gap-5 [&>*]:shrink-0`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="caja-modal-t" className="m-0 font-condensed font-bold text-[19px] text-white">{title}</h2>
            {sub && <p className="m-0 mt-1 text-[14px] text-secondary">{sub}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Cerrar"
            className="w-10 h-10 shrink-0 rounded-lg border border-border-strong bg-transparent text-content cursor-pointer flex items-center justify-center hover:text-white">
            <X size={16} />
          </button>
        </div>
        {children}
      </form>
    </div>
  )
}
