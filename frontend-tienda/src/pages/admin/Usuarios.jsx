// QUÉ HACE: crea trabajadores (30 días en prueba) y los bloquea, activa o da de alta antes de tiempo.
// CÓMO EXPLICARLO: "el secreto del celular de un admin se muestra una sola vez".
import { useState } from 'react'
import { pedir } from '../../api'
import { fecha, soloFecha } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

// En prueba = tiene fecha y todavía no pasó (el día final cuenta completo)
const enPrueba = (u) => Boolean(u.en_prueba_hasta) && new Date(`${u.en_prueba_hasta}T23:59:59`) >= new Date()
const bloqueado = (u) => Boolean(u.bloqueado_hasta) && new Date(u.bloqueado_hasta) > new Date()

export default function Usuarios() {
  const [pagina, setPagina] = useState(1)
  const [secreto, setSecreto] = useState('')
  const lista = useDatos(`/admin/usuarios?pagina=${pagina}`)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function crear(evento) {
    const cuerpo = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      const { secretoTotp } = await pedir('/admin/usuarios', { metodo: 'POST', cuerpo })
      setSecreto(secretoTotp ?? '')
      formulario.reset()
      lista.recargar()
    }, 'Usuario creado')
  }

  const cambiar = (id, accion) => ejecutar(async () => {
    await pedir(`/admin/usuarios/${id}/estado`, { metodo: 'PATCH', cuerpo: { accion } })
    lista.recargar()
  }, 'Cambio guardado')

  const terminarPrueba = (id) => ejecutar(async () => {
    await pedir(`/admin/usuarios/${id}/terminar-prueba`, { metodo: 'PATCH' })
    lista.recargar()
  }, 'Prueba terminada: ya puede dar descuentos')

  return (
    <>
      <h1>Usuarios</h1>
      <form onSubmit={crear} className="tarjeta mb-3 grid items-end gap-2 sm:grid-cols-5">
        <Campo etiqueta="Usuario" name="usuario" required pattern="[a-z0-9_.]{4,30}" title="4 a 30: minúsculas, números, punto o guion bajo" autoComplete="off" />
        <Campo etiqueta="Nombre completo" name="nombre" required maxLength={100} />
        <Campo etiqueta="Contraseña" name="clave" type="password" required minLength={8} pattern="(?=.*[A-Za-z])(?=.*[0-9]).{8,100}" title="Mínimo 8, con letra y número" autoComplete="new-password" />
        <Lista etiqueta="Rol" name="rol" opciones={['VENDEDOR', 'SUPERVISOR', 'ALMACENERO', 'TECNICO', 'ADMIN']} />
        <button className="btn" disabled={ocupado}>Crear</button>
      </form>
      {secreto && <p className="tarjeta mb-3">Clave para Google Authenticator (anótela ahora, no se vuelve a mostrar): <code className="font-bold">{secreto}</code></p>}
      <Alerta error={error || lista.error} aviso={aviso} />
      <Tabla
        clave="id_usuario"
        filas={lista.datos?.datos}
        columnas={[
          ['Usuario', (u) => u.nombre_usuario],
          ['Nombre', (u) => u.nombre],
          ['Rol', (u) => <>{u.rol}{enPrueba(u) && <span className="block text-xs text-amber-700">En prueba hasta {soloFecha(u.en_prueba_hasta)}</span>}</>],
          ['Activo', (u) => (u.activo ? 'Sí' : 'No')],
          ['Bloqueado hasta', (u) => (bloqueado(u) ? fecha(u.bloqueado_hasta) : '—')],
          ['', (u) => (
            <div className="flex gap-2">
              <button type="button" className="btn-sec" onClick={() => cambiar(u.id_usuario, bloqueado(u) ? 'DESBLOQUEAR' : 'BLOQUEAR')}>{bloqueado(u) ? 'Desbloquear' : 'Bloquear'}</button>
              <button type="button" className="btn-sec" onClick={() => cambiar(u.id_usuario, u.activo ? 'DESACTIVAR' : 'ACTIVAR')}>{u.activo ? 'Desactivar' : 'Activar'}</button>
              {enPrueba(u) && <button type="button" className="btn-sec" onClick={() => terminarPrueba(u.id_usuario)}>Terminar prueba</button>}
            </div>
          )],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={setPagina} />
    </>
  )
}
