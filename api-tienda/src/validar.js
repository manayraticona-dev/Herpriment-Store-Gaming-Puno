// QUÉ HACE: revisa los datos que llegan antes de tocar la base.
// POR QUÉ ASÍ: segunda barrera de validación; la última es la base (FUN-02).
// CÓMO EXPLICARLO: "si el dato está mal, respondo 400 con un mensaje claro".

// Error con código HTTP; el middleware errores.js lo convierte en respuesta
class ErrorApi extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

const EXPRESIONES = {
  dni: /^\d{8}$/,
  ruc: /^(10|20)\d{9}$/,
  telefono: /^9\d{8}$/,
  correo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  usuario: /^[a-z0-9_.]{4,30}$/,
  codigo: /^[A-Z]{3}\d{3,7}$/,
  fecha: /^\d{4}-\d{2}-\d{2}$/,
  clave: /^(?=.*[A-Za-z])(?=.*\d).{8,100}$/,
};

const vacio = (valor) => valor === undefined || valor === null || valor === '';

function falla(mensaje) {
  throw new ErrorApi(400, mensaje);
}

const falta = (nombre) => falla(`Falta ${nombre}`);

// Si se pide un patrón (dni, correo...), el texto debe cumplirlo
function conFormato(texto, nombre, patron) {
  if (patron && !EXPRESIONES[patron].test(texto)) falla(`${nombre} no tiene el formato correcto`);
  return texto;
}

function texto(valor, nombre, { max = 100, opcional = false, patron } = {}) {
  if (vacio(valor)) return opcional ? null : falta(nombre);
  if (typeof valor !== 'string') falla(`${nombre} debe ser texto`);
  const limpio = valor.trim();
  if (!limpio || limpio.length > max) falla(`${nombre} debe tener de 1 a ${max} caracteres`);
  return conFormato(limpio, nombre, patron);
}

function entero(valor, nombre, { min = 1, max = 1000000000, opcional = false } = {}) {
  if (vacio(valor)) return opcional ? null : falta(nombre);
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < min || numero > max) falla(`${nombre} no es válido`);
  return numero;
}

function decimal(valor, nombre, { min = 0, max = 9999999, opcional = false } = {}) {
  if (vacio(valor)) return opcional ? null : falta(nombre);
  const numero = Number(valor);
  if (!Number.isFinite(numero) || numero < min || numero > max) falla(`${nombre} no es válido`);
  return Math.round(numero * 100) / 100;
}

// El valor debe estar en una lista fija (lista blanca)
function opcion(valor, nombre, lista, { opcional = false } = {}) {
  if (vacio(valor)) return opcional ? null : falta(nombre);
  if (!lista.includes(valor)) falla(`${nombre} debe ser uno de: ${lista.join(', ')}`);
  return valor;
}

const esId = (valor, nombre = 'el id') => entero(valor, nombre);

// Líneas de una venta o pedido: al menos una y sin productos repetidos
function lineas(items) {
  if (!Array.isArray(items) || items.length === 0) falla('Agregue al menos un producto');
  if (items.length > 30) falla('Demasiados productos');
  const limpias = items.map((item) => ({
    idProducto: esId(item?.idProducto, 'idProducto'),
    cantidad: entero(item?.cantidad, 'cantidad', { max: 1000 }),
    descuento: decimal(item?.descuento ?? 0, 'descuento'),
  }));
  if (new Set(limpias.map((l) => l.idProducto)).size !== limpias.length) falla('Hay un producto repetido');
  return limpias;
}

// ?pagina=1&limite=12
function pagina(query) {
  return {
    pagina: entero(query.pagina ?? 1, 'pagina'),
    limite: entero(query.limite ?? 12, 'limite', { max: 100 }),
  };
}

const LISTAS = {
  categorias: ['CONSOLA', 'VIDEOJUEGO', 'MANDO', 'ACCESORIO'],
  plataformas: ['PS5', 'PS4', 'XBOX_SERIES', 'XBOX_ONE', 'SWITCH', 'SWITCH_2', 'PC', 'VR', 'MULTI'],
  condiciones: ['NUEVO', 'USADO'],
  formatos: ['FISICO', 'DIGITAL'],
  pagos: ['EFECTIVO', 'TARJETA', 'YAPE_PLIN', 'TRANSFERENCIA'],
  estadosVenta: ['EMITIDA', 'ANULADA'],
  estadosPedido: ['PENDIENTE', 'CONVERTIDO', 'CANCELADO'],
  estadosOrden: ['RECIBIDO', 'DIAGNOSTICADO', 'EN_PROCESO', 'LISTO', 'ENTREGADO', 'CANCELADO', 'ABANDONADO'],
};

module.exports = { ErrorApi, texto, entero, decimal, opcion, esId, lineas, pagina, LISTAS };
