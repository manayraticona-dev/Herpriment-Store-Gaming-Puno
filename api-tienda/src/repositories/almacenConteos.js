// QUÉ HACE: conteos físicos de inventario (F12, A9). Los cuenta el almacenero y los resuelve un supervisor.
// POR QUÉ ASÍ: la foto del stock y el ajuste los hace la base, dentro de los procedimientos.
const { pools, consultar, ejecutar, conTransaccion } = require('../db');
const { listar, uno, filtros } = require('./comun');

// El motor devuelve el estado con espacios al final ('APROBADO '); se limpia para que la
// pantalla pueda comparar con 'APROBADO' o 'EN_CURSO' sin errores.
const limpiar = (fila) => (fila ? { ...fila, estado: String(fila.estado).trim() } : fila);

const buscar = async ({ estado }, pag) => {
  const resultado = await listar(pools.interna, {
    vista: 'V_CONTEO_INVENTARIO',
    ...filtros(['ESTADO = ?', estado]),
    orden: 'FECHA DESC, ID_CONTEO DESC',
    pag,
  });
  return { ...resultado, datos: resultado.datos.map(limpiar) };
};

const porId = async (id) => limpiar(await uno(pools.interna, 'SELECT * FROM V_CONTEO_INVENTARIO WHERE ID_CONTEO = ?', [id]));

const lineas = (id) => consultar(
  pools.interna, 'SELECT * FROM V_DETALLE_CONTEO WHERE ID_CONTEO = ? ORDER BY CODIGO', [id],
);

// Devuelve { id_conteo }
const iniciar = (quien) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_INICIAR_CONTEO', [],
));

const registrarProducto = (quien, { idConteo, idProducto, contada, motivo }) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO(?, ?, ?, ?)', [idConteo, idProducto, contada, motivo],
));

const resolver = (quien, { idConteo, aprobar, observacion }) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx, 'EXECUTE PROCEDURE SP_RESOLVER_CONTEO(?, ?, ?)', [idConteo, aprobar, observacion],
));

module.exports = { buscar, porId, lineas, iniciar, registrarProducto, resolver };
