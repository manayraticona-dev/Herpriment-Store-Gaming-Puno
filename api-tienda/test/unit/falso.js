// QUÉ HACE: fabrica un "repositorio falso" para probar los servicios sin base de datos.
// POR QUÉ ASÍ: cada prueba revisa solo la regla, no Firebird (ARQ-01, ARQ-03).
// CÓMO EXPLICARLO: "es un doble: responde lo que yo le diga y anota lo que le pidieron".

// falso({ porId: { id_venta: 1 } }) -> repo.porId() devuelve eso y repo.llamadas lo anota
function falso(respuestas) {
  const llamadas = [];
  const repo = { llamadas };
  for (const [nombre, respuesta] of Object.entries(respuestas)) {
    repo[nombre] = async (...args) => {
      llamadas.push([nombre, ...args]);
      return typeof respuesta === 'function' ? respuesta(...args) : respuesta;
    };
  }
  return repo;
}

// Comprueba que la promesa falle con ese código HTTP
const estado = (codigo) => (error) => error.estado === codigo;

const QUIEN = { idUsuario: 2, ip: '127.0.0.1' };

module.exports = { falso, estado, QUIEN };
