// QUÉ HACE: valida la búsqueda de productos en caja.
const { texto, pagina } = require('../validar');

module.exports = function crearServicioProductos(repo = require('../repositories/productos')) {
  const buscar = (query) => repo.buscar(texto(query.busqueda, 'busqueda', { opcional: true }), pagina(query));
  return { buscar };
};
