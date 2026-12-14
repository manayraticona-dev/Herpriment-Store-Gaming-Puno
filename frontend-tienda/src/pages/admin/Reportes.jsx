// QUÉ HACE: indicadores y reportes desde las vistas V_RPT_, con barras hechas con CSS.
// CÓMO EXPLICARLO: "la base calcula; la pantalla solo dibuja. Incluye las dos divisiones".
import { useState } from 'react'
import { fecha, legible, soles } from '../../formato'
import { useDatos } from '../../hooks/useDatos'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

// nombre en la API: [título, columna de la etiqueta, columna del número (para las barras)]
const REPORTES = {
  'ventas-diarias': ['Ventas por día', 'dia', 'total'],
  'top-productos': ['Productos más vendidos', 'nombre', 'unidades'],
  'margen-ganancia': ['Margen por categoría y mes', 'categoria', 'margen'],
  'ingresos-servicio': ['Ingresos por servicio y técnico', 'servicio', 'ingreso'],
  'productos-sin-ventas': ['Productos sin ventas'],
  'stock-bajo': ['Stock bajo'],
  'ordenes-pendientes': ['Órdenes pendientes'],
  'clientes-todas-categorias': ['Clientes que compraron en todas las categorías (división)'],
  'tecnicos-todos-servicios': ['Técnicos que hicieron todos los servicios (división)'],
}

const celda = (columna, valor) => (columna.startsWith('fecha') ? fecha(valor) : legible(valor))

function Indicador({ titulo, valor }) {
  return <div className="tarjeta"><p className="text-sm text-suave">{titulo}</p><p className="text-2xl font-bold">{valor ?? '…'}</p></div>
}

// Los tres números de arriba
function Resumen() {
  const dias = useDatos('/admin/reportes/ventas-diarias?limite=1')
  const stock = useDatos('/admin/reportes/stock-bajo?limite=1')
  const pendientes = useDatos('/admin/reportes/ordenes-pendientes?limite=1')
  const ultimo = dias.datos?.datos[0]
  return (
    <div className="rejilla mb-4">
      <Indicador titulo={`Ventas del último día (${ultimo?.dia ?? '—'})`} valor={ultimo && soles(ultimo.total)} />
      <Indicador titulo="Productos con stock bajo" valor={stock.datos?.total} />
      <Indicador titulo="Órdenes sin entregar" valor={pendientes.datos?.total} />
    </div>
  )
}

export default function Reportes() {
  const [elegido, setElegido] = useState('ventas-diarias')
  const [pagina, setPagina] = useState(1)
  const reporte = useDatos(`/admin/reportes/${elegido}?pagina=${pagina}&limite=15`)

  const [, etiqueta, numero] = REPORTES[elegido]
  const filas = reporte.datos?.datos
  const mayor = Math.max(1, ...(numero && filas ? filas.map((f) => Number(f[numero])) : []))
  const columnas = Object.keys(filas?.[0] ?? {}).filter((c) => !c.startsWith('id_'))

  return (
    <>
      <h1>Reportes</h1>
      <Resumen />
      <label className="mb-3 max-w-md">
        Reporte
        <select value={elegido} onChange={(e) => { setElegido(e.target.value); setPagina(1) }}>
          {Object.entries(REPORTES).map(([nombre, [titulo]]) => <option key={nombre} value={nombre}>{titulo}</option>)}
        </select>
      </label>
      <Alerta error={reporte.error} />
      {numero && filas?.map((f, i) => (
        <div key={i} className="mb-1 flex items-center gap-2 text-xs">
          <span className="w-48 shrink-0 truncate">{legible(f[etiqueta])}</span>
          <span className="h-3 rounded bg-indigo-500" style={{ width: `${(Math.max(0, Number(f[numero])) / mayor) * 60}%` }} />
          <span>{f[numero]}</span>
        </div>
      ))}
      <div className="mt-3">
        <Tabla filas={filas} columnas={columnas.map((c) => [legible(c), (f) => celda(c, f[c])])} />
      </div>
      <Paginacion datos={reporte.datos} alCambiar={setPagina} />
    </>
  )
}
