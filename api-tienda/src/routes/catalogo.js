// QUÉ HACE: catálogo público (no pide sesión).
const router = require('express').Router();
const servicio = require('../services/catalogo')();

router.get('/', async (req, res) => res.json(await servicio.buscar(req.query)));
router.get('/ofertas', async (req, res) => res.json(await servicio.buscar(req.query, true)));
router.get('/:id', async (req, res) => res.json(await servicio.detalle(req.params.id)));

module.exports = router;
