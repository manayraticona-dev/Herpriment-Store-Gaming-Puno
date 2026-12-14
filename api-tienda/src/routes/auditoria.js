// QUÉ HACE: auditoría (solo administrador).
const router = require('express').Router();
const servicio = require('../services/auditoria')();

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));

module.exports = router;
