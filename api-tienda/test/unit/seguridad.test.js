// QUÉ HACE: prueba el hash de contraseñas y el código del celular (SEC-01).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { crearHash, verificarClave } = require('../../src/seguridad/hash');
const { crearSecreto, codigoEnPaso, verificarCodigo } = require('../../src/seguridad/totp');

test('hash: acepta la clave correcta, rechaza otra y no guarda el texto', async () => {
  const clave = `prueba-${Date.now()}`;
  const hash = await crearHash(clave);
  assert.ok(!hash.includes(clave));
  assert.equal(await verificarClave(clave, hash), true);
  assert.equal(await verificarClave(`${clave}x`, hash), false);
});

test('hash: dos veces la misma clave da textos distintos (sal)', async () => {
  assert.notEqual(await crearHash('repetida1'), await crearHash('repetida1'));
});

test('hash: un formato desconocido nunca entra', async () => {
  assert.equal(await verificarClave('loquesea1', 'SIN_ACCESO'), false);
});

// Valor oficial de la norma RFC 6238: segundo 59 -> 94287082 (6 cifras: 287082)
const SECRETO_NORMA = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

test('totp: coincide con el ejemplo oficial de la norma', () => {
  assert.equal(codigoEnPaso(SECRETO_NORMA, 1), '287082');
});

test('totp: tolera 30 segundos de desfase, no más', () => {
  assert.equal(verificarCodigo(SECRETO_NORMA, '287082', 59000), true);
  assert.equal(verificarCodigo(SECRETO_NORMA, '287082', 89000), true);
  assert.equal(verificarCodigo(SECRETO_NORMA, '287082', 150000), false);
  assert.equal(verificarCodigo(SECRETO_NORMA, 'abc', 59000), false);
  assert.equal(verificarCodigo(null, '287082', 59000), false);
});

test('totp: el secreto nuevo tiene 32 caracteres base32', () => {
  assert.match(crearSecreto(), /^[A-Z2-7]{32}$/);
});
