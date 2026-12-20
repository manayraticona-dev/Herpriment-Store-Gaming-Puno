// QUÉ HACE: comprueba la clave del supervisor (o admin) que se escribe en el mostrador.
// POR QUÉ ASÍ: separación de funciones: quien hace la operación no se aprueba a sí mismo (A3, A4).
// CÓMO EXPLICARLO: "la clave la verifica el backend con scrypt; la base vuelve a comprobar el rol
//   y que no sea la misma persona. Los intentos fallidos cuentan y a los 5 se bloquea la cuenta".
const { ErrorApi, texto } = require('../validar');
const { verificarClave } = require('../seguridad/hash');
const { revisarBloqueo, HASH_FALSO } = require('./auth');

const ROLES_QUE_AUTORIZAN = ['SUPERVISOR', 'ADMIN'];
// Un solo mensaje para todos los fallos: no se le da pistas a quien adivina claves
const INVALIDA = 'La autorización no es válida: escriba el usuario y la clave de un supervisor distinto a usted';

module.exports = function crearAutorizador(repo = require('../repositories/auth'), comparar = verificarClave) {
  // credenciales = { usuario, clave } del cuadro "Llame al supervisor"; quien = { idUsuario, ip } del que opera
  // Devuelve el ID del supervisor, que viaja al procedimiento en P_ID_AUTORIZA.
  async function verificarAutorizador(credenciales, quien) {
    const usuario = texto(credenciales?.usuario, 'el usuario del supervisor', { max: 30 }).toLowerCase();
    const clave = texto(credenciales?.clave, 'la clave del supervisor', { max: 100 });
    const autorizador = await repo.buscarPorNombre(usuario);

    const sirve = autorizador && autorizador.activo
      && ROLES_QUE_AUTORIZAN.includes(autorizador.rol)
      && autorizador.id_usuario !== quien.idUsuario; // nadie se autoriza a sí mismo
    if (!sirve) {
      await comparar(clave, HASH_FALSO); // tarda lo mismo aunque el usuario no exista
      throw new ErrorApi(403, INVALIDA);
    }

    revisarBloqueo(autorizador); // si ya está bloqueado responde 423
    const correcta = await comparar(clave, autorizador.hash_clave);
    // Igual que en el login: cuenta el fallo y a los 5 bloquea 15 minutos
    await repo.registrarIntento({ idUsuario: autorizador.id_usuario, ip: quien.ip }, correcta);
    if (!correcta) throw new ErrorApi(403, INVALIDA);
    return autorizador.id_usuario;
  }

  return { verificarAutorizador };
};
