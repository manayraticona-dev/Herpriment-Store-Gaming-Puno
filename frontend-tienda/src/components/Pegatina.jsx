// QUÉ HACE: iconos gigantes tipo pegatina que flotan para acompañar la tienda (dibujos propios).
const borde = { stroke: '#fff', strokeWidth: 7, strokeLinejoin: 'round', paintOrder: 'stroke' }

const DIBUJOS = {
  moneda: (
    <>
      <circle cx="50" cy="50" r="40" fill="#ffc53d" {...borde} />
      <circle cx="50" cy="50" r="29" fill="none" stroke="#d99300" strokeWidth="5" />
      <path d="M40 36v28m20-28v28M40 50h20" stroke="#b87700" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  estrella: <path d="M50 7l12 27 30 3-22 20 6 30-26-16-26 16 6-30L8 37l30-3z" fill="#ffd34d" {...borde} />,
  corazon: (
    <>
      <path d="M50 88C20 68 8 52 8 35c0-13 10-22 22-22 9 0 16 5 20 13 4-8 11-13 20-13 12 0 22 9 22 22 0 17-12 33-42 53z" fill="#ff4f6d" {...borde} />
      <path d="M22 35c0-6 4-10 9-10" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
    </>
  ),
  mando: (
    <>
      <path d="M30 26h40c17 0 26 20 27 36 1 17-14 19-23 4l-7-9H33l-7 9C17 81 2 79 3 62c1-16 10-36 27-36z" fill="#2f6fe4" {...borde} />
      <path d="M24 44h18m-9-9v18" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
      <circle cx="68" cy="38" r="5" fill="#ffd34d" />
      <circle cx="78" cy="49" r="5" fill="#ff4f6d" />
    </>
  ),
  gema: (
    <>
      <path d="M27 14h46l20 26-43 48L7 40z" fill="#23bfa5" {...borde} />
      <path d="M7 40h86M38 14 30 40l20 48 20-48-8-26" fill="none" stroke="#aef2e4" strokeWidth="3" />
    </>
  ),
  consola: (
    <>
      <rect x="6" y="26" width="88" height="48" rx="14" fill="#2b3358" {...borde} />
      <rect x="28" y="33" width="44" height="34" rx="4" fill="#7fd4ff" />
      <path d="M13 50h10m-5-5v10" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="83" cy="44" r="4" fill="#ff4f6d" />
      <circle cx="83" cy="57" r="4" fill="#ffd34d" />
    </>
  ),
  trofeo: (
    <>
      <path d="M28 10h44v26c0 15-10 24-22 24S28 51 28 36zM42 60h16v16h14v14H28V76h14z" fill="#ffc53d" {...borde} />
      <path d="M28 18H12c0 16 8 24 18 24m42-24h16c0 16-8 24-18 24" fill="none" stroke="#ffc53d" strokeWidth="7" />
    </>
  ),
  dado: (
    <>
      <rect x="14" y="14" width="72" height="72" rx="18" fill="#8a4fd3" {...borde} />
      <g fill="#fff"><circle cx="33" cy="33" r="7" /><circle cx="67" cy="33" r="7" /><circle cx="50" cy="50" r="7" /><circle cx="33" cy="67" r="7" /><circle cx="67" cy="67" r="7" /></g>
    </>
  ),
  rayo: <path d="M57 5 17 56h24l-7 39 49-57H56z" fill="#ff9f1c" {...borde} />,
}

export default function Pegatina({ nombre, className = '', style }) {
  return (
    <svg viewBox="0 0 100 100" className={`pegatina ${className}`} style={style} aria-hidden="true">
      {DIBUJOS[nombre]}
    </svg>
  )
}
