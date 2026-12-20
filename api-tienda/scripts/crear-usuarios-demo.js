/*
 * Imprime el SQL de los usuarios demo para pegarlo en isql. No se conecta a la base.
 * USO (desde api-tienda):
 *   node scripts/crear-usuarios-demo.js <claveAdmin> <claveVendedores> <claveTecnicos> <claveComprador>
 *   node scripts/crear-usuarios-demo.js nuevos <claveSupervisor> <claveAlmacenero> <claveVendedorPrueba>
 * La segunda forma (F10) suma los roles nuevos a una base que ya tiene los usuarios de la primera.
 */
const crypto = require('node:crypto'); // viene con Node, no se instala

// HASH: transformación de un solo sentido. La "sal" es un texto al azar que hace
// que dos claves iguales den hashes distintos.
// Formato guardado: scrypt$<sal en hexadecimal>$<hash en hexadecimal>
function crearHash(clave) {
  const sal = crypto.randomBytes(16);
  const hash = crypto.scryptSync(clave, sal, 64);
  return `scrypt$${sal.toString('hex')}$${hash.toString('hex')}`;
}

// Google Authenticator pide el secreto en "base32": letras A-Z y números 2-7.
// Cada letra representa 5 bits; 20 bytes (160 bits) dan 32 letras.
function crearSecretoTotp() {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const bits = [...crypto.randomBytes(20)].map((b) => b.toString(2).padStart(8, '0')).join('');
  return bits.match(/.{5}/g).map((grupo) => alfabeto[parseInt(grupo, 2)]).join('');
}

// Misma regla del registro: mínimo 8 caracteres, con una letra y un número
function claveValida(clave) {
  return clave.length >= 8 && /[a-z]/i.test(clave) && /\d/.test(clave);
}

// Arma el INSERT de un trabajador (los textos son fijos, no vienen de fuera)
// "enPrueba" = trabajador nuevo: 30 días sin dar descuentos (A5), igual que SP_CREAR_TRABAJADOR
function sqlTrabajador(usuario, clave, rol, nombre, secreto, enPrueba = false) {
  const totp = secreto ? `'${secreto}'` : 'NULL';
  const prueba = enPrueba ? 'DATEADD(30 DAY TO CURRENT_DATE)' : 'NULL';
  return `INSERT INTO USUARIO (NOMBRE_USUARIO, HASH_CLAVE, ROL, NOMBRE_COMPLETO, SECRETO_TOTP, EN_PRUEBA_HASTA)
VALUES ('${usuario}', '${crearHash(clave)}', '${rol}', '${nombre}', ${totp}, ${prueba});`;
}

// F10: un supervisor y un almacenero (ya de planta) y un vendedor en período de prueba
function principalNuevos(claves) {
  if (claves.length !== 3 || !claves.every(claveValida)) {
    console.error('Uso: node scripts/crear-usuarios-demo.js nuevos <claveSupervisor> <claveAlmacenero> <claveVendedorPrueba>');
    console.error('Cada clave: mínimo 8 caracteres, con al menos una letra y un número.');
    process.exitCode = 1;
    return;
  }
  const [claveSupervisor, claveAlmacenero, clavePrueba] = claves;
  console.log('-- ===== Pegar en isql, conectado como TIENDA_OWNER =====');
  console.log(sqlTrabajador('supervisor1', claveSupervisor, 'SUPERVISOR', 'Rosa Condori', null));
  console.log(sqlTrabajador('almacenero1', claveAlmacenero, 'ALMACENERO', 'Pedro Huanca', null));
  console.log(sqlTrabajador('vendedor3', clavePrueba, 'VENDEDOR', 'Lucia Mamani', null, true));
  console.log('COMMIT;');
  console.log('-- ===== Fin del SQL =====');
  console.log('\nLa cuenta vendedor3 queda en período de prueba: no puede dar descuentos.');
}

function principal() {
  const claves = process.argv.slice(2); // lo que se escribió después del nombre del archivo
  if (claves[0] === 'nuevos') return principalNuevos(claves.slice(1));
  if (claves.length !== 4 || !claves.every(claveValida)) {
    console.error('Uso: node scripts/crear-usuarios-demo.js <claveAdmin> <claveVendedores> <claveTecnicos> <claveComprador>');
    console.error('Cada clave: mínimo 8 caracteres, con al menos una letra y un número.');
    process.exitCode = 1;
    return;
  }

  const [claveAdmin, claveVendedor, claveTecnico, claveComprador] = claves;
  const secreto = crearSecretoTotp();

  console.log('-- ===== Pegar en isql, conectado como TIENDA_OWNER =====');
  console.log(sqlTrabajador('admin', claveAdmin, 'ADMIN', 'Administrador Herpriment', secreto));
  console.log(sqlTrabajador('vendedor1', claveVendedor, 'VENDEDOR', 'Carmen Ruelas', null));
  console.log(sqlTrabajador('vendedor2', claveVendedor, 'VENDEDOR', 'Jorge Apaza', null));
  console.log(sqlTrabajador('tecnico1', claveTecnico, 'TECNICO', 'Ivan Quispe', null));
  console.log(sqlTrabajador('tecnico2', claveTecnico, 'TECNICO', 'Lucero Mamani', null));
  console.log(`INSERT INTO USUARIO (NOMBRE_USUARIO, HASH_CLAVE, ROL)
VALUES ('comprador1', '${crearHash(claveComprador)}', 'CLIENTE');
INSERT INTO CLIENTE (ID_USUARIO, NOMBRES, APELLIDOS, EMAIL)
SELECT ID_USUARIO, 'Andrea', 'Flores Cruz', 'andrea.flores@example.com'
FROM USUARIO WHERE NOMBRE_USUARIO = 'comprador1';
COMMIT;`);
  console.log('-- ===== Fin del SQL =====');
  console.log(`\nMFA del admin: en Google Authenticator elija "Ingresar clave de configuración",
cuenta "admin", tipo "Basado en el tiempo", y escriba esta clave:\n\n  ${secreto}\n`);
}

principal();
