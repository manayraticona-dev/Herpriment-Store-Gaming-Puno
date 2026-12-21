// QUÉ HACE: pie de página con dirección, horario y redes (enlaces de ejemplo).
import { Clock, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'
import Mascota from './Mascota'

export default function Pie() {
  return (
    <footer className="no-imprimir pie">
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 text-sm sm:grid-cols-3">
        <div className="flex items-center gap-3">
          <Mascota className="h-20 w-18 shrink-0" />
          <p><span className="marca">Herpriment<small>Store Gaming Puno</small></span></p>
        </div>
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-2"><MapPin size={16} aria-hidden="true" /> Jr. Leoncio Prado 680, Puno, Perú</p>
          <p className="flex items-center gap-2"><Clock size={16} aria-hidden="true" /> Lunes a sábado, 9:00 a 20:00</p>
          <p><Link to="/privacidad" className="underline">Política de privacidad</Link></p>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          {['Facebook', 'Instagram', 'WhatsApp'].map((red) => (
            <a key={red} className="red" href={`https://example.com/${red.toLowerCase()}`} rel="noreferrer" target="_blank" title="Enlace de ejemplo">{red}</a>
          ))}
        </div>
      </div>
    </footer>
  )
}
