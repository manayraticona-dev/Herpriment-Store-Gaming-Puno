// QUÉ HACE: abre 4 grupos de conexiones (pools) y ejecuta SQL y transacciones.
// POR QUÉ ASÍ: cada parte de la app entra con su propio usuario de Firebird (BD-SEG-01, BD-PER-03/04).
// CÓMO EXPLICARLO: "la app nunca usa SYSDBA, y lo que tiene varios pasos es todo o nada".
const Firebird = require('node-firebird');

function crearPool(usuario, clave, max) {
  return Firebird.pool(max, {
    host: process.env.FB_HOST,
    port: Number(process.env.FB_PORT),
    database: process.env.FB_DATABASE,
    user: usuario,
    password: clave,
    lowercase_keys: true, // las columnas llegan en minúsculas
    wireCrypt: Firebird.WIRE_CRYPT_ENABLE, // conexión cifrada
    dateStrings: ['DATE'], // las fechas sin hora llegan como '2026-12-14'
  });
}

const env = process.env;
const pools = {
  publica: crearPool(env.FB_PUBLICA_USER, env.FB_PUBLICA_PASS, 3),
  cliente: crearPool(env.FB_CLIENTE_USER, env.FB_CLIENTE_PASS, 5),
  interna: crearPool(env.FB_INTERNA_USER, env.FB_INTERNA_PASS, 5),
  reportes: crearPool(env.FB_REPORTES_USER, env.FB_REPORTES_PASS, 2),
};

// Una sola consulta: pide una conexión, ejecuta y la devuelve al pool
async function consultar(pool, sql, params = []) {
  const db = await pool.getAsync();
  try {
    return await db.queryAsync(sql, params);
  } finally {
    await db.detachAsync(); // en un pool, "detach" significa devolver
  }
}

// Procedimiento con RETURNS: devuelve su fila de salida
async function ejecutar(tx, sql, params = []) {
  const resultado = await tx.queryAsync(sql, params);
  return Array.isArray(resultado) ? resultado[0] : resultado;
}

// Todo o nada: si algo falla se hace ROLLBACK y no queda nada guardado
async function conTransaccion(pool, { idUsuario = null, ip = null }, trabajo) {
  const db = await pool.getAsync();
  try {
    const tx = await db.transactionAsync({
      isolation: Firebird.ISOLATION_READ_COMMITTED_READ_CONSISTENCY,
      wait: true,
      waitTimeout: 5, // espera un bloqueo como máximo 5 segundos
    });
    try {
      // "Nota adhesiva" de la transacción: quién hace el cambio y desde qué IP
      await tx.queryAsync(
        `SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', CAST(? AS VARCHAR(20))),
                RDB$SET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN', CAST(? AS VARCHAR(45)))
         FROM RDB$DATABASE`,
        [idUsuario === null ? null : String(idUsuario), ip],
      );
      const resultado = await trabajo(tx);
      await tx.commitAsync();
      return resultado;
    } catch (error) {
      await tx.rollbackAsync();
      throw error;
    }
  } finally {
    await db.detachAsync();
  }
}

// Abre una conexión de cada pool al arrancar. Sin esto, la PRIMERA consulta de cada usuario
// de Firebird tarda varios segundos (conectar y cifrar) y la persona que la pide ve la pantalla lenta.
// CÓMO EXPLICARLO: "calentar el motor: la primera conexión se paga al arrancar, no cuando entra el cliente".
async function calentar() {
  const resultados = await Promise.allSettled(Object.values(pools).map((pool) => consultar(pool, 'SELECT 1 FROM RDB$DATABASE')));
  return resultados.filter((r) => r.status === 'rejected').length; // cuántos pools no abrieron
}

// Cierra los pools (para apagar la app y para las pruebas)
async function cerrar() {
  await Promise.all(Object.values(pools).map((pool) => pool.destroyAsync()));
}

module.exports = { pools, consultar, ejecutar, conTransaccion, cerrar, calentar };
