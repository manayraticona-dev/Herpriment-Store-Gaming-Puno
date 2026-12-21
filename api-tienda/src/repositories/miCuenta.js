// QUÉ HACE: datos del comprador. Toda consulta filtra por SU usuario (de la sesión).
const { pools, consultar, ejecutar, conTransaccion } = require('../db');
const { listar, uno } = require('./comun');

const perfil = (idUsuario) => uno(pools.cliente, 'SELECT * FROM V_MI_PERFIL WHERE ID_USUARIO = ?', [idUsuario]);

const pedidos = (idUsuario, pag) => listar(pools.cliente, {
  vista: 'V_MIS_PEDIDOS', donde: ['ID_USUARIO = ?'], params: [idUsuario], orden: 'ID_PEDIDO DESC', pag,
});

// Dos condiciones: el número del pedido Y que sea suyo (contra IDOR)
const pedido = (idPedido, idUsuario) => uno(
  pools.cliente,
  'SELECT * FROM V_MIS_PEDIDOS WHERE ID_PEDIDO = ? AND ID_USUARIO = ?',
  [idPedido, idUsuario],
);

const detallePedido = (idPedido, idUsuario) => consultar(
  pools.cliente,
  'SELECT * FROM V_MIS_DETALLES_PEDIDO WHERE ID_PEDIDO = ? AND ID_USUARIO = ? ORDER BY NOMBRE',
  [idPedido, idUsuario],
);

const reparaciones = (idUsuario, pag) => listar(pools.cliente, {
  vista: 'V_MIS_REPARACIONES', donde: ['ID_USUARIO = ?'], params: [idUsuario], orden: 'ID_ORDEN DESC', pag,
});

// F13 (A12): "eliminar mi cuenta" = anonimizar. La base revisa que no haya nada pendiente.
const anonimizarMiCuenta = (quien) => conTransaccion(pools.cliente, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_ANONIMIZAR_MI_CUENTA', [],
));

const completarDatos = (quien, dni, telefono) => conTransaccion(pools.cliente, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_COMPLETAR_DATOS_CLIENTE(?, ?)', [dni, telefono],
));

// Cabecera y líneas en UNA transacción: o se guarda todo el pedido, o nada
const crearPedido = (quien, lineas) => conTransaccion(pools.cliente, quien, async (tx) => {
  const { id_pedido } = await ejecutar(tx, 'EXECUTE PROCEDURE SP_CREAR_PEDIDO_WEB');
  for (const linea of lineas) {
    await ejecutar(tx, 'EXECUTE PROCEDURE SP_AGREGAR_DETALLE_PEDIDO(?, ?, ?)', [id_pedido, linea.idProducto, linea.cantidad]);
  }
  return id_pedido;
});

const cancelarPedido = (quien, idPedido) => conTransaccion(pools.cliente, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CANCELAR_PEDIDO_CLIENTE(?)', [idPedido],
));

module.exports = { perfil, pedidos, pedido, detallePedido, reparaciones, completarDatos, crearPedido, cancelarPedido,
  anonimizarMiCuenta,
};
