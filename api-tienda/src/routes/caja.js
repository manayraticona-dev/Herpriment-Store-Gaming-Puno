// QUÉ HACE: rutas de la caja del trabajador: ver la suya, abrirla y cerrarla.
// CÓMO EXPLICARLO: "cada persona solo ve y cierra SU turno: el servidor usa el ID de la sesión,
//   nunca uno que mande el navegador (así no hay IDOR)".
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/caja')();

router.use(requiereRol('VENDEDOR', 'SUPERVISOR', 'ADMIN'));

router.get('/actual', async (req, res) => res.json(await servicio.actual(quien(req), req.session.usuario.rol)));
router.get('/mis-turnos', async (req, res) => res.json(await servicio.misTurnos(quien(req), req.session.usuario.rol, req.query)));
router.post('/abrir', async (req, res) => res.status(201).json(await servicio.abrir(quien(req), req.body ?? {})));
router.post('/cerrar', async (req, res) => res.json(await servicio.cerrar(quien(req), req.body ?? {})));

module.exports = router;
