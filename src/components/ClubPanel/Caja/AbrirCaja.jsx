import { useState } from 'react'
import { api } from '../../../utils/api'
import { MoneyInput } from '../../Friendly/parts'
import Btn from '../../shared/Btn'
import ModalShell from './ModalShell'

// Abrir una caja: el fondo arranca con lo que quedó en el último cierre
export default function AbrirCaja({ club, register, onClose, onDone }) {
  const [fondo, setFondo] = useState(register.suggested_float ? String(register.suggested_float) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setSaving(true); setError(null)
    try {
      onDone(await api.clubs.cash.open(club.id, { register_id: register.id, opening_float: fondo === '' ? 0 : Number(fondo) }), 'Caja abierta')
    } catch (e2) { setError(e2.message); setSaving(false) }
  }

  return (
    <ModalShell title={`Abrir ${register.name}`} sub="Contá el efectivo con el que arrancás." onClose={onClose} onSubmit={submit}>
      <MoneyInput id="abrir-fondo" label="Fondo inicial en efectivo" value={fondo} onChange={setFondo} />
      <p className="m-0 -mt-2 text-[13px] text-secondary">Queda registrado quién la abrió y a qué hora.</p>
      {error && <p role="alert" className="m-0 text-[13px] text-danger">{error}</p>}
      <div className="flex gap-2">
        <Btn type="button" className="flex-1 min-h-12" onClick={onClose}>Cancelar</Btn>
        <Btn type="submit" variant="primary" className="flex-[2] min-h-12" loading={saving}>Abrir caja</Btn>
      </div>
    </ModalShell>
  )
}
