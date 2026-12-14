// QUÉ HACE: adornos de fondo: objetos gamer en los costados y la nieve que cae (dibujos propios).
import Pegatina from './Pegatina'

const COSTADOS = [
  ['mando', 'left-[2%] top-[20%]'], ['moneda', 'left-[5%] top-[44%]'], ['trofeo', 'left-[1.5%] top-[64%]'], ['corazon', 'left-[5.5%] top-[84%]'],
  ['consola', 'right-[2%] top-[24%]'], ['estrella', 'right-[5%] top-[46%]'], ['dado', 'right-[2%] top-[65%]'], ['gema', 'right-[6%] top-[13%]'],
]

// Posición, tamaño y velocidad de cada copo salen de su número
const COPOS = Array.from({ length: 70 }, (_, i) => ({
  left: `${(i * 37) % 101}%`,
  width: 4 + ((i * 7) % 8),
  height: 4 + ((i * 7) % 8),
  animationDuration: `${9 + ((i * 5) % 11)}s`,
  animationDelay: `-${(i * 13) % 19}s`,
}))

export default function Decorado() {
  return (
    <div className="no-imprimir" aria-hidden="true">
      <div className="costados">
        {COSTADOS.map(([nombre, lugar], i) => (
          <Pegatina key={nombre} nombre={nombre} className={`flota absolute w-[clamp(3.5rem,5vw,6.5rem)] ${lugar}`} style={{ animationDelay: `-${i * 0.7}s` }} />
        ))}
      </div>
      <div className="nieve">
        {COPOS.map((estilo, i) => <span key={i} style={estilo} />)}
      </div>
    </div>
  )
}
