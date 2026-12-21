// QUÉ HACE: prueba 7 reglas contra el Firebird real (solo en la laptop, usa el .env).
// POR QUÉ ASÍ: ACID, IDOR, permisos y bloqueo no se pueden probar con dobles (ARQ-03).
// CÓMO EXPLICARLO: "aquí no hay repositorio falso: es la app hablando con la base de verdad".
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { pools, consultar, cerrar } = require('../../src/db');
const repoVentas = require('../../src/repositories/ventas');
const repoUsuarios = require('../../src/repositories/adminUsuarios');
const repoEntradas = require('../../src/repositories/almacenEntradas');
const repoCaja = require('../../src/repositories/caja');
const servicioCuenta = require('../../src/services/miCuenta')();
const servicioAuth = require('../../src/services/auth')();

const IP = '127.0.0.1';
const CUENTA_PRUEBA = 'prueba_bloqueo';

after(cerrar);

const usuarioConRol = async (rol) => {
  const [fila] = await consultar(pools.interna,
    'SELECT ID_USUARIO, ID_CLIENTE FROM V_USUARIO_AUTH WHERE ROL = ? AND ACTIVO ORDER BY ID_USUARIO', [rol]);
  assert.ok(fila, `No hay un usuario con rol ${rol}: cree los usuarios demo`);
  return fila;
};
// F12: sin caja abierta no se vende. Si la persona ya tenía una abierta se usa esa y se deja como estaba;
// si no, se abre una para la prueba y se cierra al final (con lo esperado, así cuadra sin supervisor).
async function conCajaAbierta(quien, trabajo) {
  const previa = await repoCaja.actual(quien.idUsuario);
  if (!previa) await repoCaja.abrir(quien, 0);
  try {
    return await trabajo();
  } finally {
    if (!previa) {
      const turno = await repoCaja.actual(quien.idUsuario);
      await repoCaja.cerrar(quien, { montoContado: turno.esperado, observacion: null, idAutoriza: null });
    }
  }
}
const contarVentas = async () => (await consultar(pools.interna, 'SELECT COUNT(*) AS N FROM V_VENTA_RESUMEN'))[0].n;
const stockDe = async (id) => (await consultar(pools.interna,
  'SELECT STOCK FROM V_PRODUCTO_VENTA WHERE ID_PRODUCTO = ?', [id]))[0].stock;

test('ACID: si la segunda línea no tiene stock, no se guarda nada', async () => {
  const vendedor = await usuarioConRol('VENDEDOR');
  const quien = { idUsuario: vendedor.id_usuario, ip: IP };
  const [primero, segundo] = await consultar(pools.interna,
    'SELECT ID_PRODUCTO, STOCK FROM V_PRODUCTO_VENTA WHERE STOCK > 0 ORDER BY ID_PRODUCTO ROWS 2');
  const [{ id_cliente }] = await consultar(pools.interna, 'SELECT ID_CLIENTE FROM V_CLIENTE WHERE DNI = ?', ['00000000']);
  const antes = await contarVentas();

  await conCajaAbierta(quien, () => assert.rejects(repoVentas.crear(quien, {
    idCliente: id_cliente,
    metodoPago: 'EFECTIVO',
    aceptaPolitica: true,
    lineas: [
      { idProducto: primero.id_producto, cantidad: 1, descuento: 0, probado: true },
      { idProducto: segundo.id_producto, cantidad: segundo.stock + 1, descuento: 0, probado: true },
    ],
  }), /E_STOCK_INSUFICIENTE/));

  assert.equal(await contarVentas(), antes); // no quedó la boleta
  assert.equal(await stockDe(primero.id_producto), primero.stock); // ni se restó la primera línea
});

// F12 (A8): la caja la exige la base, no la pantalla
test('caja: sin caja abierta no se vende; y no se pueden abrir dos a la vez', async (t) => {
  const vendedor = await usuarioConRol('VENDEDOR');
  const quien = { idUsuario: vendedor.id_usuario, ip: IP };
  const [{ id_cliente }] = await consultar(pools.interna, 'SELECT ID_CLIENTE FROM V_CLIENTE WHERE DNI = ?', ['00000000']);
  if (await repoCaja.actual(quien.idUsuario)) return t.skip('El vendedor demo ya tiene una caja abierta: ciérrela y repita');

  await assert.rejects(repoVentas.crear(quien, {
    idCliente: id_cliente, metodoPago: 'EFECTIVO', aceptaPolitica: true, lineas: [],
  }), /E_CAJA_NO_ABIERTA/);

  await conCajaAbierta(quien, () => assert.rejects(repoCaja.abrir(quien, 0), /E_CAJA_YA_ABIERTA/));
  return undefined;
});

