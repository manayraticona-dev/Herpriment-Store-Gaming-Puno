// QUÉ HACE: pide datos a la API y avisa si están cargando o si hubo error.
// CÓMO EXPLICARLO: "es el useState + useEffect de siempre, escrito una sola vez".
import { useEffect, useState } from 'react'
import { pedir } from '../api'

export function useDatos(ruta) {
  const [respuesta, setRespuesta] = useState({ ruta: null, datos: null, error: '' })
  const [version, setVersion] = useState(0) // sumar 1 = volver a pedir

  useEffect(() => {
    if (!ruta) return undefined
    let vigente = true // evita que una respuesta vieja pise a la nueva
    pedir(ruta)
      .then((datos) => vigente && setRespuesta({ ruta, datos, error: '' }))
      .catch((e) => vigente && setRespuesta({ ruta, datos: null, error: e.message }))
    return () => { vigente = false }
  }, [ruta, version])

  const lista = respuesta.ruta === ruta
  return {
    datos: lista ? respuesta.datos : null,
    error: lista ? respuesta.error : '',
    cargando: Boolean(ruta) && !lista,
    recargar: () => setVersion((v) => v + 1),
  }
}
