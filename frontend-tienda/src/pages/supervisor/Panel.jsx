// QUÉ HACE: panel del encargado de tienda: garantías por autorizar (A7), conteos por aprobar (A9),
//   cierres de caja con diferencia (A8), equipos por abandonar (A11) y trabajadores en prueba (A5).
// CÓMO EXPLICARLO: "durante 30 días un trabajador nuevo no da descuentos y el supervisor revisa sus
//   ventas, anulaciones y descuentos. Los datos salen de la vista V_RPT_OPERACIONES_EN_PRUEBA".
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { pedir } from '../../api'
import { DIAS_PARA_ABANDONAR, fecha, soles, soloFecha } from '../../formato'
import { useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import Alerta from '../../components/Alerta'
import ConfirmarAccion from '../../components/ConfirmarAccion'
import Insignia from '../../components/Insignia'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Panel() {
  const [pagina, setPagina] = useState(1)
  const lista = useDatos(`/supervisor/en-prueba?pagina=${pagina}`)
  const garantias = useDatos('/garantias?estado=PROCEDE') // F11: el técnico ya confirmó la falla; falta su firma
  const conteos = useDatos('/almacen/conteos?estado=EN_CURSO') // F12: el almacenero contó; falta su aprobación
  const cajas = useDatos('/supervisor/diferencias-caja?limite=5') // F12: cierres que no cuadraron
  const esperando = useDatos('/supervisor/por-abandonar?limite=8') // F13: equipos LISTO que nadie recoge
  const abandono = useAccion()

  const marcarAbandonado = (id) => abandono.ejecutar(async () => {
    await pedir(`/ordenes/${id}/abandonar`, { metodo: 'PATCH' })
    esperando.recargar()
  }, 'Orden marcada como abandonada')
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
      <section className="tarjeta mb-4">
        <h2>Conteos de inventario por aprobar ({conteos.datos?.total ?? '…'})</h2>
        <p className="text-sm">Si aprueba, el stock se ajusta con las diferencias. Quien contó no puede aprobar su propio conteo.</p>
        <Alerta error={conteos.error} />
        <Tabla
          clave="id_conteo"
          filas={conteos.datos?.datos}
          vacio="No hay conteos esperando su aprobación."
          columnas={[
            ['N.°', (c) => c.id_conteo],
            ['Fecha', (c) => fecha(c.fecha)],
            ['Contó', (c) => c.contador],
            ['Productos', (c) => c.lineas],
            ['Con diferencia', (c) => c.con_diferencia],
            ['', (c) => <Link to={`/almacen/conteo?ver=${c.id_conteo}`} className="btn-sec">Revisar</Link>],
          ]}
        />
      </section>
      <section className="tarjeta mb-4">
        <h2>Cierres de caja con diferencia</h2>
        <p className="text-sm">Los últimos turnos que no cuadraron. Una diferencia de más de S/ 5.00 solo se cierra con la firma de un supervisor.</p>
        <Alerta error={cajas.error} />
        <Tabla
          clave="id_turno"
          filas={cajas.datos?.datos}
          vacio="Todas las cajas cuadraron."
          columnas={[
            ['Turno', (c) => c.id_turno],
            ['Cajero', (c) => c.cajero],
            ['Cierre', (c) => fecha(c.fecha_cierre)],
            ['Esperado', (c) => soles(c.esperado)],
            ['Contado', (c) => soles(c.monto_contado)],
            ['Diferencia', (c) => <b className={Math.abs(c.diferencia) > 5 ? 'text-red-700' : 'text-amber-700'}>{c.diferencia > 0 ? '+' : ''}{soles(c.diferencia)}</b>],
            ['Firmó', (c) => c.supervisor ?? '—'],
            ['Observación', (c) => c.observacion ?? '—'],
          ]}
        />
      </section>
      <section className="tarjeta mb-4">
        <h2>Equipos esperando al cliente ({esperando.datos?.total ?? '…'})</h2>
        <p className="text-sm">Un equipo LISTO se puede marcar como abandonado cuando lleva {DIAS_PARA_ABANDONAR} días o más y ya se avisó al cliente. Los más antiguos van primero.</p>
        <Alerta error={esperando.error || abandono.error} aviso={abandono.aviso} />
        <Tabla
          clave="id_orden"
          filas={esperando.datos?.datos}
          vacio="No hay equipos esperando al cliente."
          columnas={[
            ['N.°', (o) => o.id_orden],
            ['Cliente', (o) => o.cliente],
            ['Equipo', (o) => o.modelo],
            ['Listo desde', (o) => fecha(o.fecha_listo)],
            ['Días', (o) => o.dias_en_listo],
            ['Último aviso', (o) => fecha(o.fecha_ultimo_aviso)],
            ['', (o) => (o.puede_abandonar
              ? <ConfirmarAccion texto="Marcar abandonado" pregunta="¿Marcar este equipo como abandonado?" alConfirmar={() => marcarAbandonado(o.id_orden)} />
              : <Link to="/trabajo/taller" className="btn-sec">Avisar al cliente</Link>)],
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
