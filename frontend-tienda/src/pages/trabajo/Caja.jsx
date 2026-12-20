// QUÉ HACE: venta en mostrador: cliente, productos, descuento, total y boleta.
// Descuento: hasta 10% libre · de 10% a 20% pide la clave del supervisor · más de 20% no se puede (A3).
// POR QUÉ ASÍ: envía producto, cantidad y descuento; nunca precios (SEC-02). Es todo o nada (BD-PER-03).
// CÓMO EXPLICARLO: "si no hay stock de una línea, no se guarda ni la boleta".
import { useEffect, useRef, useState } from 'react'
import { consulta, pedir } from '../../api'
import { nivelDescuento, PAGOS, soles } from '../../formato'
import { useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Lista } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import AutorizacionSupervisor from '../../components/AutorizacionSupervisor'
import Boleta from '../../components/Boleta'
import BuscarCliente from '../../components/BuscarCliente'
import Tabla from '../../components/Tabla'

// Aviso bajo el descuento de cada línea
function AvisoDescuento({ nivel }) {
  if (nivel === 'PROHIBIDO') return <span className="block text-red-700">Supera el 20%</span>
  if (nivel === 'SUPERVISOR') return <span className="block text-amber-700">Pide supervisor</span>
  return null
}

export default function Caja() {
  const [cliente, setCliente] = useState(null) // null = CLIENTE VARIOS
  const [texto, setTexto] = useState('')
  const [lineas, setLineas] = useState([])
  const [metodoPago, setMetodoPago] = useState('EFECTIVO')
  const [venta, setVenta] = useState(null)
  const [numeroVenta, setNumeroVenta] = useState(0) // limpia el buscador de cliente
  const [llamando, setLlamando] = useState(false) // true = se muestra la ventana del supervisor
  const { error, ocupado, ejecutar } = useAccion()
  const resultados = useDatos(texto.trim() ? `/productos${consulta({ busqueda: texto.trim(), limite: 8 })}` : null)
  const buscador = useRef(null)
  const cobrar = useRef(null)

  // Atajos de teclado: F2 buscar, F9 cobrar
  useEffect(() => {
    function tecla(e) {
      if (e.key === 'F2') { e.preventDefault(); buscador.current?.focus() }
      if (e.key === 'F9') { e.preventDefault(); cobrar.current?.click() }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  const total = lineas.reduce((s, l) => s + (l.precio - l.descuento) * l.cantidad, 0)
  const gravada = total / 1.18
  const nivel = (l) => nivelDescuento(l.descuento, l.precio)
  const excedida = lineas.some((l) => nivel(l) === 'PROHIBIDO')
  const pideSupervisor = lineas.some((l) => nivel(l) === 'SUPERVISOR')

  function agregar(p) {
    if (lineas.some((l) => l.idProducto === p.id_producto)) return
    setLineas([...lineas, { idProducto: p.id_producto, nombre: p.nombre, precio: p.precio_final, stock: p.stock, cantidad: 1, descuento: 0 }])
    setTexto('')
    setVenta(null)
  }

  const editar = (id, campo, valor) => setLineas(lineas.map((l) => (l.idProducto === id ? { ...l, [campo]: Number(valor) } : l)))

  // autorizacion = { usuario, clave } del supervisor; solo existe si algún descuento pasa del 10%
  const confirmar = (autorizacion) => ejecutar(async () => {
    const items = lineas.map(({ idProducto, cantidad, descuento }) => ({ idProducto, cantidad, descuento }))
    const cuerpo = { idCliente: cliente?.id_cliente, metodoPago, items, autorizacion }
    setVenta(await pedir('/ventas', { metodo: 'POST', cuerpo }))
    setLlamando(false)
    setLineas([])
    setCliente(null)
    setNumeroVenta(numeroVenta + 1)
    window.scrollTo(0, 0)
  })

  // Si hay un descuento de 10% a 20%, primero se llama al supervisor
  const alCobrar = () => (pideSupervisor ? setLlamando(true) : confirmar())

  const numero = (l, campo, propiedades) => (
    <input type="number" aria-label={`${campo} de ${l.nombre}`} className="w-24" value={l[campo]} onChange={(e) => editar(l.idProducto, campo, e.target.value)} {...propiedades} />
  )

  return (
    <div className="flex flex-col gap-4">
      <h1 className="no-imprimir">Caja</h1>
      {venta && <Boleta venta={venta} />}

      <section className="tarjeta no-imprimir">
        <h2>1. Cliente {!cliente && <span className="text-sm font-normal">(sin DNI: Cliente varios)</span>}</h2>
        <BuscarCliente key={numeroVenta} cliente={cliente} alElegir={setCliente} />
      </section>

      <section className="tarjeta no-imprimir">
        <h2>2. Productos (F2)</h2>
        <input ref={buscador} className="w-full" aria-label="Buscar producto" placeholder="Nombre (empieza con) o código, ej. Mando o CON001" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Alerta error={resultados.error} />
        {resultados.datos?.total === 0 && <p className="text-sm">Sin resultados.</p>}
        <ul>
          {resultados.datos?.datos.map((p) => (
            <li key={p.id_producto} className="flex items-center justify-between border-b border-slate-200 py-1 text-sm">
              <span>{p.codigo} · {p.nombre} · {soles(p.precio_final)} · stock {p.stock}</span>
              <button type="button" className="btn-sec" disabled={p.stock === 0} onClick={() => agregar(p)}>Agregar</button>
            </li>
          ))}
        </ul>
        <Tabla
          clave="idProducto"
          filas={lineas}
          vacio="Agregue productos a la venta."
          columnas={[
            ['Producto', (l) => <>{l.nombre}{l.cantidad > l.stock && <span className="block text-red-700">Solo hay {l.stock}</span>}</>],
            ['Precio', (l) => soles(l.precio)],
            ['Cantidad', (l) => numero(l, 'cantidad', { min: 1 })],
            ['Desc. por unidad', (l) => <>{numero(l, 'descuento', { min: 0, step: '0.01' })}<AvisoDescuento nivel={nivel(l)} /></>],
            ['Subtotal', (l) => soles((l.precio - l.descuento) * l.cantidad)],
            ['', (l) => <button type="button" className="btn-sec" onClick={() => setLineas(lineas.filter((x) => x !== l))}>Quitar</button>],
          ]}
        />
      </section>

      <section className="tarjeta no-imprimir flex flex-wrap items-end justify-between gap-3">
        <Lista etiqueta="3. Método de pago" opciones={PAGOS} value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)} />
        <div className="text-right">
          <p className="text-sm">Op. gravada {soles(gravada)} · IGV {soles(total - gravada)}</p>
          <p className="text-2xl font-bold">Total {soles(total)}</p>
        </div>
        <button ref={cobrar} type="button" className="btn" disabled={ocupado || !lineas.length || excedida} onClick={alCobrar}>Confirmar venta (F9)</button>
        <div className="w-full"><Alerta error={error} /></div>
      </section>
      {llamando && (
        <AutorizacionSupervisor
          motivo="Hay un descuento mayor al 10%. Necesita la clave de un supervisor."
          error={error}
          ocupado={ocupado}
          alAutorizar={confirmar}
          alCancelar={() => setLlamando(false)}
        />
      )}
    </div>
  )
}
