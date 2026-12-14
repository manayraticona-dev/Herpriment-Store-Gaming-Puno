// QUÉ HACE: prueba las reglas de las órdenes del taller.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/taller');
const { falso, estado, QUIEN } = require('./falso');

const TECNICO = { id: 5, rol: 'TECNICO' };
const VENDEDOR = { id: 2, rol: 'VENDEDOR' };

const armar = (datos = { id_orden: 1, id_tecnico: 5, estado: 'RECIBIDO' }) => {
  const repo = falso({
    orden: datos, serviciosDeOrden: [], ordenes: {}, tiposServicio: [{ id_tipo_servicio: 3, requiere_aceptacion_riesgo: true }],
    tecnicos: [], equiposDeCliente: [], guardarEquipo: {}, crearOrden: 1, diagnosticar: null, ajustarPrecio: null, cambiarEstado: null,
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
  const orden = { servicios: [3], idEquipo: 1, idTecnico: 5, falla: 'No enciende' };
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
