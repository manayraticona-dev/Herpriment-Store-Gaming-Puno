// QUÉ HACE: pestañas del taller. El técnico no busca clientes, por eso solo ve sus órdenes.
import { useState } from 'react'
import { useSesion } from '../../contexto/SesionContext'
import Ordenes from './Ordenes'
import Recepcion from './Recepcion'

export default function Taller() {
  const { usuario } = useSesion()
  const recibe = usuario.rol !== 'TECNICO'
  const [pestana, setPestana] = useState('ordenes')
  const boton = (nombre, texto) => (
    <button type="button" className={pestana === nombre ? 'btn' : 'btn-sec'} onClick={() => setPestana(nombre)}>{texto}</button>
  )
  return (
    <>
      <h1 className="no-imprimir">Taller</h1>
      {recibe && <div className="no-imprimir mb-3 flex gap-2">{boton('ordenes', 'Órdenes')}{boton('recepcion', 'Recepción')}</div>}
      {pestana === 'recepcion' && recibe ? <Recepcion /> : <Ordenes />}
    </>
  )
}
