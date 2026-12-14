// QUÉ HACE: rutas de ventas. Anular es solo del administrador.
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/ventas')();

router.use(requiereRol('VENDEDOR', 'ADMIN'));

router.post('/', async (req, res) => res.status(201).json(await servicio.registrar(quien(req), req.body ?? {})));
router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.get('/:id', async (req, res) => res.json(await servicio.detalle(req.params.id)));
router.patch('/:id/anular', requiereRol('ADMIN'), async (req, res) => res.json(await servicio.anular(quien(req), req.params.id, req.body ?? {})));

module.exports = router;
