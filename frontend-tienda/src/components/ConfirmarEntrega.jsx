// QUÉ HACE: ventana "Antes de cobrar" (F11, A6): se prueba frente al cliente y el cliente acepta la política.
// POR QUÉ ASÍ: es una ventana aparte para no tocar el carrito de los trabajadores. Marcar casillas aquí es
//   comodidad; la regla de verdad la exige la base (E_PRUEBA_REQUERIDA y E_POLITICA_NO_ACEPTADA).
// CÓMO EXPLICARLO: "el vendedor prueba la consola delante del cliente, lo marca, y el cliente acepta que no
//   hay devoluciones. Queda guardado en la boleta: VENTA_PRODUCTO.PROBADO y VENTA.ACEPTA_POLITICA".
import { useEffect, useRef, useState } from 'react'
import { TEXTO_POLITICA } from '../formato'
import Alerta from './Alerta'
import Mascota from './Mascota'

// productos: [{ id, nombre }] consolas y mandos, cada uno con su casilla "Probado".
// unSoloProbado: para pedidos web, una casilla única que cubre todo el pedido.
// alConfirmar({ probados: { [id]: true }, probado, aceptaPolitica }) · alCancelar()
function Ventana({ productos = [], unSoloProbado = false, error, ocupado, alConfirmar, alCancelar }) {
  const ventana = useRef(null)
  const [probados, setProbados] = useState({}) // { idProducto: true/false }
  const [probado, setProbado] = useState(false)
  const [acepta, setAcepta] = useState(false)

  // <dialog> es la ventana emergente del navegador: showModal() la abre y bloquea el fondo
  useEffect(() => {
    const dialogo = ventana.current
    dialogo.showModal()
    return () => dialogo.close()
  }, [])

  const faltanPruebas = productos.some((p) => !probados[p.id])
  const listo = acepta && !faltanPruebas
  const hayPruebas = productos.length > 0

  return (
    <dialog ref={ventana} onCancel={alCancelar} className="tarjeta m-auto w-full max-w-md backdrop:bg-black/50">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => { e.preventDefault(); alConfirmar({ probados, probado, aceptaPolitica: acepta }) }}
      >
        <div className="flex items-center gap-3">
          <Mascota pose={hayPruebas || unSoloProbado ? 'control' : 'senala'} className="h-20 shrink-0" />
          <div>
            <h2>Antes de cobrar</h2>
            <p className="text-sm">{hayPruebas || unSoloProbado ? 'Pruebe el equipo frente al cliente y marque la casilla.' : 'Pida al cliente que acepte la política.'}</p>
          </div>
        </div>

        {productos.map((p) => (
          <label key={p.id} className="flex flex-row items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 w-auto" checked={Boolean(probados[p.id])} onChange={(e) => setProbados({ ...probados, [p.id]: e.target.checked })} />
            <span>Probado frente al cliente: <b>{p.nombre}</b></span>
          </label>
        ))}

        {unSoloProbado && (
          <label className="flex flex-row items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 w-auto" checked={probado} onChange={(e) => setProbado(e.target.checked)} />
            <span>Probado frente al cliente (todas las consolas y mandos de este pedido)</span>
          </label>
        )}

        <div className="rounded-2xl border-2 p-2 text-sm" style={{ borderColor: 'var(--linea)' }}>
          <p className="mb-1">{TEXTO_POLITICA}</p>
          <label className="flex flex-row items-start gap-2">
            <input type="checkbox" className="mt-1 w-auto" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} />
            <span><b>El cliente aceptó la política</b></span>
          </label>
        </div>

        <Alerta error={error} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-sec" onClick={alCancelar}>Cancelar</button>
          <button className="btn" disabled={ocupado || !listo}>Cobrar</button>
        </div>
      </form>
    </dialog>
  )
}

// abierta = false no dibuja nada; así la pantalla que la usa no necesita un "if" más
export default function ConfirmarEntrega({ abierta = true, ...propiedades }) {
  return abierta ? <Ventana {...propiedades} /> : null
}
