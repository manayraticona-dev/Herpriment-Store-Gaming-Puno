// QUÉ HACE: si no tienes sesión o el rol, no muestra la pantalla.
// CÓMO EXPLICARLO: "esto solo esconde pantallas; quien manda es el backend (401 y 403)".
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSesion } from '../contexto/SesionContext'

export default function RutaProtegida({ roles }) {
  const { usuario } = useSesion()
  const lugar = useLocation()
  if (!usuario) return <Navigate to="/login" replace state={{ desde: lugar.pathname }} />
  if (!roles.includes(usuario.rol)) return <p>No tiene permiso para ver esta pantalla.</p>
  return <Outlet />
}
