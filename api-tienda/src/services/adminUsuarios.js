// QUÉ HACE: crea trabajadores (quedan 30 días en prueba), los bloquea o activa y termina su prueba.
const { texto, opcion, esId, pagina } = require('../validar');
const { crearHash } = require('../seguridad/hash');
const { crearSecreto } = require('../seguridad/totp');

module.exports = function crearServicioAdminUsuarios(repo = require('../repositories/adminUsuarios')) {
  async function crear(quien, cuerpo) {
    const rol = opcion(cuerpo.rol, 'rol', ['ADMIN', 'SUPERVISOR', 'VENDEDOR', 'ALMACENERO', 'TECNICO']);
    const usuario = {
      usuario: texto(cuerpo.usuario, 'el usuario', { max: 30, patron: 'usuario' }),
      nombre: texto(cuerpo.nombre, 'el nombre'),
      rol,
      secreto: rol === 'ADMIN' ? crearSecreto() : null,
    };
    usuario.hash = await crearHash(texto(cuerpo.clave, 'la contraseña (mínimo 8, con letra y número)', { patron: 'clave' }));
    const { id_usuario } = await repo.crear(quien, usuario);
    // El secreto del celular se muestra esta única vez
    return { id_usuario, ...(usuario.secreto && { secretoTotp: usuario.secreto }) };
  }

  async function cambiarEstado(quien, id, cuerpo) {
    const accion = opcion(cuerpo.accion, 'accion', ['BLOQUEAR', 'DESBLOQUEAR', 'DESACTIVAR', 'ACTIVAR']);
    await repo.cambiarEstado(quien, esId(id), accion);
    return { mensaje: 'Listo' };
  }

  // A5: el admin da de alta antes de tiempo a un trabajador que está en prueba
  async function terminarPrueba(quien, id) {
    await repo.terminarPrueba(quien, esId(id));
    return { mensaje: 'Listo' };
  }

  return { buscar: (query) => repo.buscar(pagina(query)), crear, cambiarEstado, terminarPrueba };
};
