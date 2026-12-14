// QUÉ HACE: crea y verifica el hash de una contraseña con scrypt.
// POR QUÉ ASÍ: la contraseña nunca se guarda (SEC-01).
// CÓMO EXPLICARLO: "es de un solo sentido: ni el administrador puede ver tu clave".
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);

// Formato: scrypt$<sal en hexadecimal>$<hash en hexadecimal>
async function crearHash(clave) {
  const sal = crypto.randomBytes(16);
  const hash = await scrypt(clave, sal, 64);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

async function verificarClave(clave, guardado) {
  const [tipo, sal, hash] = String(guardado).split('$');
  // Cualquier otro formato (por ejemplo 'SIN_ACCESO') nunca entra
  if (tipo !== 'scrypt' || !/^[0-9a-f]{32}$/.test(sal) || !/^[0-9a-f]{128}$/.test(hash)) return false;
  const calculado = await scrypt(clave, Buffer.from(sal, 'hex'), 64);
  // timingSafeEqual tarda lo mismo acierte o no
  return crypto.timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

module.exports = { crearHash, verificarClave };