test('IDOR: un comprador no puede ver el pedido de otro', async () => {
  const [ajeno] = await consultar(pools.cliente, 'SELECT ID_PEDIDO, ID_USUARIO FROM V_MIS_PEDIDOS ORDER BY ID_PEDIDO ROWS 1');
  assert.ok(ajeno, 'No hay pedidos web en la base');
  const duenio = { idUsuario: ajeno.id_usuario, ip: IP };
  const intruso = { idUsuario: (await usuarioConRol('VENDEDOR')).id_usuario, ip: IP }; // cualquiera que no sea el dueño

  assert.equal((await servicioCuenta.pedido(duenio, ajeno.id_pedido)).id_pedido, ajeno.id_pedido);
  await assert.rejects(servicioCuenta.pedido(intruso, ajeno.id_pedido), (e) => e.estado === 404);
});

test('permisos: APP_PUBLICA no puede leer la tabla PRODUCTO', async () => {
  await assert.rejects(consultar(pools.publica, 'SELECT * FROM PRODUCTO ROWS 1'), /no permission/i);
  assert.ok((await consultar(pools.publica, 'SELECT * FROM V_CATALOGO_PUBLICO ROWS 1')).length); // la vista sí
});

// Cuenta reservada para esta prueba. Su clave es aleatoria y no se guarda en ningún lado.
async function cuentaDePrueba() {
  const buscar = () => consultar(pools.interna, 'SELECT ID_USUARIO FROM V_USUARIO_AUTH WHERE NOMBRE_USUARIO = ?', [CUENTA_PRUEBA]);
  if (!(await buscar()).length) {
    await servicioAuth.registrar({
      usuario: CUENTA_PRUEBA, nombres: 'Cuenta', apellidos: 'De Prueba',
      correo: 'prueba_bloqueo@example.com', aceptaDatos: true, clave: `A1${crypto.randomBytes(24).toString('hex')}`,
    }, IP);
  }
  return (await buscar())[0].id_usuario;
}

test('bloqueo: tras 5 contraseñas incorrectas la cuenta responde 423', async () => {
  const idUsuario = await cuentaDePrueba();
  const admin = { idUsuario: (await usuarioConRol('ADMIN')).id_usuario, ip: IP };
  const desbloquear = () => repoUsuarios.cambiarEstado(admin, idUsuario, 'DESBLOQUEAR');
  const intentar = () => servicioAuth.login({ usuario: CUENTA_PRUEBA, clave: 'incorrecta1' }, IP);

  await desbloquear(); // empieza de cero aunque la prueba se haya corrido antes
  try {
    for (let i = 0; i < 5; i += 1) await assert.rejects(intentar(), (e) => e.estado === 401);
    await assert.rejects(intentar(), (e) => e.estado === 423);
  } finally {
    await desbloquear();
  }
});

// Separación de funciones (F10): lo decide la base, no la pantalla
test('separación de funciones: el vendedor no puede registrar una entrada de mercadería', async () => {
  const vendedor = await usuarioConRol('VENDEDOR');
  const [producto] = await consultar(pools.interna, 'SELECT ID_PRODUCTO FROM V_PRODUCTO_VENTA ROWS 1');
  const [proveedor] = await consultar(pools.interna, 'SELECT ID_PROVEEDOR FROM V_PROVEEDOR ROWS 1');
  await assert.rejects(repoEntradas.registrar({ idUsuario: vendedor.id_usuario, ip: IP }, {
    idProducto: producto.id_producto, idProveedor: proveedor.id_proveedor, cantidad: 1, costo: 1, observacion: null,
  }), /E_ACCESO_DENEGADO/);
});

test('anular una venta sin autorizador (o con uno que es el mismo vendedor) falla', async () => {
  const vendedor = await usuarioConRol('VENDEDOR');
  const quien = { idUsuario: vendedor.id_usuario, ip: IP };
  const [venta] = await consultar(pools.interna, "SELECT ID_VENTA FROM V_VENTA_RESUMEN WHERE ESTADO = 'EMITIDA' ROWS 1");
  await assert.rejects(repoVentas.anular(quien, venta.id_venta, 'Prueba', null), /E_AUTORIZACION_INVALIDA/);
  await assert.rejects(repoVentas.anular(quien, venta.id_venta, 'Prueba', vendedor.id_usuario), /E_AUTORIZACION_INVALIDA/);
});
