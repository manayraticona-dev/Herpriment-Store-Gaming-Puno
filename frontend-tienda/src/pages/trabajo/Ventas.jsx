// QUÉ HACE: historial de ventas. Anular (no se borra) la pide quien vende y la aprueba otra persona (A4).
// Solo se puede anular una venta de hoy: el botón ni aparece en las de otros días.
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { fecha, soles } from '../../formato'
import { useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import AutorizacionSupervisor from '../../components/AutorizacionSupervisor'
import Boleta from '../../components/Boleta'
import ConfirmarAccion from '../../components/ConfirmarAccion'
import Insignia from '../../components/Insignia'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

const esDeHoy = (f) => new Date(f).toDateString() === new Date().toDateString()

export default function Ventas() {
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', estado: '', pagina: 1 })
  const [elegida, setElegida] = useState(null)
  const [motivo, setMotivo] = useState('') // si tiene texto, se está pidiendo la clave del supervisor
  const lista = useDatos(`/ventas${consulta(filtros)}`)
  const detalle = useDatos(elegida ? `/ventas/${elegida}` : null)
  const { error, aviso, ocupado, ejecutar } = useAccion()
  const filtro = (nombre) => ({ value: filtros[nombre], onChange: (e) => setFiltros({ ...filtros, [nombre]: e.target.value, pagina: 1 }) })

  const anular = (autorizacion) => ejecutar(async () => {
    await pedir(`/ventas/${elegida}/anular`, { metodo: 'PATCH', cuerpo: { motivo, autorizacion } })
    setMotivo('')
    lista.recargar()
    detalle.recargar()
  }, 'Venta anulada y stock devuelto')

  return (
    <>
      <div className="no-imprimir">
        <h1>Ventas</h1>
        <div className="mb-3 flex flex-wrap gap-2">
          <Campo etiqueta="Desde" type="date" {...filtro('desde')} />
          <Campo etiqueta="Hasta" type="date" {...filtro('hasta')} />
          <Lista etiqueta="Estado" opciones={['EMITIDA', 'ANULADA']} vacia="Todos" {...filtro('estado')} />
        </div>
        <Alerta error={motivo ? lista.error : error || lista.error} aviso={aviso} />
        <Tabla
          clave="id_venta"
          filas={lista.datos?.datos}
          columnas={[
            ['Boleta', (v) => v.numero_boleta],
            ['Fecha', (v) => fecha(v.fecha)],
            ['Cliente', (v) => v.cliente],
            ['Vendedor', (v) => v.vendedor],
            ['Estado', (v) => <Insignia valor={v.estado} />],
            ['Total', (v) => soles(v.total)],
            ['', (v) => <button type="button" className="btn-sec" onClick={() => setElegida(v.id_venta)}>Ver</button>],
          ]}
        />
        <Paginacion datos={lista.datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
      </div>
      {detalle.datos && (
        <div className="mt-4">
          <Boleta venta={detalle.datos} />
          {detalle.datos.estado.trim() === 'EMITIDA' && esDeHoy(detalle.datos.fecha) && (
            <div className="no-imprimir mt-2"><ConfirmarAccion texto="Anular venta" pregunta="Motivo de la anulación:" conMotivo alConfirmar={setMotivo} /></div>
          )}
          {motivo && (
            <AutorizacionSupervisor
              motivo={`Anular la boleta ${detalle.datos.numero_boleta}: la aprueba otra persona.`}
              error={error}
              ocupado={ocupado}
              alAutorizar={anular}
              alCancelar={() => setMotivo('')}
            />
          )}
        </div>
      )}
    </>
  )
}
