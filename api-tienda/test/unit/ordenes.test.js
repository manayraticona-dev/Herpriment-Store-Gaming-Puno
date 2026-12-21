// QUÉ HACE: prueba las reglas de las órdenes del taller.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/taller');
const { falso, estado, QUIEN } = require('./falso');

const TECNICO = { id: 5, rol: 'TECNICO' };
const VENDEDOR = { id: 2, rol: 'VENDEDOR' };

const armar = (datos = { id_orden: 1, id_tecnico: 5, estado: 'RECIBIDO' }) => {
  const repo = falso({
    registrarAviso: null, abandonar: null, porAbandonar: { datos: [] },
    orden: datos, serviciosDeOrden: [], ordenes: {}, tiposServicio: [{ id_tipo_servicio: 3, requiere_aceptacion_riesgo: true }],
    tecnicos: [], equiposDeCliente: [], clienteTieneTelefono: true, guardarEquipo: {}, crearOrden: 1, diagnosticar: null, ajustarPrecio: null, cambiarEstado: null,
  });
  return { repo, servicio: crearServicio(repo) };
};

test('un técnico no ve la orden de otro (404) y su lista se filtra', async () => {
  const { repo, servicio } = armar({ id_orden: 1, id_tecnico: 99, estado: 'RECIBIDO' });
  await assert.rejects(servicio.orden(TECNICO, 1), estado(404));
  await servicio.ordenes(TECNICO, {});
  assert.equal(repo.llamadas.at(-1)[2], TECNICO.id);
});

test('servicio con riesgo: sin aceptación responde 409', async () => {
  const { servicio } = armar();
  const orden = { servicios: [3], idEquipo: 1, idTecnico: 5, falla: 'No enciende', declaraPropiedad: true };
  await assert.rejects(servicio.crearOrden(QUIEN, orden), estado(409));
  assert.deepEqual(await servicio.crearOrden(QUIEN, { ...orden, aceptaRiesgo: true }), { id_orden: 1 });
  await assert.rejects(servicio.crearOrden(QUIEN, { ...orden, servicios: [] }), estado(400));
});

test('estados: paso no permitido 409, rol equivocado 403, paso válido se guarda', async () => {
  const { repo, servicio } = armar();
  await assert.rejects(servicio.cambiarEstado(QUIEN, TECNICO, 1, { estado: 'LISTO' }), estado(409));
  await assert.rejects(servicio.cambiarEstado(QUIEN, VENDEDOR, 1, { estado: 'DIAGNOSTICADO' }), estado(403));
  await servicio.cambiarEstado(QUIEN, TECNICO, 1, { estado: 'DIAGNOSTICADO' });
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'cambiarEstado'));
});

test('entregar exige método de pago', async () => {
  const { servicio } = armar({ id_orden: 1, id_tecnico: 5, estado: 'LISTO' });
  await assert.rejects(servicio.cambiarEstado(QUIEN, VENDEDOR, 1, { estado: 'ENTREGADO' }), estado(400));
});

test('diagnóstico, precio, equipo y listas del taller', async () => {
  const { repo, servicio } = armar();
  await servicio.diagnosticar(QUIEN, TECNICO, 1, { diagnostico: 'Fuente dañada' });
  await servicio.ajustarPrecio(QUIEN, TECNICO, 1, 3, { precio: 80 });
  await servicio.guardarEquipo(QUIEN, { idCliente: 1, plataforma: 'PS4', modelo: 'Slim', numeroSerie: 'ABC123' });
  await servicio.tiposServicio();
  await servicio.tecnicos();
  await servicio.equiposDeCliente(1);
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'ajustarPrecio'));
});

// ---------------- F13 (A11): ética en el taller ----------------

test('sin la declaración de propiedad no se recibe el equipo (400)', async () => {
  const { repo, servicio } = armar();
  const orden = { servicios: [3], idEquipo: 1, idTecnico: 5, falla: 'No enciende', aceptaRiesgo: true };
  await assert.rejects(servicio.crearOrden(QUIEN, orden), estado(400));
  await assert.rejects(servicio.crearOrden(QUIEN, { ...orden, declaraPropiedad: 'true' }), estado(400));
  assert.equal(repo.llamadas.filter(([nombre]) => nombre === 'crearOrden').length, 0);
  await servicio.crearOrden(QUIEN, { ...orden, declaraPropiedad: true });
  assert.equal(repo.llamadas.find(([nombre]) => nombre === 'crearOrden')[2].declaraPropiedad, true);
});

