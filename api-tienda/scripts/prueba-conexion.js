/*
 * Prueba de humo del driver node-firebird. Crea una base desechable en
 * herpriment_restore y la borra. Usuario y clave: ISC_USER e ISC_PASSWORD.
 */
const Firebird = require('node-firebird');

const opciones = {
  host: 'localhost',
  port: 3050,
  database: 'herpriment_restore', // alias de databases.conf
  user: process.env.ISC_USER,
  password: process.env.ISC_PASSWORD,
  lowercase_keys: true, // las columnas llegan en minúsculas
  wireCrypt: Firebird.WIRE_CRYPT_ENABLE, // cifra la conexión
};

let fallas = 0;

// Imprime el resultado de una comprobación y cuenta las que fallan
function revisar(nombre, correcto, detalle) {
  console.log(`${correcto ? 'OK   ' : 'FALLA'} ${nombre} -> ${detalle}`);
  if (!correcto) fallas += 1;
}

// Ejecuta un grupo de comprobaciones; si lanza un error, sigue con las demás
async function probar(nombre, grupo) {
  try {
    await grupo();
  } catch (error) {
    revisar(nombre, false, error.message);
  }
}

// (a) y (b): con qué método entró, si viaja cifrado y la versión del servidor
async function probarConexion(db) {
  const [fila] = await db.queryAsync(`
    SELECT MON$AUTH_METHOD AS METODO,
           RDB$GET_CONTEXT('SYSTEM', 'WIRE_ENCRYPTED') AS CIFRADO,
           RDB$GET_CONTEXT('SYSTEM', 'ENGINE_VERSION') AS VERSION_MOTOR
    FROM MON$ATTACHMENTS
    WHERE MON$ATTACHMENT_ID = CURRENT_CONNECTION`);
  revisar('(a) autenticación Srp256', fila.metodo.trim() === 'Srp256', fila.metodo.trim());
  revisar('(b) conexión cifrada', fila.cifrado === 'TRUE', fila.cifrado);
  revisar('    versión del servidor', fila.version_motor.startsWith('5.0'), fila.version_motor);
}

// Objetos temporales que usan las demás pruebas
async function prepararObjetos(db) {
  await db.queryAsync(`
    CREATE TABLE PRUEBA_TIPOS (
    ID INTEGER NOT NULL CONSTRAINT PK_PRUEBA_TIPOS PRIMARY KEY,
    ACTIVO BOOLEAN,
    FECHA TIMESTAMP WITH TIME ZONE,
    MONTO DECIMAL(12,2))`);

  // Un procedimiento que solo suma, para probar el valor de salida
  await db.queryAsync(`
    CREATE PROCEDURE SP_PRUEBA_SUMA (P_A INTEGER, P_B INTEGER)
    RETURNS (SUMA INTEGER)
    AS
    BEGIN
      SUMA = P_A + P_B;
    END`);
}

// (c): BOOLEAN, fecha con zona horaria y DECIMAL
async function probarTipos(db) {
  // La hora 10:30 de Lima (UTC-5) equivale a las 15:30 UTC
  await db.queryAsync(
    `INSERT INTO PRUEBA_TIPOS (ID, ACTIVO, FECHA, MONTO)
     VALUES (?, ?, CAST('2026-12-13 10:30:00 America/Lima' AS TIMESTAMP WITH TIME ZONE), ?)`,
    [1, true, 1234.56],
  );
  const [fila] = await db.queryAsync('SELECT ACTIVO, FECHA, MONTO FROM PRUEBA_TIPOS WHERE ID = ?', [1]);
  const esperada = Date.UTC(2026, 11, 13, 15, 30); // en JavaScript los meses empiezan en 0

  revisar('(c) BOOLEAN', fila.activo === true, String(fila.activo));
  revisar('(c) TIMESTAMP WITH TIME ZONE', fila.fecha instanceof Date && fila.fecha.getTime() === esperada,
    fila.fecha instanceof Date ? fila.fecha.toISOString() : String(fila.fecha));
  revisar('(c) DECIMAL(12,2)', fila.monto === 1234.56, String(fila.monto));
}

// (d): EXECUTE PROCEDURE debe devolver lo que dice RETURNS
async function probarProcedimiento(db) {
  const resultado = await db.queryAsync('EXECUTE PROCEDURE SP_PRUEBA_SUMA(?, ?)', [2, 3]);
  const fila = Array.isArray(resultado) ? resultado[0] : resultado;
  revisar('(d) EXECUTE PROCEDURE con RETURNS', fila?.suma === 5, JSON.stringify(resultado));
}

// (e): parámetros ? también para paginar (saltar 1 fila y traer 2)
async function probarPaginacion(db) {
  await db.queryAsync('INSERT INTO PRUEBA_TIPOS (ID) VALUES (?)', [2]);
  await db.queryAsync('INSERT INTO PRUEBA_TIPOS (ID) VALUES (?)', [3]);
  const filas = await db.queryAsync(
    'SELECT ID FROM PRUEBA_TIPOS ORDER BY ID OFFSET ? ROWS FETCH NEXT ? ROWS ONLY',
    [1, 2],
  );
  const ids = filas.map((f) => f.id).join(',');
  revisar('(e) parámetros ? con OFFSET/FETCH', ids === '2,3', ids);
}

// (f): lo insertado en una transacción desaparece al hacer ROLLBACK
async function probarRollback(db) {
  const tx = await db.transactionAsync();
  try {
    await tx.queryAsync('INSERT INTO PRUEBA_TIPOS (ID) VALUES (?)', [99]);
  } finally {
    await tx.rollbackAsync();
  }
  const [fila] = await db.queryAsync('SELECT COUNT(*) AS TOTAL FROM PRUEBA_TIPOS WHERE ID = ?', [99]);
  revisar('(f) ROLLBACK', Number(fila.total) === 0, `filas que quedaron: ${fila.total}`);
}

async function principal() {
  if (!opciones.user || !opciones.password) {
    console.error('Faltan las variables ISC_USER e ISC_PASSWORD en esta consola.');
    process.exitCode = 1;
    return;
  }

  // Si la base ya existe, createAsync falla y no se borra nada
  const db = await Firebird.createAsync(opciones);
  try {
    await probar('(a)(b) conexión', () => probarConexion(db));
    await probar('preparar objetos', () => prepararObjetos(db));
    await probar('(c) tipos', () => probarTipos(db));
    await probar('(d) procedimiento', () => probarProcedimiento(db));
    await probar('(e) paginación', () => probarPaginacion(db));
    await probar('(f) rollback', () => probarRollback(db));
  } finally {
    await db.dropAsync(); // borra la base desechable
  }

  console.log(fallas === 0 ? '\nTODO EN VERDE' : `\n${fallas} comprobación(es) fallaron: ver sección 12 del plan`);
  process.exitCode = fallas === 0 ? 0 : 1;
}

principal().catch((error) => {
  console.error(`FALLA al conectar o crear la base: ${error.message}`);
  process.exitCode = 1;
});
