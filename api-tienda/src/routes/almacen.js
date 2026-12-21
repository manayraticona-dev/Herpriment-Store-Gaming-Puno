// QUÉ HACE: rutas del almacén. Solo el ALMACENERO registra entradas; el admin las puede ver.
// POR QUÉ ASÍ: separación de funciones (A1): quien recibe la mercadería no la vende ni fija precios.
// CÓMO EXPLICARLO: "el vendedor y el admin ya no pueden registrar entradas: el servidor responde 403
//   y, aunque se saltaran la ruta, el procedimiento SP_REGISTRAR_ENTRADA también lo rechaza".
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const entradas = require('../services/almacenEntradas')();
const proveedores = require('../services/adminProveedores')();
const conteos = require('../services/almacenConteos')();

const lectura = requiereRol('ALMACENERO', 'ADMIN');
// F12: el almacenero cuenta, el supervisor aprueba; los tres roles pueden mirar los conteos
const verConteos = requiereRol('ALMACENERO', 'SUPERVISOR', 'ADMIN');

router.get('/entradas', lectura, async (req, res) => res.json(await entradas.buscar(req.query)));
router.post('/entradas', requiereRol('ALMACENERO'), async (req, res) => res.status(201).json(await entradas.registrar(quien(req), req.body ?? {})));
// Solo lectura: el almacenero elige el proveedor, pero no los crea (eso es del admin)
router.get('/proveedores', lectura, async (req, res) => res.json(await proveedores.buscar(req.query)));

// Conteo físico de inventario (A9)
router.get('/conteos', verConteos, async (req, res) => res.json(await conteos.buscar(req.query, req.session.usuario.rol)));
router.get('/conteos/:id', verConteos, async (req, res) => res.json(await conteos.detalle(req.params.id, req.session.usuario.rol)));
router.post('/conteos', requiereRol('ALMACENERO'), async (req, res) => res.status(201).json(await conteos.iniciar(quien(req), req.session.usuario.rol)));
router.put('/conteos/:id/productos/:idProducto', requiereRol('ALMACENERO'), async (req, res) => {
  res.json(await conteos.registrarProducto(quien(req), req.session.usuario.rol, req.params.id, req.params.idProducto, req.body ?? {}));
});
router.patch('/conteos/:id/resolver', requiereRol('SUPERVISOR'), async (req, res) => {
  res.json(await conteos.resolver(quien(req), req.session.usuario.rol, req.params.id, req.body ?? {}));
});

module.exports = router;
