// QUÉ HACE: al abrir la web pregunta quién está conectado y guarda el token CSRF.
// POR QUÉ ASÍ: la sesión vive en el servidor; el navegador solo la consulta (SEC-01).
// CÓMO EXPLICARLO: "la contraseña y la sesión nunca se guardan en el navegador".
import { useCallback, useEffect, useState } from 'react'
import { pedir, ponerToken } from '../api'
import { SesionContext } from './SesionContext'

export default function SesionProvider({ children }) {
  const [usuario, setUsuario] = useState(undefined) // undefined = todavía no sabemos
  const [error, setError] = useState('')

  // Lo que responden /sesion, /login, /mfa y /registro
  const guardar = useCallback((datos) => {
    ponerToken(datos.csrfToken)
    setUsuario(datos.usuario ?? null)
  }, [])

  const cargar = useCallback(
    () => pedir('/auth/sesion').then(guardar).catch((e) => setError(e.message)),
    [guardar],
  )

  useEffect(() => {
    cargar()
    window.addEventListener('sesion-vencida', cargar)
    return () => window.removeEventListener('sesion-vencida', cargar)
  }, [cargar])

  async function salir() {
    await pedir('/auth/logout', { metodo: 'POST' })
    await cargar() // pide un token nuevo, ya sin usuario
  }

  if (error) return <p className="p-6 text-red-700">No hay conexión con la API: {error}. ¿Está corriendo npm run dev en api-tienda?</p>
  if (usuario === undefined) return <p className="p-6">Cargando…</p>
  return <SesionContext value={{ usuario, guardar, salir }}>{children}</SesionContext>
}
