// QUÉ HACE: historial de ventas; el administrador puede anular (no se borran).
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { fecha, soles } from '../../formato'
import { useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Boleta from '../../components/Boleta'
import ConfirmarAccion from '../../components/ConfirmarAccion'
import Insignia from '../../components/Insignia'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Ventas() {
  const { usuario } = useSesion()
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', estado: '', pagina: 1 })
  const [elegida, setElegida] = useState(null)
  const lista = useDatos(`/ventas${consulta(filtros)}`)
  const detalle = useDatos(elegida ? `/ventas/${elegida}` : null)
  const { error, aviso, ejecutar } = useAccion()
  const filtro = (nombre) => ({ value: filtros[nombre], onChange: (e) => setFiltros({ ...filtros, [nombre]: e.target.value, pagina: 1 }) })

  const anular = (motivo) => ejecutar(async () => {
    await pedir(`/ventas/${elegida}/anular`, { metodo: 'PATCH', cuerpo: { motivo } })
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
        <Alerta error={error || lista.error} aviso={aviso} />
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
          {usuario.rol === 'ADMIN' && detalle.datos.estado.trim() === 'EMITIDA' && (
            <div className="no-imprimir mt-2"><ConfirmarAccion texto="Anular venta" pregunta="Motivo de la anulación:" conMotivo alConfirmar={anular} /></div>
          )}
        </div>
      )}
    </>
  )
}
