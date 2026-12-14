// QUÉ HACE: verificación rápida de que todo está en pie (FUN-04).
const router = require('express').Router();
const servicio = require('../services/salud')();

router.get('/', async (req, res) => res.json(await servicio.revisar()));

module.exports = router;
