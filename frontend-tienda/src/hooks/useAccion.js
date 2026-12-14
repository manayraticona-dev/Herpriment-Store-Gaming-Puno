// QUÉ HACE: ejecuta un guardado y muestra "ocupado", el error o el aviso de éxito.
import { useState } from 'react'

export function useAccion() {
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function ejecutar(trabajo, mensaje = '') {
    setError('')
    setAviso('')
    setOcupado(true)
    try {
      await trabajo()
      setAviso(mensaje)
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false) // así no se puede pulsar dos veces el mismo botón
    }
  }

  return { error, aviso, ocupado, ejecutar }
}

// Lee los campos de un formulario como objeto { nombre: valor }
export function leerFormulario(evento) {
  evento.preventDefault()
  return Object.fromEntries(new FormData(evento.target))
}
