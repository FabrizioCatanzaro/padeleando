import { ShoppingBag } from 'lucide-react'
import { formatMoney } from '../../../utils/money'
import { fmtDate } from '../../../utils/bookings'
import Btn from '../../shared/Btn'

// Stock › Compras: las últimas 50 compras, con cómo se pagaron
export default function Compras({ stock, locked, onCompra }) {
  if (!stock.purchases.length) {
    return (
      <div className="rounded-xl border border-dashed border-border-strong p-8 text-center flex flex-col items-center gap-3 max-w-[760px]">
        <ShoppingBag size={28} className="text-dim" aria-hidden="true" />
        <p className="m-0 text-[15px] text-content">Todavía no cargaste compras. Cada compra suma stock y actualiza el costo.</p>
        <Btn variant="primary" className="min-h-11" disabled={locked} onClick={() => onCompra('')}>Cargar la primera</Btn>
      </div>
    )
  }
  return (
    <ul className="list-none m-0 p-0 flex flex-col rounded-xl border border-border-mid overflow-hidden max-w-[760px]">
      {stock.purchases.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3.5 py-3 border-t border-border first:border-t-0 bg-surface">
          <span className="min-w-0 flex-1 basis-56">
            <span className="block text-[15px] font-semibold text-white truncate">{p.supplier_name ?? 'Sin proveedor'}</span>
            <span className="block text-[13px] text-secondary">{fmtDate(p.date)} · {p.items === 1 ? '1 producto' : `${p.items} productos`} · {p.units} u.{p.created_by_name ? ` · ${p.created_by_name.split(' ')[0]}` : ''}</span>
          </span>
          <span className="text-right">
            <span className="block text-[16px] font-bold text-white tabular-nums">{formatMoney(p.total)}</span>
            <span className={`block text-[12px] font-semibold ${p.on_credit ? 'text-premium' : 'text-secondary'}`}>{p.on_credit ? 'A cuenta' : `Pagada${p.register_name ? ` · ${p.register_name}` : ''}${p.method_name ? ` · ${p.method_name}` : ''}`}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
