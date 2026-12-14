// QUÉ HACE: solo deja pedir reportes que están en la lista.
const { ErrorApi, pagina } = require('../validar');

module.exports = function crearServicioReportes(repo = require('../repositories/reportes')) {
  function leer(nombre, query) {
    if (!repo.NOMBRES.includes(nombre)) throw new ErrorApi(404, 'Reporte no encontrado');
    return repo.leer(nombre, pagina(query));
  }
  return { leer };
};
