// QUÉ HACE: clientes de mostrador (teléfono y correo salen tapados).
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

const buscar = (dni, pag) => listar(pools.interna, {
  vista: 'V_CLIENTE', ...filtros(['DNI = ?', dni]), orden: 'APELLIDOS, NOMBRES, ID_CLIENTE', pag,
});

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_CLIENTE WHERE ID_CLIENTE = ?', [id]);

const porDni = (dni) => uno(pools.interna, 'SELECT * FROM V_CLIENTE WHERE DNI = ?', [dni]);

const guardar = (quien, id, c) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_GUARDAR_CLIENTE(?, ?, ?, ?, ?, ?)',
  [id, c.dni, c.nombres, c.apellidos, c.telefono, c.email],
));

module.exports = { buscar, porId, porDni, guardar };
