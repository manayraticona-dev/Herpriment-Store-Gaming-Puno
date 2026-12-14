// QUÉ HACE: prueba las reglas de la venta en mostrador.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/ventas');
const { falso, estado, QUIEN } = require('./falso');

const armar = (venta = { id_venta: 9, estado: 'EMITIDA' }) => {
  const repo = falso({ porId: venta, detalle: [], crear: 9, buscar: { datos: [] }, anular: null });
  const clientes = falso({ porDni: { id_cliente: 1 } });
  return { repo, clientes, servicio: crearServicio(repo, clientes) };
};

test('venta sin cliente: usa CLIENTE VARIOS y nunca envía el precio de la app', async () => {
  const { repo, clientes, servicio } = armar();
  await servicio.registrar(QUIEN, { metodoPago: 'EFECTIVO', items: [{ idProducto: 3, cantidad: 1, precio: 1 }] });
  assert.deepEqual(clientes.llamadas[0], ['porDni', '00000000']);
  const [, , datos] = repo.llamadas[0];
  assert.deepEqual(datos, { idCliente: 1, metodoPago: 'EFECTIVO', lineas: [{ idProducto: 3, cantidad: 1, descuento: 0 }] });
});

test('venta con método de pago inventado: 400 y no se guarda nada', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.registrar(QUIEN, { metodoPago: 'FIADO', items: [{ idProducto: 3, cantidad: 1 }] }), estado(400));
  assert.equal(repo.llamadas.length, 0);
});

test('venta que no existe: 404', async () => {
  const { servicio } = armar(null);
  await assert.rejects(servicio.detalle(5), estado(404));
});

test('anular exige motivo y busca la venta antes', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.anular(QUIEN, 9, {}), estado(400));
  await servicio.anular(QUIEN, 9, { motivo: 'Error de cobro' });
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'anular'));
});

test('buscar ventas: pasa solo filtros válidos', async () => {
  const { repo, servicio } = armar();
  await servicio.buscar({ desde: '2026-12-01', estado: 'ANULADA' });
  assert.deepEqual(repo.llamadas[0][1], { desde: '2026-12-01', hasta: null, estado: 'ANULADA' });
});
