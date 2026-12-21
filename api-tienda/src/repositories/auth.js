// QUÉ HACE: consultas y procedimientos del inicio de sesión y el registro.
const { pools, ejecutar, conTransaccion } = require('../db');
const { uno } = require('./comun');

const COLUMNAS = `ID_USUARIO, NOMBRE_USUARIO, HASH_CLAVE, ROL, SECRETO_TOTP,
  BLOQUEADO_HASTA, ACTIVO, ID_CLIENTE, NOMBRE`;

const buscarPorNombre = (nombreUsuario) => uno(
  pools.interna,
  `SELECT ${COLUMNAS} FROM V_USUARIO_AUTH WHERE NOMBRE_USUARIO = ?`,
  [nombreUsuario],
);

const buscarPorId = (idUsuario) => uno(
  pools.interna,
  `SELECT ${COLUMNAS} FROM V_USUARIO_AUTH WHERE ID_USUARIO = ?`,
  [idUsuario],
);

const registrarIntento = (quien, exito) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_REGISTRAR_INTENTO_LOGIN(?, ?)',
  [quien.idUsuario, exito],
));

const registrarCliente = (d, ip) => conTransaccion(pools.publica, { ip }, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_REGISTRAR_CLIENTE_WEB(?, ?, ?, ?, ?, ?)',
  [d.usuario, d.hash, d.nombres, d.apellidos, d.correo, d.aceptaDatos],
));

module.exports = { buscarPorNombre, buscarPorId, registrarIntento, registrarCliente };
