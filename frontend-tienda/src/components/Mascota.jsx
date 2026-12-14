// QUÉ HACE: la mascota de la tienda (dibujo propio). Está cortada en capas para poder mover los brazos.
// CÓMO EXPLICARLO: "es un títere: cada brazo es una imagen aparte que gira desde el hombro".
import cuerpo from '../fotos/mascota/cuerpo.webp'
import brazoI from '../fotos/mascota/brazo-i.webp'
import brazoD from '../fotos/mascota/brazo-d.webp'
import piernaI from '../fotos/mascota/pierna-i.webp'
import piernaD from '../fotos/mascota/pierna-d.webp'

// Todas las medidas son las del dibujo original: 613 x 627
const capa = (url) => <image href={url} width="613" height="627" />

// angulos: cuánto gira cada brazo [izquierdo, derecho]. mueve: cuánto se balancea cada uno.
const POSES = {
  reposo: { angulos: [6, -6], mueve: [4, 4] },
  saluda: { angulos: [8, -140], mueve: [3, 18], rapido: true, sonrie: true },
  celebra: { angulos: [145, -145], mueve: [12, 12], rapido: true, sonrie: true, salta: true },
  senala: { angulos: [100, -6], mueve: [7, 3] },
  piensa: { angulos: [8, 75], mueve: [0, 3], delante: true },
  tapa: { angulos: [-127, 127], mueve: [0, 0], delante: true },
  control: { angulos: [-57, 57], mueve: [3, 3], delante: true, sonrie: true, centro: 'mando' },
  herramienta: { angulos: [8, -105], mueve: [3, 18], rapido: true, derecha: 'llave' },
  lupa: { angulos: [8, -100], mueve: [3, 9], derecha: 'lupa' },
  bolsa: { angulos: [35, -8], mueve: [6, 3], sonrie: true, izquierda: 'bolsa' },
  duda: { angulos: [55, -55], mueve: [7, 7], centro: 'pregunta' },
}

// Cosas que sostiene, dibujadas alrededor del punto (0, 0)
const OBJETOS = {
  llave: <path d="M-11 8V-52a30 30 0 0 1-8-52v28h38v-28a30 30 0 0 1-8 52V8a11 11 0 0 1-22 0z" fill="#aab6cf" stroke="#4d5873" strokeWidth="5" strokeLinejoin="round" />,
  lupa: (
    <>
      <path d="M0 0v-42" stroke="#7a4b23" strokeWidth="20" strokeLinecap="round" />
      <circle cy="-90" r="48" fill="#bfe9ff99" stroke="#3b4568" strokeWidth="14" />
      <path d="M-24-100a28 28 0 0 1 20-20" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
    </>
  ),
  bolsa: (
    <>
      <path d="M-22 22V4a22 22 0 0 1 44 0v18" fill="none" stroke="#8a1526" strokeWidth="9" />
      <path d="M-48 18h96l10 92q-58 14-116 0z" fill="#e8364f" stroke="#8a1526" strokeWidth="5" strokeLinejoin="round" />
      <circle cy="66" r="21" fill="#ffc53d" />
    </>
  ),
  mando: (
    <g transform="translate(321 425)">
      <path d="M-55-32h110c32 0 46 34 46 60 0 26-28 26-44 6l-12-14h-90l-12 14c-16 20-44 20-44-6 0-26 14-60 46-60z" fill="#2b3358" stroke="#fff" strokeWidth="6" />
      <path d="M-55-4h26m-13-13v26" stroke="#fff" strokeWidth="9" strokeLinecap="round" />
      <circle cx="40" cy="-10" r="8" fill="#ff4f6d" /><circle cx="56" cy="8" r="8" fill="#4cc3ff" />
    </g>
  ),
  pregunta: <text x="565" y="90" fontSize="120" fontWeight="700" fill="#ffc53d" stroke="#7a4b23" strokeWidth="5">?</text>,
}

const audifonos = (color, detalle) => (
  <>
    <path d="M108 235C70-50 570-50 534 235" fill="none" stroke={color} strokeWidth="24" strokeLinecap="round" />
    <rect x="78" y="200" width="56" height="96" rx="28" fill={color} />
    <rect x="510" y="200" width="56" height="96" rx="28" fill={color} />
    <rect x="96" y="220" width="18" height="56" rx="9" fill={detalle} />
    <rect x="530" y="220" width="18" height="56" rx="9" fill={detalle} />
  </>
)

