// QUÉ HACE: perfil, pedidos y reparaciones del comprador.
// POR QUÉ ASÍ: ninguna dirección lleva el id del usuario; sale de la sesión (contra IDOR).
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { ESTADOS_ORDEN, fecha, legible, soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import Alerta from '../../components/Alerta'
import ConfirmarAccion from '../../components/ConfirmarAccion'
import Insignia from '../../components/Insignia'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

function Pedidos() {
  const [pagina, setPagina] = useState(1)
  const [elegido, setElegido] = useState(null)
  const lista = useDatos(`/mi-cuenta/pedidos?pagina=${pagina}`)
  const detalle = useDatos(elegido ? `/mi-cuenta/pedidos/${elegido}` : null)
  const { error, aviso, ejecutar } = useAccion()

  const cancelar = (id) => ejecutar(async () => {
    await pedir(`/mi-cuenta/pedidos/${id}/cancelar`, { metodo: 'PATCH' })
    lista.recargar()
    detalle.recargar()
  }, 'Pedido cancelado')

  return (
    <section>
      <h2>Mis pedidos</h2>
      <Alerta error={error || lista.error} aviso={aviso} />
      <Tabla
        clave="id_pedido"
        filas={lista.datos?.datos}
        vacio="Todavía no tiene pedidos."
        columnas={[
          ['N.°', (p) => p.id_pedido],
          ['Fecha', (p) => fecha(p.fecha)],
          ['Estado', (p) => <Insignia valor={p.estado} />],
          ['Total', (p) => soles(p.total)],
          ['', (p) => (
            <div className="flex gap-2">
              <button type="button" className="btn-sec" onClick={() => setElegido(p.id_pedido)}>Ver</button>
              {p.estado.trim() === 'PENDIENTE' && <ConfirmarAccion texto="Cancelar" pregunta="¿Cancelar este pedido?" alConfirmar={() => cancelar(p.id_pedido)} />}
            </div>
          )],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={setPagina} />
      {detalle.datos && (
        <div className="tarjeta mt-3">
          <h2>Pedido N.° {detalle.datos.id_pedido}</h2>
          <ul className="text-sm">
            {detalle.datos.lineas.map((l) => <li key={l.id_producto}>{l.cantidad} × {l.nombre} — {soles(l.subtotal)}</li>)}
          </ul>
          {detalle.datos.motivo_cancelacion && <p className="text-sm">Motivo: {detalle.datos.motivo_cancelacion}</p>}
        </div>
      )}
    </section>
  )
}

// Línea de tiempo: se marcan los pasos hasta el estado actual
function LineaTiempo({ estado }) {
  const pasos = ESTADOS_ORDEN.filter((e) => e !== 'CANCELADO' && e !== 'ABANDONADO')
  const actual = pasos.indexOf(estado.trim())
  if (actual < 0) return <Insignia valor={estado} />
  return (
    <ol className="flex flex-wrap gap-1 text-xs">
      {pasos.map((paso, i) => <li key={paso} className={`rounded px-2 py-1 ${i <= actual ? 'bg-indigo-600 text-white' : 'bg-slate-200'}`}>{legible(paso)}</li>)}
    </ol>
  )
}

function Reparaciones() {
  const [pagina, setPagina] = useState(1)
  const { datos, error } = useDatos(`/mi-cuenta/reparaciones?pagina=${pagina}`)
  return (
    <section>
      <h2>Mis reparaciones</h2>
      <Alerta error={error} />
      {datos?.total === 0 && <p className="text-sm text-suave">No tiene reparaciones.</p>}
      {datos?.datos.map((o) => (
        <article key={o.id_orden} className="tarjeta mb-2 text-sm">
          <p><b>Orden {o.id_orden}</b> · {o.modelo} ({legible(o.plataforma)}) · serie {o.numero_serie}</p>
          <p>{o.servicios} · Total {soles(o.total)} · Garantía {o.garantia_dias} días · Técnico: {o.tecnico}</p>
          <p className="mb-2">Recibido {fecha(o.fecha_recepcion)}{o.fecha_entrega && ` · Entregado ${fecha(o.fecha_entrega)}`}</p>
          <LineaTiempo estado={o.estado} />
        </article>
      ))}
      <Paginacion datos={datos} alCambiar={setPagina} />
    </section>
  )
}

// F13 (A12, Ley 29733): eliminar la cuenta = anonimizar. Pide la contraseña otra vez.
function EliminarCuenta() {
  const { salir } = useSesion()
  const navegar = useNavigate()
  const { error, ocupado, ejecutar } = useAccion()

  function eliminar(evento) {
    const cuerpo = leerFormulario(evento)
    if (!window.confirm('¿Eliminar su cuenta? Se borrarán su nombre, DNI, teléfono y correo. Sus compras pasadas se conservan sin sus datos. No se puede deshacer.')) return
    ejecutar(async () => {
      await pedir('/mi-cuenta', { metodo: 'DELETE', cuerpo })
      await salir()
      navegar('/')
    })
  }

  return (
    <section className="tarjeta">
      <h2>Eliminar mi cuenta</h2>
      <p className="text-sm">Su cuenta se anonimiza: se borran su nombre, DNI, teléfono y correo, pero sus compras se conservan sin sus datos (son documentos contables). Solo se puede si no tiene pedidos, reparaciones ni garantías en curso. <Link to="/privacidad" className="underline">Política de privacidad</Link></p>
      <form onSubmit={eliminar} className="mt-2 flex flex-wrap items-end gap-2">
        <label>Escriba su contraseña para confirmar<input name="clave" type="password" required maxLength={100} autoComplete="current-password" /></label>
        <button className="btn-rojo" disabled={ocupado}>Eliminar mi cuenta</button>
      </form>
      <Alerta error={error} />
    </section>
  )
}

export default function MiCuenta() {
  const { datos: perfil, error } = useDatos('/mi-cuenta/perfil')
  return (
    <div className="flex flex-col gap-6">
      <section className="tarjeta">
        <h1>Mi cuenta</h1>
        <Alerta error={error} />
        {perfil && <p className="text-sm">{perfil.nombres} {perfil.apellidos} · {perfil.email} · DNI {perfil.dni_oculto ?? 'se pedirá en su primer pedido'}</p>}
        {perfil?.acepta_datos && <p className="text-sm text-suave">Aceptó el uso de sus datos personales el {fecha(perfil.fecha_consentimiento)}</p>}
      </section>
      <Pedidos />
      <Reparaciones />
      <EliminarCuenta />
    </div>
  )
}
