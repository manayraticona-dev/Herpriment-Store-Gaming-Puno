// QUÉ HACE: dice si un descuento lo da el vendedor solo, necesita supervisor o está prohibido.
// POR QUÉ ASÍ: es la misma regla del procedimiento SP_AGREGAR_DETALLE_VENTA (A3); aquí solo
//   sirve para avisar rápido y no gastar un intento de clave del supervisor sin necesidad.
// CÓMO EXPLICARLO: "la última palabra la tiene la base; esto es una segunda barrera".

// Se compara en céntimos enteros para evitar errores de decimales de JavaScript:
//   descuento > 10% del precio  <=>  descuento x 10 > precio
//   descuento > 20% del precio  <=>  descuento x 5  > precio
const aCentimos = (soles) => Math.round(soles * 100);

function nivelDescuento(descuento, precio) {
  const d = aCentimos(descuento);
  const p = aCentimos(precio);
  if (d * 5 > p) return 'PROHIBIDO'; // más del 20%: nunca, ni con supervisor
  if (d * 10 > p) return 'SUPERVISOR'; // entre 10% y 20%: pide la clave del supervisor
  return 'LIBRE'; // hasta 10%: lo da el vendedor
}

module.exports = { nivelDescuento };
