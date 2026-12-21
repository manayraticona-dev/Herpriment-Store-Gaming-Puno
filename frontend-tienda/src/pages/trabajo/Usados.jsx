// QUÉ HACE: compra de equipos usados a particulares (F12, A10). Pide DNI, número de serie, declaración
//   de procedencia y el técnico que revisó el equipo; el pago sale de la caja abierta.
// POR QUÉ ASÍ: es la defensa contra comprar equipos robados: queda quién vendió (con DNI), qué serie tenía
//   y quién lo revisó. La base limita a 2 compras por persona en 30 días y rechaza series sospechosas.
// CÓMO EXPLICARLO: "sin DNI, sin serie, sin declaración y sin revisión del técnico, no se compra".
import { useState } from 'react'
import { pedir } from '../../api'
import { useSesion } from '../../contexto/SesionContext'
import { fecha, legible, soles } from '../../formato'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import BuscarCliente from '../../components/BuscarCliente'
import Mascota from '../../components/Mascota'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

export default function Usados() {
  const { usuario } = useSesion()
  const compra = ['VENDEDOR', 'SUPERVISOR'].includes(usuario.rol) // el admin solo mira
  const [pagina, setPagina] = useState(1)
  const [cliente, setCliente] = useState(null)
  const lista = useDatos(`/usados?pagina=${pagina}`)
  const productos = useDatos(compra ? '/usados/productos' : null)
  const tecnicos = useDatos(compra ? '/tecnicos' : null)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function registrar(evento) {
    const f = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      if (!cliente) throw new Error('Busque a la persona por su DNI antes de comprar')
      await pedir('/usados', {
        metodo: 'POST',
        cuerpo: {
          idCliente: cliente.id_cliente,
          idProducto: Number(f.idProducto),
          numeroSerie: f.numeroSerie,
          monto: Number(f.monto),
          idTecnico: Number(f.idTecnico),
          declaraProcedencia: f.declaraProcedencia === 'on', // casilla marcada = true
        },
      })
      formulario.reset()
      setCliente(null)
      lista.recargar()
      productos.recargar()
    }, 'Compra registrada: el pago sale de su caja y el stock subió en 1')
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <Mascota pose="lupa" className="h-24 shrink-0" />
        <div>
          <h1>Compra de usados</h1>
          <p className="text-sm">La tienda le compra un equipo usado a una persona. Máximo 2 compras por persona en 30 días.</p>
        </div>
      </div>

      {compra ? (
        <section className="tarjeta mb-4">
          <h2>1. ¿Quién vende?</h2>
          <BuscarCliente cliente={cliente} alElegir={setCliente} />
          <h2 className="mt-3">2. El equipo</h2>
          <form onSubmit={registrar} className="grid items-end gap-2 sm:grid-cols-3">
            <label>
              Producto usado
              <select name="idProducto" required>
                <option value="">Elija</option>
                {productos.datos?.map((p) => <option key={p.id_producto} value={p.id_producto}>{p.codigo} · {p.nombre}</option>)}
              </select>
            </label>
            <Campo etiqueta="Número de serie" name="numeroSerie" required maxLength={30} autoComplete="off" />
            <Campo etiqueta="Monto a pagar (S/)" name="monto" type="number" min="0.01" step="0.01" required />
            <label>
              Técnico que lo revisó
              <select name="idTecnico" required>
                <option value="">Elija</option>
                {tecnicos.datos?.map((t) => <option key={t.id_usuario} value={t.id_usuario}>{t.nombre}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-2 sm:col-span-2">
              <input type="checkbox" name="declaraProcedencia" className="w-auto" />
              La persona declara que el equipo es suyo y no es robado.
            </label>
            <button className="btn sm:col-span-3" disabled={ocupado}>Registrar compra</button>
          </form>
          <p className="text-suave mt-2 text-xs">Necesita tener su caja abierta (pantalla «Mi caja»): el pago sale del efectivo del turno.</p>
        </section>
      ) : <p className="tarjeta mb-3 text-sm">Solo el vendedor y el supervisor compran usados. Aquí puede revisar quién compró y quién revisó cada equipo.</p>}

      <Alerta error={error || lista.error} aviso={aviso} />
      <Tabla
        clave="id_compra_usado"
        filas={lista.datos?.datos}
        vacio="Todavía no se compró ningún usado."
        columnas={[
          ['Fecha', (c) => fecha(c.fecha)],
          ['Vendió', (c) => `${c.vendedor_particular} (DNI ${c.dni})`],
          ['Producto', (c) => `${c.codigo} · ${c.producto} (${legible(c.plataforma)})`],
          ['Serie', (c) => c.numero_serie],
          ['Pagado', (c) => soles(c.monto_pagado)],
          ['Registró', (c) => c.registro],
          ['Revisó', (c) => c.tecnico],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={setPagina} />
    </>
  )
}
