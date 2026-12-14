// QUÉ HACE: valida el alta y la edición de proveedores.
const { texto, esId, pagina } = require('../validar');

module.exports = function crearServicioAdminProveedores(repo = require('../repositories/adminProveedores')) {
  async function guardar(quien, id, cuerpo) {
    const datos = {
      ruc: texto(cuerpo.ruc, 'el RUC', { max: 11, patron: 'ruc' }),
      razonSocial: texto(cuerpo.razonSocial, 'la razón social'),
      telefono: texto(cuerpo.telefono, 'el teléfono', { max: 9, patron: 'telefono', opcional: true }),
      email: texto(cuerpo.correo, 'el correo', { patron: 'correo', opcional: true }),
      activo: typeof cuerpo.activo === 'boolean' ? cuerpo.activo : null,
    };
    const { id_proveedor } = await repo.guardar(quien, id === null ? null : esId(id), datos);
    return repo.porId(id_proveedor);
  }

  return { buscar: (query) => repo.buscar(pagina(query)), guardar };
};
