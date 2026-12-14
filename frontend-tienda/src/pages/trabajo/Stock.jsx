// QUÉ HACE: consulta de stock (solo lectura, sin costos).
import { useState } from 'react'
import { consulta } from '../../api'
import { legible, soles } from '../../formato'
import { useDatos } from '../../hooks/useDatos'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Stock() {
  const [filtros, setFiltros] = useState({ busqueda: '', pagina: 1 })
  const { datos, error } = useDatos(`/productos${consulta(filtros)}`)
  return (
    <>
      <h1>Stock</h1>
      <div className="mb-3 max-w-sm">
        <Campo etiqueta="Nombre (empieza con) o código" value={filtros.busqueda} onChange={(e) => setFiltros({ busqueda: e.target.value, pagina: 1 })} />
      </div>
      <Alerta error={error} />
      <Tabla
        clave="id_producto"
        filas={datos?.datos}
        columnas={[
          ['Código', (p) => p.codigo],
          ['Producto', (p) => p.nombre],
          ['Plataforma', (p) => legible(p.plataforma)],
          ['Precio', (p) => soles(p.precio_final)],
          ['Stock', (p) => <span className={p.stock <= p.stock_minimo ? 'font-bold text-red-700' : ''}>{p.stock}</span>],
          ['Mínimo', (p) => p.stock_minimo],
        ]}
      />
      <Paginacion datos={datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </>
  )
}
