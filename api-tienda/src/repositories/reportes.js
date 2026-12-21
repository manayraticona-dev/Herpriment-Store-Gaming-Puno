// QUÉ HACE: lee las vistas V_RPT_ con el usuario REPORTES (solo puede leer reportes).
const { pools } = require('../db');
const { listar } = require('./comun');

// Lista blanca: nombre en la URL -> vista y orden fijos
const REPORTES = {
  'ventas-diarias': ['V_RPT_VENTAS_DIARIAS', 'DIA DESC'],
  'top-productos': ['V_RPT_TOP_PRODUCTOS', 'UNIDADES DESC, ID_PRODUCTO'],
  'productos-sin-ventas': ['V_RPT_PRODUCTOS_SIN_VENTAS', 'NOMBRE, ID_PRODUCTO'],
  'ingresos-servicio': ['V_RPT_INGRESOS_SERVICIO', 'INGRESO DESC'],
  'margen-ganancia': ['V_RPT_MARGEN_GANANCIA', 'ANIO DESC, MES DESC, CATEGORIA'],
  'stock-bajo': ['V_RPT_STOCK_BAJO', 'STOCK, ID_PRODUCTO'],
  'ordenes-pendientes': ['V_RPT_ORDENES_PENDIENTES', 'DIAS DESC, ID_ORDEN'],
  'clientes-todas-categorias': ['V_RPT_CLIENTES_TODAS_CATEGORIAS', 'APELLIDOS, NOMBRES'],
  'tecnicos-todos-servicios': ['V_RPT_TECNICOS_TODOS_SERVICIOS', 'TECNICO'],
  'operaciones-en-prueba': ['V_RPT_OPERACIONES_EN_PRUEBA', 'EN_PRUEBA_HASTA, ID_USUARIO'],
  'diferencias-caja': ['V_RPT_DIFERENCIAS_CAJA', 'FECHA_CIERRE DESC, ID_TURNO DESC'],
};

function leer(nombre, pag) {
  const [vista, orden] = REPORTES[nombre];
  return listar(pools.reportes, { vista, orden, pag });
}

module.exports = { leer, NOMBRES: Object.keys(REPORTES) };
