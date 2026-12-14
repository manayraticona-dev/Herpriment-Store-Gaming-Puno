// QUÉ HACE: bitácora en formato JSON, en la consola y en logs/app.log.
// POR QUÉ ASÍ: permite buscar un error por su identificador (FUN-04).
// CÓMO EXPLICARLO: "cada petición deja una línea; nunca se anotan contraseñas ni códigos".
const path = require('node:path');
const pino = require('pino');

const archivo = path.join(__dirname, '..', 'logs', 'app.log');

module.exports = pino(
  { level: process.env.LOG_LEVEL || 'info', timestamp: pino.stdTimeFunctions.isoTime },
  pino.multistream([
    { stream: process.stdout },
    { stream: pino.destination({ dest: archivo, mkdir: true, sync: true }) },
  ]),
);
