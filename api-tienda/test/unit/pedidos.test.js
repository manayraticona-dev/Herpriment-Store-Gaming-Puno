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

// ---------------- F13 (A12): eliminar mi cuenta ----------------
const { crearHash } = require('../../src/seguridad/hash');

test('eliminar cuenta: pide la contraseña, y solo si es correcta anonimiza', async () => {
  const hash = await crearHash('segura123');
  const repoAuth = falso({ buscarPorId: { id_usuario: 9, activo: true, hash_clave: hash }, registrarIntento: null });
  const repo = falso({ anonimizarMiCuenta: null });
  const servicio = crearMiCuenta(repo, repoAuth);

  await assert.rejects(servicio.eliminarCuenta(QUIEN, { clave: 'otra_clave1' }), estado(403));
  assert.equal(repo.llamadas.length, 0); // clave mala: la base ni se entera
  assert.equal(repoAuth.llamadas.at(-1)[2], false); // y el intento fallido se cuenta

  const resultado = await servicio.eliminarCuenta(QUIEN, { clave: 'segura123' });
  assert.equal(repo.llamadas[0][0], 'anonimizarMiCuenta');
  assert.match(resultado.mensaje, /eliminada/);
  await assert.rejects(servicio.eliminarCuenta(QUIEN, {}), estado(400)); // falta la clave
});

test('eliminar cuenta: una cuenta bloqueada responde 423 sin comparar la clave', async () => {
  const repoAuth = falso({
    buscarPorId: { id_usuario: 9, activo: true, hash_clave: 'x', bloqueado_hasta: new Date(Date.now() + 600000) },
    registrarIntento: null,
  });
  const servicio = crearMiCuenta(falso({ anonimizarMiCuenta: null }), repoAuth);
  await assert.rejects(servicio.eliminarCuenta(QUIEN, { clave: 'segura123' }), estado(423));
});
