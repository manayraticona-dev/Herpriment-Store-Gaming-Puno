// QUÉ HACE: reglas del taller: riesgo aceptado, cambios de estado y "solo mis órdenes".
// POR QUÉ ASÍ: el técnico no puede ver órdenes ajenas (SEC-02).
// CÓMO EXPLICARLO: "la tabla de pasos permitidos está aquí y otra vez en el procedimiento".
const { ErrorApi, texto, entero, decimal, opcion, esId, pagina, LISTAS } = require('../validar');

// De qué estado a cuál, y quién puede
const TRANSICIONES = {
  'RECIBIDO>DIAGNOSTICADO': ['TECNICO', 'ADMIN'],
  'DIAGNOSTICADO>EN_PROCESO': ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN'],
  'RECIBIDO>CANCELADO': ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN'],
  'DIAGNOSTICADO>CANCELADO': ['TECNICO', 'VENDEDOR', 'SUPERVISOR', 'ADMIN'],
  'EN_PROCESO>LISTO': ['TECNICO', 'ADMIN'],
  'LISTO>ENTREGADO': ['VENDEDOR', 'SUPERVISOR', 'ADMIN'],
  // F13: si el cliente vuelve por su equipo abandonado, se cobra y se entrega
  'ABANDONADO>ENTREGADO': ['VENDEDOR', 'SUPERVISOR', 'ADMIN'],
};

// F13 (A11): quién avisa al cliente y quién marca el abandono
const ROLES_AVISO = ['VENDEDOR', 'SUPERVISOR', 'ADMIN'];
const ROLES_ABANDONO = ['SUPERVISOR', 'ADMIN'];
const DIAS_PARA_ABANDONAR = 90;

// Días de calendario entre dos fechas (igual que DATEDIFF DAY de la base)
function diasEntre(desde, hasta = new Date()) {
  const dia = (f) => Date.UTC(f.getFullYear(), f.getMonth(), f.getDate());
  return Math.round((dia(new Date(hasta)) - dia(new Date(desde))) / 86400000);
}

// Motivo por el que NO se puede abandonar la orden, o null si sí se puede.
// La base vuelve a comprobarlo (SP_MARCAR_ABANDONADO); esto solo da un mensaje claro.
function motivoSinAbandono(orden, hoy = new Date()) {
  if (String(orden.estado).trim() !== 'LISTO') return 'Solo se abandona una orden que está LISTO';
  if (!orden.fecha_ultimo_aviso) return 'Antes debe registrar al menos un aviso al cliente';
  if (!orden.fecha_listo || diasEntre(orden.fecha_listo, hoy) < DIAS_PARA_ABANDONAR) {
    return `La orden debe llevar ${DIAS_PARA_ABANDONAR} días o más en LISTO`;
  }
  return null;
}

