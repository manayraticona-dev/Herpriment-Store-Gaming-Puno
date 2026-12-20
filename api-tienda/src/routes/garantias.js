// QUÉ HACE: rutas de garantías. Recibe el mostrador, diagnostica el técnico, autoriza el supervisor.
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/garantias')();

const equipo = requiereRol('VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN');
const mostrador = requiereRol('VENDEDOR', 'SUPERVISOR', 'ADMIN');

router.get('/', equipo, async (req, res) => res.json(await servicio.buscar(req.query)));
router.get('/:id', equipo, async (req, res) => res.json(await servicio.detalle(req.params.id)));
router.post('/', mostrador, async (req, res) => res.status(201).json(await servicio.crear(quien(req), req.body ?? {})));
router.patch('/:id/diagnostico', requiereRol('TECNICO'), async (req, res) => {
  res.json(await servicio.diagnosticar(quien(req), req.params.id, req.body ?? {}));
});
router.patch('/:id/cambio', mostrador, async (req, res) => res.json(await servicio.cambiar(quien(req), req.params.id, req.body ?? {})));

module.exports = router;
