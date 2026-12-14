// QUÉ HACE: arma la respuesta de salud; si la base no contesta, 503.
const { ErrorApi } = require('../validar');
const logger = require('../logger');

module.exports = function crearServicioSalud(repo = require('../repositories/salud')) {
  async function revisar() {
    try {
      const { cifrado } = await repo.revisar();
      return { api: 'ok', bd: 'ok', cifrado: cifrado === 'TRUE' };
    } catch (error) {
      logger.error({ evento: 'BD_NO_RESPONDE', err: error });
      throw new ErrorApi(503, 'La base de datos no responde');
    }
  }
  return { revisar };
};
