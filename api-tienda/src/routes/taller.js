// QUÉ HACE: rutas del taller (vendedor, supervisor, técnico y administrador).
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/taller')();

const equipo = requiereRol('VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN');
const sesion = (req) => req.session.usuario;

router.get('/tipos-servicio', equipo, async (req, res) => res.json(await servicio.tiposServicio()));
router.get('/tecnicos', equipo, async (req, res) => res.json(await servicio.tecnicos()));
router.get('/clientes/:id/equipos', equipo, async (req, res) => res.json(await servicio.equiposDeCliente(req.params.id)));
router.post('/equipos', equipo, async (req, res) => res.status(201).json(await servicio.guardarEquipo(quien(req), req.body ?? {})));
router.post('/ordenes', equipo, async (req, res) => res.status(201).json(await servicio.crearOrden(quien(req), req.body ?? {})));
router.get('/ordenes', equipo, async (req, res) => res.json(await servicio.ordenes(sesion(req), req.query)));
router.get('/ordenes/:id', equipo, async (req, res) => res.json(await servicio.orden(sesion(req), req.params.id)));
router.patch('/ordenes/:id/diagnostico', equipo, async (req, res) => {
  res.json(await servicio.diagnosticar(quien(req), sesion(req), req.params.id, req.body ?? {}));
});
router.patch('/ordenes/:id/servicios/:idTipo/precio', equipo, async (req, res) => {
  res.json(await servicio.ajustarPrecio(quien(req), sesion(req), req.params.id, req.params.idTipo, req.body ?? {}));
});
router.patch('/ordenes/:id/estado', equipo, async (req, res) => {
  res.json(await servicio.cambiarEstado(quien(req), sesion(req), req.params.id, req.body ?? {}));
});

// F13 (A11): avisar al cliente y marcar un equipo como abandonado
router.patch('/ordenes/:id/aviso', equipo, async (req, res) => {
  res.json(await servicio.registrarAviso(quien(req), sesion(req), req.params.id));
});
router.patch('/ordenes/:id/abandonar', equipo, async (req, res) => {
  res.json(await servicio.abandonar(quien(req), sesion(req), req.params.id));
});

module.exports = router;
