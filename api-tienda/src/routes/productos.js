// QUÉ HACE: búsqueda de productos y stock (solo lectura).
const router = require('express').Router();
const { requiereRol } = require('../middlewares/auth');
const servicio = require('../services/productos')();

router.get('/', requiereRol('VENDEDOR', 'SUPERVISOR', 'ALMACENERO', 'TECNICO', 'ADMIN'), async (req, res) => res.json(await servicio.buscar(req.query, req.session.usuario.rol)));

module.exports = router;
