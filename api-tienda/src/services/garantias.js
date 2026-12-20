// QUÉ HACE: reglas de la garantía de 30 días: recibir, diagnosticar y cambiar (F11).
// POR QUÉ ASÍ: el que recibe, el técnico que diagnostica y el supervisor que autoriza son
//   personas distintas (separación de funciones). Nunca se devuelve dinero: solo se cambia.
// CÓMO EXPLICARLO: "el plazo y el tipo de producto los revisa la base; aquí solo valido el dato".
const { ErrorApi, texto, opcion, esId, pagina } = require('../validar');

const ESTADOS = ['RECIBIDO', 'PROCEDE', 'RECHAZADO', 'CAMBIADO'];
const MOTIVOS = ['MAL_USO', 'SIN_FALLA', 'FUERA_DE_PLAZO', 'SIN_GARANTIA'];

module.exports = function crearServicioGarantias(
  repo = require('../repositories/garantias'),
  autorizador = require('./autorizacion')(),
) {
  async function detalle(id) {
    const reclamo = await repo.porId(esId(id));
    if (!reclamo) throw new ErrorApi(404, 'Reclamo no encontrado');
    return reclamo;
  }

  const buscar = (query) => repo.buscar({ estado: opcion(query.estado, 'estado', ESTADOS, { opcional: true }) }, pagina(query));

  async function crear(quien, cuerpo) {
    const dato = {
      idVenta: esId(cuerpo.idVenta, 'idVenta'),
      idProducto: esId(cuerpo.idProducto, 'idProducto'),
      falla: texto(cuerpo.falla, 'la falla', { max: 200 }),
    };
    const { id_reclamo: idReclamo } = await repo.crear(quien, dato);
    return detalle(idReclamo);
  }

  // Solo el técnico (lo exige el procedimiento). Si no procede, el motivo es obligatorio.
  async function diagnosticar(quien, id, cuerpo) {
    if (typeof cuerpo.procede !== 'boolean') throw new ErrorApi(400, 'Indique si la falla procede (true o false)');
    const reclamo = await detalle(id);
    const dato = {
      id: reclamo.id_reclamo,
      procede: cuerpo.procede,
      diagnostico: texto(cuerpo.diagnostico, 'el diagnóstico', { max: 300 }),
      motivoRechazo: cuerpo.procede ? null : opcion(cuerpo.motivoRechazo, 'motivoRechazo', MOTIVOS),
    };
    await repo.diagnosticar(quien, dato);
    return detalle(reclamo.id_reclamo);
  }

  // El supervisor (o admin) autoriza con su clave; la base exige que no sea el técnico
  async function cambiar(quien, id, cuerpo) {
    const reclamo = await detalle(id);
    const idAutoriza = await autorizador.verificarAutorizador(cuerpo.autorizacion, quien);
    await repo.cambiar(quien, reclamo.id_reclamo, idAutoriza);
    return detalle(reclamo.id_reclamo);
  }

  return { buscar, detalle, crear, diagnosticar, cambiar };
};