module.exports = function crearServicioTaller(repo = require('../repositories/taller')) {
  // sesion = { id, rol } del usuario que entró
  async function orden(sesion, id) {
    const idOrden = esId(id);
    const datos = await repo.orden(idOrden);
    const ajena = sesion.rol === 'TECNICO' && datos?.id_tecnico !== sesion.id;
    if (!datos || ajena) throw new ErrorApi(404, 'Orden no encontrada');
    return { ...datos, servicios: await repo.serviciosDeOrden(idOrden) };
  }

  function ordenes(sesion, query) {
    const estado = opcion(query.estado, 'estado', LISTAS.estadosOrden, { opcional: true });
    return repo.ordenes(estado, sesion.rol === 'TECNICO' ? sesion.id : null, pagina(query));
  }

  function guardarEquipo(quien, cuerpo) {
    return repo.guardarEquipo(quien, {
      idEquipo: cuerpo.idEquipo ? esId(cuerpo.idEquipo, 'idEquipo') : null,
      idCliente: esId(cuerpo.idCliente, 'idCliente'),
      plataforma: opcion(cuerpo.plataforma, 'plataforma', LISTAS.plataformas.filter((p) => p !== 'MULTI')),
      modelo: texto(cuerpo.modelo, 'el modelo', { max: 60 }),
      numeroSerie: texto(cuerpo.numeroSerie, 'el número de serie', { max: 30 }),
      estadoFisico: texto(cuerpo.estadoFisico, 'el estado físico', { max: 200, opcional: true }),
    });
  }

  async function crearOrden(quien, cuerpo) {
    const lista = Array.isArray(cuerpo.servicios) ? cuerpo.servicios : [];
    const servicios = [...new Set(lista.map((s) => esId(s, 'el servicio')))];
    if (!servicios.length) throw new ErrorApi(400, 'Elija al menos un servicio');
    // F13 (A11): sin la declaración "el equipo es mío" no se recibe nada
    if (cuerpo.declaraPropiedad !== true) throw new ErrorApi(400, 'El cliente debe declarar que el equipo es suyo');
    // V014: sin teléfono no se puede avisar al cliente que su equipo está listo (la base también lo exige)
    const idEquipo = esId(cuerpo.idEquipo, 'idEquipo');
    if (!(await repo.clienteTieneTelefono(idEquipo))) {
      throw new ErrorApi(400, 'El cliente debe tener teléfono para recibir su equipo: edite al cliente y anótelo');
    }
    const aceptaRiesgo = cuerpo.aceptaRiesgo === true;
    const tipos = await repo.tiposServicio();
    if (!aceptaRiesgo && tipos.some((t) => servicios.includes(t.id_tipo_servicio) && t.requiere_aceptacion_riesgo)) {
      throw new ErrorApi(409, 'El cliente debe aceptar el riesgo de este servicio');
    }
    const idOrden = await repo.crearOrden(quien, {
      idEquipo,
      idTecnico: esId(cuerpo.idTecnico, 'idTecnico'),
      falla: texto(cuerpo.falla, 'la falla', { max: 300 }),
      aceptaRiesgo,
      garantiaDias: entero(cuerpo.garantiaDias ?? 30, 'garantiaDias', { min: 0, max: 180 }),
      declaraPropiedad: true,
      servicios,
    });
    return { id_orden: idOrden };
  }

  async function diagnosticar(quien, sesion, id, cuerpo) {
    const diagnostico = texto(cuerpo.diagnostico, 'el diagnóstico', { max: 500 });
    const actual = await orden(sesion, id);
    await repo.diagnosticar(quien, actual.id_orden, diagnostico);
    return orden(sesion, actual.id_orden);
  }

  async function ajustarPrecio(quien, sesion, id, idTipo, cuerpo) {
    const precio = decimal(cuerpo.precio, 'el precio', { min: 0.01 });
    const actual = await orden(sesion, id);
    await repo.ajustarPrecio(quien, actual.id_orden, esId(idTipo), precio);
    return orden(sesion, actual.id_orden);
  }

  async function cambiarEstado(quien, sesion, id, cuerpo) {
    const nuevo = opcion(cuerpo.estado, 'estado', LISTAS.estadosOrden);
    const metodoPago = opcion(cuerpo.metodoPago, 'metodoPago', LISTAS.pagos, { opcional: nuevo !== 'ENTREGADO' });
    const actual = await orden(sesion, id);
    const roles = TRANSICIONES[`${actual.estado.trim()}>${nuevo}`];
    if (!roles) throw new ErrorApi(409, `No se puede pasar de ${actual.estado} a ${nuevo}`);
    if (!roles.includes(sesion.rol)) throw new ErrorApi(403, 'Su rol no puede hacer este cambio');
    await repo.cambiarEstado(quien, actual.id_orden, nuevo, metodoPago);
    return orden(sesion, actual.id_orden);
  }

  // F13 (A11): "llamé al cliente" y "marcar abandonado"
  async function registrarAviso(quien, sesion, id) {
    if (!ROLES_AVISO.includes(sesion.rol)) throw new ErrorApi(403, 'Su rol no puede registrar avisos');
    const actual = await orden(sesion, id);
    if (actual.estado !== 'LISTO') throw new ErrorApi(409, 'Solo se avisa al cliente cuando la orden está LISTO');
    await repo.registrarAviso(quien, actual.id_orden);
    return orden(sesion, actual.id_orden);
  }

  async function abandonar(quien, sesion, id) {
    if (!ROLES_ABANDONO.includes(sesion.rol)) throw new ErrorApi(403, 'Solo un supervisor o administrador marca un abandono');
    const actual = await orden(sesion, id);
    const motivo = motivoSinAbandono(actual);
    if (motivo) throw new ErrorApi(409, motivo);
    await repo.abandonar(quien, actual.id_orden);
    return orden(sesion, actual.id_orden);
  }

  const porAbandonar = (query) => repo.porAbandonar(pagina(query));

  return {
    tiposServicio: () => repo.tiposServicio(),
    tecnicos: () => repo.tecnicos(),
    equiposDeCliente: (id) => repo.equiposDeCliente(esId(id)),
    ordenes, orden, guardarEquipo, crearOrden, diagnosticar, ajustarPrecio, cambiarEstado,
    registrarAviso, abandonar, porAbandonar,
  };
};

module.exports.diasEntre = diasEntre;
module.exports.motivoSinAbandono = motivoSinAbandono;