test('V014: sin teléfono del cliente no se crea la orden (400)', async () => {
  const { repo, servicio } = armar();
  repo.clienteTieneTelefono = async () => false;
  const orden = { servicios: [3], idEquipo: 1, idTecnico: 5, falla: 'No enciende', aceptaRiesgo: true, declaraPropiedad: true };
  await assert.rejects(servicio.crearOrden(QUIEN, orden), estado(400));
  assert.equal(repo.llamadas.filter(([nombre]) => nombre === 'crearOrden').length, 0);
});

test('los días en LISTO se cuentan como días de calendario', () => {
  assert.equal(crearServicio.diasEntre(new Date(2026, 0, 1, 23, 0), new Date(2026, 0, 2, 1, 0)), 1);
  assert.equal(crearServicio.diasEntre(new Date(2026, 0, 1), new Date(2026, 3, 1)), 90);
});

test('abandonar: exige LISTO, un aviso y 90 días o más', () => {
  const hoy = new Date(2026, 5, 1);
  const hace = (dias) => new Date(2026, 5, 1 - dias);
  const listo = { estado: 'LISTO ', fecha_listo: hace(95), fecha_ultimo_aviso: hace(10) };
  assert.equal(crearServicio.motivoSinAbandono(listo, hoy), null); // el motor devuelve 'LISTO ' con espacio
  assert.match(crearServicio.motivoSinAbandono({ ...listo, estado: 'EN_PROCESO' }, hoy), /LISTO/);
  assert.match(crearServicio.motivoSinAbandono({ ...listo, fecha_ultimo_aviso: null }, hoy), /aviso/);
  assert.match(crearServicio.motivoSinAbandono({ ...listo, fecha_listo: hace(10) }, hoy), /90/);
  assert.match(crearServicio.motivoSinAbandono({ ...listo, fecha_listo: hace(89) }, hoy), /90/);
  assert.equal(crearServicio.motivoSinAbandono({ ...listo, fecha_listo: hace(90) }, hoy), null);
});

test('abandonar: solo supervisor o admin, y la orden debe cumplir las reglas', async () => {
  const hace = (dias) => new Date(Date.now() - dias * 86400000);
  const { repo, servicio } = armar({ id_orden: 1, id_tecnico: 5, estado: 'LISTO', fecha_listo: hace(95), fecha_ultimo_aviso: hace(5) });
  await assert.rejects(servicio.abandonar(QUIEN, VENDEDOR, 1), estado(403));
  await servicio.abandonar(QUIEN, { id: 41, rol: 'SUPERVISOR' }, 1);
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'abandonar'));

  const reciente = armar({ id_orden: 1, id_tecnico: 5, estado: 'LISTO', fecha_listo: hace(10), fecha_ultimo_aviso: hace(5) });
  await assert.rejects(reciente.servicio.abandonar(QUIEN, { id: 41, rol: 'SUPERVISOR' }, 1), estado(409));
  assert.equal(reciente.repo.llamadas.filter(([nombre]) => nombre === 'abandonar').length, 0);
});

test('aviso al cliente: lo anotan vendedor, supervisor o admin y solo en LISTO', async () => {
  const listo = armar({ id_orden: 1, id_tecnico: 5, estado: 'LISTO' });
  await assert.rejects(listo.servicio.registrarAviso(QUIEN, TECNICO, 1), estado(403));
  await listo.servicio.registrarAviso(QUIEN, VENDEDOR, 1);
  assert.ok(listo.repo.llamadas.some(([nombre]) => nombre === 'registrarAviso'));

  const enProceso = armar({ id_orden: 1, id_tecnico: 5, estado: 'EN_PROCESO' });
  await assert.rejects(enProceso.servicio.registrarAviso(QUIEN, VENDEDOR, 1), estado(409));
});

test('una orden abandonada puede entregarse si el cliente vuelve', async () => {
  const { repo, servicio } = armar({ id_orden: 1, id_tecnico: 5, estado: 'ABANDONADO' });
  await assert.rejects(servicio.cambiarEstado(QUIEN, TECNICO, 1, { estado: 'ENTREGADO', metodoPago: 'EFECTIVO' }), estado(403));
  await servicio.cambiarEstado(QUIEN, VENDEDOR, 1, { estado: 'ENTREGADO', metodoPago: 'EFECTIVO' });
  assert.ok(repo.llamadas.some(([nombre]) => nombre === 'cambiarEstado'));
  // y desde LISTO no se llega a ABANDONADO por esta ruta: eso solo lo hace "abandonar"
  const listo = armar({ id_orden: 1, id_tecnico: 5, estado: 'LISTO' });
  await assert.rejects(listo.servicio.cambiarEstado(QUIEN, { id: 41, rol: 'SUPERVISOR' }, 1, { estado: 'ABANDONADO' }), estado(409));
});
