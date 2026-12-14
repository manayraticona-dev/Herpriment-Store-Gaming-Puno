// QUÉ HACE: la imagen de un producto. Si hay foto en src/fotos/productos/<CODIGO>.jpg|png|webp, la usa;
// si no, los juegos tienen una portada propia y lo demás un dibujo sencillo.
// CÓMO EXPLICARLO: "Vite lee la carpeta y sabe qué fotos existen; el nombre del archivo es el código".
import { Axe, Biohazard, Blocks, Building2, Car, Earth, Flag, Gamepad2, Mountain, Music, Rocket, Swords, Ticket, Trees, Trophy } from 'lucide-react'
import { legible } from '../formato'

const ARCHIVOS = import.meta.glob('../fotos/productos/*.{jpg,jpeg,png,webp,avif}', { eager: true, query: '?url', import: 'default' })
const FOTOS = Object.fromEntries(Object.entries(ARCHIVOS).map(([ruta, url]) => [ruta.split('/').pop().split('.')[0], url]))

const relleno = { fill: 'var(--acento)' }
const linea = { fill: 'none', stroke: 'var(--sobre-acento)', strokeWidth: 4, strokeLinecap: 'round' }

const DIBUJOS = {
  CONSOLA: <><rect x="24" y="32" width="112" height="38" rx="12" style={relleno} /><path d="M40 51h50" style={linea} /><circle cx="116" cy="51" r="6" style={linea} /></>,
  MANDO: <><path d="M52 30h56c20 0 31 20 34 40 2 16-12 22-22 10l-12-14H52L40 80c-10 12-24 6-22-10 3-20 14-40 34-40z" style={relleno} /><path d="M50 47h18M59 38v18M101 47h12" style={linea} /></>,
  ACCESORIO: <><path d="M44 62V50a36 36 0 0 1 72 0v12" style={{ ...linea, stroke: 'var(--acento)', strokeWidth: 8 }} /><rect x="32" y="54" width="25" height="34" rx="11" style={relleno} /><rect x="103" y="54" width="25" height="34" rx="11" style={relleno} /></>,
}

// Dibujos para los accesorios que no tienen foto
const POR_CODIGO = {
  ACC001: <><path d="M46 62V48a34 34 0 0 1 68 0v14" style={{ ...linea, stroke: '#2b3358', strokeWidth: 9 }} /><rect x="30" y="52" width="28" height="40" rx="14" fill="#f4f6fb" stroke="#2b3358" strokeWidth="4" /><rect x="102" y="52" width="28" height="40" rx="14" fill="#f4f6fb" stroke="#2b3358" strokeWidth="4" /><path d="M44 62v20m72-20v20" style={{ ...linea, stroke: '#0062c4' }} /></>,
  ACC002: <><rect x="34" y="66" width="92" height="22" rx="10" fill="#2b3358" /><path d="M38 24h26c10 0 14 14 14 26 0 10-10 10-13 0l-3-6H40l-3 6c-3 10-13 10-13 0 0-12 4-26 14-26zM96 24h26c10 0 14 14 14 26 0 10-10 10-13 0l-3-6H98l-3 6c-3 10-13 10-13 0 0-12 4-26 14-26z" fill="#f4f6fb" stroke="#2b3358" strokeWidth="4" /><path d="M51 46v20m58-20v20" style={{ ...linea, stroke: '#2b3358' }} /><path d="M64 77h32" style={{ ...linea, stroke: '#4cc3ff' }} /></>,
  ACC005: <><rect x="28" y="24" width="104" height="60" rx="18" fill="#2b3358" /><path d="M36 54h88" style={{ ...linea, stroke: '#d4000f', strokeDasharray: '6 6' }} /><circle cx="122" cy="54" r="5" fill="#d4000f" /><path d="M64 24v-6q0-6 8-6h16q8 0 8 6v6" style={{ ...linea, stroke: '#2b3358' }} /></>,
  ACC006: <><rect x="34" y="20" width="84" height="54" rx="7" fill="#dbeeff" stroke="#3b6fb5" strokeWidth="4" /><rect x="46" y="32" width="84" height="54" rx="7" fill="#eef7ffcc" stroke="#3b6fb5" strokeWidth="4" /><path d="M58 70l26-28M76 74l16-17" style={{ ...linea, stroke: '#8cc4ff' }} /></>,
}

const ICONO_JUEGO = {
  JUE001: Trophy, JUE002: Building2, JUE003: Axe, JUE004: Trees, JUE005: Car, JUE006: Rocket, JUE007: Mountain,
  JUE008: Flag, JUE009: Earth, JUE010: Blocks, JUE011: Swords, JUE012: Ticket, JUE013: Music, JUE014: Biohazard,
}

// Portada de un juego: el color sale del código, así cada juego tiene la suya
function Portada({ producto: p }) {
  const tono = [...(p.codigo ?? p.nombre)].reduce((suma, letra) => suma * 31 + letra.charCodeAt(0), 7) % 360
  const Icono = ICONO_JUEGO[p.codigo] ?? Gamepad2
  return (
    <div className="portada" style={{ '--tono': tono }} role="img" aria-label={`Portada de ${p.nombre}`}>
      <span className="portada-banda">{legible(p.plataforma)}</span>
      <Icono size={52} strokeWidth={1.75} className="relative mx-auto drop-shadow-lg" aria-hidden="true" />
      <span className="portada-titulo">{p.nombre}</span>
    </div>
  )
}

export default function IlustracionProducto({ producto: p }) {
  const foto = FOTOS[p.codigo]
  let imagen
  if (foto) imagen = <img src={foto} alt={p.nombre} loading="lazy" className="h-full w-full object-contain" />
  else if (p.categoria === 'VIDEOJUEGO') imagen = <Portada producto={p} />
  else {
    imagen = (
      <svg viewBox="0 0 160 100" role="img" aria-label={`Dibujo de ${legible(p.categoria).toLowerCase()}`} className="h-full w-full">
        {POR_CODIGO[p.codigo] ?? DIBUJOS[p.categoria] ?? DIBUJOS.ACCESORIO}
      </svg>
    )
  }
  return <div className="lamina">{imagen}</div>
}
