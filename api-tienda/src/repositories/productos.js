// QUÉ HACE: productos con stock exacto para los trabajadores (sin costo).
const { pools } = require('../db');
const { listar } = require('./comun');

function buscar(busqueda, pag) {
  const donde = busqueda ? ['(NOMBRE STARTING WITH ? OR CODIGO = ?)'] : [];
  const params = busqueda ? [busqueda, busqueda.toUpperCase().slice(0, 10)] : [];
  return listar(pools.interna, { vista: 'V_PRODUCTO_VENTA', donde, params, orden: 'NOMBRE, ID_PRODUCTO', pag });
}

module.exports = { buscar };
