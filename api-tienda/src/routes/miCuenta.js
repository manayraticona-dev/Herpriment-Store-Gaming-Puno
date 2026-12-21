// QUÉ HACE: rutas del comprador. Ninguna recibe el id del usuario.
const router = require('express').Router();
const limites = require('../middlewares/limites');
const { requiereRol, quien } = require('../middlewares/auth');
const servicio = require('../services/miCuenta')();

router.use(requiereRol('CLIENTE'));

router.get('/perfil', async (req, res) => res.json(await servicio.perfil(quien(req))));
router.put('/datos-pedido', async (req, res) => {
  const resultado = await servicio.completarDatos(quien(req), req.body ?? {});
  req.session.usuario.idCliente = resultado.id_cliente; // cambia si se unió con la ficha de mostrador
  res.json(resultado);
});
router.get('/pedidos', async (req, res) => res.json(await servicio.pedidos(quien(req), req.query)));
router.get('/pedidos/:id', async (req, res) => res.json(await servicio.pedido(quien(req), req.params.id)));
router.post('/pedidos', limites.pedidos, async (req, res) => {
  res.status(201).json(await servicio.crearPedido(quien(req), req.body ?? {}));
});
router.patch('/pedidos/:id/cancelar', async (req, res) => res.json(await servicio.cancelar(quien(req), req.params.id)));
router.get('/reparaciones', async (req, res) => res.json(await servicio.reparaciones(quien(req), req.query)));

// F13: eliminar la cuenta (anonimizar). Pide la contraseña otra vez y cierra la sesión.
router.delete('/', (req, res, next) => servicio.eliminarCuenta(quien(req), req.body ?? {}).then((resultado) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie('hs.sid');
    return res.json(resultado);
  });
}, next));

module.exports = router;
