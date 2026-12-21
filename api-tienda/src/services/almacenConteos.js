// QUÉ HACE: valida el conteo físico de inventario (F12, A9).
// POR QUÉ ASÍ: separación de funciones: el almacenero cuenta y el supervisor aprueba; quien contó no
//   aprueba su propio conteo. Las rutas piden el rol y la base lo vuelve a exigir.
// CÓMO EXPLICARLO: "el sistema guarda una foto del stock al contar y compara; el supervisor decide si
//   acepta la diferencia. Nadie corrige el stock a escondidas".
const { ErrorApi, texto, entero, opcion, esId, pagina } = require('../validar');

const ESTADOS = ['EN_CURSO', 'APROBADO', 'RECHAZADO'];

// V014 (conteo a ciegas): el almacenero NO ve el stock del sistema, la diferencia ni el motivo de nadie,
// ni siquiera después de anotar un producto: así no puede saber si acertó ni probar números.
const esCiego = (rol) => rol === 'ALMACENERO';
const sinPistas = (linea) => ({
  id_conteo: linea.id_conteo, id_producto: linea.id_producto, codigo: linea.codigo,
  producto: linea.producto, plataforma: linea.plataforma, cantidad_contada: linea.cantidad_contada,
});
// Copia el conteo y le quita el dato de diferencia (así el linter no marca variables sin uso).
const sinDiferencias = (conteo) => { const copia = { ...conteo }; delete copia.con_diferencia; return copia; };

module.exports = function crearServicioAlmacenConteos(repo = require('../repositories/almacenConteos')) {
  // rol = el rol de quien pregunta; el supervisor y el admin ven todo
  async function detalle(id, rol) {
    const conteo = await repo.porId(esId(id));
    if (!conteo) throw new ErrorApi(404, 'Conteo no encontrado');
    const lineas = await repo.lineas(conteo.id_conteo);
    return esCiego(rol)
      ? { ...sinDiferencias(conteo), lineas: lineas.map(sinPistas) }
      : { ...conteo, lineas };
  }

  async function buscar(query, rol) {
    const resultado = await repo.buscar({ estado: opcion(query.estado, 'estado', ESTADOS, { opcional: true }) }, pagina(query));
    return esCiego(rol) ? { ...resultado, datos: resultado.datos.map(sinDiferencias) } : resultado;
  }

  async function iniciar(quien, rol) {
    const { id_conteo: idConteo } = await repo.iniciar(quien);
    return detalle(idConteo, rol);
  }

  // La cantidad puede ser 0 (no quedó ninguna). El motivo es siempre opcional y cada producto se cuenta una sola vez.
  async function registrarProducto(quien, rol, idConteo, idProducto, cuerpo) {
    const conteo = await detalle(idConteo, rol);
    await repo.registrarProducto(quien, {
      idConteo: conteo.id_conteo,
      idProducto: esId(idProducto, 'idProducto'),
      contada: entero(cuerpo.cantidadContada, 'la cantidad contada', { min: 0, max: 100000 }),
      motivo: texto(cuerpo.motivo, 'el motivo', { max: 200, opcional: true }),
    });
    return detalle(conteo.id_conteo, rol);
  }

  // Solo el supervisor (lo exige la ruta y SP_RESOLVER_CONTEO). aprobar debe ser true o false.
  async function resolver(quien, rol, idConteo, cuerpo) {
    if (typeof cuerpo.aprobar !== 'boolean') throw new ErrorApi(400, 'Indique si aprueba el conteo (true o false)');
    const conteo = await detalle(idConteo, rol);
    await repo.resolver(quien, {
      idConteo: conteo.id_conteo,
      aprobar: cuerpo.aprobar,
      observacion: texto(cuerpo.observacion, 'la observación', { max: 200, opcional: true }),
    });
    return detalle(conteo.id_conteo, rol);
  }

  return { buscar, detalle, iniciar, registrarProducto, resolver };
};
