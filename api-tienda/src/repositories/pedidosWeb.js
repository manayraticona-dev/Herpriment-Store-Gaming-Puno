// QUÉ HACE: bandeja de pedidos web de la tienda.
const { pools, consultar, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

const buscar = (estado, pag) => listar(pools.interna, {
  vista: 'V_BANDEJA_PEDIDOS', ...filtros(['ESTADO = ?', estado]), orden: 'FECHA DESC, ID_PEDIDO DESC', pag,
});

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_BANDEJA_PEDIDOS WHERE ID_PEDIDO = ?', [id]);

const detalle = (id) => consultar(pools.interna, 'SELECT * FROM V_MIS_DETALLES_PEDIDO WHERE ID_PEDIDO = ? ORDER BY NOMBRE', [id]);

// F11: la ventana al cobrar manda la política y un solo "probado" para todas las consolas y mandos
const convertir = (quien, id, metodoPago, aceptaPolitica = false, probado = false) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CONVERTIR_PEDIDO_EN_VENTA(?, ?, ?, ?)', [id, metodoPago, aceptaPolitica, probado],
));

const cancelar = (quien, id, motivo) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CANCELAR_PEDIDO_TIENDA(?, ?)', [id, motivo],
));

module.exports = { buscar, porId, detalle, convertir, cancelar };
