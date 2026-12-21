// QUÉ HACE: lista de órdenes; diagnóstico, precios y cambios de estado.
// POR QUÉ ASÍ: solo aparecen los botones válidos; el servidor y la base lo vuelven a revisar.
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { DIAS_PARA_ABANDONAR, diasDesde, ESTADOS_ORDEN, fecha, legible, PAGOS, soles, TEXTO_ABANDONO } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import ConfirmarAccion from '../../components/ConfirmarAccion'
import Insignia from '../../components/Insignia'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

// Estado actual -> a cuál puede pasar y quién (el diagnóstico tiene su propio formulario)
const PASOS = {
  RECIBIDO: [['CANCELADO', ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
  DIAGNOSTICADO: [['EN_PROCESO', ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN']], ['CANCELADO', ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
  EN_PROCESO: [['LISTO', ['TECNICO', 'ADMIN']]],
  LISTO: [['ENTREGADO', ['VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
  // F13: si el cliente vuelve por su equipo abandonado, se cobra y se entrega
  ABANDONADO: [['ENTREGADO', ['VENDEDOR', 'SUPERVISOR', 'ADMIN']]],
}

// F13 (A11): quién avisa al cliente y quién marca el abandono
const ROLES_AVISO = ['VENDEDOR', 'SUPERVISOR', 'ADMIN']
const ROLES_ABANDONO = ['SUPERVISOR', 'ADMIN']

// F13 (A11): lo que se ve de una orden que espera al cliente: desde cuándo, último aviso y los botones
function EsperaCliente({ orden, rol, ocupado, cambiar }) {
  const enEspera = orden.estado.trim() === 'LISTO'
  const dias = diasDesde(orden.fecha_listo)
  const puedeAbandonar = enEspera && Boolean(orden.fecha_ultimo_aviso) && dias >= DIAS_PARA_ABANDONAR
  return (
    <>
      {orden.fecha_listo && (
        <p>Listo desde {fecha(orden.fecha_listo)}{enEspera && ` (${dias} días)`} · Último aviso al cliente: {fecha(orden.fecha_ultimo_aviso)}</p>
      )}
      {enEspera && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {ROLES_AVISO.includes(rol) && (
            <button type="button" className="btn-sec" disabled={ocupado} onClick={() => cambiar('/aviso', undefined, 'Aviso al cliente anotado')}>Registrar aviso al cliente</button>
          )}
          {ROLES_ABANDONO.includes(rol) && (
            puedeAbandonar
              ? <ConfirmarAccion texto="Marcar abandonado" pregunta="¿Marcar este equipo como abandonado?" alConfirmar={() => cambiar('/abandonar', undefined, 'Orden marcada como abandonada')} />
              : <span className="text-xs text-suave">{TEXTO_ABANDONO} Se habilita con aviso y {DIAS_PARA_ABANDONAR} días en LISTO.</span>
          )}
        </div>
      )}
    </>
  )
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
      {orden.declara_propiedad && <p>El cliente declaró que el equipo es suyo.</p>}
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
      <EsperaCliente orden={orden} rol={usuario.rol} ocupado={ocupado} cambiar={cambiar} />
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
