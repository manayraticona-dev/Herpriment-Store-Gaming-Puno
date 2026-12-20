// QUÉ HACE: rutas del almacén. Solo el ALMACENERO registra entradas; el admin las puede ver.
// POR QUÉ ASÍ: separación de funciones (A1): quien recibe la mercadería no la vende ni fija precios.
// CÓMO EXPLICARLO: "el vendedor y el admin ya no pueden registrar entradas: el servidor responde 403
//   y, aunque se saltaran la ruta, el procedimiento SP_REGISTRAR_ENTRADA también lo rechaza".
const router = require('express').Router();
const { requiereRol, quien } = require('../middlewares/auth');
const entradas = require('../services/almacenEntradas')();
const proveedores = require('../services/adminProveedores')();

const lectura = requiereRol('ALMACENERO', 'ADMIN');

router.get('/entradas', lectura, async (req, res) => res.json(await entradas.buscar(req.query)));
router.post('/entradas', requiereRol('ALMACENERO'), async (req, res) => res.status(201).json(await entradas.registrar(quien(req), req.body ?? {})));
// Solo lectura: el almacenero elige el proveedor, pero no los crea (eso es del admin)
router.get('/proveedores', lectura, async (req, res) => res.json(await proveedores.buscar(req.query)));

module.exports = router;
