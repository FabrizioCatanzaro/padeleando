import { Navigate, useParams } from 'react-router-dom'

// Los datos del club se editan en el panel
export default function ClubEditView() {
  const { id } = useParams()
  return <Navigate to={`/club/${id}/panel?tab=config&sec=datos`} replace />
}
