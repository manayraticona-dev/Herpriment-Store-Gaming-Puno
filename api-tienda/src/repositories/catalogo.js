// QUÉ HACE: lee el catálogo público desde su vista (sin costo ni stock exacto).
const { pools } = require('../db');
const { listar, uno, filtros } = require('./comun');

// Lista blanca: el usuario elige la palabra; el texto del ORDER BY es nuestro
const ORDENES = {
  nombre: 'NOMBRE, ID_PRODUCTO',
  precio: 'PRECIO_FINAL, ID_PRODUCTO',
  precio_desc: 'PRECIO_FINAL DESC, ID_PRODUCTO',
  nuevo: 'ID_PRODUCTO DESC',
};

function buscar(f, pag) {
  const { donde, params } = filtros(
    ['CATEGORIA = ?', f.categoria],
    ['PLATAFORMA = ?', f.plataforma],
    ['CONDICION = ?', f.condicion],
    ['FORMATO = ?', f.formato],
    ['NOMBRE STARTING WITH ?', f.busqueda], // usa el índice; distingue mayúsculas
  );
  if (f.ofertas) donde.push('PRECIO_OFERTA IS NOT NULL');
  return listar(pools.publica, { vista: 'V_CATALOGO_PUBLICO', donde, params, orden: ORDENES[f.orden], pag });
}

const porId = (id) => uno(pools.publica, 'SELECT * FROM V_CATALOGO_PUBLICO WHERE ID_PRODUCTO = ?', [id]);

module.exports = { buscar, porId, ORDENES: Object.keys(ORDENES) };
