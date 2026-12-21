// QUÉ HACE: prueba las reglas de la F12 y V014: caja a ciegas, conteo a ciegas y compra de usados.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const crearCaja = require('../../src/services/caja');
const crearConteos = require('../../src/services/almacenConteos');
const crearUsados = require('../../src/services/usados');
const { ErrorApi } = require('../../src/validar');
const { falso, estado, QUIEN } = require('./falso');

const { ocultarEsperado } = crearCaja;
const SUPERVISOR = { usuario: 'super1', clave: 'x' };
const TURNO = { id_turno: 4, estado: 'ABIERTA', monto_inicial: 50, esperado: 200, ventas_efectivo: 150, servicios_efectivo: 0, compras_usados: 0 };

test('caja a ciegas: el vendedor no ve el esperado de una caja abierta; supervisor y admin sí', () => {
  const ciego = ocultarEsperado(TURNO, 'VENDEDOR');
  assert.equal(ciego.esperado, undefined);
  assert.equal(ciego.ventas_efectivo, undefined);
  assert.equal(ciego.monto_inicial, 50); // el sencillo con que empezó sí lo sabe
  assert.equal(ocultarEsperado(TURNO, 'SUPERVISOR').esperado, 200);
  assert.equal(ocultarEsperado(TURNO, 'ADMIN').esperado, 200);
  // Una caja ya cerrada se muestra completa: después del cierre el cajero ve esperado y diferencia
  assert.equal(ocultarEsperado({ ...TURNO, estado: 'CERRADA ', diferencia: -3 }, 'VENDEDOR').diferencia, -3);
});

const armarCaja = (turno = TURNO, cierre = { requiere_supervisor: false, esperado: 200, diferencia: 0 }) => {
  const repo = falso({
    actual: turno, porId: { id_turno: 4 }, abrir: { id_turno: 4 },
    cerrar: cierre, historial: { datos: [TURNO] },
  });
  const autorizador = falso({ verificarAutorizador: () => 7 });
  return { repo, autorizador, servicio: crearCaja(repo, autorizador) };
};

test('abrir caja: el monto inicial no puede ser negativo ni faltar', async () => {
  const { repo, servicio } = armarCaja();
  await assert.rejects(servicio.abrir(QUIEN, { montoInicial: -1 }), estado(400));
  await assert.rejects(servicio.abrir(QUIEN, {}), estado(400));
  await servicio.abrir(QUIEN, { montoInicial: '50' });
  assert.deepEqual(repo.llamadas.find(([n]) => n === 'abrir').slice(1), [QUIEN, 50]);
});

test('mi caja y mis turnos: al vendedor no le llega el esperado de la caja abierta', async () => {
  const { servicio } = armarCaja();
  assert.equal((await servicio.actual(QUIEN, 'VENDEDOR')).turno.esperado, undefined);
  assert.equal((await servicio.actual(QUIEN, 'SUPERVISOR')).turno.esperado, 200);
  assert.equal((await servicio.misTurnos(QUIEN, 'VENDEDOR', {})).datos[0].esperado, undefined);
});

test('cerrar caja sin turno abierto: 409', async () => {
  const { servicio } = armarCaja(null);
  await assert.rejects(servicio.cerrar(QUIEN, { montoContado: 10 }), estado(409));
});

test('cerrar caja que cuadra: se cierra sola y devuelve esperado y diferencia', async () => {
  const { repo, autorizador, servicio } = armarCaja();
  const respuesta = await servicio.cerrar(QUIEN, { montoContado: 196 });
  assert.equal(autorizador.llamadas.length, 0); // sin clave de supervisor
  assert.equal(respuesta.esperado, 200);
  assert.deepEqual(repo.llamadas.find(([n]) => n === 'cerrar')[2], { montoContado: 196, observacion: null, idAutoriza: null });
});

test('cerrar caja con diferencia grande: responde "requiere supervisor" SIN revelar el esperado', async () => {
  const { servicio } = armarCaja(TURNO, { requiere_supervisor: true, esperado: null, diferencia: null });
  const respuesta = await servicio.cerrar(QUIEN, { montoContado: 100 });
  assert.equal(respuesta.requiere_supervisor, true);
  assert.equal('esperado' in respuesta, false);
  assert.equal('diferencia' in respuesta, false);
});

test('cerrar caja con supervisor: se verifica la clave y su ID viaja a la base', async () => {
  const { repo, autorizador, servicio } = armarCaja();
  await servicio.cerrar(QUIEN, { montoContado: 190, observacion: 'Faltan S/ 10', autorizacion: SUPERVISOR });
  assert.equal(autorizador.llamadas.length, 1);
  assert.equal(repo.llamadas.find(([n]) => n === 'cerrar')[2].idAutoriza, 7);
});

