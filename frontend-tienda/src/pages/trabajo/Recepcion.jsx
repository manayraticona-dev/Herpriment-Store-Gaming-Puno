// QUÉ HACE: recepción del equipo: cliente, equipo, falla, servicios, técnico y ticket.
// POR QUÉ ASÍ: flasheo y liberación exigen que el cliente acepte el riesgo (FUN-02).
import { useState } from 'react'
import { pedir } from '../../api'
import { fecha, legible, PLATAFORMAS, soles, TEXTO_FLASHEO, TEXTO_PROPIEDAD } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import BuscarCliente from '../../components/BuscarCliente'

function Ticket({ orden, alCerrar }) {
  return (
    <section className="tarjeta max-w-lg text-sm">
      <h2>Herpriment Store — Orden de servicio N.° {orden.id_orden}</h2>
      <p>{fecha(orden.fecha_recepcion)} · Recibió: {orden.recibe}</p>
      <p>Cliente: {orden.cliente} (DNI {orden.dni})</p>
      <p>Equipo: {orden.modelo} ({legible(orden.plataforma)}) · serie {orden.numero_serie}</p>
      <p>Falla: {orden.falla_reportada}</p>
      {orden.declara_propiedad && <p>{TEXTO_PROPIEDAD}</p>}
      <ul>{orden.servicios.map((s) => <li key={s.id_tipo_servicio}>{s.servicio}: {soles(s.precio_cobrado)}</li>)}</ul>
      <p><b>Total estimado {soles(orden.total)}</b> · Técnico: {orden.tecnico} · Garantía {orden.garantia_dias} días</p>
      <div className="no-imprimir mt-2 flex gap-2">
        <button type="button" className="btn" onClick={() => window.print()}>Imprimir</button>
        <button type="button" className="btn-sec" onClick={alCerrar}>Nueva recepción</button>
      </div>
    </section>
  )
}

function SeccionEquipo({ equipos, idEquipo, alElegir, ocupado, alRegistrar }) {
  return (
    <section className="tarjeta">
      <h2>2. Equipo</h2>
      <label>
        Equipos registrados de este cliente
        <select value={idEquipo} onChange={(e) => alElegir(e.target.value)}>
          <option value="">Elija uno o registre uno nuevo abajo</option>
          {equipos?.map((q) => <option key={q.id_equipo} value={q.id_equipo}>{q.modelo} · serie {q.numero_serie}</option>)}
        </select>
      </label>
      <form onSubmit={alRegistrar} className="mt-3 grid items-end gap-2 sm:grid-cols-3">
        <Lista etiqueta="Plataforma" name="plataforma" opciones={PLATAFORMAS.filter((p) => p !== 'MULTI')} />
        <Campo etiqueta="Modelo" name="modelo" required maxLength={60} />
        <Campo etiqueta="Número de serie" name="numeroSerie" required maxLength={30} />
        <Campo etiqueta="Estado físico" name="estadoFisico" maxLength={200} />
        <button className="btn-sec" disabled={ocupado}>Registrar equipo nuevo</button>
      </form>
    </section>
  )
}

function FormularioOrden({ tipos, tecnicos, elegidos, alMarcar, conRiesgo, ocupado, alEnviar }) {
  return (
    <form onSubmit={alEnviar} className="tarjeta flex flex-col gap-2">
      <h2>3. Orden</h2>
      <label>Falla reportada<textarea name="falla" required maxLength={300} /></label>
      <fieldset className="flex flex-wrap gap-4">
        <legend className="text-sm font-medium">Servicios</legend>
        {tipos?.map((t) => (
          <label key={t.id_tipo_servicio} className="flex-row items-center gap-2">
            <input type="checkbox" checked={elegidos.includes(t.id_tipo_servicio)} onChange={(e) => alMarcar(t.id_tipo_servicio, e.target.checked)} />
            {t.nombre} ({soles(t.precio_base)})
          </label>
        ))}
      </fieldset>
      {conRiesgo && (
        <label className="flex-row items-start gap-2 rounded border border-amber-300 bg-amber-50 text-amber-900 p-2">
          <input type="checkbox" name="aceptaRiesgo" required />
          {TEXTO_FLASHEO}
        </label>
      )}
      <label className="flex-row items-start gap-2 rounded border border-indigo-300 bg-indigo-50 text-indigo-900 p-2">
        <input type="checkbox" name="declaraPropiedad" required />
        {TEXTO_PROPIEDAD}
      </label>
      <label>
        Técnico
        <select name="idTecnico" required>
          <option value="">Elija</option>
          {tecnicos?.map((t) => <option key={t.id_usuario} value={t.id_usuario}>{t.nombre}</option>)}
        </select>
      </label>
      <Campo etiqueta="Garantía (días)" name="garantiaDias" type="number" min={0} max={180} defaultValue={30} required />
      <button className="btn" disabled={ocupado || !elegidos.length}>Guardar orden</button>
    </form>
  )
}

export default function Recepcion() {
  const [cliente, setCliente] = useState(null)
  const [idEquipo, setIdEquipo] = useState('')
  const [elegidos, setElegidos] = useState([])
  const [ticket, setTicket] = useState(null)
  const equipos = useDatos(cliente ? `/clientes/${cliente.id_cliente}/equipos` : null)
  const tipos = useDatos('/tipos-servicio')
  const tecnicos = useDatos('/tecnicos')
  const { error, aviso, ocupado, ejecutar } = useAccion()
  const conRiesgo = tipos.datos?.some((t) => t.requiere_aceptacion_riesgo && elegidos.includes(t.id_tipo_servicio))

  function elegirCliente(nuevo) {
    setCliente(nuevo)
    setIdEquipo('')
  }

  const marcar = (id, marcado) => setElegidos(marcado ? [...elegidos, id] : elegidos.filter((x) => x !== id))

  function registrarEquipo(evento) {
    const cuerpo = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      const { id_equipo } = await pedir('/equipos', { metodo: 'POST', cuerpo: { ...cuerpo, idCliente: cliente.id_cliente } })
      equipos.recargar()
      setIdEquipo(String(id_equipo))
      formulario.reset()
    }, 'Equipo registrado')
  }

  function crearOrden(evento) {
    const datos = leerFormulario(evento)
    ejecutar(async () => {
      const cuerpo = { ...datos, idEquipo, servicios: elegidos, aceptaRiesgo: datos.aceptaRiesgo === 'on', declaraPropiedad: datos.declaraPropiedad === 'on' }
      const { id_orden } = await pedir('/ordenes', { metodo: 'POST', cuerpo })
      setTicket(await pedir(`/ordenes/${id_orden}`))
      elegirCliente(null)
      setElegidos([])
    })
  }

  if (ticket) return <Ticket orden={ticket} alCerrar={() => setTicket(null)} />

  return (
    <div className="flex flex-col gap-3">
      <section className="tarjeta">
        <h2>1. Cliente</h2>
        <BuscarCliente cliente={cliente} alElegir={elegirCliente} />
      </section>
      {cliente && (
        <SeccionEquipo equipos={equipos.datos} idEquipo={idEquipo} alElegir={setIdEquipo} ocupado={ocupado} alRegistrar={registrarEquipo} />
      )}
      {cliente && idEquipo && (
        <FormularioOrden tipos={tipos.datos} tecnicos={tecnicos.datos} elegidos={elegidos} alMarcar={marcar} conRiesgo={conRiesgo} ocupado={ocupado} alEnviar={crearOrden} />
      )}
      <Alerta error={error || tipos.error || tecnicos.error} aviso={aviso} />
    </div>
  )
}
