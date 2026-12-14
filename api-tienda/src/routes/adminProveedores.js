// QUÉ HACE: rutas de proveedores (solo administrador).
const router = require('express').Router();
const { quien } = require('../middlewares/auth');
const servicio = require('../services/adminProveedores')();

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.post('/', async (req, res) => res.status(201).json(await servicio.guardar(quien(req), null, req.body ?? {})));
router.put('/:id', async (req, res) => res.json(await servicio.guardar(quien(req), req.params.id, req.body ?? {})));

module.exports = router;
