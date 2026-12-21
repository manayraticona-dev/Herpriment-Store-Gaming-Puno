// QUÉ HACE: conteo físico de inventario (F12, A9). El almacenero cuenta producto por producto, el sistema
//   guarda una foto del stock y compara, y el supervisor aprueba o rechaza el ajuste.
// POR QUÉ ASÍ: separación de funciones: quien cuenta no aprueba su propio conteo (lo exige la base). El
//   conteo es "a ciegas" de verdad (V014): el servidor no le manda al almacenero ni el stock, ni la diferencia,
//   ni el motivo; y cada producto se cuenta una sola vez, así no puede probar números hasta acertar.
// CÓMO EXPLICARLO: "si falta mercadería, nadie la arregla a escondidas: queda la diferencia, el motivo,
//   quién contó y quién aprobó".
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { consulta, pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { fecha } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Insignia from '../../components/Insignia'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

const ESTADOS = ['EN_CURSO', 'APROBADO', 'RECHAZADO']
const colorDiferencia = (d) => (d === 0 ? '' : d < 0 ? 'font-bold text-red-700' : 'font-bold text-amber-700')

// El almacenero solo ve lo que contó; el supervisor y el admin ven además el sistema, la diferencia y el motivo
function Lineas({ lineas, ciego }) {
  const completas = [
    ['Sistema', (l) => l.stock_sistema],
    ['Diferencia', (l) => <span className={colorDiferencia(l.diferencia)}>{l.diferencia > 0 ? '+' : ''}{l.diferencia}</span>],
    ['Motivo', (l) => l.motivo ?? '—'],
  ]
  return (
    <Tabla
      clave="id_producto"
      filas={lineas}
      vacio="Todavía no se contó ningún producto."
      columnas={[
        ['Producto', (l) => `${l.codigo} · ${l.producto}`],
        ['Contado', (l) => l.cantidad_contada],
        ...(ciego ? [] : completas),
      ]}
    />
  )
}

// El almacenero anota lo que contó (sin ver el stock del sistema). Un producto ya contado no vuelve a salir en la lista.
function AnotarProducto({ conteo, alGuardar }) {
  const yaContados = new Set(conteo.lineas.map((l) => l.id_producto))
  const productos = useDatos('/productos?limite=100')
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function anotar(evento) {
    const { idProducto, cantidadContada, motivo } = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      await pedir(`/almacen/conteos/${conteo.id_conteo}/productos/${idProducto}`, {
        metodo: 'PUT', cuerpo: { cantidadContada: Number(cantidadContada), motivo },
      })
      formulario.reset()
      alGuardar()
    }, 'Anotado')
  }

  return (
    <form onSubmit={anotar} className="mb-3 grid items-end gap-2 sm:grid-cols-4">
      <label>
        Producto
        <select name="idProducto" required>
          <option value="">Elija</option>
          {productos.datos?.datos.filter((p) => !yaContados.has(p.id_producto)).map((p) => <option key={p.id_producto} value={p.id_producto}>{p.codigo} · {p.nombre}</option>)}
        </select>
      </label>
      <Campo etiqueta="Cantidad que contó" name="cantidadContada" type="number" min={0} max={100000} required />
      <Campo etiqueta="Motivo (opcional)" name="motivo" maxLength={200} />
      <button className="btn" disabled={ocupado}>Anotar</button>
      <div className="sm:col-span-4"><Alerta error={error || productos.error} aviso={aviso} /></div>
    </form>
  )
}

// El supervisor aprueba o rechaza
function Resolver({ conteo, alResolver }) {
  const { error, ocupado, ejecutar } = useAccion()
  const [observacion, setObservacion] = useState('')

  const resolver = (aprobar) => ejecutar(async () => {
    await pedir(`/almacen/conteos/${conteo.id_conteo}/resolver`, { metodo: 'PATCH', cuerpo: { aprobar, observacion } })
    alResolver()
  })

  return (
    <div className="mt-3 flex flex-wrap items-end gap-2">
      <Campo etiqueta="Observación (opcional)" value={observacion} onChange={(e) => setObservacion(e.target.value)} maxLength={200} />
      <button type="button" className="btn" disabled={ocupado} onClick={() => resolver(true)}>Aprobar y ajustar el stock</button>
      <button type="button" className="btn-sec" disabled={ocupado} onClick={() => resolver(false)}>Rechazar</button>
      <div className="w-full"><Alerta error={error} /></div>
    </div>
  )
}

