// QUÉ HACE: tabla genérica. "columnas" dice el título y cómo sacar cada dato.
// POR QUÉ ASÍ: React escribe los datos como texto, nunca como HTML (contra XSS).
export default function Tabla({ columnas, filas, clave, vacio = 'No hay registros' }) {
  if (!filas) return <p className="py-2 text-sm">Cargando…</p>
  if (!filas.length) return <p className="py-2 text-sm text-suave">{vacio}</p>
  return (
    <div className="overflow-x-auto">
      <table>
        <thead>
          <tr>{columnas.map(([titulo]) => <th key={titulo}>{titulo}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((fila, numero) => (
            <tr key={clave ? fila[clave] : numero}>
              {columnas.map(([titulo, valor]) => <td key={titulo}>{valor(fila)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
