// QUÉ HACE: pone un identificador a cada petición y anota método, ruta, estado y tiempo.
// POR QUÉ ASÍ: trazabilidad (FUN-04).
// CÓMO EXPLICARLO: "el error que ve el usuario y la línea del log tienen el mismo número".
const crypto = require('node:crypto');
const logger = require('../logger');

module.exports = function requestId(req, res, next) {
  const inicio = Date.now();
  req.id = crypto.randomUUID();
  res.setHeader('X-Request-Id', req.id);
  res.on('finish', () => {
    logger.info({
      reqId: req.id,
      metodo: req.method,
      ruta: req.originalUrl.split('?')[0], // sin la parte de búsqueda (puede llevar DNI)
      estado: res.statusCode,
      ms: Date.now() - inicio,
      idUsuario: req.session?.usuario?.id ?? null,
    });
  });
  next();
};
