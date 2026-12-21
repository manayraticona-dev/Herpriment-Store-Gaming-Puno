// QUÉ HACE: compras de equipos usados a particulares (F12, A10).
// POR QUÉ ASÍ: la serie, el límite de 2 por persona y el técnico los valida SP_COMPRAR_USADO.
const { pools, consultar, ejecutar, conTransaccion } = require('../db');
const { listar, uno } = require('./comun');

const buscar = (pag) => listar(pools.interna, { vista: 'V_COMPRA_USADO', orden: 'FECHA DESC, ID_COMPRA_USADO DESC', pag });

const porId = (id) => uno(pools.interna, 'SELECT * FROM V_COMPRA_USADO WHERE ID_COMPRA_USADO = ?', [id]);

// Productos que se pueden comprar a particulares: los de condición USADO
const productos = () => consultar(
  pools.interna,
  `SELECT ID_PRODUCTO, CODIGO, NOMBRE, PLATAFORMA, STOCK FROM V_PRODUCTO_VENTA
   WHERE CONDICION = ? AND FORMATO = ? ORDER BY CODIGO`,
  ['USADO', 'FISICO'],
);

// Devuelve { id_compra_usado }
const comprar = (quien, c) => conTransaccion(pools.interna, quien, (tx) => ejecutar(
  tx,
  'EXECUTE PROCEDURE SP_COMPRAR_USADO(?, ?, ?, ?, ?, ?)',
  [c.idCliente, c.idProducto, c.numeroSerie, c.monto, c.declara, c.idTecnico],
));

module.exports = { buscar, porId, productos, comprar };
