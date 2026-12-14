// QUÉ HACE: inicio de sesión. El administrador pasa además por el código del celular.
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import MarcoSesion from '../../components/MarcoSesion'
import { destino } from './inicioPorRol'

export default function Login() {
  const { guardar } = useSesion()
  const navegar = useNavigate()
  const lugar = useLocation()
  const { error, ocupado, ejecutar } = useAccion()

  function entrar(evento) {
    const cuerpo = leerFormulario(evento)
    ejecutar(async () => {
      const datos = await pedir('/auth/login', { metodo: 'POST', cuerpo })
      guardar(datos) // trae el token CSRF nuevo
      navegar(datos.requiereMfa ? '/mfa' : destino(datos.usuario.rol, lugar.state?.desde))
    })
  }

  return (
    <MarcoSesion saludo="Bienvenido de nuevo" traje="audifonos">
    <form onSubmit={entrar} className="flex flex-col gap-4">
      <h1>Entrar</h1>
      <Campo etiqueta="Usuario" name="usuario" required maxLength={30} autoComplete="username" />
      <Campo etiqueta="Contraseña" name="clave" type="password" required maxLength={100} autoComplete="current-password" />
      <Alerta error={error} />
      <button className="btn" disabled={ocupado}>Entrar</button>
      <p className="text-sm">¿No tiene cuenta? <Link to="/registro" className="underline">Regístrese</Link></p>
    </form>
    </MarcoSesion>
  )
}
