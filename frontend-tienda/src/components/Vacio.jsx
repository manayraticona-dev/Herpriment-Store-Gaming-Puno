// QUÉ HACE: cuando no hay nada que mostrar, la mascota lo dice y propone qué hacer.
import { Link } from 'react-router-dom'
import Mascota from './Mascota'

export default function Vacio({ mensaje, ruta = '/catalogo', boton = 'Ver catálogo', pose = 'piensa' }) {
  return (
    <div className="tarjeta mx-auto my-6 flex max-w-md flex-col items-center gap-3 text-center">
      <Mascota pose={pose} className="h-44" />
      <p className="text-lg font-semibold">{mensaje}</p>
      <Link to={ruta} className="btn">{boton}</Link>
    </div>
  )
}
