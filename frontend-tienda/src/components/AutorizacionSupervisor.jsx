// QUÉ HACE: ventana "Llame al supervisor": pide su usuario y su clave para aprobar algo delicado.
// POR QUÉ ASÍ: separación de funciones (A3, A4): quien opera no se aprueba a sí mismo.
// CÓMO EXPLICARLO: "como en una tienda real: el supervisor viene y escribe su clave. La clave viaja
//   al servidor, que la verifica; esta pantalla nunca la guarda ni decide nada".
import { useEffect, useRef } from 'react'
import { leerFormulario } from '../hooks/useAccion'
import Alerta from './Alerta'
import { Campo } from './Campo'
import Mascota from './Mascota'

// motivo: qué se está aprobando · alAutorizar({ usuario, clave }) · alCancelar()
export default function AutorizacionSupervisor({ motivo, error, ocupado, alAutorizar, alCancelar }) {
  const ventana = useRef(null)

  // <dialog> es la ventana emergente del navegador: showModal() la abre y bloquea el fondo
  useEffect(() => {
    const dialogo = ventana.current
    dialogo.showModal()
    return () => dialogo.close()
  }, [])

  function enviar(evento) {
    const { usuario, clave } = leerFormulario(evento)
    alAutorizar({ usuario, clave })
  }

  return (
    <dialog ref={ventana} onCancel={alCancelar} className="tarjeta m-auto w-full max-w-sm backdrop:bg-black/50">
      <form onSubmit={enviar} className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <Mascota pose="senala" className="h-20 shrink-0" />
          <div>
            <h2>Llame al supervisor</h2>
            <p className="text-sm">{motivo}</p>
          </div>
        </div>
        <Campo etiqueta="Usuario del supervisor" name="usuario" required maxLength={30} autoComplete="off" />
        <Campo etiqueta="Clave del supervisor" name="clave" type="password" required maxLength={100} autoComplete="off" />
        <p className="text-suave text-xs">Debe ser otra persona: nadie puede aprobarse a sí mismo.</p>
        <Alerta error={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-sec" onClick={alCancelar}>Cancelar</button>
          <button className="btn" disabled={ocupado}>Autorizar</button>
        </div>
      </form>
    </dialog>
  )
}
