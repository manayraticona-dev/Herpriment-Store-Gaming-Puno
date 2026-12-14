// QUÉ HACE: valida el alta y la edición de clientes.
const { texto, esId, pagina } = require('../validar');

module.exports = function crearServicioClientes(repo = require('../repositories/clientes')) {
  const buscar = (query) => repo.buscar(texto(query.dni, 'dni', { max: 8, opcional: true, patron: 'dni' }), pagina(query));

  // id vacío = cliente nuevo (el DNI es obligatorio)
  async function guardar(quien, id, cuerpo) {
    const idCliente = id === null ? null : esId(id);
    const datos = {
      dni: texto(cuerpo.dni, 'el DNI', { max: 8, patron: 'dni', opcional: idCliente !== null }),
      nombres: texto(cuerpo.nombres, 'los nombres'),
      apellidos: texto(cuerpo.apellidos, 'los apellidos'),
      telefono: texto(cuerpo.telefono, 'el teléfono', { max: 9, patron: 'telefono', opcional: true }),
      email: texto(cuerpo.correo, 'el correo', { patron: 'correo', opcional: true })?.toLowerCase() ?? null,
    };
    const { id_cliente } = await repo.guardar(quien, idCliente, datos);
    return repo.porId(id_cliente);
  }

  return { buscar, guardar };
};
