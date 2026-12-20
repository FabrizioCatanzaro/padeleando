import logo from '../../assets/mercado-pago.svg'
import simbolo from '../../assets/mercado-pago-simbolo.svg'

// Archivos oficiales de Mercado Pago. Su manual pide los colores originales sobre blanco: la placa no cambia con el tema.
export default function MercadoPagoLogo({ alto = 18, className = '' }) {
  return (
    <span className={`inline-flex shrink-0 rounded-md bg-photo-ink border border-border ${className}`} style={{ padding: `${Math.round(alto / 4)}px ${Math.round(alto / 2.5)}px` }}>
      <img src={logo} alt="Mercado Pago" width={alto * 4} height={alto} style={{ height: alto, width: alto * 4 }} className="block max-w-none" />
    </span>
  )
}

// Sólo el símbolo, para donde el nombre ya está escrito al lado.
export function MercadoPagoSimbolo({ lado = 36, className = '' }) {
  const ancho = Math.round(lado * 0.74)
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center bg-photo-ink border border-border ${className}`} style={{ width: lado, height: lado, borderRadius: Math.round(lado * 0.28) }}>
      <img src={simbolo} alt="" width={ancho} height={Math.round(ancho * 20 / 29)} className="block max-w-none" />
    </span>
  )
}

export function PagasConMercadoPago({ texto = 'Pagás con', className = '' }) {
  return <span className={`inline-flex items-center gap-2.5 text-[13px] text-soft ${className}`}>{texto} <MercadoPagoLogo /></span>
}