const estrella = (x) => <path transform={`translate(${x} 216) scale(2.1)`} d="M0-22 6-8 21-7 10 3 13 18 0 10-13 18-10 3-21-7-6-8z" fill="#ffd34d55" stroke="#ffb300" strokeWidth="4.5" strokeLinejoin="round" />

const TRAJES = {
  ninguno: () => null,
  audifonos,
  estrellas: () => <>{estrella(270)}{estrella(388)}</>,
  micro: (c, d) => (
    <>
      {audifonos(c, d)}
      <path d="M105 285c0 62 55 92 125 62" fill="none" stroke={c} strokeWidth="13" strokeLinecap="round" />
      <circle cx="232" cy="346" r="20" fill={c} />
    </>
  ),
  casco: (c) => (
    <>
      <circle cx="321" cy="232" r="258" fill="#c8f5ff26" stroke={c} strokeWidth="15" />
      <path d="M118 150c30-55 72-90 128-112" fill="none" stroke="#fff" strokeWidth="18" strokeLinecap="round" />
    </>
  ),
  visor: (c) => (
    <>
      <path d="M215 218h-90M440 218h90" stroke={c} strokeWidth="24" strokeLinecap="round" />
      <rect x="213" y="178" width="232" height="82" rx="41" fill="#2c2350" stroke={c} strokeWidth="13" />
      <path d="M245 205h52M368 236h42" stroke="#fff" strokeWidth="11" strokeLinecap="round" opacity=".85" />
    </>
  ),
}

const poseDe = (nombre) => POSES[nombre] ?? POSES.reposo

// La sonrisa y el traje van encima del cuerpo
function Adornos({ sonrie, traje, color, detalle }) {
  return (
    <>
      {sonrie && <path d="M262 337q65 10 130 0-14 56-65 56t-65-56z" fill="#4a1f1f" stroke="#2f4a0a" strokeWidth="6" strokeLinejoin="round" />}
      {TRAJES[traje]?.(color, detalle)}
    </>
  )
}

export default function Mascota({ pose = 'reposo', traje = 'ninguno', color = '#d4202f', detalle = '#ffc53d', className = '' }) {
  const p = poseDe(pose)

  // Un brazo: la imagen y lo que sostiene giran juntos alrededor del hombro
  function brazo(lado) {
    const izquierdo = lado === 0
    const objeto = izquierdo ? p.izquierda : p.derecha
    const angulo = p.angulos[lado]
    return (
      <g className="brazo" style={{ '--angulo': `${angulo}deg`, '--mueve': `${p.mueve[lado]}deg`, transformOrigin: izquierdo ? '128px 292px' : '514px 292px', animationDuration: p.rapido ? '0.45s' : '1.8s' }}>
        {/* el objeto se gira al revés para que quede derecho */}
        {objeto && <g transform={`translate(${izquierdo ? 100 : 542} 480) rotate(${-angulo})`}>{OBJETOS[objeto]}</g>}
        {capa(izquierdo ? brazoI : brazoD)}
      </g>
    )
  }

  return (
    <svg viewBox="0 0 733 690" overflow="visible" className={className} aria-hidden="true">
      {/* margen para los brazos en alto y el gorro; el lienzo empieza en 0 para que los giros caigan en el hombro */}
      <g transform="translate(60 70)">
        <ellipse cx="321" cy="594" rx="175" ry="14" fill="#0002" />
        <g className={p.salta ? 'salta' : ''}>
          {capa(piernaI)}
          {capa(piernaD)}
          <g className="respira">
            {!p.delante && <>{brazo(0)}{brazo(1)}</>}
            {capa(cuerpo)}
            {/* párpados: aparecen un instante para que parpadee */}
            <g className="parpado" fill="#cbdf2b" stroke="#3f5f0c" strokeWidth="5">
              <ellipse cx="270" cy="216" rx="35" ry="35" />
              <ellipse cx="388" cy="216" rx="35" ry="35" />
            </g>
            <Adornos sonrie={p.sonrie} traje={traje} color={color} detalle={detalle} />
            {/* gorro navideño: solo se ve cuando la nieve está encendida */}
            <g className="gorro">
              <path d="M172 96C205-30 400-68 456 30c40 10 66 56 72 112-30-20-55-32-76-34z" fill="#d4202f" />
              <path d="M166 100Q305 26 458 50" fill="none" stroke="#fff" strokeWidth="44" strokeLinecap="round" />
              <circle cx="522" cy="152" r="31" fill="#fff" />
            </g>
            {p.delante && <>{brazo(0)}{brazo(1)}</>}
            {p.centro && OBJETOS[p.centro]}
          </g>
        </g>
      </g>
    </svg>
  )
}
