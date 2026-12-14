// QUÉ HACE: reglas de la venta en mostrador.
// POR QUÉ ASÍ: la app envía producto y cantidad; NUNCA el precio (SEC-02, BD-PER-03).
// CÓMO EXPLICARLO: "si una línea no tiene stock, no se guarda ni la boleta".
const { ErrorApi, texto, opcion, esId, lineas, pagina, LISTAS } = require('../validar');

const DNI_VARIOS = '00000000'; // "CLIENTE VARIOS"

module.exports = function crearServicioVentas(
  repo = require('../repositories/ventas'),
  clientes = require('../repositories/clientes'),
) {
  async function detalle(id) {
    const idVenta = esId(id);
    const venta = await repo.porId(idVenta);
    if (!venta) throw new ErrorApi(404, 'Venta no encontrada');
    return { ...venta, lineas: await repo.detalle(idVenta) };
  }

  async function registrar(quien, cuerpo) {
    const items = lineas(cuerpo.items);
    const metodoPago = opcion(cuerpo.metodoPago, 'metodoPago', LISTAS.pagos);
    let idCliente = cuerpo.idCliente ? esId(cuerpo.idCliente, 'idCliente') : null;
    idCliente ??= (await clientes.porDni(DNI_VARIOS)).id_cliente;
    return detalle(await repo.crear(quien, { idCliente, metodoPago, lineas: items }));
  }

  function buscar(query) {
    const filtro = {
      desde: texto(query.desde, 'desde', { max: 10, opcional: true, patron: 'fecha' }),
      hasta: texto(query.hasta, 'hasta', { max: 10, opcional: true, patron: 'fecha' }),
      estado: opcion(query.estado, 'estado', LISTAS.estadosVenta, { opcional: true }),
    };
    return repo.buscar(filtro, pagina(query));
  }

  async function anular(quien, id, cuerpo) {
    const motivo = texto(cuerpo.motivo, 'el motivo', { max: 200 });
    const venta = await detalle(id);
    await repo.anular(quien, venta.id_venta, motivo);
    return detalle(venta.id_venta);
  }

  return { registrar, buscar, detalle, anular };
};
