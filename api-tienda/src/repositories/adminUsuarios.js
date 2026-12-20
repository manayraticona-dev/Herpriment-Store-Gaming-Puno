// QUÉ HACE: usuarios para el administrador (la vista no muestra hash ni secreto).
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar } = require('./comun');

const buscar = (pag) => listar(pools.interna, { vista: 'V_USUARIO_ADMIN', orden: 'ID_USUARIO', pag });

const crear = (quien, u) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_CREAR_TRABAJADOR(?, ?, ?, ?, ?)',
  [u.usuario, u.hash, u.nombre, u.rol, u.secreto],
));

const cambiarEstado = (quien, id, accion) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CAMBIAR_ESTADO_USUARIO(?, ?)', [id, accion],
));

const terminarPrueba = (quien, id) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_TERMINAR_PRUEBA(?)', [id],
));

module.exports = { buscar, crear, cambiarEstado, terminarPrueba };
