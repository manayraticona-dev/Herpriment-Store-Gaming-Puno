// QUÉ HACE: reglas de la venta en mostrador: descuentos con supervisor y anulación aprobada.
// POR QUÉ ASÍ: la app envía producto y cantidad; NUNCA el precio (SEC-02, BD-PER-03).
// CÓMO EXPLICARLO: "si una línea no tiene stock, no se guarda ni la boleta".
const { ErrorApi, texto, opcion, esId, lineas, pagina, LISTAS } = require('../validar');
const { nivelDescuento } = require('./descuentos');

const DNI_VARIOS = '00000000'; // "CLIENTE VARIOS"

module.exports = function crearServicioVentas(
  repo = require('../repositories/ventas'),
  clientes = require('../repositories/clientes'),
  autorizador = require('./autorizacion')(),
) {
  async function detalle(id) {
    const idVenta = esId(id);
    const venta = await repo.porId(idVenta);
    if (!venta) throw new ErrorApi(404, 'Venta no encontrada');
    return { ...venta, lineas: await repo.detalle(idVenta) };
  }

  async function registrar(quien, cuerpo) {
    // F11: "probado" por línea y la política aceptada; la base lo vuelve a exigir
    const items = lineas(cuerpo.items).map((l, i) => ({ ...l, probado: cuerpo.items[i].probado === true }));
    const aceptaPolitica = cuerpo.aceptaPolitica === true;
    const metodoPago = opcion(cuerpo.metodoPago, 'metodoPago', LISTAS.pagos);
    let idCliente = cuerpo.idCliente ? esId(cuerpo.idCliente, 'idCliente') : null;
    idCliente ??= (await clientes.porDni(DNI_VARIOS)).id_cliente;
    const idAutoriza = await autorizarDescuentos(quien, items, cuerpo.autorizacion);
    return detalle(await repo.crear(quien, { idCliente, metodoPago, lineas: items, idAutoriza, aceptaPolitica }));
  }

  // A3: hasta 10% libre · de 10% a 20% pide supervisor · más de 20% nunca.
  // Devuelve el ID del supervisor, o null si ningún descuento lo necesita.
  async function autorizarDescuentos(quien, items, autorizacion) {
    const filas = await repo.precios(items.map((l) => l.idProducto));
    const precios = new Map(filas.map((f) => [f.id_producto, f.precio_final]));
    // Si el producto no existe, la base lo rechaza más adelante: aquí no hay nada que medir
    const niveles = items.map((l) => (precios.has(l.idProducto) ? nivelDescuento(l.descuento, precios.get(l.idProducto)) : 'LIBRE'));
    if (niveles.includes('PROHIBIDO')) throw new ErrorApi(400, 'El descuento supera el 20% permitido');
    if (!niveles.includes('SUPERVISOR')) return null;
    if (!autorizacion) throw new ErrorApi(403, 'Un descuento mayor al 10% necesita la clave de un supervisor');
    return autorizador.verificarAutorizador(autorizacion, quien);
  }

  function buscar(query) {
    const filtro = {
      desde: texto(query.desde, 'desde', { max: 10, opcional: true, patron: 'fecha' }),
      hasta: texto(query.hasta, 'hasta', { max: 10, opcional: true, patron: 'fecha' }),
      estado: opcion(query.estado, 'estado', LISTAS.estadosVenta, { opcional: true }),
    };
    return repo.buscar(filtro, pagina(query));
  }

  // A4: la pide una persona y la aprueba OTRA (supervisor o admin) con su clave
  async function anular(quien, id, cuerpo) {
    const motivo = texto(cuerpo.motivo, 'el motivo', { max: 200 });
    const venta = await detalle(id);
    const idAutoriza = await autorizador.verificarAutorizador(cuerpo.autorizacion, quien);
    await repo.anular(quien, venta.id_venta, motivo, idAutoriza);
    return detalle(venta.id_venta);
  }

  return { registrar, buscar, detalle, anular };
};
