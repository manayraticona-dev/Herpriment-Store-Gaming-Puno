// QUÉ HACE: prueba las validaciones de los datos que llegan (FUN-02).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const v = require('../../src/validar');
const { estado } = require('./falso');

test('texto: recorta, exige formato y acepta vacío solo si es opcional', () => {
  assert.equal(v.texto('  Ana  ', 'el nombre'), 'Ana');
  assert.equal(v.texto('', 'el nombre', { opcional: true }), null);
  assert.throws(() => v.texto('', 'el nombre'), estado(400));
  assert.throws(() => v.texto(5, 'el nombre'), estado(400));
  assert.throws(() => v.texto('   ', 'el nombre'), estado(400));
  assert.throws(() => v.texto('1234567', 'el DNI', { patron: 'dni' }), estado(400));
});

test('entero y decimal: respetan los límites y redondean a 2 decimales', () => {
  assert.equal(v.entero('7', 'cantidad'), 7);
  assert.equal(v.entero(undefined, 'cantidad', { opcional: true }), null);
  assert.throws(() => v.entero(1.5, 'cantidad'), estado(400));
  assert.throws(() => v.entero(0, 'cantidad'), estado(400));
  assert.equal(v.decimal('10.239', 'precio'), 10.24);
  assert.equal(v.decimal('', 'precio', { opcional: true }), null);
  assert.throws(() => v.decimal(-1, 'precio'), estado(400));
  assert.throws(() => v.decimal(undefined, 'precio'), estado(400));
});

test('opcion: solo valores de la lista blanca', () => {
  assert.equal(v.opcion('PS5', 'plataforma', v.LISTAS.plataformas), 'PS5');
  assert.throws(() => v.opcion('PS9', 'plataforma', v.LISTAS.plataformas), estado(400));
});

test('lineas: sin productos repetidos, sin lista vacía y con descuento 0 por defecto', () => {
  assert.deepEqual(v.lineas([{ idProducto: 1, cantidad: 2, precio: 0.01 }]), [{ idProducto: 1, cantidad: 2, descuento: 0 }]);
  assert.throws(() => v.lineas([]), estado(400));
  assert.throws(() => v.lineas(Array.from({ length: 31 }, (_, i) => ({ idProducto: i + 1, cantidad: 1 }))), estado(400));
  assert.throws(() => v.lineas([{ idProducto: 1, cantidad: 1 }, { idProducto: 1, cantidad: 1 }]), estado(400));
});

test('pagina: por defecto 1 y 12; máximo 100', () => {
  assert.deepEqual(v.pagina({}), { pagina: 1, limite: 12 });
  assert.throws(() => v.pagina({ limite: 101 }), estado(400));
});
