// QUÉ HACE: el fondo de la portada: el lago Titicaca con cerros, en tres momentos del día (dibujo propio).
import { useId } from 'react'

const ESCENAS = {
  dia: { cielo: ['#1f86d6', '#9fdcf5'], sol: '#fff3b0', lejos: '#5d7fc0', lago: '#1672b8', cerca: '#3fae5a', frente: '#2a8a47' },
  tarde: { cielo: ['#5b2a86', '#ff9d6c'], sol: '#ffd166', lejos: '#7a4a8f', lago: '#8a4f9e', cerca: '#c0574f', frente: '#8f3a44' },
  noche: { cielo: ['#0c1445', '#3b4c9b'], sol: '#eef2ff', lejos: '#2c3a78', lago: '#17235c', cerca: '#245c6b', frente: '#17414f' },
}

export default function Paisaje({ escena = 'dia' }) {
  const c = ESCENAS[escena]
  const cielo = useId() // cada paisaje necesita su propio nombre de degradado
  return (
    <svg viewBox="0 0 1200 460" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={cielo} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.cielo[0]} />
          <stop offset=".65" stopColor={c.cielo[1]} />
        </linearGradient>
      </defs>
      <rect width="1200" height="460" fill={`url(#${cielo})`} />
      <circle cx="1040" cy="92" r="46" fill={c.sol} />
      <g className="nube" fill="#fff" opacity=".75">
        <path d="M150 96a30 30 0 0 1 56-10 26 26 0 0 1 40 22 20 20 0 0 1-4 40H152a26 26 0 0 1-2-52z" transform="translate(0 -30)" />
        <path d="M640 70a24 24 0 0 1 45-8 20 20 0 0 1 32 18 16 16 0 0 1-3 32h-74a21 21 0 0 1 0-42z" />
      </g>
      <path d="M0 300 160 180l110 90 130-140 150 150 170-110 130 90 130-120 130 110 90-50v260H0z" fill={c.lejos} />
      <path d="m400 130-34 37 18-4 16 14 18-13 20 5zM980 140l-33 30 17-3 16 12 17-12 18 5z" fill="#fff" opacity=".9" />
      <rect y="292" width="1200" height="168" fill={c.lago} />
      <path d="M80 325h120M300 352h70M620 320h150M860 350h90M1040 322h110" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".4" />
      {/* balsa de totora */}
      <g className="balsa">
        <path d="M470 338q70 36 168-4-24 40-90 40-56-2-78-36z" fill="#e0ab42" />
        <path d="M486 352q62 20 132-8" fill="none" stroke="#a87721" strokeWidth="4" />
        <path d="M548 346v-62l48 46z" fill="#fff3d6" />
      </g>
      <path d="M0 400q180-58 400-14t430 8q190-34 370-18v84H0z" fill={c.cerca} />
      <path d="M0 436q260-42 520-8t680-14v46H0z" fill={c.frente} />
      <path d="M70 420q-6-40-20-54M82 424q2-44 14-62M96 428q10-30 30-44M1120 420q-4-38-18-56M1134 422q4-36 20-52" fill="none" stroke="#e8c45a" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}
