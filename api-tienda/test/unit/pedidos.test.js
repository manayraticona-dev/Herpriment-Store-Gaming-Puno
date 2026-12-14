// QUÉ HACE: prueba los pedidos web del comprador y de la tienda.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearMiCuenta = require('../../src/services/miCuenta');
const crearPedidosWeb = require('../../src/services/pedidosWeb');
const { falso, estado, QUIEN } = require('./falso');

const comprador = (pedido) => {
  const repo = falso({
    pedido, detallePedido: [], crearPedido: 4, cancelarPedido: null,
    perfil: {}, completarDatos: {}, pedidos: {}, reparaciones: {},
  });
  return { repo, servicio: crearMiCuenta(repo) };
};

test('IDOR: el pedido se busca con el usuario de la sesión; si no es suyo, 404', async () => {
  const { repo, servicio } = comprador(null);
  await assert.rejects(servicio.pedido(QUIEN, 4), estado(404));
  assert.deepEqual(repo.llamadas[0], ['pedido', 4, QUIEN.idUsuario]);
});

test('pedido: máximo 5 unidades por producto', async () => {
  const { repo, servicio } = comprador({ id_pedido: 4 });
  await assert.rejects(servicio.crearPedido(QUIEN, { items: [{ idProducto: 1, cantidad: 6 }] }), estado(400));
  assert.equal(repo.llamadas.length, 0);
  const creado = await servicio.crearPedido(QUIEN, { items: [{ idProducto: 1, cantidad: 5 }] });
  assert.equal(creado.id_pedido, 4);
});

test('comprador: cancelar, datos, perfil, pedidos y reparaciones', async () => {
  const { repo, servicio } = comprador({ id_pedido: 4 });
  await servicio.cancelar(QUIEN, 4);
  await servicio.completarDatos(QUIEN, { dni: '40000001', telefono: '951000001' });
  await servicio.perfil(QUIEN);
  await servicio.pedidos(QUIEN, {});
  await servicio.reparaciones(QUIEN, {});
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'cancelarPedido'));
});

test('tienda: convertir y cancelar revisan que el pedido exista', async () => {
  const repo = falso({ porId: { id_pedido: 4 }, detalle: [], convertir: {}, cancelar: null, buscar: {} });
  const servicio = crearPedidosWeb(repo);
  await servicio.buscar({ estado: 'PENDIENTE' });
  await servicio.convertir(QUIEN, 4, { metodoPago: 'YAPE_PLIN' });
  await assert.rejects(servicio.cancelar(QUIEN, 4, {}), estado(400));
  await servicio.cancelar(QUIEN, 4, { motivo: 'El cliente no recogió' });
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'convertir'));
  const vacio = crearPedidosWeb(falso({ porId: null }));
  await assert.rejects(vacio.detalle(99), estado(404));
});
