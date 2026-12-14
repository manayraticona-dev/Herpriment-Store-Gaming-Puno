// QUÉ HACE: segundo paso del administrador: código de 6 dígitos (TOTP, SEC-01).
import { useNavigate } from 'react-router-dom'
import { pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import MarcoSesion from '../../components/MarcoSesion'
import { destino } from './inicioPorRol'

export default function Mfa() {
  const { guardar } = useSesion()
  const navegar = useNavigate()
  const { error, ocupado, ejecutar } = useAccion()

  function verificar(evento) {
    const cuerpo = leerFormulario(evento)
    ejecutar(async () => {
      const datos = await pedir('/auth/mfa', { metodo: 'POST', cuerpo })
      guardar(datos)
      navegar(destino(datos.usuario.rol))
    })
  }

  return (
    <MarcoSesion saludo="Un paso más" traje="visor" pose="piensa">
    <form onSubmit={verificar} className="flex flex-col gap-4">
      <h1>Código de verificación</h1>
      <Campo etiqueta="Código de Google Authenticator" name="codigo" required pattern="[0-9]{6}" title="6 dígitos" maxLength={6} inputMode="numeric" autoComplete="one-time-code" autoFocus />
      <Alerta error={error} />
      <button className="btn" disabled={ocupado}>Verificar</button>
    </form>
    </MarcoSesion>
  )
}
