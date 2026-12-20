// QUÉ HACE: lee reclamos de garantía desde la vista y los escribe con procedimientos (F11).
// POR QUÉ ASÍ: la app nunca toca la tabla; la base valida plazo, producto y autorizador.
const { pools, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

const buscar = ({ estado }, pag) => listar(pools.interna, {
  vista: 'V_RECLAMO_GARANTIA',
  ...filtros(['ESTADO = ?', estado]),
  orden: 'FECHA_RECLAMO DESC, ID_RECLAMO DESC',
  pag,
});

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_RECLAMO_GARANTIA WHERE ID_RECLAMO = ?', [id]);

// Devuelve { id_reclamo }
const crear = (quien, { idVenta, idProducto, falla }) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CREAR_RECLAMO_GARANTIA(?, ?, ?)', [idVenta, idProducto, falla],
));

const diagnosticar = (quien, { id, procede, diagnostico, motivoRechazo }) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_DIAGNOSTICAR_GARANTIA(?, ?, ?, ?)', [id, procede, diagnostico, motivoRechazo],
));

// idAutoriza = supervisor o admin que aprobó; la base lo vuelve a validar
const cambiar = (quien, id, idAutoriza) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_CAMBIAR_POR_GARANTIA(?, ?)', [id, idAutoriza],
));

module.exports = { buscar, porId, crear, diagnosticar, cambiar };
