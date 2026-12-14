// QUÉ HACE: reglas del comprador: sus pedidos, sus datos y sus reparaciones.
// POR QUÉ ASÍ: el usuario sale SIEMPRE de la sesión, nunca de la URL (SEC-02, IDOR).
// CÓMO EXPLICARLO: "si pide un pedido ajeno respondo 404: ni siquiera confirmo que existe".
const { ErrorApi, texto, esId, lineas, pagina } = require('../validar');

module.exports = function crearServicioMiCuenta(repo = require('../repositories/miCuenta')) {
  const perfil = (quien) => repo.perfil(quien.idUsuario);

  const completarDatos = (quien, cuerpo) => repo.completarDatos(
    quien,
    texto(cuerpo.dni, 'el DNI', { max: 8, patron: 'dni' }),
    texto(cuerpo.telefono, 'el teléfono', { max: 9, patron: 'telefono' }),
  );

  const pedidos = (quien, query) => repo.pedidos(quien.idUsuario, pagina(query));

  async function pedido(quien, id) {
    const idPedido = esId(id);
    const cabecera = await repo.pedido(idPedido, quien.idUsuario);
    if (!cabecera) throw new ErrorApi(404, 'Pedido no encontrado');
    return { ...cabecera, lineas: await repo.detallePedido(idPedido, quien.idUsuario) };
  }

  async function crearPedido(quien, cuerpo) {
    const items = lineas(cuerpo.items); // solo producto y cantidad: el precio lo pone la base
    if (items.some((item) => item.cantidad > 5)) throw new ErrorApi(400, 'Máximo 5 unidades por producto');
    return pedido(quien, await repo.crearPedido(quien, items));
  }

  async function cancelar(quien, id) {
    const actual = await pedido(quien, id); // 404 si no es suyo
    await repo.cancelarPedido(quien, actual.id_pedido);
    return pedido(quien, actual.id_pedido);
  }

  const reparaciones = (quien, query) => repo.reparaciones(quien.idUsuario, pagina(query));

  return { perfil, completarDatos, pedidos, pedido, crearPedido, cancelar, reparaciones };
};
