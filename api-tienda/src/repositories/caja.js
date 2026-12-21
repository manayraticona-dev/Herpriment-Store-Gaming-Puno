// QUÉ HACE: abre y cierra turnos de caja (F12, A8). Lee de V_CAJA_TURNO, escribe con procedimientos.
// POR QUÉ ASÍ: el "esperado" lo calcula la vista; la app nunca toca la tabla CAJA_TURNO.
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

// La caja abierta de esta persona (o null)
const actual = (idUsuario) => uno(
  pools.interna, "SELECT * FROM V_CAJA_TURNO WHERE ID_USUARIO = ? AND ESTADO = 'ABIERTA'", [idUsuario],
);

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_CAJA_TURNO WHERE ID_TURNO = ?', [id]);

const historial = (idUsuario, pag) => listar(pools.interna, {
  vista: 'V_CAJA_TURNO',
  ...filtros(['ID_USUARIO = ?', idUsuario]),
  orden: 'ID_TURNO DESC',
  pag,
});

// Devuelve { id_turno }
const abrir = (quien, montoInicial) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_ABRIR_CAJA(?)', [montoInicial],
));

// Devuelve { requiere_supervisor, esperado, diferencia }. Si requiere_supervisor es true, esperado y diferencia vienen vacíos.
// idAutoriza solo se manda cuando un supervisor ya firmó (la base decide si hacía falta).
const cerrar = (quien, { montoContado, observacion, idAutoriza }) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CERRAR_CAJA(?, ?, ?)', [montoContado, observacion, idAutoriza],
));

module.exports = { actual, porId, historial, abrir, cerrar };
