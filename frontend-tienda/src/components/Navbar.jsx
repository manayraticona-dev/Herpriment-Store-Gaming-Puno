// QUÉ HACE: menú superior con botones de icono. Muestra las opciones según el rol.
// POR QUÉ ASÍ: esconder botones es comodidad; la seguridad real está en el backend.
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Banknote, Boxes, Building2, ChartColumn, ClipboardCheck, ClipboardList, Gamepad2, Hammer, House, LayoutGrid, LogIn, LogOut, Package, Recycle, RotateCcw, Receipt, ShieldCheck, ShoppingCart, Truck, User, UserPlus, Users, Wallet, Wrench } from 'lucide-react'
import { useSesion } from '../contexto/SesionContext'
import { useCarrito } from '../contexto/CarritoContext'
import Mascota from './Mascota'
import Ajustes from './Ajustes'

// [ruta, texto, icono, color del botón]
const TRABAJO = [['/trabajo/caja', 'Caja', Wallet, '#1f9d55'], ['/trabajo/mi-caja', 'Mi caja', Banknote, '#0b8a83'], ['/trabajo/ventas', 'Ventas', Receipt, '#2f6fe4'], ['/trabajo/pedidos', 'Pedidos', Package, '#e8730c'], ['/trabajo/taller', 'Taller', Hammer, '#8a4fd3'], ['/trabajo/garantias', 'Garantía', RotateCcw, '#c2410c'], ['/trabajo/usados', 'Usados', Recycle, '#59617f'], ['/trabajo/stock', 'Stock', Boxes, '#0b8a83']]

const MENU = {
  CLIENTE: [['/mi-cuenta', 'Mi cuenta', User, '#8a4fd3']],
  VENDEDOR: TRABAJO,
  SUPERVISOR: [['/supervisor', 'Panel', ClipboardCheck, '#d4202f'], ['/almacen/conteo', 'Conteo', ClipboardList, '#8a4fd3'], ...TRABAJO],
  ALMACENERO: [['/almacen/entradas', 'Entradas', Truck, '#e8730c'], ['/almacen/conteo', 'Conteo', ClipboardList, '#8a4fd3']],
  TECNICO: [['/trabajo/taller', 'Taller', Hammer, '#8a4fd3'], ['/trabajo/garantias', 'Garantía', RotateCcw, '#c2410c'], ['/trabajo/stock', 'Stock', Boxes, '#0b8a83']],
  ADMIN: [['/admin/reportes', 'Reportes', ChartColumn, '#d4202f'], ['/admin/productos', 'Productos', Gamepad2, '#2f6fe4'], ['/almacen/entradas', 'Entradas', Truck, '#e8730c'],
    ['/almacen/conteo', 'Conteo', ClipboardList, '#8a4fd3'], ['/admin/proveedores', 'Proveed.', Building2, '#0b8a83'], ['/admin/usuarios', 'Usuarios', Users, '#8a4fd3'], ['/admin/auditoria', 'Auditoría', ShieldCheck, '#1f9d55'], ...TRABAJO],
}

function Boton({ ruta, texto, Icono, color, cuenta }) {
  return (
    <NavLink to={ruta} end={ruta === '/'} className="ficha" style={{ '--c': color }}>
      <span className="ficha-icono">
        <Icono size={24} aria-hidden="true" />
        {cuenta > 0 && <span className="ficha-cuenta">{cuenta}</span>}
      </span>
      <span className="ficha-texto">{texto}</span>
    </NavLink>
  )
}

export default function Navbar() {
  const { usuario, salir } = useSesion()
  const { items } = useCarrito()
  const navegar = useNavigate()
  const esComprador = !usuario || usuario.rol === 'CLIENTE'
  const enlaces = [['/', 'Inicio', House, '#2f6fe4'], ['/catalogo', 'Catálogo', LayoutGrid, '#d4202f'], ['/servicio-tecnico', 'Servicio', Wrench, '#e8730c'], ...(MENU[usuario?.rol] ?? [])]

  async function cerrarSesion() {
    await salir()
    navegar('/')
  }

  return (
    <header className="no-imprimir barra">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <div className="flex w-full items-center justify-between gap-4 lg:w-auto">
        <Link to="/" className="flex items-center gap-2">
          <Mascota className="h-14 w-14" />
          <span className="marca">Herpriment<small>Store Gaming Puno</small></span>
        </Link>
        <Ajustes />
        </div>
        {/* en el celular es una sola fila que se desliza */}
        <div className="flex w-full justify-between gap-1 overflow-x-auto pt-1.5 pb-1 [scrollbar-width:none] lg:contents">
        <nav aria-label="Principal" className="flex gap-0.5 sm:gap-2 lg:flex-1 lg:flex-wrap lg:justify-center">
          {enlaces.map(([ruta, texto, Icono, color]) => <Boton key={ruta} ruta={ruta} texto={texto} Icono={Icono} color={color} />)}
        </nav>
        <div className="flex items-start gap-0.5 sm:gap-2">
          {esComprador && <Boton ruta="/carrito" texto="Carrito" Icono={ShoppingCart} color="#1f9d55" cuenta={items.reduce((n, i) => n + i.cantidad, 0)} />}
          {usuario ? (
            <button type="button" className="ficha cursor-pointer" style={{ '--c': '#59617f' }} onClick={cerrarSesion} title={`${usuario.nombre} (${usuario.rol})`}>
              <span className="ficha-icono"><LogOut size={24} aria-hidden="true" /></span>
              <span className="ficha-texto">Salir</span>
            </button>
          ) : (
            <>
              <Boton ruta="/login" texto="Entrar" Icono={LogIn} color="#2f6fe4" />
              <Boton ruta="/registro" texto="Registro" Icono={UserPlus} color="#8a4fd3" />
            </>
          )}
        </div>
        </div>
      </div>
      {usuario && <p className="text-suave mx-auto max-w-6xl px-4 pb-2 text-right text-xs">{usuario.nombre} ({usuario.rol})</p>}
    </header>
  )
}
