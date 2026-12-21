// QUÉ HACE: valida la compra de un equipo usado a una persona (F12, A10).
// POR QUÉ ASÍ: sin DNI, sin serie, sin declaración y sin revisión del técnico no se compra. Aquí se
//   revisa el formato; el límite de 2 compras en 30 días y la serie sospechosa los decide la base.
// CÓMO EXPLICARLO: "es la defensa contra comprar equipos robados: queda quién vendió, con DNI, y
//   qué técnico revisó el equipo".
const { ErrorApi, texto, decimal, esId, pagina } = require('../validar');

module.exports = function crearServicioUsados(repo = require('../repositories/usados')) {
  async function detalle(id) {
    const compra = await repo.porId(esId(id));
    if (!compra) throw new ErrorApi(404, 'Compra no encontrada');
    return compra;
  }

  async function comprar(quien, cuerpo) {
    // Solo el booleano true cuenta como declaración: un texto "true" no vale
    if (cuerpo.declaraProcedencia !== true) {
      throw new ErrorApi(400, 'La persona debe declarar que el equipo es suyo y no es robado');
    }
    const { id_compra_usado: idCompra } = await repo.comprar(quien, {
      idCliente: esId(cuerpo.idCliente, 'idCliente'),
      idProducto: esId(cuerpo.idProducto, 'idProducto'),
      numeroSerie: texto(cuerpo.numeroSerie, 'el número de serie', { max: 30 }),
      monto: decimal(cuerpo.monto, 'el monto', { min: 0.01, max: 100000 }),
      declara: true,
      idTecnico: esId(cuerpo.idTecnico, 'idTecnico'),
    });
    return detalle(idCompra);
  }

  return { buscar: (query) => repo.buscar(pagina(query)), detalle, productos: () => repo.productos(), comprar };
};
