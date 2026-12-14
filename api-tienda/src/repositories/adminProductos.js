// QUÉ HACE: catálogo completo para el administrador, con costo y margen.
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar, uno } = require('./comun');

const buscar = (busqueda, pag) => listar(pools.interna, {
  vista: 'V_PRODUCTO_ADMIN',
  donde: busqueda ? ['NOMBRE STARTING WITH ?'] : [],
  params: busqueda ? [busqueda] : [],
  orden: 'NOMBRE, ID_PRODUCTO',
  pag,
});

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_PRODUCTO_ADMIN WHERE ID_PRODUCTO = ?', [id]);

const guardar = (quien, id, p) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_GUARDAR_PRODUCTO(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  [id, p.codigo, p.nombre, p.descripcion, p.categoria, p.plataforma, p.condicion, p.formato,
    p.precioCompra, p.precioVenta, p.precioOferta, p.stockMinimo],
));

const cambiarEstado = (quien, id, activo) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CAMBIAR_ESTADO_PRODUCTO(?, ?)', [id, activo],
));

module.exports = { buscar, porId, guardar, cambiarEstado };
