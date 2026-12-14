// QUÉ HACE: información del servicio técnico y el aviso de riesgo.
import { Cpu, LockOpen, SprayCan, Wrench } from 'lucide-react'
import Mascota from '../../components/Mascota'

const SERVICIOS = [
  ['Mantenimiento y limpieza', 'Limpieza interna y cambio de pasta térmica.', SprayCan, '#0b8a83'],
  ['Reparación', 'Diagnóstico y reparación de consolas y mandos.', Wrench, '#2f6fe4'],
  ['Flasheo', 'Instalación o cambio del software del equipo. Requiere aceptar el riesgo.', Cpu, '#e8730c'],
  ['Liberación', 'Requiere aceptar el riesgo.', LockOpen, '#d4202f'],
]

export default function ServicioTecnico() {
  return (
    <>
      <section className="taller mb-8">
        <Mascota pose="herramienta" traje="audifonos" color="#1c2142" className="w-40 shrink-0 self-end sm:w-52" />
        <div className="py-8">
          <h1 className="titulo-taller">Servicio técnico</h1>
          <p className="max-w-md">Trae tu equipo a la tienda. El avance se ve en “Mi cuenta”.</p>
        </div>
      </section>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {SERVICIOS.map(([nombre, detalle, Icono, color]) => (
          <article key={nombre} className="servicio" style={{ '--c': color }}>
            <span className="ficha-icono"><Icono size={28} aria-hidden="true" /></span>
            <h2>{nombre}</h2>
            <p className="text-suave text-sm">{detalle}</p>
          </article>
        ))}
      </div>
      <p className="aviso mt-6">
        Aviso: el flasheo y la liberación pueden anular la garantía del fabricante y conllevan riesgo de daño.
      </p>
    </>
  )
}
