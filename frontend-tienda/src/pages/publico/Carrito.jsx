// QUÉ HACE: el carrito (máximo 5 unidades por producto).
import { Link } from 'react-router-dom'
import { MAXIMO, useCarrito } from '../../contexto/CarritoContext'
import { soles } from '../../formato'
import Tabla from '../../components/Tabla'
import Vacio from '../../components/Vacio'

export default function Carrito() {
  const { items, cambiar, quitar, total } = useCarrito()
  return (
    <>
      <h1>Carrito</h1>
      {!items.length && <Vacio mensaje="Su carrito está vacío." pose="bolsa" />}
      {items.length > 0 && <Tabla
        clave="idProducto"
        filas={items}
        columnas={[
          ['Producto', (i) => i.nombre],
          ['Precio', (i) => soles(i.precio)],
          ['Cantidad', (i) => <input type="number" aria-label={`Cantidad de ${i.nombre}`} className="w-20" min={1} max={MAXIMO} value={i.cantidad} onChange={(e) => cambiar(i.idProducto, Number(e.target.value))} />],
          ['Subtotal', (i) => soles(i.precio * i.cantidad)],
          ['', (i) => <button type="button" className="btn-sec" onClick={() => quitar(i.idProducto)}>Quitar</button>],
        ]}
      />}
      {items.length > 0 && (
        <div className="mt-3 flex items-center justify-end gap-4">
          <b>Total referencial: {soles(total)}</b>
          <Link to="/checkout" className="btn">Continuar con el pedido</Link>
        </div>
      )}
    </>
  )
}
