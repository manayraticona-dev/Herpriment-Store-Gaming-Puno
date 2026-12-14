// QUÉ HACE: la tarjeta de un producto en el inicio y el catálogo.
import { Link } from 'react-router-dom'
import { ShoppingCart } from 'lucide-react'
import { useCarrito } from '../contexto/CarritoContext'
import { legible, soles } from '../formato'
import { TEMA_DE } from '../temas/plataformas'
import IlustracionProducto from './IlustracionProducto'
import Insignia from './Insignia'

export default function TarjetaProducto({ producto: p }) {
  const { agregar } = useCarrito()
  const descuento = p.precio_oferta ? Math.round((1 - p.precio_oferta / p.precio_venta) * 100) : 0
  return (
    <article data-tema={TEMA_DE[p.plataforma]} className="tarjeta producto flex flex-col gap-2">
      <IlustracionProducto producto={p} />
      <div className="flex flex-wrap gap-1">
        {descuento > 0 && <Insignia valor="OFERTA" texto={`OFERTA -${descuento}%`} />}
        {p.disponibilidad !== 'DISPONIBLE' && <Insignia valor={p.disponibilidad} />}
        {p.condicion === 'USADO' && <Insignia valor="USADO" />}
        {p.formato === 'DIGITAL' && <Insignia valor="DIGITAL" />}
      </div>
      <Link to={`/producto/${p.id_producto}`} className="font-semibold hover:underline">{p.nombre}</Link>
      <p className="text-suave text-sm">{legible(p.categoria)} · {legible(p.plataforma)}</p>
      <p className="mt-auto text-xl font-bold">
        {soles(p.precio_final)}
        {descuento > 0 && <s className="text-suave ml-2 text-sm font-normal">{soles(p.precio_venta)}</s>}
      </p>
      <button type="button" className="btn flex items-center justify-center gap-2" disabled={p.disponibilidad === 'AGOTADO'} onClick={() => agregar(p)}>
        <ShoppingCart size={16} aria-hidden="true" /> Agregar al carrito
      </button>
    </article>
  )
}
