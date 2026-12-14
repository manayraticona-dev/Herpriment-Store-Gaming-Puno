// QUÉ HACE: reportes (solo administrador).
const router = require('express').Router();
const servicio = require('../services/reportes')();

router.get('/:nombre', async (req, res) => res.json(await servicio.leer(req.params.nombre, req.query)));

module.exports = router;
