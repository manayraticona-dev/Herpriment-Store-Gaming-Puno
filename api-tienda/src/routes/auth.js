// QUÉ HACE: rutas de sesión: ver sesión, registrarse, entrar, código del celular y salir.
const crypto = require('node:crypto');
const router = require('express').Router();
const limites = require('../middlewares/limites');
const { ErrorApi } = require('../validar');
const servicio = require('../services/auth')();

// Crea una sesión NUEVA al entrar (evita que alguien fije de antemano el número de sesión)
function abrirSesion(req, datos) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error);
      Object.assign(req.session, datos, { csrfToken: crypto.randomBytes(32).toString('hex') });
      return resolve(req.session.csrfToken);
    });
  });
}

async function entrar(req, res, usuario) {
  const csrfToken = await abrirSesion(req, { usuario, creadaEn: Date.now() });
  res.json({ usuario, csrfToken });
}

router.get('/sesion', (req, res) => {
  req.session.csrfToken ??= crypto.randomBytes(32).toString('hex');
  res.json({ usuario: req.session.usuario ?? null, csrfToken: req.session.csrfToken });
});

router.post('/registro', limites.registro, async (req, res) => {
  const usuario = await servicio.registrar(req.body ?? {}, req.ip);
  res.status(201);
  await entrar(req, res, usuario);
});

router.post('/login', limites.login, async (req, res) => {
  const resultado = await servicio.login(req.body ?? {}, req.ip);
  if (!resultado.requiereMfa) return entrar(req, res, resultado.usuario);
  // Admin: la contraseña sola no basta; todavía no hay sesión de usuario
  const mfaPendiente = { idUsuario: resultado.usuario.id, intentos: 0 };
  const csrfToken = await abrirSesion(req, { mfaPendiente });
  return res.json({ requiereMfa: true, csrfToken });
});

router.post('/mfa', limites.mfa, async (req, res) => {
  const pendiente = req.session.mfaPendiente;
  if (!pendiente) throw new ErrorApi(401, 'Primero inicie sesión con su contraseña');
  const usuario = await servicio.verificarMfa(pendiente.idUsuario, req.body?.codigo);
  if (usuario) return entrar(req, res, usuario);
  pendiente.intentos += 1;
  if (pendiente.intentos >= 5) delete req.session.mfaPendiente; // empezar de nuevo
  throw new ErrorApi(401, 'Código incorrecto');
});

router.post('/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('hs.sid');
    return res.json({ mensaje: 'Sesión cerrada' });
  });
});

module.exports = router;
