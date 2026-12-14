// QUÉ HACE: proveedores.
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar, uno } = require('./comun');

const buscar = (pag) => listar(pools.interna, { vista: 'V_PROVEEDOR', orden: 'RAZON_SOCIAL, ID_PROVEEDOR', pag });

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_PROVEEDOR WHERE ID_PROVEEDOR = ?', [id]);

const guardar = (quien, id, p) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_GUARDAR_PROVEEDOR(?, ?, ?, ?, ?, ?)',
  [id, p.ruc, p.razonSocial, p.telefono, p.email, p.activo],
));

module.exports = { buscar, porId, guardar };
