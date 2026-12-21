// QUÉ HACE: reglas del login (bloqueo, segundo factor) y del registro.
// POR QUÉ ASÍ: autenticación segura (SEC-01).
// CÓMO EXPLICARLO: "si falla el usuario o la clave respondo lo mismo, para no dar pistas".
const { ErrorApi, texto } = require('../validar');
const { crearHash, verificarClave } = require('../seguridad/hash');
const { verificarCodigo } = require('../seguridad/totp');

const MALAS = 'Usuario o contraseña incorrectos';
// Hash de mentira: así tarda lo mismo aunque el usuario no exista
const HASH_FALSO = `scrypt$${'0'.repeat(32)}$${'0'.repeat(128)}`;

function revisarBloqueo(usuario) {
  if (usuario.bloqueado_hasta && usuario.bloqueado_hasta > new Date()) {
    const hora = usuario.bloqueado_hasta.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: false });
    throw new ErrorApi(423, `Cuenta bloqueada hasta ${hora}`);
  }
}

const paraSesion = (u) => ({ id: u.id_usuario, rol: u.rol, nombre: u.nombre, idCliente: u.id_cliente });

function crearServicioAuth(repo = require('../repositories/auth')) {
  async function login(cuerpo, ip) {
    const nombre = texto(cuerpo.usuario, 'el usuario', { max: 30 }).toLowerCase();
    const clave = texto(cuerpo.clave, 'la contraseña', { max: 100 });
    const usuario = await repo.buscarPorNombre(nombre);
    if (!usuario || !usuario.activo) {
      await verificarClave(clave, HASH_FALSO);
      throw new ErrorApi(401, MALAS);
    }
    revisarBloqueo(usuario);
    const correcta = await verificarClave(clave, usuario.hash_clave);
    await repo.registrarIntento({ idUsuario: usuario.id_usuario, ip }, correcta);
    if (!correcta) throw new ErrorApi(401, MALAS);
    return { requiereMfa: usuario.rol === 'ADMIN', usuario: paraSesion(usuario) };
  }

  async function verificarMfa(idUsuario, codigo) {
    const usuario = await repo.buscarPorId(idUsuario);
    if (!usuario || !usuario.activo) throw new ErrorApi(401, MALAS);
    revisarBloqueo(usuario);
    return verificarCodigo(usuario.secreto_totp, codigo) ? paraSesion(usuario) : null;
  }

  async function registrar(cuerpo, ip) {
    const datos = {
      usuario: texto(cuerpo.usuario, 'el usuario', { max: 30, patron: 'usuario' }),
      nombres: texto(cuerpo.nombres, 'los nombres'),
      apellidos: texto(cuerpo.apellidos, 'los apellidos'),
      correo: texto(cuerpo.correo, 'el correo', { patron: 'correo' }).toLowerCase(),
    };
    const clave = texto(cuerpo.clave, 'la contraseña (mínimo 8, con letra y número)', { patron: 'clave' });
    // F13 (A12, Ley 29733): sin consentimiento no hay cuenta
    if (cuerpo.aceptaDatos !== true) throw new ErrorApi(400, 'Debe aceptar el uso de sus datos personales para registrarse');
    datos.aceptaDatos = true;
    datos.hash = await crearHash(clave);
    await repo.registrarCliente(datos, ip);
    return paraSesion(await repo.buscarPorNombre(datos.usuario));
  }

  return { login, verificarMfa, registrar };
}

// El cuadro "Llame al supervisor" (autorizacion.js) usa las mismas dos piezas
module.exports = Object.assign(crearServicioAuth, { revisarBloqueo, HASH_FALSO });
