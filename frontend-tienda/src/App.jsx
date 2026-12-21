// QUÉ HACE: la lista de rutas y quién puede entrar a cada una.
// POR QUÉ ASÍ: con React.lazy el visitante no descarga las pantallas del personal (FUN-03).
// CÓMO EXPLICARLO: "cada pantalla se descarga recién cuando se abre".
import { lazy, Suspense } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Pie from './components/Pie'
import Asistente from './components/Asistente'
import Decorado from './components/Decorado'
import Vacio from './components/Vacio'
import RutaProtegida from './components/RutaProtegida'

const Inicio = lazy(() => import('./pages/publico/Inicio'))
const Catalogo = lazy(() => import('./pages/publico/Catalogo'))
const DetalleProducto = lazy(() => import('./pages/publico/DetalleProducto'))
const Carrito = lazy(() => import('./pages/publico/Carrito'))
const Checkout = lazy(() => import('./pages/publico/Checkout'))
const ServicioTecnico = lazy(() => import('./pages/publico/ServicioTecnico'))
const Privacidad = lazy(() => import('./pages/publico/Privacidad'))
const Login = lazy(() => import('./pages/publico/Login'))
const Registro = lazy(() => import('./pages/publico/Registro'))
const Mfa = lazy(() => import('./pages/publico/Mfa'))
const MiCuenta = lazy(() => import('./pages/cuenta/MiCuenta'))
const Caja = lazy(() => import('./pages/trabajo/Caja'))
const MiCaja = lazy(() => import('./pages/trabajo/MiCaja'))
const Usados = lazy(() => import('./pages/trabajo/Usados'))
const Ventas = lazy(() => import('./pages/trabajo/Ventas'))
const PedidosWeb = lazy(() => import('./pages/trabajo/PedidosWeb'))
const Garantias = lazy(() => import('./pages/trabajo/Garantias'))
const Taller = lazy(() => import('./pages/trabajo/Taller'))
const Stock = lazy(() => import('./pages/trabajo/Stock'))
const Usuarios = lazy(() => import('./pages/admin/Usuarios'))
const Productos = lazy(() => import('./pages/admin/Productos'))
const Proveedores = lazy(() => import('./pages/admin/Proveedores'))
const Entradas = lazy(() => import('./pages/almacen/Entradas'))
const Conteo = lazy(() => import('./pages/almacen/Conteo'))
const Panel = lazy(() => import('./pages/supervisor/Panel'))
const Reportes = lazy(() => import('./pages/admin/Reportes'))
const Auditoria = lazy(() => import('./pages/admin/Auditoria'))

export default function App() {
  const { pathname } = useLocation() // al cambiar de pantalla se repite la animación de entrada
  return (
    <>
      <Decorado />
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div key={pathname} className="entrada">
        <Suspense fallback={<div className="anillo" role="status" aria-label="Cargando" />}>
          <Routes>
            <Route path="/" element={<Inicio />} />
            <Route path="/catalogo" element={<Catalogo />} />
            <Route path="/producto/:id" element={<DetalleProducto />} />
            <Route path="/servicio-tecnico" element={<ServicioTecnico />} />
            <Route path="/carrito" element={<Carrito />} />
            <Route path="/privacidad" element={<Privacidad />} />
            <Route path="/login" element={<Login />} />
            <Route path="/registro" element={<Registro />} />
            <Route path="/mfa" element={<Mfa />} />
            <Route element={<RutaProtegida roles={['CLIENTE']} />}>
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/mi-cuenta" element={<MiCuenta />} />
            </Route>
            <Route element={<RutaProtegida roles={['VENDEDOR', 'SUPERVISOR', 'ADMIN']} />}>
              <Route path="/trabajo/caja" element={<Caja />} />
              <Route path="/trabajo/mi-caja" element={<MiCaja />} />
              <Route path="/trabajo/usados" element={<Usados />} />
              <Route path="/trabajo/ventas" element={<Ventas />} />
              <Route path="/trabajo/pedidos" element={<PedidosWeb />} />
            </Route>
            <Route element={<RutaProtegida roles={['VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN']} />}>
              <Route path="/trabajo/taller" element={<Taller />} />
              <Route path="/trabajo/garantias" element={<Garantias />} />
            </Route>
            <Route element={<RutaProtegida roles={['VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN']} />}>
              <Route path="/trabajo/stock" element={<Stock />} />
            </Route>
            <Route element={<RutaProtegida roles={['ALMACENERO', 'ADMIN']} />}>
              <Route path="/almacen/entradas" element={<Entradas />} />
            </Route>
            <Route element={<RutaProtegida roles={['ALMACENERO', 'SUPERVISOR', 'ADMIN']} />}>
              <Route path="/almacen/conteo" element={<Conteo />} />
            </Route>
            <Route element={<RutaProtegida roles={['SUPERVISOR', 'ADMIN']} />}>
              <Route path="/supervisor" element={<Panel />} />
            </Route>
            <Route element={<RutaProtegida roles={['ADMIN']} />}>
              <Route path="/admin/usuarios" element={<Usuarios />} />
              <Route path="/admin/productos" element={<Productos />} />
              <Route path="/admin/proveedores" element={<Proveedores />} />
              <Route path="/admin/reportes" element={<Reportes />} />
              <Route path="/admin/auditoria" element={<Auditoria />} />
            </Route>
            <Route path="*" element={<Vacio mensaje="Esa página no existe." pose="duda" ruta="/" boton="Ir al inicio" />} />
          </Routes>
        </Suspense>
        </div>
      </main>
      <Pie />
      <Asistente />
    </>
  )
}
