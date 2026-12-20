// QUÉ HACE: garantías de 30 días (F11, A7). El mostrador recibe el reclamo, el técnico diagnostica
//   y el supervisor autoriza el cambio con su clave. Nunca se devuelve dinero: solo se cambia por otro igual.
// POR QUÉ ASÍ: separación de funciones: quien recibe, quien diagnostica y quien autoriza son personas distintas.
//   Aquí solo se muestran los botones que le tocan a cada rol; la regla de verdad la exige la base.
// CÓMO EXPLICARLO: "el reclamo se ata a la línea exacta de la boleta (llave foránea compuesta). Solo entran
//   productos nuevos y físicos, con menos de 30 días; la base lo vuelve a comprobar".
import { useState } from 'react'
import { consulta, pedir } from '../../api'
import { fecha, legible, soles } from '../../formato'
import { useSesion } from '../../contexto/SesionContext'
import { useAccion, leerFormulario } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import AutorizacionSupervisor from '../../components/AutorizacionSupervisor'
import Insignia from '../../components/Insignia'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

const ESTADOS = ['RECIBIDO', 'PROCEDE', 'RECHAZADO', 'CAMBIADO']
const MOTIVOS = ['MAL_USO', 'SIN_FALLA', 'FUERA_DE_PLAZO', 'SIN_GARANTIA']

// Consejo de la mascota según el rol: qué le toca hacer a cada uno
const CONSEJO = {
  VENDEDOR: 'Usted recibe el reclamo. El técnico lo diagnostica y el supervisor autoriza el cambio.',
  SUPERVISOR: 'Usted autoriza el cambio de los reclamos que el técnico confirmó (con su clave).',
  TECNICO: 'Usted confirma o rechaza la falla de fábrica. No autoriza el cambio.',
  ADMIN: 'Puede recibir reclamos y autorizar cambios.',
}
const POSE = { VENDEDOR: 'senala', SUPERVISOR: 'lupa', TECNICO: 'herramienta', ADMIN: 'lupa' }

// Hace 30 días en formato AAAA-MM-DD (para listar solo las ventas con garantía vigente)
const haceTreintaDias = () => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)

// Paso 1 (mostrador): elegir la boleta, el producto y escribir la falla
function RecibirReclamo({ alGuardar }) {
  const [pagina, setPagina] = useState(1)
  const [elegida, setElegida] = useState(null)
  const ventas = useDatos(`/ventas${consulta({ desde: haceTreintaDias(), estado: 'EMITIDA', pagina })}`)
  const detalle = useDatos(elegida ? `/ventas/${elegida}` : null)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  const tieneGarantia = (l) => l.condicion?.trim() === 'NUEVO' && l.formato?.trim() === 'FISICO'

  function enviar(evento, idProducto) {
    const { falla } = leerFormulario(evento)
    ejecutar(async () => {
      await pedir('/garantias', { metodo: 'POST', cuerpo: { idVenta: elegida, idProducto, falla } })
      setElegida(null)
      alGuardar()
    }, 'Reclamo recibido: ahora lo diagnostica el técnico')
  }

  return (
    <section className="tarjeta mb-4">
      <h2>Recibir un reclamo</h2>
      <p className="text-sm">Elija la boleta (últimos 30 días) y el producto que falló.</p>
      <Alerta error={error || ventas.error} aviso={aviso} />
      <Tabla
        clave="id_venta"
        filas={ventas.datos?.datos}
        vacio="No hay ventas en los últimos 30 días."
        columnas={[
          ['Boleta', (v) => v.numero_boleta],
          ['Fecha', (v) => fecha(v.fecha)],
          ['Cliente', (v) => v.cliente],
          ['Total', (v) => soles(v.total)],
          ['', (v) => <button type="button" className="btn-sec" onClick={() => setElegida(v.id_venta)}>Elegir</button>],
        ]}
      />
      <Paginacion datos={ventas.datos} alCambiar={setPagina} />

      {detalle.datos && (
        <div className="mt-3">
          <h3>Boleta {detalle.datos.numero_boleta}: ¿qué producto falló?</h3>
          {detalle.datos.lineas.map((l) => (
            <form key={l.id_producto} onSubmit={(e) => enviar(e, l.id_producto)} className="flex flex-wrap items-end gap-2 border-b border-slate-200 py-2 text-sm">
              <span className="min-w-48 flex-1">{l.nombre} <span className="text-suave">({legible(l.condicion?.trim())} · {legible(l.formato?.trim())})</span></span>
              {tieneGarantia(l) ? (
                <>
                  <Campo etiqueta="Falla que reporta el cliente" name="falla" required maxLength={200} />
                  <button className="btn" disabled={ocupado}>Recibir reclamo</button>
                </>
              ) : (
                <span className="text-amber-700">Sin garantía: solo productos nuevos y físicos</span>
              )}
            </form>
          ))}
        </div>
      )}
    </section>
  )
}

