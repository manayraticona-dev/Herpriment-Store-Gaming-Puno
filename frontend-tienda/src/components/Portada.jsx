// QUÉ HACE: el carrusel grande del inicio. Cambia solo cada 7 segundos.
// CÓMO EXPLICARLO: "un número dice qué diapositiva se ve; un temporizador le suma 1".
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import banners from '../datos/banners.json'
import Paisaje from './Paisaje'
import Mascota from './Mascota'
import Pegatina from './Pegatina'

const ADORNOS = { dia: ['moneda', 'mando'], tarde: ['estrella', 'corazon'], noche: ['gema', 'rayo'] }

export default function Portada() {
  const [actual, setActual] = useState(0)
  const [pausa, setPausa] = useState(false)
  const diapositivas = banners.portada

  useEffect(() => {
    if (pausa || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const reloj = setTimeout(() => setActual((actual + 1) % diapositivas.length), 7000)
    return () => clearTimeout(reloj)
  }, [actual, pausa, diapositivas.length])

  return (
    <section className="portada-tienda" aria-roledescription="carrusel" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)} onFocus={() => setPausa(true)} onBlur={() => setPausa(false)}>
      {diapositivas.map((d, i) => (
        <div key={d.titulo} className={`diapositiva ${i === actual ? 'visible' : ''}`} inert={i !== actual}>
          <Paisaje escena={d.escena} />
          <Pegatina nombre={ADORNOS[d.escena][0]} className="flota absolute top-6 right-[4%] hidden w-20 sm:block" />
          <Pegatina nombre={ADORNOS[d.escena][1]} className="flota absolute top-[38%] right-[40%] hidden w-16 md:block" style={{ animationDelay: '1.2s' }} />
          <Mascota traje={d.traje} pose={d.pose} className="mascota-portada" />
          <div className="relative max-w-xl p-6 pb-52 sm:p-10 sm:pb-52 md:pb-14">
            <h1 className="titulo-portada">{d.titulo}</h1>
            <p className="texto-portada">{d.texto}</p>
            <Link to={d.ruta} className="btn btn-grande">{d.boton}</Link>
          </div>
        </div>
      ))}
      <div className="puntos">
        {diapositivas.map((d, i) => (
          <button key={d.titulo} type="button" aria-label={`Ver: ${d.titulo}`} aria-current={i === actual} onClick={() => setActual(i)} />
        ))}
      </div>
    </section>
  )
}
