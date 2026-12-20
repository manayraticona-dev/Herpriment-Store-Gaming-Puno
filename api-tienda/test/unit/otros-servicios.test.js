// QUÉ HACE: prueba los servicios pequeños (catálogo, clientes, administración).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { falso, estado, QUIEN } = require('./falso');

process.env.LOG_LEVEL = 'silent'; // el error simulado de "salud" no va al log
const servicio = (nombre, repo) => require(`../../src/services/${nombre}`)(repo);

test('catálogo: filtros de lista blanca y 404', async () => {
  const repo = Object.assign(falso({ buscar: {}, porId: null }), { ORDENES: ['nombre', 'precio'] });
  const catalogo = servicio('catalogo', repo);
  await catalogo.buscar({ plataforma: 'PS5' }, true);
  assert.equal(repo.llamadas[0][1].ofertas, true);
  assert.throws(() => catalogo.buscar({ orden: 'DROP TABLE' }), estado(400));
  await assert.rejects(catalogo.detalle(1), estado(404));
});

test('productos de caja y clientes', async () => {
  const repo = falso({ buscar: {}, guardar: { id_cliente: 3 }, porId: { id_cliente: 3 } });
  await servicio('productos', repo).buscar({ busqueda: 'Mando' });
  const clientes = servicio('clientes', repo);
  await clientes.buscar({});
  await clientes.guardar(QUIEN, null, { dni: '40000001', nombres: 'Juan', apellidos: 'Mamani' });
  await assert.rejects(clientes.guardar(QUIEN, null, { nombres: 'Sin', apellidos: 'Dni' }), estado(400));
});

test('producto: un digital que no es videojuego se rechaza', async () => {
  const repo = falso({ buscar: {}, guardar: { id_producto: 1 }, porId: {}, cambiarEstado: null });
  const productos = servicio('adminProductos', repo);
  const bueno = {
    codigo: 'MAN001', nombre: 'Mando', categoria: 'MANDO', plataforma: 'PS5', precioCompra: 100, precioVenta: 150,
  };
  await productos.guardar(QUIEN, null, bueno);
  await productos.guardar(QUIEN, 1, bueno);
  await assert.rejects(productos.guardar(QUIEN, null, { ...bueno, formato: 'DIGITAL' }), estado(400));
  await assert.rejects(productos.cambiarEstado(QUIEN, 1, { activo: 'no' }), estado(400));
  await productos.cambiarEstado(QUIEN, 1, { activo: false });
  await productos.buscar({});
});

test('proveedores y entradas', async () => {
  const repo = falso({ buscar: {}, guardar: { id_proveedor: 1 }, porId: {}, registrar: {} });
  const proveedores = servicio('adminProveedores', repo);
  await proveedores.buscar({});
  await proveedores.guardar(QUIEN, null, { ruc: '20123456789', razonSocial: 'Distribuidora Sur' });
  await proveedores.guardar(QUIEN, 1, { ruc: '20123456789', razonSocial: 'Distribuidora Sur', activo: false });
  const entradas = servicio('almacenEntradas', repo);
  await entradas.buscar({});
  await entradas.registrar(QUIEN, { idProducto: 1, idProveedor: 1, cantidad: 5, costoUnitario: 10 });
  assert.throws(() => entradas.registrar(QUIEN, { idProducto: 1, idProveedor: 1, cantidad: 0, costoUnitario: 10 }), estado(400));
});

test('reportes, auditoría y salud', async () => {
  const repo = Object.assign(falso({ leer: {}, buscar: {} }), { NOMBRES: ['ventas'] });
  const reportes = servicio('reportes', repo);
  await reportes.leer('ventas', {});
  assert.throws(() => reportes.leer('usuarios', {}), estado(404));
  await servicio('auditoria', repo).buscar({ tabla: 'VENTA' });

  const viva = servicio('salud', falso({ revisar: { cifrado: 'TRUE' } }));
  assert.deepEqual(await viva.revisar(), { api: 'ok', bd: 'ok', cifrado: true });
  const caida = servicio('salud', falso({ revisar: () => { throw new Error('sin conexión (simulada)'); } }));
  await assert.rejects(caida.revisar(), estado(503));
});
