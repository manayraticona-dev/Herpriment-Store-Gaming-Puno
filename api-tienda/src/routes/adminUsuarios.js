// QUÉ HACE: rutas de usuarios (solo administrador).
const router = require('express').Router();
const { quien } = require('../middlewares/auth');
const servicio = require('../services/adminUsuarios')();

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.post('/', async (req, res) => res.status(201).json(await servicio.crear(quien(req), req.body ?? {})));
router.patch('/:id/estado', async (req, res) => res.json(await servicio.cambiarEstado(quien(req), req.params.id, req.body ?? {})));

router.patch('/:id/terminar-prueba', async (req, res) => res.json(await servicio.terminarPrueba(quien(req), req.params.id)));

module.exports = router;
