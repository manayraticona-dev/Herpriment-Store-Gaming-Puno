// QUÉ HACE: prueba el tope de descuento: 10% libre, 10% a 20% con supervisor, más de 20% nunca (A3).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { nivelDescuento } = require('../../src/services/descuentos');

test('hasta el 10% exacto es libre', () => {
  assert.equal(nivelDescuento(0, 100), 'LIBRE');
  assert.equal(nivelDescuento(10, 100), 'LIBRE');
  assert.equal(nivelDescuento(5.99, 59.9), 'LIBRE'); // 10% de 59.90 sin error de decimales
});

test('de 10% a 20% pide supervisor', () => {
  assert.equal(nivelDescuento(10.01, 100), 'SUPERVISOR');
  assert.equal(nivelDescuento(15, 100), 'SUPERVISOR');
  assert.equal(nivelDescuento(20, 100), 'SUPERVISOR'); // el 20% exacto todavía se puede
});

test('más del 20% está prohibido, con o sin supervisor', () => {
  assert.equal(nivelDescuento(20.01, 100), 'PROHIBIDO');
  assert.equal(nivelDescuento(50, 100), 'PROHIBIDO');
});
