// QUÉ HACE: rutas de clientes para la caja.
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/clientes')();

router.use(requiereRol('VENDEDOR', 'SUPERVISOR', 'ADMIN'));

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.post('/', async (req, res) => res.status(201).json(await servicio.guardar(quien(req), null, req.body ?? {})));
router.put('/:id', async (req, res) => res.json(await servicio.guardar(quien(req), req.params.id, req.body ?? {})));

module.exports = router;
