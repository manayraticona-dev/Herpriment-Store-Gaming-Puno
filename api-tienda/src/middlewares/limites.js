// QUÉ HACE: limita cuántas veces una misma IP puede intentar algo.
// POR QUÉ ASÍ: frena robots y fuerza bruta (SEC-02, FUN-04).
// CÓMO EXPLICARLO: "más de 10 intentos de login en 15 minutos se rechazan y quedan anotados".
const { rateLimit } = require('express-rate-limit');
const logger = require('../logger');

const MINUTO = 60 * 1000;

function limite(minutos, maximo, evento) {
  return rateLimit({
    windowMs: minutos * MINUTO,
    limit: maximo,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn({ evento, ip: req.ip, reqId: req.id });
      res.status(429).json({ mensaje: 'Demasiados intentos. Espere unos minutos' });
    },
  });
}

module.exports = {
  login: limite(15, 10, 'ALERTA_FUERZA_BRUTA'),
  mfa: limite(15, 5, 'LIMITE_MFA'),
  registro: limite(60, 5, 'LIMITE_REGISTRO'),
  pedidos: limite(60, 10, 'LIMITE_PEDIDOS'),
};
