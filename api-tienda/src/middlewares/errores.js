// QUÉ HACE: convierte cualquier error en una respuesta { mensaje } con su código HTTP.
// POR QUÉ ASÍ: nunca se envían detalles internos al usuario (FUN-02).
// CÓMO EXPLICARLO: "el detalle completo va al log; el usuario solo ve un mensaje claro".
const logger = require('../logger');

// Excepciones con nombre que lanzan los procedimientos
const EXCEPCIONES = {
  E_SIN_USUARIO: [401, 'Inicie sesión'],
  E_ACCESO_DENEGADO: [403, 'No tiene permiso para hacer esta operación'],
  E_STOCK_INSUFICIENTE: [409, 'No hay stock suficiente'],
  E_PRODUCTO_INACTIVO: [409, 'El producto no está disponible'],
  E_DESCUENTO_EXCEDE_TOPE: [400, 'El descuento supera el 20% permitido'],
  E_VENTA_YA_ANULADA: [409, 'La venta ya estaba anulada'],
  E_VENTA_SIN_DETALLE: [400, 'No se puede confirmar sin productos'],
  E_COSTO_SUPERA_PRECIO: [400, 'El costo es mayor que el precio de venta'],
  E_DNI_REQUERIDO: [400, 'Registre su DNI antes de pedir'],
  E_DNI_NO_VERIFICABLE: [409, 'Este DNI ya está registrado en la tienda. Acérquese a caja para activar su cuenta'],
  E_LIMITE_PEDIDOS: [409, 'Ya tiene 3 pedidos pendientes'],
  E_PEDIDO_NO_PENDIENTE: [409, 'El pedido ya no está pendiente'],
  E_NO_ES_TECNICO: [400, 'El usuario elegido no es un técnico activo'],
  E_TRANSICION_INVALIDA: [409, 'No se puede pasar a ese estado'],
  E_RIESGO_NO_ACEPTADO: [409, 'El cliente debe aceptar el riesgo de este servicio'],
  E_DIAGNOSTICO_REQUERIDO: [400, 'Falta registrar el diagnóstico'],
  E_AUTORIZACION_INVALIDA: [403, 'La autorización no es válida: debe ser de un supervisor o administrador distinto a usted'],
  E_DESCUENTO_REQUIERE_AUTORIZACION: [403, 'Un descuento mayor al 10% necesita la clave de un supervisor'],
  E_EN_PERIODO_PRUEBA: [403, 'Un trabajador en período de prueba no puede dar descuentos'],
  E_ANULACION_FUERA_DE_DIA: [409, 'Solo se pueden anular ventas del mismo día'],
  E_PRUEBA_REQUERIDA: [409, 'Las consolas y los mandos deben probarse frente al cliente antes de venderlos'],
  E_POLITICA_NO_ACEPTADA: [409, 'El cliente debe aceptar la política: no se aceptan devoluciones'],
  E_GARANTIA_NO_APLICA: [409, 'Este producto no tiene garantía: solo aplica a productos nuevos y físicos de una venta vigente'],
  E_GARANTIA_VENCIDA: [409, 'La garantía de 30 días ya venció'],
  E_CAJA_NO_ABIERTA: [409, 'Abra su caja antes de cobrar o pagar en efectivo'],
  E_CAJA_YA_ABIERTA: [409, 'Usted ya tiene una caja abierta: primero debe cerrarla'],
  E_CONTEO_PROPIO: [403, 'Quien hizo el conteo no puede aprobarlo'],
  E_SERIE_SOSPECHOSA: [409, 'Ese número de serie ya está registrado a nombre de otra persona o ya se compró antes'],
  E_LIMITE_COMPRAS_USADO: [409, 'Esa persona ya vendió 2 equipos usados en los últimos 30 días'],
  E_OBSERVACION_REQUERIDA: [400, 'Explique la diferencia: falta escribir la observación o el motivo'],
  E_PROCEDENCIA_NO_DECLARADA: [400, 'La persona debe declarar que el equipo es suyo y no es robado'],
  E_PRODUCTO_NO_USADO: [400, 'Solo se compran productos de condición USADO'],
  E_PROPIEDAD_NO_DECLARADA: [400, 'El cliente debe declarar que el equipo es suyo'],
  E_ABANDONO_NO_PERMITIDO: [409, 'Solo se abandona una orden LISTO con 90 días o más y con al menos un aviso al cliente'],
  E_CONSENTIMIENTO_REQUERIDO: [400, 'Debe aceptar el uso de sus datos personales para registrarse'],
  E_PRODUCTO_YA_CONTADO: [409, 'Ese producto ya se contó en este conteo: no se puede corregir'],
  E_TELEFONO_REQUERIDO: [400, 'El cliente debe tener teléfono para recibir su equipo: sin él no se le puede avisar'],
  E_TIENE_PENDIENTES: [409, 'No se puede eliminar la cuenta: hay un pedido, una reparación o una garantía en curso'],
};

// Errores propios de Firebird, reconocidos por su texto
const REGLAS = [
  [/violation of PRIMARY or UNIQUE KEY|unique index/i, 409, 'Ya existe un registro con esos datos'],
  [/violation of FOREIGN KEY/i, 409, 'El dato relacionado no existe o está en uso'],
  [/CHECK constraint|validation error/i, 400, 'Hay un dato que no cumple las reglas'],
  [/deadlock|lock conflict|lock time-out|update conflict/i, 409, 'Otro usuario está modificando este registro, intente de nuevo'],
  [/truncation|numeric value is out of range|conversion error/i, 400, 'Hay un dato demasiado largo o mal escrito'],
];

function traducir(error) {
  if (error.estado) return [error.estado, error.message];
  if (error.type === 'entity.parse.failed') return [400, 'El JSON está mal escrito'];
  if (error.type === 'entity.too.large') return [413, 'La petición es demasiado grande'];
  const texto = String(error.message);
  const nombre = texto.match(/\bE_[A-Z_]+\b/)?.[0];
  if (EXCEPCIONES[nombre]) return EXCEPCIONES[nombre];
  const regla = REGLAS.find(([patron]) => patron.test(texto));
  if (regla) return [regla[1], regla[2]];
  return [500, 'Error interno'];
}

// Express reconoce un manejador de errores porque recibe 4 parámetros
// eslint-disable-next-line no-unused-vars
module.exports = function errores(error, req, res, next) {
  const [estado, mensaje] = traducir(error);
  if (estado === 500) logger.error({ reqId: req.id, err: error });
  res.status(estado).json(estado === 500 ? { mensaje, reqId: req.id } : { mensaje });
};
