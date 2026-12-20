// QUÉ HACE: valida el ingreso de mercadería. El rol lo exige la ruta y otra vez el procedimiento.
const { texto, entero, decimal, esId, pagina } = require('../validar');

module.exports = function crearServicioAlmacenEntradas(repo = require('../repositories/almacenEntradas')) {
  const registrar = (quien, cuerpo) => repo.registrar(quien, {
    idProducto: esId(cuerpo.idProducto, 'idProducto'),
    idProveedor: esId(cuerpo.idProveedor, 'idProveedor'),
    cantidad: entero(cuerpo.cantidad, 'cantidad', { max: 100000 }),
    costo: decimal(cuerpo.costoUnitario, 'costoUnitario', { min: 0.01 }),
    observacion: texto(cuerpo.observacion, 'la observación', { max: 200, opcional: true }),
  });

  return { buscar: (query) => repo.buscar(pagina(query)), registrar };
};
