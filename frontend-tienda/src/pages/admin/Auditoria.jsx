// QUÉ HACE: quién cambió qué, cuándo y desde qué IP (BD-SEG-04).
import { useState } from 'react'
import { consulta } from '../../api'
import { fecha } from '../../formato'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

const TABLAS = ['PRODUCTO', 'VENTA', 'PEDIDO_WEB', 'ORDEN_SERVICIO', 'USUARIO', 'CLIENTE']

export default function Auditoria() {
  const [filtros, setFiltros] = useState({ tabla: '', desde: '', hasta: '', pagina: 1 })
  const { datos, error } = useDatos(`/admin/auditoria${consulta(filtros)}`)
  const filtro = (nombre) => ({ value: filtros[nombre], onChange: (e) => setFiltros({ ...filtros, [nombre]: e.target.value, pagina: 1 }) })

  return (
    <>
      <h1>Auditoría</h1>
      <div className="mb-3 flex flex-wrap gap-2">
        <Lista etiqueta="Tabla" opciones={TABLAS} vacia="Todas" {...filtro('tabla')} />
        <Campo etiqueta="Desde" type="date" {...filtro('desde')} />
        <Campo etiqueta="Hasta" type="date" {...filtro('hasta')} />
      </div>
      <Alerta error={error} />
      <Tabla
        clave="id_auditoria"
        filas={datos?.datos}
        columnas={[
          ['Fecha', (a) => fecha(a.fecha)],
          ['Tabla', (a) => `${a.tabla_afectada} ${a.id_registro}`],
          ['Operación', (a) => a.operacion],
          ['Antes', (a) => <span className="break-all">{a.valor_anterior ?? '—'}</span>],
          ['Después', (a) => <span className="break-all">{a.valor_nuevo ?? '—'}</span>],
          ['Usuario', (a) => `${a.usuario_app ?? 'fuera de la app'} (${a.usuario_bd})`],
          ['IP navegador / servidor', (a) => `${a.ip_origen ?? '—'} / ${a.ip_conexion ?? '—'}`],
        ]}
      />
      <Paginacion datos={datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </>
  )
}
