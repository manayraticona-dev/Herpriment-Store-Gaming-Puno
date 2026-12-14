// QUÉ HACE: busca un cliente por DNI; si no existe, lo registra; también lo edita.
// POR QUÉ ASÍ: teléfono y correo llegan tapados (enmascaramiento, BD-SEG-03).
import { useState } from 'react'
import { pedir } from '../api'
import { leerFormulario, useAccion } from '../hooks/useAccion'
import { Campo } from './Campo'
import Alerta from './Alerta'

function ResumenCliente({ cliente, alEditar, alQuitar }) {
  return (
    <p className="mt-2 text-sm">
      <b>{cliente.nombres} {cliente.apellidos}</b> · DNI {cliente.dni} · Tel. {cliente.telefono_oculto ?? '—'}
      <button type="button" className="ml-2 cursor-pointer underline" onClick={alEditar}>Editar</button>
      <button type="button" className="ml-2 cursor-pointer underline" onClick={alQuitar}>Quitar</button>
    </p>
  )
}

// Sirve para registrar (sin cliente) y para editar
function FormularioCliente({ cliente, dni, ocupado, alGuardar }) {
  const previo = cliente ?? {}
  return (
    <form onSubmit={alGuardar} className="mt-2 grid gap-2 sm:grid-cols-2">
      <p className="text-sm sm:col-span-2">{cliente ? 'Editar cliente (deje vacío teléfono o correo para no cambiarlos)' : 'No está registrado: complete sus datos'}</p>
      <Campo etiqueta="DNI" name="dni" defaultValue={previo.dni ?? dni} required pattern="[0-9]{8}" title="8 dígitos" maxLength={8} />
      <Campo etiqueta="Nombres" name="nombres" defaultValue={previo.nombres ?? ''} required maxLength={100} />
      <Campo etiqueta="Apellidos" name="apellidos" defaultValue={previo.apellidos ?? ''} required maxLength={100} />
      <Campo etiqueta="Teléfono" name="telefono" pattern="9[0-9]{8}" title="9 dígitos que empiezan en 9" maxLength={9} />
      <Campo etiqueta="Correo" name="correo" type="email" maxLength={100} />
      <button className="btn self-end" disabled={ocupado}>Guardar cliente</button>
    </form>
  )
}

export default function BuscarCliente({ cliente, alElegir }) {
  const [dni, setDni] = useState('')
  const [formulario, setFormulario] = useState(false)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function buscar(evento) {
    evento.preventDefault()
    ejecutar(async () => {
      const { datos } = await pedir(`/clientes?dni=${encodeURIComponent(dni)}`)
      alElegir(datos[0] ?? null)
      setFormulario(!datos[0])
    })
  }

  function guardar(evento) {
    const cuerpo = leerFormulario(evento)
    ejecutar(async () => {
      const guardado = await pedir(cliente ? `/clientes/${cliente.id_cliente}` : '/clientes', { metodo: cliente ? 'PUT' : 'POST', cuerpo })
      alElegir(guardado)
      setFormulario(false)
    }, 'Cliente guardado')
  }

  return (
    <div>
      <form onSubmit={buscar} className="flex items-end gap-2">
        <Campo etiqueta="DNI del cliente" value={dni} onChange={(e) => setDni(e.target.value)} required pattern="[0-9]{8}" title="8 dígitos" maxLength={8} inputMode="numeric" />
        <button className="btn-sec" disabled={ocupado}>Buscar</button>
      </form>
      {cliente && (
        <ResumenCliente cliente={cliente} alEditar={() => setFormulario(!formulario)} alQuitar={() => { alElegir(null); setFormulario(false) }} />
      )}
      {formulario && (
        <FormularioCliente key={cliente?.id_cliente ?? 'nuevo'} cliente={cliente} dni={dni} ocupado={ocupado} alGuardar={guardar} />
      )}
      <Alerta error={error} aviso={aviso} />
    </div>
  )
}
