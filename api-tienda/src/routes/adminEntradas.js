// QUÉ HACE: rutas de ingresos de mercadería (solo administrador).
const router = require('express').Router();
const { quien } = require('../middlewares/auth');
const servicio = require('../services/adminEntradas')();

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.post('/', async (req, res) => res.status(201).json(await servicio.registrar(quien(req), req.body ?? {})));

module.exports = router;
