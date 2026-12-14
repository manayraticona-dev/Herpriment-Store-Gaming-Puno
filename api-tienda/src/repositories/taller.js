// QUÉ HACE: equipos y órdenes del servicio técnico.
const { pools, consultar, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

const tiposServicio = () => consultar(pools.interna, 'SELECT * FROM V_TIPO_SERVICIO WHERE ACTIVO ORDER BY NOMBRE');

const tecnicos = () => consultar(
  pools.interna,
  'SELECT ID_USUARIO, NOMBRE FROM V_USUARIO_ADMIN WHERE ROL = ? AND ACTIVO ORDER BY NOMBRE',
  ['TECNICO'],
);

const equiposDeCliente = (idCliente) => consultar(
  pools.interna, 'SELECT * FROM V_EQUIPO WHERE ID_CLIENTE = ? ORDER BY ID_EQUIPO DESC', [idCliente],
);

const ordenes = (estado, idTecnico, pag) => listar(pools.interna, {
  vista: 'V_ORDEN_SERVICIO',
  ...filtros(['ESTADO = ?', estado], ['ID_TECNICO = ?', idTecnico]),
  orden: 'FECHA_RECEPCION DESC, ID_ORDEN DESC',
  pag,
});

const orden = (id) => uno(pools.interna, 'SELECT * FROM V_ORDEN_SERVICIO WHERE ID_ORDEN = ?', [id]);

const serviciosDeOrden = (id) => consultar(pools.interna, 'SELECT * FROM V_DETALLE_ORDEN WHERE ID_ORDEN = ? ORDER BY SERVICIO', [id]);

// Un procedimiento suelto, dentro de su transacción
const unCambio = (quien, sql, params) => conTransaccion(pools.interna, quien, (tx) => ejecutar(tx, sql, params));

const guardarEquipo = (quien, e) => unCambio(
  quien,
  'EXECUTE PROCEDURE SP_GUARDAR_EQUIPO(?, ?, ?, ?, ?, ?)',
  [e.idEquipo, e.idCliente, e.plataforma, e.modelo, e.numeroSerie, e.estadoFisico],
);

// Orden y servicios juntos: todo o nada
const crearOrden = (quien, o) => conTransaccion(pools.interna, quien, async (tx) => {
  const { id_orden } = await ejecutar(
    tx,
    'EXECUTE PROCEDURE SP_CREAR_ORDEN(?, ?, ?, ?, ?)',
    [o.idEquipo, o.idTecnico, o.falla, o.aceptaRiesgo, o.garantiaDias],
  );
  for (const idTipo of o.servicios) {
    await ejecutar(tx, 'EXECUTE PROCEDURE SP_AGREGAR_SERVICIO_ORDEN(?, ?)', [id_orden, idTipo]);
  }
  return id_orden;
});

const diagnosticar = (quien, id, diagnostico) => unCambio(
  quien, 'EXECUTE PROCEDURE SP_REGISTRAR_DIAGNOSTICO(?, ?)', [id, diagnostico],
);

const ajustarPrecio = (quien, id, idTipo, precio) => unCambio(
  quien, 'EXECUTE PROCEDURE SP_AJUSTAR_PRECIO_SERVICIO(?, ?, ?)', [id, idTipo, precio],
);

const cambiarEstado = (quien, id, estado, metodoPago) => unCambio(
  quien, 'EXECUTE PROCEDURE SP_CAMBIAR_ESTADO_ORDEN(?, ?, ?)', [id, estado, metodoPago],
);

module.exports = {
  tiposServicio, tecnicos, equiposDeCliente, ordenes, orden, serviciosDeOrden,
  guardarEquipo, crearOrden, diagnosticar, ajustarPrecio, cambiarEstado,
};
