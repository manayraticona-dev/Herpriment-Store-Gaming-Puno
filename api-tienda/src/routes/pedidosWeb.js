// QUÉ HACE: rutas de la bandeja de pedidos web.
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/pedidosWeb')();

router.use(requiereRol('VENDEDOR', 'SUPERVISOR', 'ADMIN'));

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.get('/:id', async (req, res) => res.json(await servicio.detalle(req.params.id)));
router.post('/:id/convertir', async (req, res) => res.status(201).json(await servicio.convertir(quien(req), req.params.id, req.body ?? {})));
router.patch('/:id/cancelar', async (req, res) => res.json(await servicio.cancelar(quien(req), req.params.id, req.body ?? {})));

module.exports = router;