// Quién contó, quién resolvió y su comentario
function Cabecera({ conteo }) {
  return (
    <>
      <h2>Conteo N.° {conteo.id_conteo} <Insignia valor={conteo.estado} /></h2>
      <p className="text-sm">
        Contó {conteo.contador} el {fecha(conteo.fecha)}
        {conteo.aprobador && <> · {conteo.estado === 'APROBADO' ? 'Aprobó' : 'Rechazó'} {conteo.aprobador} el {fecha(conteo.fecha_aprobacion)}</>}
        {conteo.observacion && <> · «{conteo.observacion}»</>}
      </p>
    </>
  )
}

// El detalle de un conteo: cabecera, líneas y lo que le toca hacer a cada rol
function Detalle({ id, usuario, alCambiar, alCerrar }) {
  const detalle = useDatos(`/almacen/conteos/${id}`)
  const conteo = detalle.datos
  const enCurso = conteo?.estado === 'EN_CURSO'
  const recargar = () => { detalle.recargar(); alCambiar() }
  // Solo el almacenero que lo inició anota; solo el supervisor resuelve, y solo si ya hay algo contado
  const anota = enCurso && usuario.rol === 'ALMACENERO' && conteo.id_usuario_cuenta === usuario.id
  const resuelve = enCurso && usuario.rol === 'SUPERVISOR' && conteo.lineas.length > 0

  return (
    <section className="tarjeta mb-4">
      <Alerta error={detalle.error} />
      {conteo && (
        <>
          <Cabecera conteo={conteo} />
          {anota && <AnotarProducto conteo={conteo} alGuardar={recargar} />}
          <Lineas lineas={conteo.lineas} ciego={usuario.rol === 'ALMACENERO'} />
          {resuelve && <Resolver conteo={conteo} alResolver={recargar} />}
          <button type="button" className="btn-sec mt-3" onClick={alCerrar}>Cerrar detalle</button>
        </>
      )}
    </section>
  )
}

export default function Conteo() {
  const { usuario } = useSesion()
  const [params, setParams] = useSearchParams()
  const [filtros, setFiltros] = useState({ estado: '', pagina: 1 })
  const lista = useDatos(`/almacen/conteos${consulta(filtros)}`)
  const verId = params.get('ver')
  const { error, ocupado, ejecutar } = useAccion()
  const cuenta = usuario.rol === 'ALMACENERO'

  const iniciar = () => ejecutar(async () => {
    const nuevo = await pedir('/almacen/conteos', { metodo: 'POST' })
    setParams({ ver: nuevo.id_conteo })
    lista.recargar()
  })

  return (
    <>
      <div className="flex items-center gap-3">
        <Mascota pose="lupa" className="h-24 shrink-0" />
        <div>
          <h1>Conteo de inventario</h1>
          <p className="text-sm">
            {cuenta ? 'Usted cuenta; un supervisor aprueba el ajuste. No puede aprobar su propio conteo.' : 'El almacenero cuenta y usted decide si se ajusta el stock.'}
          </p>
        </div>
      </div>

      {cuenta && <button type="button" className="btn mb-3" disabled={ocupado} onClick={iniciar}>Iniciar un conteo nuevo</button>}
      <Alerta error={error || lista.error} />

      {verId && <Detalle key={verId} id={verId} usuario={usuario} alCambiar={lista.recargar} alCerrar={() => setParams({})} />}

      <div className="mb-3 w-48">
        <Lista etiqueta="Estado" opciones={ESTADOS} vacia="Todos" value={filtros.estado} onChange={(e) => setFiltros({ estado: e.target.value, pagina: 1 })} />
      </div>
      <Tabla
        clave="id_conteo"
        filas={lista.datos?.datos}
        vacio="No hay conteos."
        columnas={[
          ['N.°', (c) => c.id_conteo],
          ['Fecha', (c) => fecha(c.fecha)],
          ['Contó', (c) => c.contador],
          ['Estado', (c) => <Insignia valor={c.estado} />],
          ['Productos', (c) => c.lineas],
          ...(cuenta ? [] : [['Con diferencia', (c) => c.con_diferencia]]),
          ['Resolvió', (c) => c.aprobador ?? '—'],
          ['', (c) => <button type="button" className="btn-sec" onClick={() => setParams({ ver: c.id_conteo })}>Ver</button>],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={(pagina) => setFiltros({ ...filtros, pagina })} />
    </>
  )
}
