import { api } from './api'

// Lleva a Mercado Pago a autorizar la cuenta; después vuelve a `back`.
export async function connectMercadoPago(back) {
  const { authorize_url } = await api.payments.connect(back)
  window.location.assign(authorize_url)
}

export const gestionPath = (t) => `/cat/${t.group_id}/torneo/${t.id}?tab=management`
