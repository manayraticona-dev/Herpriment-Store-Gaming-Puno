// QUÉ HACE: pregunta a la base si responde y si la conexión viaja cifrada.
const { pools } = require('../db');
const { uno } = require('./comun');

const revisar = () => uno(
  pools.publica,
  "SELECT RDB$GET_CONTEXT('SYSTEM', 'WIRE_ENCRYPTED') AS CIFRADO FROM RDB$DATABASE",
  [],
);

module.exports = { revisar };
