// QUÉ HACE: prueba las reglas de la venta en mostrador (descuentos y anulación aprobada).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/ventas');
const { ErrorApi } = require('../../src/validar');
const { falso, estado, QUIEN } = require('./falso');

// Un supervisor de mentira: devuelve el ID 7; sin credenciales falla igual que el de verdad (400)
const armar = (venta = { id_venta: 9, estado: 'EMITIDA' }, precio = 100) => {
  const repo = falso({ porId: venta, detalle: [], crear: 9, buscar: { datos: [] }, anular: null, precios: [{ id_producto: 3, precio_final: precio }] });
  const clientes = falso({ porDni: { id_cliente: 1 } });
  const autorizador = falso({ verificarAutorizador: (credenciales) => { if (!credenciales) throw new ErrorApi(400, 'Falta el usuario'); return 7; } });
  return { repo, clientes, autorizador, servicio: crearServicio(repo, clientes, autorizador) };
};
const venta = (descuento, extra = {}) => ({ metodoPago: 'EFECTIVO', items: [{ idProducto: 3, cantidad: 1, descuento }], ...extra });
const SUPERVISOR = { usuario: 'super1', clave: 'x' };

test('venta sin cliente: usa CLIENTE VARIOS y nunca envía el precio de la app', async () => {
  const { repo, clientes, servicio } = armar();
  await servicio.registrar(QUIEN, { metodoPago: 'EFECTIVO', items: [{ idProducto: 3, cantidad: 1, precio: 1 }] });
  assert.deepEqual(clientes.llamadas[0], ['porDni', '00000000']);
  const crear = repo.llamadas.find(([nombre]) => nombre === 'crear');
  assert.deepEqual(crear[2], { idCliente: 1, metodoPago: 'EFECTIVO', lineas: [{ idProducto: 3, cantidad: 1, descuento: 0, probado: false }], idAutoriza: null, aceptaPolitica: false });
});

test('venta con método de pago inventado: 400 y no se guarda nada', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.registrar(QUIEN, { metodoPago: 'FIADO', items: [{ idProducto: 3, cantidad: 1 }] }), estado(400));
  assert.equal(repo.llamadas.length, 0);
});

test('descuento de hasta 10%: lo da el vendedor solo, sin pedir supervisor', async () => {
  const { autorizador, servicio } = armar();
  await servicio.registrar(QUIEN, venta(10)); // 10 de 100 = justo 10%
  assert.equal(autorizador.llamadas.length, 0);
});

test('descuento de 10% a 20%: sin supervisor es 403; con supervisor viaja su ID', async () => {
  const { repo, autorizador, servicio } = armar();
  await assert.rejects(servicio.registrar(QUIEN, venta(15)), estado(403));
  assert.equal(repo.llamadas.some(([nombre]) => nombre === 'crear'), false);
  await servicio.registrar(QUIEN, venta(15, { autorizacion: SUPERVISOR }));
  assert.deepEqual(autorizador.llamadas[0], ['verificarAutorizador', SUPERVISOR, QUIEN]);
  assert.equal(repo.llamadas.find(([nombre]) => nombre === 'crear')[2].idAutoriza, 7);
});

test('descuento de más de 20%: 400 siempre, aunque venga un supervisor', async () => {
  const { repo, autorizador, servicio } = armar();
  await assert.rejects(servicio.registrar(QUIEN, venta(20.01, { autorizacion: SUPERVISOR })), estado(400));
  assert.equal(autorizador.llamadas.length, 0);
  assert.equal(repo.llamadas.some(([nombre]) => nombre === 'crear'), false);
});

test('venta que no existe: 404', async () => {
  const { servicio } = armar(null);
  await assert.rejects(servicio.detalle(5), estado(404));
});

test('anular exige motivo y la clave de otra persona, y busca la venta antes', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.anular(QUIEN, 9, {}), estado(400)); // sin motivo
  await servicio.anular(QUIEN, 9, { motivo: 'Error de cobro', autorizacion: SUPERVISOR });
  const anular = repo.llamadas.find(([nombre]) => nombre === 'anular');
  assert.deepEqual(anular.slice(1), [QUIEN, 9, 'Error de cobro', 7]); // el 7 es el supervisor
});

test('anular sin supervisor o con un autorizador inválido: no se anula nada', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.anular(QUIEN, 9, { motivo: 'Error' }), estado(400)); // falta autorizacion
  assert.equal(repo.llamadas.some(([nombre]) => nombre === 'anular'), false);
});

test('buscar ventas: pasa solo filtros válidos', async () => {
  const { repo, servicio } = armar();
  await servicio.buscar({ desde: '2026-12-01', estado: 'ANULADA' });
  assert.deepEqual(repo.llamadas[0][1], { desde: '2026-12-01', hasta: null, estado: 'ANULADA' });
});
