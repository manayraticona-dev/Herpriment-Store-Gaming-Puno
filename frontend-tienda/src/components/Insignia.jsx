// QUÉ HACE: etiqueta de color para estados y avisos.
import { legible } from '../formato'

const COLORES = {
  OFERTA: 'bg-rose-100 text-rose-800', AGOTADO: 'bg-slate-200 text-slate-700',
  ULTIMAS_UNIDADES: 'bg-amber-100 text-amber-800', USADO: 'bg-orange-100 text-orange-800',
  DIGITAL: 'bg-sky-100 text-sky-800', PENDIENTE: 'bg-amber-100 text-amber-800',
  CONVERTIDO: 'bg-green-100 text-green-800', EMITIDA: 'bg-green-100 text-green-800',
  ENTREGADO: 'bg-green-100 text-green-800', LISTO: 'bg-teal-100 text-teal-800',
  CANCELADO: 'bg-red-100 text-red-800', ANULADA: 'bg-red-100 text-red-800',
  ABANDONADO: 'bg-orange-100 text-orange-800',
}

export default function Insignia({ valor, texto }) {
  const clave = String(valor).trim()
  const late = clave === 'OFERTA' || clave === 'ULTIMAS_UNIDADES' ? 'latido' : ''
  return <span className={`${late} inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${COLORES[clave] ?? 'bg-indigo-100 text-indigo-800'}`}>{texto ?? legible(clave)}</span>
}
