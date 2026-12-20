// QUÉ HACE: panel del encargado de tienda. Por ahora: qué hacen los trabajadores que están en prueba (A5).
// CÓMO EXPLICARLO: "durante 30 días un trabajador nuevo no da descuentos y el supervisor revisa sus
//   ventas, anulaciones y descuentos. Los datos salen de la vista V_RPT_OPERACIONES_EN_PRUEBA".
import { useState } from 'react'
import { soloFecha } from '../../formato'
import { useDatos } from '../../hooks/useDatos'
import Alerta from '../../components/Alerta'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Panel() {
  const [pagina, setPagina] = useState(1)
  const lista = useDatos(`/supervisor/en-prueba?pagina=${pagina}`)
  return (
    <>
      <div className="flex items-center gap-3">
        <Mascota pose="lupa" className="h-24 shrink-0" />
        <div>
          <h1>Panel del supervisor</h1>
          <p className="text-sm">Trabajadores en período de prueba: revise sus ventas, anulaciones y descuentos.</p>
        </div>
      </div>
      <Alerta error={lista.error} />
      <Tabla
        clave="id_usuario"
        filas={lista.datos?.datos}
        vacio="No hay trabajadores en prueba."
        columnas={[
          ['Trabajador', (t) => t.trabajador],
          ['Rol', (t) => t.rol],
          ['En prueba hasta', (t) => soloFecha(t.en_prueba_hasta)],
          ['Ventas', (t) => t.ventas],
          ['Anuladas', (t) => t.ventas_anuladas],
          ['Líneas con descuento', (t) => t.lineas_con_descuento],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={setPagina} />
    </>
  )
}
