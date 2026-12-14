// QUÉ HACE: confirma el pedido (recojo y pago en tienda). Pide DNI y teléfono la primera vez.
// POR QUÉ ASÍ: el registro es corto y los datos se piden recién cuando hacen falta (FUN-01).
// CÓMO EXPLICARLO: "solo envío producto y cantidad; el precio lo pone la base de datos".
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pedir } from '../../api'
import { useCarrito } from '../../contexto/CarritoContext'
import { soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'

export default function Checkout() {
  const { items, total, vaciar } = useCarrito()
  const perfil = useDatos('/mi-cuenta/perfil')
  const { error, ocupado, ejecutar } = useAccion()
  const [pedido, setPedido] = useState(null)

  function completar(evento) {
    const cuerpo = leerFormulario(evento)
    ejecutar(async () => {
      await pedir('/mi-cuenta/datos-pedido', { metodo: 'PUT', cuerpo })
      perfil.recargar()
    })
  }

  const confirmar = () => ejecutar(async () => {
    const lineas = items.map(({ idProducto, cantidad }) => ({ idProducto, cantidad }))
    setPedido(await pedir('/mi-cuenta/pedidos', { metodo: 'POST', cuerpo: { items: lineas } }))
    vaciar()
  })

  if (pedido) {
    return (
      <div className="tarjeta max-w-lg">
        <h1>Pedido N.° {pedido.id_pedido} registrado</h1>
        <p>Queda <b>pendiente</b>. Recójalo y páguelo en la tienda. Total: {soles(pedido.total)}</p>
        <Link to="/mi-cuenta" className="btn mt-3 inline-block">Ver mis pedidos</Link>
      </div>
    )
  }
  if (!items.length) return <p>Su carrito está vacío. <Link to="/catalogo" className="underline">Ir al catálogo</Link></p>

  return (
    <div className="max-w-lg">
      <h1>Confirmar pedido</h1>
      <Alerta error={error || perfil.error} />
      {perfil.datos && !perfil.datos.tiene_dni ? (
        <form onSubmit={completar} className="tarjeta flex flex-col gap-2">
          <h2>Tus datos para recoger el pedido</h2>
          <Campo etiqueta="DNI" name="dni" required pattern="[0-9]{8}" title="8 dígitos" maxLength={8} inputMode="numeric" />
          <Campo etiqueta="Teléfono" name="telefono" required pattern="9[0-9]{8}" title="9 dígitos que empiezan en 9" maxLength={9} inputMode="numeric" />
          <button className="btn" disabled={ocupado}>Guardar datos</button>
        </form>
      ) : (
        <div className="tarjeta">
          <ul className="mb-2 text-sm">
            {items.map((i) => <li key={i.idProducto}>{i.cantidad} × {i.nombre} — {soles(i.precio * i.cantidad)}</li>)}
          </ul>
          <p className="mb-3"><b>Total referencial: {soles(total)}</b> · Recojo y pago en tienda.</p>
          <button type="button" className="btn" disabled={ocupado || !perfil.datos} onClick={confirmar}>Confirmar pedido</button>
        </div>
      )}
    </div>
  )
}
