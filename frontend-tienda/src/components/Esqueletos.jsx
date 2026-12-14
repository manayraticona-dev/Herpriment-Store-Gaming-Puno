// QUÉ HACE: tarjetas grises que parpadean mientras llegan los productos.
export default function Esqueletos({ cantidad = 6 }) {
  return (
    <div className="rejilla" role="status" aria-label="Cargando productos">
      {Array.from({ length: cantidad }, (_, i) => <div key={i} className="tarjeta esqueleto h-80" />)}
    </div>
  )
}
