// QUÉ HACE: el vendedor convierte un pedido en venta o lo cancela.
const { ErrorApi, texto, opcion, esId, pagina, LISTAS } = require('../validar');

module.exports = function crearServicioPedidosWeb(repo = require('../repositories/pedidosWeb')) {
  async function detalle(id) {
    const idPedido = esId(id);
    const pedido = await repo.porId(idPedido);
    if (!pedido) throw new ErrorApi(404, 'Pedido no encontrado');
    return { ...pedido, lineas: await repo.detalle(idPedido) };
  }

  const buscar = (query) => repo.buscar(opcion(query.estado, 'estado', LISTAS.estadosPedido, { opcional: true }), pagina(query));

  async function convertir(quien, id, cuerpo) {
    const metodoPago = opcion(cuerpo.metodoPago, 'metodoPago', LISTAS.pagos);
    const pedido = await detalle(id);
    return repo.convertir(quien, pedido.id_pedido, metodoPago, cuerpo.aceptaPolitica === true, cuerpo.probado === true);
  }

  async function cancelar(quien, id, cuerpo) {
    const motivo = texto(cuerpo.motivo, 'el motivo', { max: 200 });
    const pedido = await detalle(id);
    await repo.cancelar(quien, pedido.id_pedido, motivo);
    return detalle(pedido.id_pedido);
  }

  return { buscar, detalle, convertir, cancelar };
};
