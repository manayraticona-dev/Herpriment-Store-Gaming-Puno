// QUÉ HACE: el código de 6 dígitos del celular (TOTP, norma RFC 6238).
// POR QUÉ ASÍ: segundo factor para el administrador (SEC-01).
// CÓMO EXPLICARLO: "el celular y el servidor comparten un secreto y calculan lo mismo cada 30 segundos".
const crypto = require('node:crypto');

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; // base32

function deBase32(secreto) {
  const bits = [...secreto].map((c) => ALFABETO.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) || []).map((byte) => parseInt(byte, 2)));
}

function crearSecreto() {
  return [...crypto.randomBytes(32)].map((b) => ALFABETO[b % 32]).join('');
}

// El "paso" es el número de bloques de 30 segundos desde 1970
function codigoEnPaso(secreto, paso, digitos = 6) {
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(BigInt(paso));
  const hmac = crypto.createHmac('sha1', deBase32(secreto)).update(contador).digest();
  const inicio = hmac[hmac.length - 1] & 0x0f;
  const numero = hmac.readUInt32BE(inicio) & 0x7fffffff;
  return String(numero % 10 ** digitos).padStart(digitos, '0');
}

// Acepta el código anterior, el actual y el siguiente (relojes desfasados)
function verificarCodigo(secreto, codigo, ahora = Date.now()) {
  if (!secreto || !/^\d{6}$/.test(String(codigo))) return false;
  const paso = Math.floor(ahora / 30000);
  return [-1, 0, 1].some((d) => codigoEnPaso(secreto, paso + d) === String(codigo));
}

module.exports = { crearSecreto, codigoEnPaso, verificarCodigo };
