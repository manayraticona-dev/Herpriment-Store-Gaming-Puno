// QUÉ HACE: prueba el alta y el bloqueo de trabajadores.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/adminUsuarios');
const { falso, estado, QUIEN } = require('./falso');

const armar = () => {
  const repo = falso({ crear: { id_usuario: 11 }, cambiarEstado: null, buscar: {}, terminarPrueba: null });
  return { repo, servicio: crearServicio(repo) };
};

test('admin nuevo: recibe el secreto del celular una sola vez', async () => {
  const { repo, servicio } = armar();
  const creado = await servicio.crear(QUIEN, { usuario: 'jefa', nombre: 'Jefa', rol: 'ADMIN', clave: 'segura123' });
  assert.ok(creado.secretoTotp);
  assert.match(repo.llamadas[0][2].hash, /^scrypt\$/);
});

test('vendedor nuevo: sin secreto; rol CLIENTE no se puede crear aquí', async () => {
  const { servicio } = armar();
  const creado = await servicio.crear(QUIEN, { usuario: 'vende3', nombre: 'Luis', rol: 'VENDEDOR', clave: 'segura123' });
  assert.deepEqual(creado, { id_usuario: 11 });
  await assert.rejects(servicio.crear(QUIEN, { rol: 'CLIENTE' }), estado(400));
});

test('cambiar estado: solo acciones de la lista', async () => {
  const { servicio } = armar();
  await servicio.buscar({});
  await assert.rejects(servicio.cambiarEstado(QUIEN, 3, { accion: 'BORRAR' }), estado(400));
  assert.deepEqual(await servicio.cambiarEstado(QUIEN, 3, { accion: 'BLOQUEAR' }), { mensaje: 'Listo' });
});

test('roles nuevos: almacenero y supervisor se pueden crear; terminar prueba pide un id válido', async () => {
  const { repo, servicio } = armar();
  await servicio.crear(QUIEN, { usuario: 'almacen1', nombre: 'Rosa', rol: 'ALMACENERO', clave: 'segura123' });
  const creado = await servicio.crear(QUIEN, { usuario: 'super1', nombre: 'Mario', rol: 'SUPERVISOR', clave: 'segura123' });
  assert.deepEqual(creado, { id_usuario: 11 }); // solo el ADMIN recibe secreto del celular
  assert.equal(repo.llamadas[1][2].secreto, null);
  await assert.rejects(servicio.terminarPrueba(QUIEN, 'abc'), estado(400));
  assert.deepEqual(await servicio.terminarPrueba(QUIEN, 4), { mensaje: 'Listo' });
});
