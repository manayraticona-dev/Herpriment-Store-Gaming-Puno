// QUÉ HACE: la mascota en la esquina, dando consejos según la pantalla y avisando cuando agregas algo.
// CÓMO EXPLICARLO: "mira la dirección de la página y elige sus consejos de un archivo JSON".
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { X } from 'lucide-react'
import { useCarrito } from '../contexto/CarritoContext'
import consejos from '../datos/consejos.json'
import Mascota from './Mascota'

// En pantallas del personal y en el celular empieza callada, para no tapar nada
const debeAbrir = (ruta) => !/^\/(trabajo|admin)/.test(ruta) && window.matchMedia('(min-width: 768px)').matches

export default function Asistente() {
  const { pathname } = useLocation()
  const { items } = useCarrito()
  const total = items.reduce((n, i) => n + i.cantidad, 0)
  const [antes, setAntes] = useState({ pathname, total })
  const [abierto, setAbierto] = useState(() => debeAbrir(pathname))
  const [numero, setNumero] = useState(0)
  const [aviso, setAviso] = useState('')

  // Si cambió la pantalla o el carrito, se ajusta el mensaje
  if (antes.pathname !== pathname || antes.total !== total) {
    setAntes({ pathname, total })
    setNumero(0)
    setAviso(total > antes.total ? `¡Anotado! Ya llevas ${total} en el carrito.` : '')
    if (total > antes.total) setAbierto(true)
    else if (antes.pathname !== pathname) setAbierto(debeAbrir(pathname))
  }

  useEffect(() => {
    if (!abierto) return undefined
    const reloj = setInterval(() => { setNumero((n) => n + 1); setAviso('') }, 9000)
    return () => clearInterval(reloj)
  }, [abierto, pathname])

  const { textos, pose } = consejos.find((c) => pathname.startsWith(c.ruta)) ?? consejos.at(-1)
  const mensaje = aviso || textos[numero % textos.length]

  function tocar() {
    if (abierto) { setNumero(numero + 1); setAviso('') }
    setAbierto(true)
  }

  return (
    <aside className="asistente no-imprimir" aria-label="Consejos">
      {abierto && (
        <div key={mensaje} className="globo">
          <p role="status">{mensaje}</p>
          <button type="button" className="globo-cerrar" aria-label="Ocultar consejos" onClick={() => setAbierto(false)}><X size={14} aria-hidden="true" /></button>
        </div>
      )}
      <button type="button" className="asistente-boton" aria-label="Ver otro consejo" onClick={tocar}>
        <Mascota pose={aviso ? 'celebra' : pose} className="h-full w-full" />
      </button>
    </aside>
  )
}
