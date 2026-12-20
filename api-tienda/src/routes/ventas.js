// QUÉ HACE: rutas de ventas. Anular la pide cualquiera del mostrador, pero la aprueba otra persona.
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/ventas')();

router.use(requiereRol('VENDEDOR', 'SUPERVISOR', 'ADMIN'));

router.post('/', async (req, res) => res.status(201).json(await servicio.registrar(quien(req), req.body ?? {})));
router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.get('/:id', async (req, res) => res.json(await servicio.detalle(req.params.id)));
router.patch('/:id/anular', async (req, res) => res.json(await servicio.anular(quien(req), req.params.id, req.body ?? {})));

module.exports = router;
