// QUÉ HACE: catálogo con filtros, orden y páginas de 12.
// POR QUÉ ASÍ: los filtros van en la dirección (?plataforma=PS5), así se puede compartir.
// CÓMO EXPLICARLO: "el buscador usa STARTING WITH: busca cómo empieza el nombre y usa el índice".
import { useSearchParams } from 'react-router-dom'
import { consulta } from '../../api'
import { CATEGORIAS, CONDICIONES, FORMATOS, PLATAFORMAS } from '../../formato'
import { leerFormulario } from '../../hooks/useAccion'
import { useDatos } from '../../hooks/useDatos'
import { Campo, Lista } from '../../components/Campo'
import TarjetaProducto from '../../components/TarjetaProducto'
import Paginacion from '../../components/Paginacion'
import Alerta from '../../components/Alerta'
import Esqueletos from '../../components/Esqueletos'
import { useTema } from '../../hooks/useTema'
import { FAMILIAS, TEMA_DE } from '../../temas/plataformas'
import Mascota from '../../components/Mascota'
import Vacio from '../../components/Vacio'

// La cabecera cambia de nombre y de mascota según la plataforma elegida
function Encabezado({ mundo }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4 overflow-hidden rounded-3xl px-6" style={{ background: 'var(--acento)', color: 'var(--sobre-acento)' }}>
      <h1 className="py-6">{mundo ? `Catálogo ${mundo.nombre}` : 'Catálogo'}</h1>
      <Mascota pose={mundo?.pose ?? 'lupa'} traje={mundo?.traje} color="#1c2142" detalle={mundo?.detalle} className="h-28 shrink-0" />
    </div>
  )
}

export default function Catalogo() {
  const [parametros, setParametros] = useSearchParams()
  const filtros = Object.fromEntries(parametros)
  const { datos, error, cargando } = useDatos(`/catalogo${consulta({ ...filtros, limite: 12 })}`)

  useTema(TEMA_DE[filtros.plataforma]) // la página toma el tema de la plataforma elegida

  const mundo = FAMILIAS.find((f) => f.tema === TEMA_DE[filtros.plataforma])

  // Cambiar un filtro regresa a la página 1
  const cambiar = (nombre, valor) => setParametros(consulta({ ...filtros, pagina: '', [nombre]: valor }))
  const filtro = (nombre) => ({ value: filtros[nombre] ?? '', onChange: (e) => cambiar(nombre, e.target.value) })

  return (
    <>
      <Encabezado mundo={mundo} />
      <div className="tarjeta mb-4 grid gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <form className="flex items-end gap-1 sm:col-span-3 lg:col-span-2" onSubmit={(e) => cambiar('busqueda', leerFormulario(e).busqueda.trim())}>
          <Campo etiqueta="El nombre empieza con" name="busqueda" defaultValue={filtros.busqueda ?? ''} placeholder="Ej. Mando (con mayúscula)" />
          <button className="btn">Buscar</button>
        </form>
        <Lista etiqueta="Categoría" opciones={CATEGORIAS} vacia="Todas" {...filtro('categoria')} />
        <Lista etiqueta="Plataforma" opciones={PLATAFORMAS} vacia="Todas" {...filtro('plataforma')} />
        <Lista etiqueta="Condición" opciones={CONDICIONES} vacia="Todas" {...filtro('condicion')} />
        <Lista etiqueta="Formato" opciones={FORMATOS} vacia="Todos" {...filtro('formato')} />
        <label>
          Orden
          <select {...filtro('orden')}>
            <option value="">Nombre</option>
            <option value="precio">Menor precio</option>
            <option value="precio_desc">Mayor precio</option>
            <option value="nuevo">Más nuevos</option>
          </select>
        </label>
        <label className="flex-row items-center gap-2">
          <input type="checkbox" checked={filtros.ofertas === 'true'} onChange={(e) => cambiar('ofertas', e.target.checked ? 'true' : '')} />
          Solo ofertas
        </label>
      </div>
      <Alerta error={error} />
      {cargando && <Esqueletos />}
      {datos?.total === 0 && <Vacio mensaje="No hay productos con esos filtros." boton="Quitar filtros" />}
      <div className="rejilla">
        {datos?.datos.map((p) => <TarjetaProducto key={p.id_producto} producto={p} />)}
      </div>
      <Paginacion datos={datos} alCambiar={(n) => setParametros(consulta({ ...filtros, pagina: n }))} />
    </>
  )
}
