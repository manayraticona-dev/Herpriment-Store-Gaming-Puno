// QUÉ HACE: portada, mundos por plataforma, ofertas, lo nuevo, noticias y servicio técnico.
// CÓMO EXPLICARLO: "los productos vienen de la base; las noticias, de archivos JSON fijos".
import { Link } from 'react-router-dom'
import { useDatos } from '../../hooks/useDatos'
import { legible } from '../../formato'
import { FAMILIAS, TEMA_DE } from '../../temas/plataformas'
import banners from '../../datos/banners.json'
import noticias from '../../datos/noticias.json'
import lanzamientos from '../../datos/lanzamientos.json'
import Portada from '../../components/Portada'
import TarjetaProducto from '../../components/TarjetaProducto'
import Mascota from '../../components/Mascota'
import Pegatina from '../../components/Pegatina'
import Esqueletos from '../../components/Esqueletos'
import Alerta from '../../components/Alerta'

// "numerada" pone un número grande detrás de cada tarjeta (1 = lo último que llegó)
function Fila({ titulo, adorno, ruta, numerada }) {
  const { datos, error, cargando } = useDatos(ruta)
  return (
    <section className="seccion">
      <h2 className="titulo-seccion"><Pegatina nombre={adorno} className="w-11" /> {titulo}</h2>
      <Alerta error={error} />
      {cargando && <Esqueletos cantidad={3} />}
      {datos?.datos.length === 0 && <p>Pronto habrá productos aquí.</p>}
      <ol className={numerada ? 'ranking' : 'rejilla'}>
        {datos?.datos.map((p, i) => (
          <li key={p.id_producto} className="grid">
            {numerada && <span className="numero" aria-hidden="true">{i + 1}</span>}
            <TarjetaProducto producto={p} />
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function Inicio() {
  const { tecnico } = banners
  return (
    <>
      <Portada />

      <section className="seccion">
        <h2 className="titulo-seccion"><Pegatina nombre="mando" className="w-11" /> ¿Cuál es tu mundo?</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {FAMILIAS.map((f) => (
            <article key={f.tema} data-tema={f.tema} className="mundo">
              <Link to={`/catalogo?plataforma=${f.plataformas[0]}`} className="mundo-escena" aria-label={`Ver ${f.nombre}`}>
                <Mascota traje={f.traje} pose={f.pose} color={f.color} detalle={f.detalle} className="mundo-mascota" />
              </Link>
              <div className="mundo-placa">
                <h3 className="titulo-mundo">{f.nombre}</h3>
                <p className="text-xs opacity-90">{f.lema}</p>
                <p className="mt-2 flex flex-wrap justify-center gap-1.5">
                  {f.plataformas.map((p) => <Link key={p} to={`/catalogo?plataforma=${p}`} className="pastilla">{legible(p)}</Link>)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <Fila titulo="Ofertas" adorno="estrella" ruta="/catalogo/ofertas?limite=6" />
      <Fila titulo="Recién llegados" adorno="gema" ruta="/catalogo?orden=nuevo&limite=4" numerada />

      <section className="seccion">
        <h2 className="titulo-seccion"><Pegatina nombre="rayo" className="w-11" /> Noticias gamer</h2>
        <div className="rejilla">
          {noticias.map((n) => (
            <article key={n.titulo} data-tema={TEMA_DE[n.plataforma]} className="noticia">
              <p className="noticia-banda"><span>{n.etiqueta}</span><span>{legible(n.plataforma)}</span></p>
              <div className="p-4">
                <h3 className="titulo-mundo mb-1">{n.titulo}</h3>
                <p className="text-suave text-sm">{n.texto}</p>
                <p className="text-suave mt-3 text-xs">{n.fecha}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="seccion">
        <h2 className="titulo-seccion"><Pegatina nombre="corazon" className="w-11" /> Próximos lanzamientos</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {lanzamientos.map((l) => (
            <li key={l.titulo} data-tema={TEMA_DE[l.plataforma]} className="lanzamiento">
              <p className="lanzamiento-fecha">{l.fecha}</p>
              <p className="font-semibold">{l.titulo}</p>
              <p className="text-suave text-xs">{legible(l.plataforma)}, {l.etiqueta.toLowerCase()}</p>
            </li>
          ))}
        </ul>
        <p className="text-suave mt-4 text-xs">Fechas aproximadas: pueden cambiar.</p>
      </section>

      <section className="taller">
        <Mascota pose="herramienta" traje="audifonos" color="#1c2142" className="w-40 shrink-0 self-end sm:w-52" />
        <div className="py-8">
          <h2 className="titulo-taller">{tecnico.titulo}</h2>
          <p className="mb-3 max-w-md">{tecnico.texto}</p>
          <p className="aviso mb-4 max-w-md">{tecnico.riesgo}</p>
          <Link to="/servicio-tecnico" className="btn btn-grande">Ver servicios</Link>
        </div>
      </section>
    </>
  )
}
