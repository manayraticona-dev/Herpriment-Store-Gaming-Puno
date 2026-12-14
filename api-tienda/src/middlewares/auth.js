// QUÉ HACE: exige haber iniciado sesión y tener el rol correcto.
// POR QUÉ ASÍ: control de acceso en el servidor, no solo en la pantalla (SEC-01/02).
// CÓMO EXPLICARLO: "sin sesión respondo 401; con otro rol respondo 403".
const { ErrorApi } = require('../validar');

const DURACION_MAXIMA = 8 * 60 * 60 * 1000; // 8 horas aunque siga usando la app

function requiereSesion(req, res, next) {
  const { usuario, creadaEn } = req.session;
  if (!usuario) throw new ErrorApi(401, 'Inicie sesión');
  if (Date.now() - creadaEn > DURACION_MAXIMA) {
    return req.session.destroy(() => next(new ErrorApi(401, 'La sesión venció')));
  }
  return next();
}

// Uso: requiereRol('ADMIN', 'VENDEDOR')
function requiereRol(...roles) {
  return [requiereSesion, (req, res, next) => {
    if (!roles.includes(req.session.usuario.rol)) throw new ErrorApi(403, 'No tiene permiso para esta acción');
    next();
  }];
}

// Quién está haciendo el cambio (para la auditoría)
const quien = (req) => ({ idUsuario: req.session.usuario.id, ip: req.ip });

module.exports = { requiereSesion, requiereRol, quien };
