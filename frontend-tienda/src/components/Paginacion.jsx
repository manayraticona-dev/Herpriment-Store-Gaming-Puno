// QUÉ HACE: botones Anterior y Siguiente de las listas (ARQ-04).
export default function Paginacion({ datos, alCambiar }) {
  if (!datos) return null
  const paginas = Math.max(1, Math.ceil(datos.total / datos.limite))
  return (
    <div className="no-imprimir mt-3 flex items-center gap-3 text-sm">
      <button type="button" className="btn-sec" disabled={datos.pagina <= 1} onClick={() => alCambiar(datos.pagina - 1)}>Anterior</button>
      <span>Página {datos.pagina} de {paginas} · {datos.total} registros</span>
      <button type="button" className="btn-sec" disabled={datos.pagina >= paginas} onClick={() => alCambiar(datos.pagina + 1)}>Siguiente</button>
    </div>
  )
}
