// QUÉ HACE: reglas de la caja (F12, A8 + V014): abrir con sencillo y cerrar contando el efectivo, "a ciegas".
// POR QUÉ ASÍ: el cajero NUNCA ve cuánto debería haber mientras la caja está abierta; así no puede copiar el
//   número. La base calcula el esperado y decide: si la diferencia pasa de S/ 5.00 responde "requiere
//   supervisor" sin decir el monto, anota el intento y ya no deja cerrar sin supervisor (separación de funciones).
// CÓMO EXPLICARLO: "el cajero cuenta primero y el sistema compara después; si se equivoca por mucho, solo
//   escucha 'llame al supervisor'. La última palabra la tiene la base, no la pantalla".
const { ErrorApi, texto, decimal, pagina } = require('../validar');

// Lo que un vendedor NO puede ver de una caja abierta (el supervisor y el admin sí lo ven)
const CAMPOS_CIEGOS = ['esperado', 'ventas_efectivo', 'servicios_efectivo', 'compras_usados', 'diferencia', 'monto_contado'];

// Quita los números que revelarían el esperado, solo si es un vendedor y la caja sigue abierta
function ocultarEsperado(turno, rol) {
  if (!turno || rol !== 'VENDEDOR' || String(turno.estado).trim() !== 'ABIERTA') return turno;
  const copia = { ...turno };
  CAMPOS_CIEGOS.forEach((campo) => delete copia[campo]);
  return copia;
}

function crearServicioCaja(repo = require('../repositories/caja'), autorizador = require('./autorizacion')()) {
  // sesion = { id, rol } del usuario que entró
  const actual = async (quien, rol) => ({ turno: ocultarEsperado((await repo.actual(quien.idUsuario)) ?? null, rol) });

  async function abrir(quien, cuerpo) {
    const montoInicial = decimal(cuerpo.montoInicial, 'el monto inicial', { min: 0, max: 100000 });
    const { id_turno: idTurno } = await repo.abrir(quien, montoInicial);
    return repo.porId(idTurno);
  }

  // Dos caminos: sin supervisor (la base decide si alcanza) o con la clave de un supervisor (firma el cierre)
  async function cerrar(quien, cuerpo) {
    const turno = await repo.actual(quien.idUsuario);
    if (!turno) throw new ErrorApi(409, 'Abra su caja antes de cerrarla');
    const montoContado = decimal(cuerpo.montoContado, 'el efectivo contado', { min: 0, max: 1000000 });
    const observacion = texto(cuerpo.observacion, 'la observación', { max: 200, opcional: true });

    const idAutoriza = cuerpo.autorizacion ? await autorizador.verificarAutorizador(cuerpo.autorizacion, quien) : null;
    const resultado = await repo.cerrar(quien, { montoContado, observacion, idAutoriza });

    // No se revela ni el esperado ni la diferencia: solo que hace falta un supervisor
    if (resultado.requiere_supervisor) {
      return { requiere_supervisor: true, mensaje: 'Esta caja necesita la revisión de un supervisor para cerrarse' };
    }
    return { ...resultado, turno: await repo.porId(turno.id_turno) };
  }

  async function misTurnos(quien, rol, query) {
    const lista = await repo.historial(quien.idUsuario, pagina(query));
    return { ...lista, datos: lista.datos.map((turno) => ocultarEsperado(turno, rol)) };
  }

  return { actual, abrir, cerrar, misTurnos };
}

module.exports = crearServicioCaja;
module.exports.ocultarEsperado = ocultarEsperado;