// Paso 2 (técnico): confirmar o rechazar la falla de fábrica
function Diagnostico({ reclamo, alGuardar }) {
  const [procede, setProcede] = useState('true')
  const { error, ocupado, ejecutar } = useAccion()

  function enviar(evento) {
    const { diagnostico, motivoRechazo } = leerFormulario(evento)
    ejecutar(async () => {
      const cuerpo = { procede: procede === 'true', diagnostico, motivoRechazo: procede === 'true' ? undefined : motivoRechazo }
      await pedir(`/garantias/${reclamo.id_reclamo}/diagnostico`, { metodo: 'PATCH', cuerpo })
      alGuardar()
    })
  }

  return (
    <form onSubmit={enviar} className="flex flex-wrap items-end gap-2">
      <label>
        ¿Falla de fábrica?
        <select value={procede} onChange={(e) => setProcede(e.target.value)}>
          <option value="true">Sí, procede el cambio</option>
          <option value="false">No procede</option>
        </select>
      </label>
      <Campo etiqueta="Diagnóstico" name="diagnostico" required maxLength={300} />
      {procede === 'false' && <Lista etiqueta="Motivo del rechazo" name="motivoRechazo" opciones={MOTIVOS} />}
      <button className="btn" disabled={ocupado}>Guardar</button>
      <Alerta error={error} />
    </form>
  )
}

export default function Garantias() {
  const { usuario } = useSesion()
  const rol = usuario?.rol
  const [filtros, setFiltros] = useState({ estado: '', pagina: 1 })
  const [abierto, setAbierto] = useState(null) // reclamo al que el técnico le escribe el diagnóstico
  const [porCambiar, setPorCambiar] = useState(null) // reclamo que espera la clave del supervisor
  const lista = useDatos(`/garantias${consulta(filtros)}`)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  const puedeRecibir = ['VENDEDOR', 'SUPERVISOR', 'ADMIN'].includes(rol)
  const puedeCambiar = puedeRecibir

  const autorizar = (autorizacion) => ejecutar(async () => {
    await pedir(`/garantias/${porCambiar.id_reclamo}/cambio`, { metodo: 'PATCH', cuerpo: { autorizacion } })
    setPorCambiar(null)
    lista.recargar()
  }, 'Cambio autorizado: se descontó 1 del stock')

  return (
    <>
      <div className="flex items-center gap-3">
        <Mascota pose={POSE[rol] ?? 'lupa'} className="h-24 shrink-0" />
        <div>
          <h1>Garantías</h1>
          <p className="text-sm">{CONSEJO[rol]}</p>
          <p className="text-suave text-xs">Garantía de 30 días solo por falla de fábrica en productos nuevos. Nunca se devuelve dinero: se cambia por otro igual.</p>
        </div>
      </div>

      <div className="mb-3 w-48">
        <Lista etiqueta="Estado" opciones={ESTADOS} vacia="Todos" value={filtros.estado} onChange={(e) => setFiltros({ estado: e.target.value, pagina: 1 })} />
      </div>
      <Alerta error={porCambiar ? lista.error : error || lista.error} aviso={aviso} />
      <Tabla
        clave="id_reclamo"
        filas={lista.datos?.datos}
        vacio="No hay reclamos."
        columnas={[
          ['N.°', (r) => r.id_reclamo],
          ['Boleta', (r) => r.numero_boleta],
          ['Cliente', (r) => r.cliente],
          ['Producto', (r) => r.producto],
          ['Falla', (r) => r.falla_reportada],
          ['Estado', (r) => <><Insignia valor={r.estado} />{r.motivo_rechazo && <span className="block text-xs">{legible(r.motivo_rechazo.trim())}</span>}</>],
          ['Días restantes', (r) => Math.max(r.dias_garantia_restantes, 0)],
          ['Siguiente paso', (r) => {
            const estado = r.estado.trim()
            if (estado === 'RECIBIDO' && rol === 'TECNICO') return <button type="button" className="btn-sec" onClick={() => setAbierto(r)}>Diagnosticar</button>
            if (estado === 'RECIBIDO') return <span className="text-sm">Espera al técnico</span>
            if (estado === 'PROCEDE' && puedeCambiar) return <button type="button" className="btn" onClick={() => setPorCambiar(r)}>Autorizar cambio</button>
            if (estado === 'PROCEDE') return <span className="text-sm">Espera al supervisor</span>
            return <span className="text-sm">{r.autorizo ? `Autorizó: ${r.autorizo}` : '—'}</span>
          }],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />

      {abierto && (
        <div className="tarjeta mt-3">
          <h2>Diagnóstico del reclamo N.° {abierto.id_reclamo}: {abierto.producto}</h2>
          <p className="mb-2 text-sm">Falla reportada: {abierto.falla_reportada}</p>
          <Diagnostico reclamo={abierto} alGuardar={() => { setAbierto(null); lista.recargar() }} />
        </div>
      )}

      {porCambiar && (
        <AutorizacionSupervisor
          motivo={`Cambiar «${porCambiar.producto}» (boleta ${porCambiar.numero_boleta}) por otro igual. Lo autoriza un supervisor.`}
          error={error}
          ocupado={ocupado}
          alAutorizar={autorizar}
          alCancelar={() => setPorCambiar(null)}
        />
      )}

      {puedeRecibir && <div className="mt-4"><RecibirReclamo alGuardar={lista.recargar} /></div>}
    </>
  )
}
