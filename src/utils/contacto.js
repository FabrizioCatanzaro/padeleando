// Canales de contacto de Padeleando, compartidos por Ayuda y el pedido del plan Club
export const PADELEANDO_WHATSAPP = 'https://wa.me/5491125031107'
export const PADELEANDO_MAIL = 'soporte@padeleando.ar'

export const whatsappConTexto = (texto) => `${PADELEANDO_WHATSAPP}?text=${encodeURIComponent(texto)}`
