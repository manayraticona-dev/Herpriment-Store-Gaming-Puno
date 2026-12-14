// QUÉ HACE: valida el alta, la edición y la desactivación de productos.
const { ErrorApi, texto, entero, decimal, opcion, esId, pagina, LISTAS } = require('../validar');

function leer(cuerpo) {
  const producto = {
    codigo: texto(cuerpo.codigo, 'el código', { max: 10, patron: 'codigo' }),
    nombre: texto(cuerpo.nombre, 'el nombre'),
    descripcion: texto(cuerpo.descripcion, 'la descripción', { max: 300, opcional: true }),
    categoria: opcion(cuerpo.categoria, 'categoria', LISTAS.categorias),
    plataforma: opcion(cuerpo.plataforma, 'plataforma', LISTAS.plataformas),
    condicion: opcion(cuerpo.condicion || 'NUEVO', 'condicion', LISTAS.condiciones),
    formato: opcion(cuerpo.formato || 'FISICO', 'formato', LISTAS.formatos),
    precioCompra: decimal(cuerpo.precioCompra, 'precioCompra'),
    precioVenta: decimal(cuerpo.precioVenta, 'precioVenta'),
    precioOferta: decimal(cuerpo.precioOferta, 'precioOferta', { opcional: true }),
    stockMinimo: entero(cuerpo.stockMinimo ?? 1, 'stockMinimo', { min: 0 }),
  };
  if (producto.formato === 'DIGITAL' && (producto.categoria !== 'VIDEOJUEGO' || producto.condicion !== 'NUEVO')) {
    throw new ErrorApi(400, 'Solo un videojuego nuevo puede ser digital');
  }
  return producto;
}

module.exports = function crearServicioAdminProductos(repo = require('../repositories/adminProductos')) {
  async function guardar(quien, id, cuerpo) {
    const { id_producto } = await repo.guardar(quien, id === null ? null : esId(id), leer(cuerpo));
    return repo.porId(id_producto);
  }

  async function cambiarEstado(quien, id, cuerpo) {
    if (typeof cuerpo.activo !== 'boolean') throw new ErrorApi(400, 'activo debe ser true o false');
    const idProducto = esId(id);
    await repo.cambiarEstado(quien, idProducto, cuerpo.activo);
    return repo.porId(idProducto);
  }

  const buscar = (query) => repo.buscar(texto(query.busqueda, 'busqueda', { opcional: true }), pagina(query));

  return { buscar, guardar, cambiarEstado };
};
