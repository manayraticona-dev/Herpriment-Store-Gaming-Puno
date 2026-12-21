// QUÉ HACE: prueba el inicio de sesión, el bloqueo, el segundo factor y el registro.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const crearServicio = require('../../src/services/auth');
const { crearHash } = require('../../src/seguridad/hash');
const { codigoEnPaso } = require('../../src/seguridad/totp');
const { falso, estado } = require('./falso');

const CLAVE = `clave-${Date.now()}`; // inventada en cada ejecución
const SECRETO = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
let base;

before(async () => {
  base = {
    id_usuario: 7, rol: 'VENDEDOR', nombre: 'Ana', id_cliente: null, activo: true,
    bloqueado_hasta: null, secreto_totp: SECRETO, hash_clave: await crearHash(CLAVE),
  };
});

const armar = (usuario) => {
  const repo = falso({ buscarPorNombre: usuario, buscarPorId: usuario, registrarIntento: null, registrarCliente: null });
  return { repo, servicio: crearServicio(repo) };
};
const entrar = (servicio, clave = CLAVE) => servicio.login({ usuario: 'Ana', clave }, '127.0.0.1');

test('login correcto: devuelve la sesión sin el hash', async () => {
  const { servicio } = armar(base);
  const resultado = await entrar(servicio);
  assert.equal(resultado.requiereMfa, false);
  assert.deepEqual(resultado.usuario, { id: 7, rol: 'VENDEDOR', nombre: 'Ana', idCliente: null });
});

test('clave mala y usuario inexistente responden lo mismo (401)', async () => {
  const malaClave = armar(base);
  await assert.rejects(entrar(malaClave.servicio, 'otra-clave1'), estado(401));
  assert.equal(malaClave.repo.llamadas.at(-1)[2], false); // el fallo queda anotado
  await assert.rejects(entrar(armar(null).servicio), estado(401));
});

test('cuenta bloqueada: 423 aunque la clave sea correcta', async () => {
  const bloqueado = { ...base, bloqueado_hasta: new Date(Date.now() + 60000) };
  await assert.rejects(entrar(armar(bloqueado).servicio), estado(423));
});

test('admin: la clave sola no basta; pide el código', async () => {
  const admin = { ...base, rol: 'ADMIN' };
  const { servicio } = armar(admin);
  assert.equal((await entrar(servicio)).requiereMfa, true);
  const codigo = codigoEnPaso(SECRETO, Math.floor(Date.now() / 30000));
  assert.equal((await servicio.verificarMfa(7, codigo)).rol, 'ADMIN');
  assert.equal(await servicio.verificarMfa(7, 'xxxxxx'), null);
});

test('mfa: usuario desactivado, 401', async () => {
  await assert.rejects(armar({ ...base, activo: false }).servicio.verificarMfa(7, '000000'), estado(401));
});

test('registro: guarda el hash, nunca la contraseña', async () => {
  const { repo, servicio } = armar(base);
  await servicio.registrar({ usuario: 'rosa.c', nombres: 'Rosa', apellidos: 'Cutipa', correo: 'Rosa@example.com', clave: 'segura123', aceptaDatos: true }, '127.0.0.1');
  const [, datos] = repo.llamadas[0];
  assert.match(datos.hash, /^scrypt\$/);
  assert.equal(datos.clave, undefined);
  assert.equal(datos.correo, 'rosa@example.com');
  assert.equal(datos.aceptaDatos, true);
});

// F13 (A12, Ley 29733): sin consentimiento no se crea la cuenta ni se llega a la base
test('registro: sin aceptar el uso de datos responde 400 y no guarda nada', async () => {
  const { repo, servicio } = armar(base);
  const cuerpo = { usuario: 'rosa.c', nombres: 'Rosa', apellidos: 'Cutipa', correo: 'rosa@example.com', clave: 'segura123' };
  await assert.rejects(servicio.registrar(cuerpo, '127.0.0.1'), estado(400));
  await assert.rejects(servicio.registrar({ ...cuerpo, aceptaDatos: 'true' }, '127.0.0.1'), estado(400));
  assert.equal(repo.llamadas.filter(([nombre]) => nombre === 'registrarCliente').length, 0);
});
