// QUÉ HACE: boleta imprimible. Los totales e IGV vienen calculados por la base.
import { fecha, legible, soles, TEXTO_BOLETA } from '../formato'
import Tabla from './Tabla'
import Insignia from './Insignia'

export default function Boleta({ venta }) {
  return (
    <section className="tarjeta max-w-2xl">
      <h2>Herpriment Store Gaming Puno</h2>
      <p>Boleta <b>{venta.numero_boleta}</b> <Insignia valor={venta.estado} /></p>
      <p className="text-sm">{fecha(venta.fecha)} · Cliente: {venta.cliente} ({venta.dni}) · Atendió: {venta.vendedor} · {legible(venta.metodo_pago)}</p>
      <Tabla
        clave="id_producto"
        filas={venta.lineas}
        columnas={[
          ['Producto', (l) => l.nombre],
          ['Cant.', (l) => l.cantidad],
          ['Precio', (l) => soles(l.precio_unitario)],
          ['Desc.', (l) => <>{soles(l.descuento)}{l.autorizo_descuento && <span className="block text-xs">Autorizó: {l.autorizo_descuento}</span>}</>],
          ['Subtotal', (l) => soles(l.subtotal)],
        ]}
      />
      <p className="mt-2 text-right text-sm">Op. gravada {soles(venta.op_gravada)} · IGV 18% {soles(venta.igv)}</p>
      <p className="text-right text-lg font-bold">Total {soles(venta.total)}</p>
      <p className="mt-2 border-t border-dashed pt-2 text-center text-xs">{TEXTO_BOLETA}</p>
      {venta.motivo_anulacion && <p className="text-sm text-red-700">Anulada: {venta.motivo_anulacion}{venta.autorizo_anulacion && ` · Aprobó: ${venta.autorizo_anulacion}`}</p>}
      <button type="button" className="btn no-imprimir mt-2" onClick={() => window.print()}>Imprimir</button>
    </section>
  )
}
