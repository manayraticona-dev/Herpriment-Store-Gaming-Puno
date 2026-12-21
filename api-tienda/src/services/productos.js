// QUÉ HACE: valida la búsqueda de productos en caja.
const { texto, pagina } = require('../validar');

// V014 (conteo a ciegas): el almacenero nunca recibe el stock; si lo viera, podría copiarlo al contar.
// No lo necesita para su trabajo (recibe mercadería y cuenta). Los demás roles siguen igual.
const sinStock = ({ stock, stock_minimo: minimo, ...resto }) => resto;

module.exports = function crearServicioProductos(repo = require('../repositories/productos')) {
  async function buscar(query, rol) {
    const resultado = await repo.buscar(texto(query.busqueda, 'busqueda', { opcional: true }), pagina(query));
    return rol === 'ALMACENERO' ? { ...resultado, datos: resultado.datos.map(sinStock) } : resultado;
  }
  return { buscar };
};
