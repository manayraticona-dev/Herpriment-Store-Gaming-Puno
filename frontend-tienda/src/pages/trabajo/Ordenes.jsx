// QUÉ HACE: lista de órdenes; diagnóstico, precios y cambios de estado.
// POR QUÉ ASÍ: solo aparecen los botones válidos; el servidor y la base lo vuelven a revisar.
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { ESTADOS_ORDEN, fecha, legible, PAGOS, soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Insignia from '../../components/Insignia'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

// Estado actual -> a cuál puede pasar y quién (el diagnóstico tiene su propio formulario)
const PASOS = {
  RECIBIDO: [['CANCELADO', ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
  DIAGNOSTICADO: [['EN_PROCESO', ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN']], ['CANCELADO', ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
  EN_PROCESO: [['LISTO', ['TECNICO', 'ADMIN']]],
  LISTO: [['ENTREGADO', ['VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
}

function Detalle({ orden, alCambiar }) {
  const { usuario } = useSesion()
  const [metodoPago, setMetodoPago] = useState('EFECTIVO')
  const { error, aviso, ocupado, ejecutar } = useAccion()
  const estado = orden.estado.trim()
  const editable = ['TECNICO', 'ADMIN'].includes(usuario.rol) && ['RECIBIDO', 'DIAGNOSTICADO'].includes(estado)
  const pasos = (PASOS[estado] ?? []).filter(([, roles]) => roles.includes(usuario.rol))

  const cambiar = (ruta, cuerpo, mensaje) => ejecutar(async () => {
    await pedir(`/ordenes/${orden.id_orden}${ruta}`, { metodo: 'PATCH', cuerpo })
    alCambiar()
  }, mensaje)

  return (
    <div className="tarjeta mt-3 text-sm">
      <h2>Orden {orden.id_orden} <Insignia valor={estado} /></h2>
      <p>{orden.cliente} · {orden.modelo} ({legible(orden.plataforma)}) · serie {orden.numero_serie}</p>
      <p>Recibida {fecha(orden.fecha_recepcion)} · Técnico: {orden.tecnico}</p>
      <p>Falla: {orden.falla_reportada}</p>
      {!editable && <p>Diagnóstico: {orden.diagnostico ?? '—'}</p>}
      {editable && (
        <form className="my-2 flex flex-col items-start gap-2" onSubmit={(e) => cambiar('/diagnostico', leerFormulario(e), 'Diagnóstico guardado')}>
          <label className="w-full">Diagnóstico<textarea name="diagnostico" required maxLength={500} defaultValue={orden.diagnostico ?? ''} /></label>
          <button className="btn" disabled={ocupado}>Guardar diagnóstico</button>
        </form>
      )}
      <ul>
        {orden.servicios.map((s) => (
          <li key={s.id_tipo_servicio} className="my-1 flex flex-wrap items-center gap-2">
            {s.servicio}: {soles(s.precio_cobrado)}
            {editable && (
              <form className="flex gap-1" onSubmit={(e) => cambiar(`/servicios/${s.id_tipo_servicio}/precio`, leerFormulario(e), 'Precio ajustado')}>
                <input name="precio" type="number" min="0.01" step="0.01" required aria-label={`Nuevo precio de ${s.servicio}`} className="w-28" />
                <button className="btn-sec" disabled={ocupado}>Ajustar precio</button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <p className="my-1"><b>Total {soles(orden.total)}</b></p>
      <div className="flex flex-wrap items-end gap-2">
        {pasos.some(([nuevo]) => nuevo === 'ENTREGADO') && <Lista etiqueta="Método de pago" opciones={PAGOS} value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} />}
        {pasos.map(([nuevo]) => (
          <button key={nuevo} type="button" disabled={ocupado} className={nuevo === 'CANCELADO' ? 'btn-rojo' : 'btn'}
            onClick={() => cambiar('/estado', { estado: nuevo, metodoPago: nuevo === 'ENTREGADO' ? metodoPago : undefined }, 'Estado actualizado')}>
            Pasar a {legible(nuevo)}
          </button>
        ))}
      </div>
      <Alerta error={error} aviso={aviso} />
    </div>
  )
}

export default function Ordenes() {
  const [filtros, setFiltros] = useState({ estado: '', pagina: 1 })
  const [elegida, setElegida] = useState(null)
  const lista = useDatos(`/ordenes${consulta(filtros)}`)
  const detalle = useDatos(elegida ? `/ordenes/${elegida}` : null)

  return (
    <>
      <div className="mb-3 w-48">
        <Lista etiqueta="Estado" opciones={ESTADOS_ORDEN} vacia="Todos" value={filtros.estado} onChange={(e) => setFiltros({ estado: e.target.value, pagina: 1 })} />
      </div>
      <Alerta error={lista.error || detalle.error} />
      <Tabla
        clave="id_orden"
        filas={lista.datos?.datos}
        columnas={[
          ['N.°', (o) => o.id_orden],
          ['Cliente', (o) => o.cliente],
          ['Equipo', (o) => o.modelo],
          ['Técnico', (o) => o.tecnico],
          ['Estado', (o) => <Insignia valor={o.estado} />],
          ['Días', (o) => o.dias_en_taller],
          ['Total', (o) => soles(o.total)],
          ['', (o) => <button type="button" className="btn-sec" onClick={() => setElegida(o.id_orden)}>Ver</button>],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      {detalle.datos && <Detalle key={detalle.datos.id_orden} orden={detalle.datos} alCambiar={() => { lista.recargar(); detalle.recargar() }} />}
    </>
  )
}
