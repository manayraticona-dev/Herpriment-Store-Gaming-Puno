// QUÉ HACE: "Mi caja" (F12, A8). Abrir la caja con el sencillo, ver cuánto debería haber y cerrarla contando.
// POR QUÉ ASÍ: sin caja abierta no se puede cobrar (lo exige la base). La caja se cierra "a ciegas" (V014): el
//   vendedor NO ve cuánto debería haber mientras está abierta. Si se equivoca por más de S/ 5.00 la base solo
//   responde "requiere supervisor", sin decir el monto, y desde entonces ese turno exige la firma del supervisor.
//   Después del cierre sí se muestran el esperado y la diferencia. Es una pantalla aparte: el carrito no se toca.
// CÓMO EXPLICARLO: "el sistema calcula solo cuánto efectivo debería haber, pero no se lo dice al cajero antes
//   de contar: así nadie copia el número. Lo que sobre o falte queda registrado".
import { useState } from 'react'
import { pedir } from '../../api'
import { fecha, soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import AutorizacionSupervisor from '../../components/AutorizacionSupervisor'
import Insignia from '../../components/Insignia'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

// Color de la diferencia: verde si cuadra, ámbar si es chica, rojo si es grande
const colorDiferencia = (d) => (d === 0 ? 'text-green-700' : Math.abs(d) > 5 ? 'text-red-700' : 'text-amber-700')
const conSigno = (d) => `${d > 0 ? '+' : ''}${soles(d)}`

// Solo lo ve quien tiene permiso (supervisor y admin): al vendedor el servidor no le manda estos números
function Resumen({ turno }) {
  if (turno.esperado === undefined) {
    return <p className="mb-2 text-sm">Sencillo inicial: {soles(turno.monto_inicial)}. Cuente el efectivo del cajón; el sistema lo compara al cerrar.</p>
  }
  const filas = [
    ['Sencillo inicial', turno.monto_inicial],
    ['+ Ventas cobradas en efectivo', turno.ventas_efectivo],
    ['+ Servicios del taller cobrados en efectivo', turno.servicios_efectivo],
    ['− Compras de usados pagadas', turno.compras_usados],
  ]
  return (
    <table className="mb-2">
      <tbody>
        {filas.map(([texto, valor]) => <tr key={texto}><td>{texto}</td><td className="text-right">{soles(valor)}</td></tr>)}
        <tr className="font-bold"><td>= Debería haber en caja</td><td className="text-right">{soles(turno.esperado)}</td></tr>
      </tbody>
    </table>
  )
}

export default function MiCaja() {
  const [pagina, setPagina] = useState(1)
  const actual = useDatos('/caja/actual')
  const historial = useDatos(`/caja/mis-turnos?pagina=${pagina}`)
  const [pendiente, setPendiente] = useState(null) // cierre que espera la clave del supervisor
  const [necesitaFirma, setNecesitaFirma] = useState(false) // la base respondió "requiere supervisor"
  const [ultimo, setUltimo] = useState(null) // resultado del último cierre: { esperado, diferencia }
  const { error, aviso, ocupado, ejecutar } = useAccion()
  const turno = actual.datos?.turno

  const recargar = () => { actual.recargar(); historial.recargar() }

  function abrir(evento) {
    const cuerpo = leerFormulario(evento)
    ejecutar(async () => {
      await pedir('/caja/abrir', { metodo: 'POST', cuerpo })
      setUltimo(null)
      setNecesitaFirma(false)
      recargar()
    }, 'Caja abierta: ya puede cobrar')
  }

  const enviarCierre = (cuerpo, autorizacion) => ejecutar(async () => {
    const respuesta = await pedir('/caja/cerrar', { metodo: 'POST', cuerpo: { ...cuerpo, autorizacion } })
    if (respuesta.requiere_supervisor) {
      // La base no dijo cuánto era: solo que hace falta un supervisor
      setNecesitaFirma(true)
      setPendiente(null)
      return
    }
    setUltimo(respuesta)
    setNecesitaFirma(false)
    setPendiente(null)
    recargar()
  }, 'Caja cerrada')

  function cerrar(evento) {
    const cuerpo = leerFormulario(evento)
    if (!necesitaFirma) return enviarCierre(cuerpo)
    // Ya hubo un cierre rechazado: ahora solo se cierra con la firma de un supervisor y una observación
    if (!cuerpo.observacion?.trim()) {
      return ejecutar(async () => { throw new Error('Escriba en la observación qué pasó con el efectivo; luego llame al supervisor') })
    }
    return setPendiente(cuerpo) // abre la ventana "Llame al supervisor"
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <Mascota pose="bolsa" className="h-24 shrink-0" />
        <div>
          <h1>Mi caja</h1>
          <p className="text-sm">Abra su caja para empezar a cobrar y ciérrela al terminar el turno, contando el efectivo.</p>
        </div>
      </div>

      <Alerta error={pendiente ? actual.error : error || actual.error} aviso={aviso} />

      {turno ? (
        <section className="tarjeta mb-4">
          <h2>Caja abierta desde {fecha(turno.fecha_apertura)}</h2>
          <Resumen turno={turno} />
          <form onSubmit={cerrar} className="grid items-end gap-2 sm:grid-cols-3">
            <Campo etiqueta="Efectivo que contó" name="montoContado" type="number" min="0" step="0.01" required />
            <Campo etiqueta={necesitaFirma ? 'Observación (obligatoria)' : 'Observación (opcional)'} name="observacion" maxLength={200} />
            <button className="btn" disabled={ocupado}>Cerrar caja</button>
          </form>
          {necesitaFirma ? (
            <p className="mt-2 rounded border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
              Esta caja necesita la revisión de un supervisor. Escriba la observación, pulse «Cerrar caja» y llame al supervisor para que firme.
            </p>
          ) : (
            <p className="text-suave mt-2 text-xs">Cuente el efectivo y escriba el total. Si hay una diferencia importante, el sistema le pedirá un supervisor.</p>
          )}
        </section>
      ) : (
        <section className="tarjeta mb-4">
          <h2>No tiene una caja abierta</h2>
          <p className="text-sm">Sin caja abierta no puede cobrar ventas, entregar servicios ni pagar compras de usados.</p>
          <form onSubmit={abrir} className="mt-2 flex items-end gap-2">
            <Campo etiqueta="Sencillo inicial (S/)" name="montoInicial" type="number" min="0" step="0.01" defaultValue="0" required />
            <button className="btn" disabled={ocupado}>Abrir caja</button>
          </form>
        </section>
      )}

      {ultimo && (
        <section className="tarjeta mb-4">
          <h2>Último cierre</h2>
          <p className="text-sm">Esperado {soles(ultimo.esperado)} · Diferencia <b className={colorDiferencia(ultimo.diferencia)}>{conSigno(ultimo.diferencia)}</b></p>
        </section>
      )}

      <h2>Mis turnos</h2>
      <Alerta error={historial.error} />
      <Tabla
        clave="id_turno"
        filas={historial.datos?.datos}
        vacio="Todavía no abrió ninguna caja."
        columnas={[
          ['N.°', (t) => t.id_turno],
          ['Apertura', (t) => fecha(t.fecha_apertura)],
          ['Cierre', (t) => fecha(t.fecha_cierre)],
          ['Esperado', (t) => soles(t.esperado)],
          ['Contado', (t) => (t.monto_contado === null ? '—' : soles(t.monto_contado))],
          ['Diferencia', (t) => (t.diferencia === null ? '—' : <b className={colorDiferencia(t.diferencia)}>{conSigno(t.diferencia)}</b>)],
          ['Firmó', (t) => t.supervisor ?? '—'],
          ['Estado', (t) => <Insignia valor={t.estado} />],
        ]}
      />
      <Paginacion datos={historial.datos} alCambiar={setPagina} />

      {pendiente && (
        <AutorizacionSupervisor
          motivo="Cerrar la caja: la revisión y la firma son de un supervisor."
          error={error}
          ocupado={ocupado}
          alAutorizar={(autorizacion) => enviarCierre(pendiente, autorizacion)}
          alCancelar={() => setPendiente(null)}
        />
      )}
    </>
  )
}
