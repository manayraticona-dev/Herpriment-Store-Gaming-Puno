// Cifra y descifra los backups con AES-256-GCM. Formato .enc: IV(12) + TAG(16) + datos.
// USO:
//   node scripts/cifrar-backup.js preparar "<carpeta de la segunda copia>"
//   node --env-file=.env scripts/cifrar-backup.js cifrar <archivo>
//   node --env-file=.env scripts/cifrar-backup.js descifrar <archivo.enc> <salida>
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ALGORITMO = 'aes-256-gcm';
const ARCHIVO_ENV = path.join(__dirname, '..', '.env');

// La clave esta en el .env como 64 letras hexadecimales (32 bytes).
function leerClave() {
  const texto = process.env.BACKUP_CLAVE_AES || '';
  if (!/^[0-9a-f]{64}$/i.test(texto)) {
    throw new Error('Falta BACKUP_CLAVE_AES en .env (64 caracteres hexadecimales)');
  }
  return Buffer.from(texto, 'hex');
}

function cifrar(datos, clave) {
  const iv = crypto.randomBytes(12);
  const cifrador = crypto.createCipheriv(ALGORITMO, clave, iv);
  const cifrado = Buffer.concat([cifrador.update(datos), cifrador.final()]);
  return Buffer.concat([iv, cifrador.getAuthTag(), cifrado]);
}

function descifrar(paquete, clave) {
  const iv = paquete.subarray(0, 12);
  const tag = paquete.subarray(12, 28);
  const descifrador = crypto.createDecipheriv(ALGORITMO, clave, iv);
  descifrador.setAuthTag(tag);
  // final() lanza un error si la clave es otra o el archivo fue alterado.
  return Buffer.concat([descifrador.update(paquete.subarray(28)), descifrador.final()]);
}

// Crea en el .env la clave (al azar, sin mostrarla) y la carpeta de la copia.
function preparar(destino) {
  const actual = fs.existsSync(ARCHIVO_ENV) ? fs.readFileSync(ARCHIVO_ENV, 'utf8') : '';
  if (actual.includes('BACKUP_CLAVE_AES=')) {
    console.log('El .env ya tiene una clave de backup. No se cambia nada.');
    return;
  }
  fs.mkdirSync(destino, { recursive: true });
  const clave = crypto.randomBytes(32).toString('hex');
  fs.appendFileSync(ARCHIVO_ENV, `\nBACKUP_CLAVE_AES=${clave}\nDESTINO_COPIA_BACKUP=${destino}\n`);
  console.log('Listo: api-tienda/.env tiene la clave y el destino de la copia.');
  console.log('Guarde una copia de la clave fuera de los backups: sin ella no se recuperan.');
}

function cifrarArchivo(archivo) {
  const clave = leerClave();
  const destino = process.env.DESTINO_COPIA_BACKUP;
  if (!destino) throw new Error('Falta DESTINO_COPIA_BACKUP en .env');

  const original = fs.readFileSync(archivo);
  const salida = `${archivo}.enc`;
  fs.writeFileSync(salida, cifrar(original, clave));

  // Antes de borrar el original se comprueba que el cifrado se puede abrir.
  if (!descifrar(fs.readFileSync(salida), clave).equals(original)) {
    throw new Error('El archivo cifrado no coincide con el original');
  }
  fs.unlinkSync(archivo);
  console.log(`Cifrado: ${path.basename(salida)}`);

  // Segunda copia: otra unidad, un USB o una carpeta de OneDrive.
  fs.mkdirSync(destino, { recursive: true });
  fs.copyFileSync(salida, path.join(destino, path.basename(salida)));
  console.log(`Segunda copia en: ${destino}`);
}

function main([orden, archivo, salida]) {
  if (orden === 'preparar' && archivo) return preparar(archivo);
  if (orden === 'cifrar' && archivo) return cifrarArchivo(archivo);
  if (orden === 'descifrar' && archivo && salida) {
    return fs.writeFileSync(salida, descifrar(fs.readFileSync(archivo), leerClave()));
  }
  throw new Error('Uso: preparar <carpeta> | cifrar <archivo> | descifrar <archivo.enc> <salida>');
}

// Permite usarlo desde la consola y tambien probar las funciones (Fase 8).
if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`ERROR: ${error.message}`);
    process.exit(1);
  }
}

module.exports = { cifrar, descifrar };
