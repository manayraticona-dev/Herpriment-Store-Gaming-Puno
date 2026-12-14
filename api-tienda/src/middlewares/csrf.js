// QUÉ HACE: en los cambios (POST, PUT, PATCH, DELETE) exige el token secreto de la sesión.
// POR QUÉ ASÍ: protege contra CSRF (SEC-02).
// CÓMO EXPLICARLO: "otra página no puede enviar formularios a mi nombre porque no conoce el token".
const crypto = require('node:crypto');
const { ErrorApi } = require('../validar');

module.exports = function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const enviado = Buffer.from(String(req.get('X-CSRF-Token') || ''));
  const esperado = Buffer.from(String(req.session.csrfToken || ''));
  if (!esperado.length || enviado.length !== esperado.length || !crypto.timingSafeEqual(enviado, esperado)) {
    throw new ErrorApi(403, 'Token CSRF inválido. Vuelva a cargar la página');
  }
  return next();
};
