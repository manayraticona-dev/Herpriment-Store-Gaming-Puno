// QUÉ HACE: pinta la página completa con el tema de una plataforma.
// CÓMO EXPLICARLO: "pone data-tema en el body y lo quita al salir de la pantalla".
import { useEffect } from 'react'

export function useTema(tema) {
  useEffect(() => {
    if (!tema) return undefined
    document.body.dataset.tema = tema
    return () => { delete document.body.dataset.tema }
  }, [tema])
}
