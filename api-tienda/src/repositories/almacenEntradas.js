// QUÉ HACE: ingresos de mercadería (los registra el almacenero).
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar } = require('./comun');

const buscar = (pag) => listar(pools.interna, { vista: 'V_ENTRADA_INVENTARIO', orden: 'FECHA DESC, ID_ENTRADA DESC', pag });

const registrar = (quien, e) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_REGISTRAR_ENTRADA(?, ?, ?, ?, ?)',
  [e.idProducto, e.idProveedor, e.cantidad, e.costo, e.observacion],
));

module.exports = { buscar, registrar };
