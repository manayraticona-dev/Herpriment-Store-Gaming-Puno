// QUÉ HACE: registro rápido del comprador; al terminar queda con sesión iniciada.
// POR QUÉ ASÍ: se valida aquí y otra vez en el servidor (FUN-02).
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import MarcoSesion from '../../components/MarcoSesion'
import { destino } from './inicioPorRol'

const CLAVE = { type: 'password', required: true, minLength: 8, maxLength: 100, pattern: '(?=.*[A-Za-z])(?=.*[0-9]).{8,100}', title: 'Mínimo 8, con al menos una letra y un número', autoComplete: 'new-password' }

export default function Registro() {
  const { guardar } = useSesion()
  const navegar = useNavigate()
  const lugar = useLocation()
  const { error, ocupado, ejecutar } = useAccion()

  function registrar(evento) {
    const { confirmacion, aceptaDatos, ...resto } = leerFormulario(evento)
    // La casilla marcada llega como 'on'; sin marcar no llega. Se envía true o false (Ley 29733).
    const cuerpo = { ...resto, aceptaDatos: aceptaDatos === 'on' }
    ejecutar(async () => {
      if (cuerpo.clave !== confirmacion) throw new Error('Las contraseñas no coinciden')
      const datos = await pedir('/auth/registro', { metodo: 'POST', cuerpo })
      guardar(datos)
      navegar(destino('CLIENTE', lugar.state?.desde))
    })
  }

  return (
    <MarcoSesion saludo="Únete a la partida" traje="estrellas" pose="celebra">
    <form onSubmit={registrar} className="grid gap-3 sm:grid-cols-2">
      <h1 className="sm:col-span-2">Crear cuenta</h1>
      <Campo etiqueta="Nombres" name="nombres" required maxLength={100} />
      <Campo etiqueta="Apellidos" name="apellidos" required maxLength={100} />
      <Campo etiqueta="Usuario" name="usuario" required pattern="[a-z0-9_.]{4,30}" title="4 a 30: minúsculas, números, punto o guion bajo" maxLength={30} autoComplete="username" />
      <Campo etiqueta="Correo" name="correo" type="email" required maxLength={100} />
      <Campo etiqueta="Contraseña" name="clave" {...CLAVE} />
      <Campo etiqueta="Repita la contraseña" name="confirmacion" {...CLAVE} />
      <label className="flex-row items-start gap-2 sm:col-span-2">
        <input type="checkbox" name="aceptaDatos" required />
        <span>Acepto que Herpriment Store use mis datos personales para mis compras, reparaciones y garantías. <Link to="/privacidad" className="underline">Leer la política de privacidad</Link></span>
      </label>
      <div className="sm:col-span-2"><Alerta error={error} /></div>
      <button className="btn sm:col-span-2" disabled={ocupado}>Registrarme</button>
    </form>
    </MarcoSesion>
  )
}
