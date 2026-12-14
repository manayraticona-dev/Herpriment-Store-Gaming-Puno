// QUÉ HACE: valida los filtros de la auditoría.
const { texto, opcion, pagina } = require('../validar');

const TABLAS = ['PRODUCTO', 'VENTA', 'PEDIDO_WEB', 'ORDEN_SERVICIO', 'USUARIO', 'CLIENTE'];

module.exports = function crearServicioAuditoria(repo = require('../repositories/auditoria')) {
  const buscar = (query) => repo.buscar({
    tabla: opcion(query.tabla, 'tabla', TABLAS, { opcional: true }),
    desde: texto(query.desde, 'desde', { max: 10, opcional: true, patron: 'fecha' }),
    hasta: texto(query.hasta, 'hasta', { max: 10, opcional: true, patron: 'fecha' }),
  }, pagina(query));
  return { buscar };
};
