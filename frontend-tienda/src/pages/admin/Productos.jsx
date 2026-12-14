// QUÉ HACE: alta, edición y activación de productos, con costo y margen (solo admin).
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { CATEGORIAS, CONDICIONES, FORMATOS, legible, PLATAFORMAS, soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

const PRECIO = { type: 'number', min: 0, step: '0.01' }

// Sirve para crear (editado = null) y para editar
function FormularioProducto({ editado, ocupado, alGuardar, alCancelar }) {
  const p = editado ?? {}
  return (
    <form onSubmit={alGuardar} className="tarjeta mb-3 grid items-end gap-2 sm:grid-cols-4">
      <h2 className="sm:col-span-4">{editado ? `Editar ${editado.codigo}` : 'Nuevo producto'}</h2>
      <Campo etiqueta="Código" name="codigo" defaultValue={p.codigo} required pattern="[A-Z]{3}[0-9]{3,7}" title="3 mayúsculas y 3 a 7 números, ej. CON001" maxLength={10} />
      <Campo etiqueta="Nombre" name="nombre" defaultValue={p.nombre} required maxLength={100} />
      <Lista etiqueta="Categoría" name="categoria" opciones={CATEGORIAS} defaultValue={p.categoria} />
      <Lista etiqueta="Plataforma" name="plataforma" opciones={PLATAFORMAS} defaultValue={p.plataforma} />
      <Lista etiqueta="Condición" name="condicion" opciones={CONDICIONES} defaultValue={p.condicion} />
      <Lista etiqueta="Formato" name="formato" opciones={FORMATOS} defaultValue={p.formato} />
      <Campo etiqueta="Precio de compra" name="precioCompra" defaultValue={p.precio_compra} required {...PRECIO} />
      <Campo etiqueta="Precio de venta" name="precioVenta" defaultValue={p.precio_venta} required {...PRECIO} />
      <Campo etiqueta="Precio de oferta (opcional)" name="precioOferta" defaultValue={p.precio_oferta ?? ''} {...PRECIO} />
      <Campo etiqueta="Stock mínimo" name="stockMinimo" type="number" min={0} defaultValue={p.stock_minimo ?? 1} required />
      <Campo etiqueta="Descripción" name="descripcion" defaultValue={p.descripcion ?? ''} maxLength={300} />
      <div className="flex gap-2">
        <button className="btn" disabled={ocupado}>Guardar</button>
        {editado && <button type="button" className="btn-sec" onClick={alCancelar}>Cancelar</button>}
      </div>
    </form>
  )
}

export default function Productos() {
  const [filtros, setFiltros] = useState({ busqueda: '', pagina: 1 })
  const [editado, setEditado] = useState(null)
  const lista = useDatos(`/admin/productos${consulta(filtros)}`)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function guardar(evento) {
    const cuerpo = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      await pedir(editado ? `/admin/productos/${editado.id_producto}` : '/admin/productos', { metodo: editado ? 'PUT' : 'POST', cuerpo })
      setEditado(null)
      formulario.reset()
      lista.recargar()
    }, 'Producto guardado')
  }

  const activar = (p) => ejecutar(async () => {
    await pedir(`/admin/productos/${p.id_producto}/estado`, { metodo: 'PATCH', cuerpo: { activo: !p.activo } })
    lista.recargar()
  }, 'Cambio guardado')

  return (
    <>
      <h1>Productos</h1>
      <FormularioProducto key={editado?.id_producto ?? 'nuevo'} editado={editado} ocupado={ocupado} alGuardar={guardar} alCancelar={() => setEditado(null)} />
      <Alerta error={error || lista.error} aviso={aviso} />
      <div className="mb-2 max-w-sm">
        <Campo etiqueta="Buscar (el nombre empieza con)" value={filtros.busqueda} onChange={(e) => setFiltros({ busqueda: e.target.value, pagina: 1 })} />
      </div>
      <Tabla
        clave="id_producto"
        filas={lista.datos?.datos}
        columnas={[
          ['Código', (p) => p.codigo],
          ['Producto', (p) => `${p.nombre} (${legible(p.plataforma)})`],
          ['Costo', (p) => soles(p.precio_compra)],
          ['Venta', (p) => soles(p.precio_venta)],
          ['Oferta', (p) => (p.precio_oferta ? soles(p.precio_oferta) : '—')],
          ['Margen', (p) => `${soles(p.margen)} (${p.margen_pct}%)`],
          ['Stock', (p) => p.stock],
          ['Activo', (p) => (p.activo ? 'Sí' : 'No')],
          ['', (p) => (
            <div className="flex gap-2">
              <button type="button" className="btn-sec" onClick={() => { setEditado(p); window.scrollTo(0, 0) }}>Editar</button>
              <button type="button" className="btn-sec" onClick={() => activar(p)}>{p.activo ? 'Desactivar' : 'Activar'}</button>
            </div>
          )],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </>
  )
}
