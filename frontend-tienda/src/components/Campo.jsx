// QUÉ HACE: etiqueta + caja de texto o lista (todos los formularios se ven igual).
import { legible } from '../formato'

export function Campo({ etiqueta, ...propiedades }) {
  return (
    <label>
      {etiqueta}
      <input {...propiedades} />
    </label>
  )
}

export function Lista({ etiqueta, opciones, vacia, ...propiedades }) {
  return (
    <label>
      {etiqueta}
      <select {...propiedades}>
        {vacia !== undefined && <option value="">{vacia}</option>}
        {opciones.map((o) => <option key={o} value={o}>{legible(o)}</option>)}
      </select>
    </label>
  )
}
