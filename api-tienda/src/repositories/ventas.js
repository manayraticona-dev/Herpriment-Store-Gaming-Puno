// QUÉ HACE: registra, lista y anula ventas.
const { pools, consultar, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

// ACID: la boleta y todas sus líneas van en UNA transacción
const crear = (quien, { idCliente, metodoPago, lineas }) => conTransaccion(pools.interna, quien, async (tx) => {
  const venta = await ejecutar(tx, 'EXECUTE PROCEDURE SP_CREAR_VENTA(?, ?)', [idCliente, metodoPago]);
  for (const l of lineas) {
    await ejecutar(tx, 'EXECUTE PROCEDURE SP_AGREGAR_DETALLE_VENTA(?, ?, ?, ?)', [venta.id_venta, l.idProducto, l.cantidad, l.descuento]);
  }
  return venta.id_venta;
});

const buscar = ({ desde, hasta, estado }, pag) => listar(pools.interna, {
  vista: 'V_VENTA_RESUMEN',
  ...filtros(
    ['FECHA >= CAST(CAST(? AS VARCHAR(10)) AS DATE)', desde],
    ['FECHA < DATEADD(1 DAY TO CAST(CAST(? AS VARCHAR(10)) AS DATE))', hasta],
    ['ESTADO = ?', estado],
  ),
  orden: 'FECHA DESC, ID_VENTA DESC',
  pag,
});

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_VENTA_RESUMEN WHERE ID_VENTA = ?', [id]);

const detalle = (id) => consultar(pools.interna, 'SELECT * FROM V_DETALLE_VENTA WHERE ID_VENTA = ? ORDER BY NOMBRE', [id]);

const anular = (quien, id, motivo) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_ANULAR_VENTA(?, ?)', [id, motivo],
));

module.exports = { crear, buscar, porId, detalle, anular };
