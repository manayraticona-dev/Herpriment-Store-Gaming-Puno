// QUÉ HACE: a qué pantalla va cada rol después de entrar.
const INICIO = {
  CLIENTE: '/mi-cuenta', VENDEDOR: '/trabajo/caja', TECNICO: '/trabajo/taller', ADMIN: '/admin/reportes',
  ALMACENERO: '/almacen/entradas', SUPERVISOR: '/supervisor',
}

export const destino = (rol, desde) => (rol === 'CLIENTE' && desde ? desde : INICIO[rol] ?? '/')
