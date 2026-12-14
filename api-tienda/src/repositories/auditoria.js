// QUÉ HACE: el diario de cambios, solo para leer.
const { pools } = require('../db');
const { listar, filtros } = require('./comun');

const buscar = ({ tabla, desde, hasta }, pag) => listar(pools.interna, {
  vista: 'V_AUDITORIA',
  ...filtros(
    ['TABLA_AFECTADA = ?', tabla],
    ['FECHA >= CAST(CAST(? AS VARCHAR(10)) AS DATE)', desde],
    ['FECHA < DATEADD(1 DAY TO CAST(CAST(? AS VARCHAR(10)) AS DATE))', hasta],
  ),
  orden: 'FECHA DESC, ID_AUDITORIA DESC',
  pag,
});

module.exports = { buscar };
