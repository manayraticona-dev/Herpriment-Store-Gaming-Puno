// QUÉ HACE: panel del encargado de tienda: garantías por autorizar (A7) y trabajadores en prueba (A5).
// CÓMO EXPLICARLO: "durante 30 días un trabajador nuevo no da descuentos y el supervisor revisa sus
//   ventas, anulaciones y descuentos. Los datos salen de la vista V_RPT_OPERACIONES_EN_PRUEBA".
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { soloFecha } from '../../formato'
import { useDatos } from '../../hooks/useDatos'
import Alerta from '../../components/Alerta'
import Insignia from '../../components/Insignia'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Panel() {
  const [pagina, setPagina] = useState(1)
  const lista = useDatos(`/supervisor/en-prueba?pagina=${pagina}`)
  const garantias = useDatos('/garantias?estado=PROCEDE') // F11: el técnico ya confirmó la falla; falta su firma
  return (
    <>
      <div className="flex items-center gap-3">
        <Mascota pose="lupa" className="h-24 shrink-0" />
        <div>
          <h1>Panel del supervisor</h1>
          <p className="text-sm">Lo que espera su firma y lo que hacen los trabajadores en prueba.</p>
        </div>
      </div>
      <section className="tarjeta mb-4">
        <h2>Garantías por autorizar ({garantias.datos?.total ?? '…'})</h2>
        <p className="text-sm">El técnico confirmó la falla de fábrica. Usted autoriza el cambio por otro igual (no se devuelve dinero).</p>
        <Alerta error={garantias.error} />
        <Tabla
          clave="id_reclamo"
          filas={garantias.datos?.datos}
          vacio="No hay garantías esperando su autorización."
          columnas={[
            ['N.°', (r) => r.id_reclamo],
            ['Boleta', (r) => r.numero_boleta],
            ['Producto', (r) => r.producto],
            ['Técnico', (r) => r.tecnico],
            ['Estado', (r) => <Insignia valor={r.estado} />],
            ['', () => <Link to="/trabajo/garantias" className="btn-sec">Ir a autorizar</Link>],
          ]}
        />
      </section>
      <h2>Trabajadores en prueba</h2>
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
