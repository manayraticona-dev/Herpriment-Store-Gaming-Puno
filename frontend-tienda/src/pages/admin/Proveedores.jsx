// QUÉ HACE: alta y edición de proveedores (solo admin).
import { useState } from 'react'
import { pedir } from '../../api'
import { leerFormulario, useAccion } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo } from '../../components/Campo'
import Alerta from '../../components/Alerta'
import Paginacion from '../../components/Paginacion'
import Tabla from '../../components/Tabla'

// Sirve para crear (editado = null) y para editar
function FormularioProveedor({ editado, ocupado, alGuardar, alCancelar }) {
  const p = editado ?? {}
  return (
    <form onSubmit={alGuardar} className="tarjeta mb-3 grid items-end gap-2 sm:grid-cols-3">
      <Campo etiqueta="RUC" name="ruc" defaultValue={p.ruc} required pattern="(10|20)[0-9]{9}" title="11 dígitos que empiezan en 10 o 20" maxLength={11} />
      <Campo etiqueta="Razón social" name="razonSocial" defaultValue={p.razon_social} required maxLength={100} />
      <Campo etiqueta="Teléfono" name="telefono" defaultValue={p.telefono ?? ''} pattern="9[0-9]{8}" title="9 dígitos que empiezan en 9" maxLength={9} />
      <Campo etiqueta="Correo" name="correo" type="email" defaultValue={p.email ?? ''} maxLength={100} />
      <label className="flex-row items-center gap-2"><input type="checkbox" name="activo" defaultChecked={p.activo ?? true} />Activo</label>
      <div className="flex gap-2">
        <button className="btn" disabled={ocupado}>{editado ? 'Guardar cambios' : 'Crear'}</button>
        {editado && <button type="button" className="btn-sec" onClick={alCancelar}>Cancelar</button>}
      </div>
    </form>
  )
}

export default function Proveedores() {
  const [pagina, setPagina] = useState(1)
  const [editado, setEditado] = useState(null)
  const lista = useDatos(`/admin/proveedores?pagina=${pagina}`)
  const { error, aviso, ocupado, ejecutar } = useAccion()

  function guardar(evento) {
    const datos = leerFormulario(evento)
    const formulario = evento.target
    ejecutar(async () => {
      const cuerpo = { ...datos, activo: datos.activo === 'on' }
      await pedir(editado ? `/admin/proveedores/${editado.id_proveedor}` : '/admin/proveedores', { metodo: editado ? 'PUT' : 'POST', cuerpo })
      setEditado(null)
      formulario.reset()
      lista.recargar()
    }, 'Proveedor guardado')
  }

  return (
    <>
      <h1>Proveedores</h1>
      <FormularioProveedor key={editado?.id_proveedor ?? 'nuevo'} editado={editado} ocupado={ocupado} alGuardar={guardar} alCancelar={() => setEditado(null)} />
      <Alerta error={error || lista.error} aviso={aviso} />
      <Tabla
        clave="id_proveedor"
        filas={lista.datos?.datos}
        columnas={[
          ['RUC', (p) => p.ruc],
          ['Razón social', (p) => p.razon_social],
          ['Teléfono', (p) => p.telefono ?? '—'],
          ['Correo', (p) => p.email ?? '—'],
          ['Activo', (p) => (p.activo ? 'Sí' : 'No')],
          ['', (p) => <button type="button" className="btn-sec" onClick={() => setEditado(p)}>Editar</button>],
        ]}
      />
      <Paginacion datos={lista.datos} alCambiar={setPagina} />
    </>
  )
}
