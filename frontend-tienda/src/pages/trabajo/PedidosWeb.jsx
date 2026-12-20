// QUÉ HACE: bandeja de pedidos web: convertir en venta o cancelar.
// F11: al convertir sale la ventana "Antes de cobrar" con un solo "probado" para todo el pedido.
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { fecha, PAGOS, soles } from '../../formato'
import { useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import ConfirmarAccion from '../../components/ConfirmarAccion'
import ConfirmarEntrega from '../../components/ConfirmarEntrega'
import Insignia from '../../components/Insignia'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function PedidosWeb() {
  const [filtros, setFiltros] = useState({ estado: 'PENDIENTE', pagina: 1 })
  const [elegido, setElegido] = useState(null)
  const [metodoPago, setMetodoPago] = useState('EFECTIVO')
  const [boleta, setBoleta] = useState('')
  const [entrega, setEntrega] = useState(false) // true = se muestra la ventana "Antes de cobrar"
  const lista = useDatos(`/pedidos-web${consulta(filtros)}`)
  const detalle = useDatos(elegido ? `/pedidos-web/${elegido}` : null)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  const actualizar = () => { lista.recargar(); detalle.recargar() }

  const convertir = ({ probado, aceptaPolitica }) => ejecutar(async () => {
    const venta = await pedir(`/pedidos-web/${elegido}/convertir`, { metodo: 'POST', cuerpo: { metodoPago, probado, aceptaPolitica } })
    setEntrega(false)
    setBoleta(`Pedido convertido en la boleta ${venta.numero_boleta} (véala en Ventas)`)
    actualizar()
  })

  const cancelar = (motivo) => ejecutar(async () => {
    await pedir(`/pedidos-web/${elegido}/cancelar`, { metodo: 'PATCH', cuerpo: { motivo } })
    actualizar()
  }, 'Pedido cancelado')

  return (
    <>
      <h1>Pedidos web</h1>
      <div className="mb-3 w-48">
        <Lista etiqueta="Estado" opciones={['PENDIENTE', 'CONVERTIDO', 'CANCELADO']} vacia="Todos" value={filtros.estado} onChange={(e) => setFiltros({ estado: e.target.value, pagina: 1 })} />
      </div>
      <Alerta error={error || lista.error} aviso={aviso || boleta} />
      <Tabla
        clave="id_pedido"
        filas={lista.datos?.datos}
        columnas={[
          ['N.°', (p) => p.id_pedido],
          ['Fecha', (p) => fecha(p.fecha)],
          ['Cliente', (p) => `${p.cliente} (${p.dni ?? '—'})`],
          ['Estado', (p) => <Insignia valor={p.estado} />],
          ['Total', (p) => soles(p.total)],
          ['', (p) => <button type="button" className="btn-sec" onClick={() => { setElegido(p.id_pedido); setBoleta('') }}>Ver</button>],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      {detalle.datos && (
        <div className="tarjeta mt-3">
          <h2>Pedido N.° {detalle.datos.id_pedido} — {detalle.datos.cliente}</h2>
          <ul className="mb-2 text-sm">
            {detalle.datos.lineas.map((l) => <li key={l.id_producto}>{l.cantidad} × {l.nombre} — {soles(l.subtotal)}</li>)}
          </ul>
          <p className="mb-2"><b>Total {soles(detalle.datos.total)}</b></p>
          {detalle.datos.estado.trim() === 'PENDIENTE' && (
            <div className="flex flex-wrap items-end gap-2">
              <Lista etiqueta="Método de pago" opciones={PAGOS} value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} />
              <button type="button" className="btn" disabled={ocupado} onClick={() => setEntrega(true)}>Convertir en venta</button>
              <ConfirmarAccion texto="Cancelar pedido" pregunta="Motivo de la cancelación:" conMotivo alConfirmar={cancelar} />
            </div>
          )}
        </div>
      )}
      {entrega && (
        <ConfirmarEntrega unSoloProbado error={error} ocupado={ocupado} alConfirmar={convertir} alCancelar={() => setEntrega(false)} />
      )}
    </>
  )
}
