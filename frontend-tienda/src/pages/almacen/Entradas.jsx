// QUÉ HACE: ingreso de mercadería: suma stock y actualiza el costo.
// Solo el ALMACENERO registra (A1); el admin ve el historial para revisar y fijar precios.
import { useState } from 'react'
import { pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { fecha, soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Entradas() {
  const { usuario } = useSesion()
  const registra = usuario.rol === 'ALMACENERO'
  const [pagina, setPagina] = useState(1)
  const lista = useDatos(`/almacen/entradas?pagina=${pagina}`)
  const productos = useDatos(registra ? '/productos?limite=100' : null)
  const proveedores = useDatos(registra ? '/almacen/proveedores?limite=100' : null)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function registrar(evento) {
    const cuerpo = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      await pedir('/almacen/entradas', { metodo: 'POST', cuerpo })
      formulario.reset()
      lista.recargar()
    }, 'Entrada registrada: el stock aumentó')
  }

  return (
    <>
      <h1>Entradas de inventario</h1>
      {registra ? (
      <form onSubmit={registrar} className="tarjeta mb-3 grid items-end gap-2 sm:grid-cols-3">
        <label>
          Producto
          <select name="idProducto" required>
            <option value="">Elija</option>
            {productos.datos?.datos.map((p) => <option key={p.id_producto} value={p.id_producto}>{p.codigo} · {p.nombre}</option>)}
          </select>
        </label>
        <label>
          Proveedor
          <select name="idProveedor" required>
            <option value="">Elija</option>
            {proveedores.datos?.datos.filter((p) => p.activo).map((p) => <option key={p.id_proveedor} value={p.id_proveedor}>{p.razon_social}</option>)}
          </select>
        </label>
        <Campo etiqueta="Cantidad" name="cantidad" type="number" min={1} max={100000} required />
        <Campo etiqueta="Costo unitario" name="costoUnitario" type="number" min="0.01" step="0.01" required />
        <Campo etiqueta="Observación" name="observacion" maxLength={200} />
        <button className="btn" disabled={ocupado}>Registrar entrada</button>
      </form>
      ) : <p className="tarjeta mb-3 text-sm">Solo el almacenero registra entradas. Aquí puede revisar quién recibió cada mercadería.</p>}
      <Alerta error={error || lista.error} aviso={aviso} />
      <Tabla
        clave="id_entrada"
        filas={lista.datos?.datos}
        columnas={[
          ['Fecha', (e) => fecha(e.fecha)],
          ['Producto', (e) => `${e.codigo} · ${e.producto}`],
          ['Proveedor', (e) => e.proveedor],
          ['Cantidad', (e) => e.cantidad],
          ['Costo', (e) => soles(e.costo_unitario)],
          ['Total', (e) => soles(e.total)],
          ['Registró', (e) => e.registrado_por],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={setPagina} />
    </>
  )
}
