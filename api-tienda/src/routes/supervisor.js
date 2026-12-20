// QUÉ HACE: rutas del encargado de tienda. Por ahora, el reporte de trabajadores en prueba (A5).
// CÓMO EXPLICARLO: "el supervisor revisa lo que hacen los nuevos: ventas, anuladas y descuentos".
const router = require('express').Router();
const { requiereRol } = require('../middlewares/auth');
const servicio = require('../services/reportes')();

router.use(requiereRol('SUPERVISOR', 'ADMIN'));

router.get('/en-prueba', async (req, res) => res.json(await servicio.leer('operaciones-en-prueba', req.query)));

module.exports = router;
