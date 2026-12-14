// QUÉ HACE: muestra un mensaje de error (rojo) o de éxito (verde).
export default function Alerta({ error, aviso }) {
  if (!error && !aviso) return null
  return (
    <p role="alert" className={`my-2 rounded border p-2 text-sm ${error ? 'border-red-300 bg-red-50 text-red-800' : 'border-green-300 bg-green-50 text-green-800'}`}>
      {error || aviso}
    </p>
  )
}
