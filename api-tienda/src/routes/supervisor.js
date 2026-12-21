// QUÉ HACE: rutas del encargado de tienda. El reporte de trabajadores en prueba (A5) y los cierres de caja con diferencia (A8).
// CÓMO EXPLICARLO: "el supervisor revisa lo que hacen los nuevos: ventas, anuladas y descuentos".
const router = require('express').Router();
const { requiereRol } = require('../middlewares/auth');
const servicio = require('../services/reportes')();
const taller = require('../services/taller')();

router.use(requiereRol('SUPERVISOR', 'ADMIN'));

router.get('/en-prueba', async (req, res) => res.json(await servicio.leer('operaciones-en-prueba', req.query)));
// F12: cierres de caja que no cuadraron (con quién firmó cada uno)
router.get('/diferencias-caja', async (req, res) => res.json(await servicio.leer('diferencias-caja', req.query)));

// F13: órdenes LISTO que esperan al cliente (las que ya pueden marcarse como abandonadas llevan PUEDE_ABANDONAR)
router.get('/por-abandonar', async (req, res) => res.json(await taller.porAbandonar(req.query)));

module.exports = router;
