// QUÉ HACE: valida los filtros del catálogo.
const { ErrorApi, texto, opcion, esId, pagina, LISTAS } = require('../validar');

module.exports = function crearServicioCatalogo(repo = require('../repositories/catalogo')) {
  function buscar(query, soloOfertas = false) {
    const filtro = {
      categoria: opcion(query.categoria, 'categoria', LISTAS.categorias, { opcional: true }),
      plataforma: opcion(query.plataforma, 'plataforma', LISTAS.plataformas, { opcional: true }),
      condicion: opcion(query.condicion, 'condicion', LISTAS.condiciones, { opcional: true }),
      formato: opcion(query.formato, 'formato', LISTAS.formatos, { opcional: true }),
      busqueda: texto(query.busqueda, 'busqueda', { opcional: true }),
      orden: opcion(query.orden || 'nombre', 'orden', repo.ORDENES),
      ofertas: soloOfertas || query.ofertas === 'true',
    };
    return repo.buscar(filtro, pagina(query));
  }

  async function detalle(id) {
    const producto = await repo.porId(esId(id));
    if (!producto) throw new ErrorApi(404, 'Producto no encontrado');
    return producto;
  }

  return { buscar, detalle };
};
