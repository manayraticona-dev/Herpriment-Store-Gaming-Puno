// QUÉ HACE: prueba el cuadro "Llame al supervisor": quién puede autorizar y qué pasa al fallar la clave.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearAutorizador = require('../../src/services/autorizacion');
const { crearHash } = require('../../src/seguridad/hash');
const { falso, estado } = require('./falso');

const SOLICITANTE = { idUsuario: 2, ip: '127.0.0.1' }; // vendedor1
const CLAVE = 'segura123';

// Usuarios de mentira, como los devolvería V_USUARIO_AUTH
async function armar(usuarios) {
  const hash = await crearHash(CLAVE);
  const tabla = new Map(usuarios.map((u) => [u.nombre_usuario, { activo: true, bloqueado_hasta: null, hash_clave: hash, ...u }]));
  const repo = falso({ buscarPorNombre: (nombre) => tabla.get(nombre) ?? null, registrarIntento: null });
  return { repo, autorizador: crearAutorizador(repo) };
}
const SUPERVISOR = { id_usuario: 8, nombre_usuario: 'super1', rol: 'SUPERVISOR' };

test('supervisor con su clave correcta: devuelve su ID y reinicia los intentos', async () => {
  const { repo, autorizador } = await armar([SUPERVISOR]);
  assert.equal(await autorizador.verificarAutorizador({ usuario: 'super1', clave: CLAVE }, SOLICITANTE), 8);
  assert.deepEqual(repo.llamadas[1], ['registrarIntento', { idUsuario: 8, ip: '127.0.0.1' }, true]);
});

test('también puede autorizar un ADMIN', async () => {
  const { autorizador } = await armar([{ id_usuario: 1, nombre_usuario: 'admin', rol: 'ADMIN' }]);
  assert.equal(await autorizador.verificarAutorizador({ usuario: 'admin', clave: CLAVE }, SOLICITANTE), 1);
});

test('clave incorrecta: 403 y se cuenta el intento fallido', async () => {
  const { repo, autorizador } = await armar([SUPERVISOR]);
  await assert.rejects(autorizador.verificarAutorizador({ usuario: 'super1', clave: 'incorrecta1' }, SOLICITANTE), estado(403));
  assert.deepEqual(repo.llamadas[1], ['registrarIntento', { idUsuario: 8, ip: '127.0.0.1' }, false]);
});

test('nadie se autoriza a sí mismo (aunque sea supervisor)', async () => {
  const { repo, autorizador } = await armar([SUPERVISOR]);
  const yoMismo = { idUsuario: 8, ip: '127.0.0.1' };
  await assert.rejects(autorizador.verificarAutorizador({ usuario: 'super1', clave: CLAVE }, yoMismo), estado(403));
  assert.equal(repo.llamadas.some(([nombre]) => nombre === 'registrarIntento'), false); // ni cuenta intento
});

test('un vendedor, un usuario inexistente o uno inactivo no pueden autorizar', async () => {
  const { autorizador } = await armar([
    { id_usuario: 3, nombre_usuario: 'vendedor2', rol: 'VENDEDOR' },
    { id_usuario: 9, nombre_usuario: 'viejo', rol: 'SUPERVISOR', activo: false },
  ]);
  for (const usuario of ['vendedor2', 'fantasma', 'viejo']) {
    await assert.rejects(autorizador.verificarAutorizador({ usuario, clave: CLAVE }, SOLICITANTE), estado(403));
  }
});

test('supervisor bloqueado: 423 aunque la clave sea correcta', async () => {
  const { autorizador } = await armar([{ ...SUPERVISOR, bloqueado_hasta: new Date(Date.now() + 600000) }]);
  await assert.rejects(autorizador.verificarAutorizador({ usuario: 'super1', clave: CLAVE }, SOLICITANTE), estado(423));
});

test('sin usuario o sin clave: 400', async () => {
  const { autorizador } = await armar([SUPERVISOR]);
  await assert.rejects(autorizador.verificarAutorizador(undefined, SOLICITANTE), estado(400));
  await assert.rejects(autorizador.verificarAutorizador({ usuario: 'super1' }, SOLICITANTE), estado(400));
});