test('cerrar caja: si la clave del supervisor falla, no se cierra', async () => {
  const repo = falso({ actual: TURNO, porId: {}, cerrar: {} });
  const autorizador = falso({ verificarAutorizador: () => { throw new ErrorApi(403, 'no'); } });
  await assert.rejects(crearCaja(repo, autorizador).cerrar(QUIEN, { montoContado: 100, observacion: 'x', autorizacion: SUPERVISOR }), estado(403));
  assert.equal(repo.llamadas.some(([n]) => n === 'cerrar'), false);
});

const armarConteos = () => {
  const repo = falso({
    porId: { id_conteo: 3 }, lineas: [], buscar: { datos: [] }, iniciar: { id_conteo: 3 },
    registrarProducto: null, resolver: null,
  });
  return { repo, servicio: crearConteos(repo) };
};

test('conteo: la cantidad contada puede ser 0 pero no negativa; el motivo es opcional', async () => {
  const { repo, servicio } = armarConteos();
  await assert.rejects(servicio.registrarProducto(QUIEN, 'ALMACENERO', 3, 9, { cantidadContada: -1 }), estado(400));
  await assert.rejects(servicio.registrarProducto(QUIEN, 'ALMACENERO', 3, 9, {}), estado(400));
  await servicio.registrarProducto(QUIEN, 'ALMACENERO', 3, 9, { cantidadContada: 0, motivo: 'Se rompió' });
  assert.deepEqual(repo.llamadas.find(([n]) => n === 'registrarProducto')[2],
    { idConteo: 3, idProducto: 9, contada: 0, motivo: 'Se rompió' });
});

test('conteo: resolver necesita aprobar = true o false; el conteo debe existir', async () => {
  const { repo, servicio } = armarConteos();
  await assert.rejects(servicio.resolver(QUIEN, 'SUPERVISOR', 3, { aprobar: 'si' }), estado(400));
  await servicio.resolver(QUIEN, 'SUPERVISOR', 3, { aprobar: false, observacion: 'Recontar' });
  assert.equal(repo.llamadas.find(([n]) => n === 'resolver')[2].aprobar, false);
  const vacio = crearConteos(falso({ porId: null }));
  await assert.rejects(vacio.detalle(8), estado(404));
  await assert.rejects(armarConteos().servicio.buscar({ estado: 'INVENTADO' }, 'SUPERVISOR'), estado(400));
});

test('conteo a ciegas: el almacenero no recibe stock del sistema, diferencia ni motivo; el supervisor sí', async () => {
  const linea = { id_conteo: 3, id_producto: 9, codigo: 'X1', producto: 'Mando', plataforma: 'PS5', stock_sistema: 7, cantidad_contada: 5, diferencia: -2, motivo: 'Sin motivo indicado' };
  const repo = falso({ porId: { id_conteo: 3, con_diferencia: 1 }, lineas: [linea], buscar: { datos: [{ id_conteo: 3, con_diferencia: 1 }] } });
  const servicio = crearConteos(repo);
  const ciego = await servicio.detalle(3, 'ALMACENERO');
  assert.equal('con_diferencia' in ciego, false);
  for (const campo of ['stock_sistema', 'diferencia', 'motivo']) assert.equal(campo in ciego.lineas[0], false);
  assert.equal(ciego.lineas[0].cantidad_contada, 5);
  assert.equal((await servicio.buscar({}, 'ALMACENERO')).datos[0].con_diferencia, undefined);
  const visto = await servicio.detalle(3, 'SUPERVISOR');
  assert.equal(visto.lineas[0].stock_sistema, 7);
  assert.equal(visto.con_diferencia, 1);
});

test('compra de usados: solo vale con la declaración de procedencia en true', async () => {
  const repo = falso({ comprar: { id_compra_usado: 2 }, porId: { id_compra_usado: 2 }, buscar: { datos: [] }, productos: [] });
  const servicio = crearUsados(repo);
  const cuerpo = { idCliente: 1, idProducto: 5, numeroSerie: ' sn123 ', monto: 300, idTecnico: 8 };
  await assert.rejects(servicio.comprar(QUIEN, cuerpo), estado(400)); // sin declaración
  await assert.rejects(servicio.comprar(QUIEN, { ...cuerpo, declaraProcedencia: 'true' }), estado(400)); // un texto no vale
  await assert.rejects(servicio.comprar(QUIEN, { ...cuerpo, declaraProcedencia: true, monto: 0 }), estado(400));
  await assert.rejects(servicio.comprar(QUIEN, { ...cuerpo, declaraProcedencia: true, idTecnico: undefined }), estado(400));
  assert.equal(repo.llamadas.some(([n]) => n === 'comprar'), false);
  const compra = await servicio.comprar(QUIEN, { ...cuerpo, declaraProcedencia: true });
  assert.equal(compra.id_compra_usado, 2);
  assert.equal(repo.llamadas.find(([n]) => n === 'comprar')[2].numeroSerie, 'sn123'); // sin espacios sobrantes
});
