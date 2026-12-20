// QUÉ HACE: prueba las reglas de la garantía (F11) y que la venta envíe política y "probado".
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/garantias');
const crearVentas = require('../../src/services/ventas');
const { ErrorApi } = require('../../src/validar');
const { falso, estado, QUIEN } = require('./falso');

const SUPERVISOR = { usuario: 'super1', clave: 'x' };
const armar = (reclamo = { id_reclamo: 5 }) => {
  const repo = falso({ porId: reclamo, buscar: { datos: [] }, crear: { id_reclamo: 5 }, diagnosticar: null, cambiar: null });
  const autorizador = falso({ verificarAutorizador: (c) => { if (!c) throw new ErrorApi(400, 'Falta el usuario'); return 7; } });
  return { repo, autorizador, servicio: crearServicio(repo, autorizador) };
};

test('crear reclamo: pide venta, producto y falla; luego devuelve el reclamo', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.crear(QUIEN, { idVenta: 1, idProducto: 2 }), estado(400)); // sin falla
  const r = await servicio.crear(QUIEN, { idVenta: 1, idProducto: 2, falla: 'No lee el disco' });
  assert.equal(r.id_reclamo, 5);
  assert.deepEqual(repo.llamadas.find(([n]) => n === 'crear')[2], { idVenta: 1, idProducto: 2, falla: 'No lee el disco' });
});

test('diagnóstico: si no procede, el motivo es obligatorio y de la lista', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.diagnosticar(QUIEN, 5, { procede: false, diagnostico: 'Golpe' }), estado(400));
  await assert.rejects(servicio.diagnosticar(QUIEN, 5, { procede: false, diagnostico: 'Golpe', motivoRechazo: 'INVENTADO' }), estado(400));
  await assert.rejects(servicio.diagnosticar(QUIEN, 5, { diagnostico: 'x' }), estado(400)); // procede no es booleano
  await servicio.diagnosticar(QUIEN, 5, { procede: false, diagnostico: 'Golpe', motivoRechazo: 'MAL_USO' });
  await servicio.diagnosticar(QUIEN, 5, { procede: true, diagnostico: 'Falla de fábrica', motivoRechazo: 'MAL_USO' });
  const llamadas = repo.llamadas.filter(([n]) => n === 'diagnosticar');
  assert.equal(llamadas[1][2].motivoRechazo, null); // si procede, no hay motivo de rechazo
});

test('cambio: exige la clave de un supervisor y envía su ID', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.cambiar(QUIEN, 5, {}), estado(400));
  assert.equal(repo.llamadas.some(([n]) => n === 'cambiar'), false);
  await servicio.cambiar(QUIEN, 5, { autorizacion: SUPERVISOR });
  assert.deepEqual(repo.llamadas.find(([n]) => n === 'cambiar').slice(1), [QUIEN, 5, 7]);
});

test('reclamo que no existe: 404; estado inventado en la lista: 400', async () => {
  await assert.rejects(armar(null).servicio.detalle(9), estado(404));
  assert.throws(() => armar().servicio.buscar({ estado: 'DEVUELTO' }), estado(400)); // falla antes de tocar la base
});

test('venta: solo "true" cuenta como política aceptada y como probado', async () => {
  const repo = falso({ porId: { id_venta: 9 }, detalle: [], crear: 9, precios: [] });
  const servicio = crearVentas(repo, falso({ porDni: { id_cliente: 1 } }), falso({}));
  await servicio.registrar(QUIEN, { metodoPago: 'EFECTIVO', aceptaPolitica: true, items: [{ idProducto: 3, cantidad: 1, probado: true }] });
  const datos = repo.llamadas.find(([n]) => n === 'crear')[2];
  assert.equal(datos.aceptaPolitica, true);
  assert.equal(datos.lineas[0].probado, true);
  await servicio.registrar(QUIEN, { metodoPago: 'EFECTIVO', aceptaPolitica: 'true', items: [{ idProducto: 3, cantidad: 1, probado: 1 }] });
  const segundo = repo.llamadas.filter(([n]) => n === 'crear')[1][2];
  assert.equal(segundo.aceptaPolitica, false); // un texto no vale como "sí"
  assert.equal(segundo.lineas[0].probado, false);
});
