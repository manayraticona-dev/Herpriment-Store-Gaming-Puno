// QUÉ HACE: ficha de un producto.
import { useParams } from 'react-router-dom'
import { useDatos } from '../../hooks/useDatos'
import TarjetaProducto from '../../components/TarjetaProducto'
import Alerta from '../../components/Alerta'
import { useTema } from '../../hooks/useTema'
import { TEMA_DE } from '../../temas/plataformas'

export default function DetalleProducto() {
  const { id } = useParams()
  const { datos: p, error, cargando } = useDatos(`/catalogo/${encodeURIComponent(id)}`)
  useTema(TEMA_DE[p?.plataforma])
  if (cargando) return <div className="anillo" role="status" aria-label="Cargando" />
  if (!p) return <Alerta error={error} />
  return (
    <div className="grid items-start gap-8 md:grid-cols-[1fr_22rem]">
      <div>
      <h1>{p.nombre}</h1>
      <p className="mb-3">{p.descripcion ?? 'Sin descripción.'}</p>
      <p className="text-suave mb-3 text-sm">Código {p.codigo}</p>
      </div>
      <TarjetaProducto producto={p} />
    </div>
  )
}
