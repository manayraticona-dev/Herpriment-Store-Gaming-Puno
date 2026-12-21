// QUÉ HACE: rutas de compra de usados. Compra el vendedor o el supervisor; el admin solo mira.
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/usados')();

const lectura = requiereRol('VENDEDOR', 'SUPERVISOR', 'ADMIN');

router.get('/', lectura, async (req, res) => res.json(await servicio.buscar(req.query)));
router.get('/productos', lectura, async (req, res) => res.json(await servicio.productos()));
router.post('/', requiereRol('VENDEDOR', 'SUPERVISOR'), async (req, res) => res.status(201).json(await servicio.comprar(quien(req), req.body ?? {})));

module.exports = router;
