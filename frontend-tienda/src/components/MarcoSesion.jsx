// QUÉ HACE: el marco bonito de Entrar, Registro y Código: saludo a la izquierda, formulario a la derecha.
import { useState } from 'react'
import Mascota from './Mascota'

export default function MarcoSesion({ saludo, traje = 'audifonos', pose = 'saluda', children }) {
  // Mientras se escribe una contraseña, la mascota se tapa los ojos
  const [tapa, setTapa] = useState(false)
  return (
    <div onFocus={(e) => setTapa(e.target.type === 'password')} onBlur={() => setTapa(false)} className="marco">
      <div className="marco-barra"><span>Herpriment Store</span></div>
      <div className="grid gap-6 p-5 sm:p-8 md:grid-cols-[14rem_1fr] md:items-center">
        <div className="text-center">
          <div className="aro"><Mascota traje={tapa ? 'ninguno' : traje} pose={tapa ? 'tapa' : pose} className="h-full w-full scale-125" /></div>
          <p className="saludo">{saludo}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
