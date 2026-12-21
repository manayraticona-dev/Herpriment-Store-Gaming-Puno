-- Herpriment Store - V012: caja, conteo fisico y compra de usados (version 1.1.0, fase F12)
--
-- QUE HACE:
--   (A8)  Turnos de caja: el vendedor ABRE su caja con un monto inicial y la
--         CIERRA contando el efectivo. El sistema calcula cuanto DEBERIA haber
--         y la diferencia; si pasa de S/ 5.00, firma un supervisor.
--   (A9)  Conteo fisico de inventario: el ALMACENERO cuenta, el sistema compara
--         con el stock, y el SUPERVISOR aprueba el ajuste (nunca quien conto).
--   (A10) Compra de equipos usados a particulares: DNI, numero de serie,
--         declaracion de procedencia y revision del tecnico.
--   Ademas cierra dos pendientes de la F11: el CHECK de VENTA.ACEPTA_POLITICA
--   (ahora si podemos distinguir las ventas nuevas con ID_TURNO) y la formula
--   nueva de stock en calidad_datos.sql.
--
-- POR QUE ASI (criterios del PDF):
--   BD-MOD-01 (4 tablas nuevas en 3FN), BD-MOD-02 (llaves y restricciones),
--   BD-MOD-06 (nulos justificados), BD-MOD-05 (V011 NO se edita; esto es un
--   archivo nuevo), BD-PER-01 (indice unico parcial), BD-PER-03 (el indice
--   frena dos aperturas a la vez), BD-SEG-04 (separacion de funciones).
--
-- COMO EXPLICARLO:
--   "Cada turno de caja cuadra solo: el sistema calcula cuanto efectivo
--    deberia haber, y una diferencia grande necesita la firma del supervisor.
--    Quien cuenta el inventario no aprueba su propio conteo, y no se compra
--    un equipo usado sin DNI, sin serie y sin que lo revise un tecnico."
--
-- COMO SE APLICA:
--   En isql, conectado como TIENDA_OWNER a 'localhost:herpriment'.
--   Se pega por PARTES (cada parte dice "PARTE n"). Si una parte da error,
--   se detiene y se me avisa; NO se sigue con la siguiente.
--   ANTES: backup nuevo hecho.
--
-- ============================================================
-- PARTE 1: DOMINIOS Y EXCEPCIONES NUEVOS
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: no existia el concepto de "turno de caja" ni de "conteo".
--   DESPUES: hay dos listas cerradas (estado de la caja y estado del conteo)
--          y varios carteles de STOP nuevos.
--   PARA QUE: que solo existan valores con sentido, y que el sistema
--          explique POR QUE no se puede hacer algo.
--
-- Estados de un turno: ABIERTA (se esta vendiendo) o CERRADA (ya se conto).
-- Estados de un conteo: EN_CURSO (el almacenero esta contando), APROBADO
-- (el supervisor acepto el ajuste) o RECHAZADO (el supervisor no lo acepto).
CREATE DOMAIN D_ESTADO_CAJA AS VARCHAR(7)
CHECK (VALUE IN ('ABIERTA','CERRADA'));

CREATE DOMAIN D_ESTADO_CONTEO AS VARCHAR(9)
CHECK (VALUE IN ('EN_CURSO','APROBADO','RECHAZADO'));

-- Los 5 del plan (15.4) mas 3 que hacen falta para dar un mensaje claro:
-- E_OBSERVACION_REQUERIDA, E_PROCEDENCIA_NO_DECLARADA y E_PRODUCTO_NO_USADO.
CREATE EXCEPTION E_CAJA_NO_ABIERTA 'Abra su caja antes de cobrar o pagar en efectivo.';
CREATE EXCEPTION E_CAJA_YA_ABIERTA 'Usted ya tiene una caja abierta: primero debe cerrarla.';
CREATE EXCEPTION E_CONTEO_PROPIO 'Quien hizo el conteo no puede aprobarlo.';
CREATE EXCEPTION E_SERIE_SOSPECHOSA 'Ese numero de serie ya esta registrado a nombre de otra persona o ya se compro antes.';
CREATE EXCEPTION E_LIMITE_COMPRAS_USADO 'Esa persona ya vendio 2 equipos usados en los ultimos 30 dias.';
CREATE EXCEPTION E_OBSERVACION_REQUERIDA 'Explique la diferencia: falta escribir la observacion o el motivo.';
CREATE EXCEPTION E_PROCEDENCIA_NO_DECLARADA 'La persona debe declarar que el equipo es suyo y no es robado.';
CREATE EXCEPTION E_PRODUCTO_NO_USADO 'Solo se compran productos de condicion USADO.';
COMMIT;

-- ============================================================
-- PARTE 2: TABLA NUEVA CAJA_TURNO (A8)
-- ============================================================
--
-- EN CRISTIANO:
--   Es la hoja de cada turno: quien abrio la caja, con cuanto sencillo,
--   cuando cerro y cuanto efectivo conto.
--   ANTES: el dinero del dia no tenia dueno ni hora de inicio y fin.
--   DESPUES: cada turno es una fila; las ventas se pegaran a su turno.
--   PARA QUE: poder cuadrar la caja al cierre.
--
-- MINI-LECCION: el "esperado" NO se guarda (3FN)
--   QUE ES: lo que deberia haber en caja = inicial + ventas en efectivo
--     + servicios cobrados en efectivo - compras de usados pagadas.
--   POR QUE NO SE GUARDA: se puede CALCULAR sumando otras tablas. Si lo
--     guardaramos, habria dos verdades y podrian contradecirse.
--   DONDE SE CALCULA: en la vista V_CAJA_TURNO (PARTE 5).
--
-- MINI-LECCION: indice UNICO PARCIAL
--   QUE ES: un indice que solo mira las filas que cumplen un WHERE.
--   AQUI: UNIQUE sobre ID_USUARIO pero SOLO donde ESTADO = 'ABIERTA'.
--   RESULTADO: un cajero puede tener muchos turnos CERRADOS, pero solo UNO
--     abierto. Si dos pestanas intentan abrir caja a la vez, la base rechaza
--     la segunda (esto es BD-PER-03, concurrencia).
--   COMO EXPLICARLO: "la regla 'una sola caja abierta' la hace cumplir la
--     base, no la pantalla".
--
-- NULOS JUSTIFICADOS (BD-MOD-06): FECHA_CIERRE, MONTO_CONTADO,
-- ID_USUARIO_SUPERVISA y OBSERVACION estan vacios mientras la caja esta
-- abierta, o cuando no hubo diferencia grande. El CHECK de cierre dice
-- EXACTAMENTE cuando FECHA_CIERRE y MONTO_CONTADO deben estar llenos.
CREATE TABLE CAJA_TURNO(
ID_TURNO INTEGER GENERATED BY DEFAULT AS IDENTITY
CONSTRAINT PK_CAJA_TURNO PRIMARY KEY,
ID_USUARIO INTEGER NOT NULL,
FECHA_APERTURA D_FECHA_HORA,
MONTO_INICIAL D_MONEDA NOT NULL,
ESTADO D_ESTADO_CAJA DEFAULT 'ABIERTA' NOT NULL,
FECHA_CIERRE TIMESTAMP WITH TIME ZONE,
MONTO_CONTADO D_MONEDA,
ID_USUARIO_SUPERVISA INTEGER,
OBSERVACION VARCHAR(200),
-- Dos papeles distintos que juega USUARIO: el cajero y quien firma el cierre.
CONSTRAINT FK_CAJA_TURNO_USUARIO
FOREIGN KEY (ID_USUARIO) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_CAJA_TURNO_USUARIO_SUPERVISA
FOREIGN KEY (ID_USUARIO_SUPERVISA) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
-- ABIERTA: sin cierre ni conteo.  CERRADA: con los dos.
CONSTRAINT CHK_CAJA_TURNO_CIERRE
CHECK ((ESTADO = 'ABIERTA' AND FECHA_CIERRE IS NULL AND MONTO_CONTADO IS NULL)
    OR (ESTADO = 'CERRADA' AND FECHA_CIERRE IS NOT NULL AND MONTO_CONTADO IS NOT NULL)),
-- Separacion de funciones: nadie firma el cierre de su propia caja.
CONSTRAINT CHK_CAJA_TURNO_SUPERVISA
CHECK (ID_USUARIO_SUPERVISA IS NULL
    OR (ESTADO = 'CERRADA' AND ID_USUARIO_SUPERVISA <> ID_USUARIO)),
CONSTRAINT CHK_CAJA_TURNO_FECHAS
CHECK (FECHA_CIERRE IS NULL OR FECHA_CIERRE >= FECHA_APERTURA)
);

-- El indice unico parcial (Firebird 5): un solo turno ABIERTO por cajero.
CREATE UNIQUE INDEX UQ_CAJA_TURNO_ABIERTO ON CAJA_TURNO (ID_USUARIO)
WHERE ESTADO = 'ABIERTA';
COMMIT;

-- ============================================================
-- PARTE 3: COLUMNAS NUEVAS EN VENTA Y ORDEN_SERVICIO + EL CHECK PENDIENTE
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: una venta no decia en que turno de caja se cobro.
--   DESPUES: VENTA tiene ID_TURNO, y la orden del taller tiene ID_TURNO_COBRO
--          (el turno donde se cobro al entregar).
--   PARA QUE: sumar a cada turno SOLO su dinero.
--
-- NULOS JUSTIFICADOS (BD-MOD-06): ID_TURNO y ID_TURNO_COBRO quedan vacios en
-- las ventas y ordenes ANTERIORES a la v1.1 (los datos masivos y las demos
-- viejas), porque entonces no existian los turnos. Las ventas nuevas siempre
-- los llevan: lo exige SP_CREAR_VENTA.
--
-- EL CHECK QUE QUEDO PENDIENTE DE LA F11:
--   "Si la venta tiene turno (es nueva), el cliente DEBE haber aceptado la
--    politica". Antes la base no podia distinguir ventas nuevas de viejas;
--   ahora si: una venta nueva es la que tiene ID_TURNO.
ALTER TABLE VENTA ADD ID_TURNO INTEGER;
ALTER TABLE ORDEN_SERVICIO ADD ID_TURNO_COBRO INTEGER;
COMMIT;

ALTER TABLE VENTA ADD CONSTRAINT FK_VENTA_CAJA_TURNO
FOREIGN KEY (ID_TURNO) REFERENCES CAJA_TURNO (ID_TURNO)
ON DELETE NO ACTION ON UPDATE CASCADE;

ALTER TABLE VENTA ADD CONSTRAINT CHK_VENTA_POLITICA
CHECK (ID_TURNO IS NULL OR ACEPTA_POLITICA = TRUE);

ALTER TABLE ORDEN_SERVICIO ADD CONSTRAINT FK_ORDEN_SERVICIO_CAJA_TURNO
FOREIGN KEY (ID_TURNO_COBRO) REFERENCES CAJA_TURNO (ID_TURNO)
ON DELETE NO ACTION ON UPDATE CASCADE;

-- Solo una orden ENTREGADA se cobra, asi que solo ella puede tener turno de cobro.
ALTER TABLE ORDEN_SERVICIO ADD CONSTRAINT CHK_ORDEN_SERVICIO_TURNO_COBRO
CHECK (ID_TURNO_COBRO IS NULL OR ESTADO = 'ENTREGADO');
COMMIT;

-- ============================================================
-- PARTE 4: TABLAS DEL CONTEO FISICO (A9)
-- ============================================================
--
-- EN CRISTIANO:
--   Un conteo es como "hoy el almacenero fue estante por estante contando".
--   Hay una hoja de cabecera (quien conto, cuando, quien aprobo) y una linea
--   por cada producto contado.
--   ANTES: si faltaba o sobraba mercaderia, nadie podia corregir el stock
--          de forma controlada.
--   DESPUES: el almacenero cuenta, el sistema guarda una FOTO del stock en
--          ese momento, y el supervisor decide si acepta el ajuste.
--   PARA QUE: que una diferencia de inventario no se arregle "a escondidas".
--
-- MINI-LECCION: relacion N:M (muchos a muchos)
--   Un conteo incluye MUCHOS productos, y un producto aparece en MUCHOS
--   conteos. Eso se resuelve con una tabla intermedia que tiene llave
--   primaria compuesta (ID_CONTEO, ID_PRODUCTO): es CONTEO_INVENTARIO_PRODUCTO.
--
-- MINI-LECCION: DIFERENCIA es COMPUTED BY
--   La diferencia = contado - stock del sistema. Se CALCULA, no se guarda
--   (3FN). Positiva = sobra; negativa = falta.
--
-- NULOS JUSTIFICADOS (BD-MOD-06): ID_USUARIO_APRUEBA y FECHA_APROBACION estan
-- vacios mientras el conteo esta EN_CURSO; el CHECK de aprobacion lo exige.
-- MOTIVO esta vacio cuando el conteo coincide con el sistema; si hay
-- diferencia, el CHECK obliga a explicarla.
CREATE TABLE CONTEO_INVENTARIO(
ID_CONTEO INTEGER GENERATED BY DEFAULT AS IDENTITY
CONSTRAINT PK_CONTEO_INVENTARIO PRIMARY KEY,
ID_USUARIO_CUENTA INTEGER NOT NULL,
FECHA D_FECHA_HORA,
ESTADO D_ESTADO_CONTEO DEFAULT 'EN_CURSO' NOT NULL,
ID_USUARIO_APRUEBA INTEGER,
FECHA_APROBACION TIMESTAMP WITH TIME ZONE,
OBSERVACION VARCHAR(200),
CONSTRAINT FK_CONTEO_INVENTARIO_USUARIO_CUENTA
FOREIGN KEY (ID_USUARIO_CUENTA) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_CONTEO_INVENTARIO_USUARIO_APRUEBA
FOREIGN KEY (ID_USUARIO_APRUEBA) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
-- EN_CURSO: sin aprobador.  APROBADO o RECHAZADO: con aprobador y fecha.
CONSTRAINT CHK_CONTEO_INVENTARIO_APROBACION
CHECK ((ESTADO = 'EN_CURSO' AND ID_USUARIO_APRUEBA IS NULL AND FECHA_APROBACION IS NULL)
    OR (ESTADO IN ('APROBADO','RECHAZADO')
        AND ID_USUARIO_APRUEBA IS NOT NULL AND FECHA_APROBACION IS NOT NULL)),
-- Separacion de funciones: quien conto NO aprueba su propio conteo.
-- (Igual que en la F11: "IS NULL OR <>" y no "IS DISTINCT FROM", para que un
--  conteo en curso, que aun no tiene aprobador, sea valido.)
CONSTRAINT CHK_CONTEO_INVENTARIO_PROPIO
CHECK (ID_USUARIO_APRUEBA IS NULL OR ID_USUARIO_APRUEBA <> ID_USUARIO_CUENTA)
);

CREATE TABLE CONTEO_INVENTARIO_PRODUCTO(
ID_CONTEO INTEGER NOT NULL,
ID_PRODUCTO INTEGER NOT NULL,
-- La FOTO: cuanto decia el sistema en el momento de contar este producto.
STOCK_SISTEMA D_STOCK,
CANTIDAD_CONTADA D_STOCK,
DIFERENCIA COMPUTED BY (CANTIDAD_CONTADA - STOCK_SISTEMA),
MOTIVO VARCHAR(200),
CONSTRAINT PK_CONTEO_INVENTARIO_PRODUCTO
PRIMARY KEY (ID_CONTEO, ID_PRODUCTO),
CONSTRAINT FK_CONTEO_INVENTARIO_PRODUCTO_CONTEO
FOREIGN KEY (ID_CONTEO) REFERENCES CONTEO_INVENTARIO (ID_CONTEO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_CONTEO_INVENTARIO_PRODUCTO_PRODUCTO
FOREIGN KEY (ID_PRODUCTO) REFERENCES PRODUCTO (ID_PRODUCTO)
ON DELETE NO ACTION ON UPDATE CASCADE,
-- Si lo contado no coincide con el sistema, hay que explicar por que.
-- (Se escribe con las columnas y no con DIFERENCIA para no depender de un
--  campo calculado dentro de un CHECK.)
CONSTRAINT CHK_CONTEO_INVENTARIO_PRODUCTO_MOTIVO
CHECK (CANTIDAD_CONTADA = STOCK_SISTEMA OR (MOTIVO IS NOT NULL AND TRIM(MOTIVO) <> ''))
);
COMMIT;

-- ============================================================
-- PARTE 5: TABLA NUEVA COMPRA_USADO (A10)
-- ============================================================
--
-- EN CRISTIANO:
--   Es el recibo de cuando la tienda le COMPRA un equipo usado a una persona:
--   a quien (con DNI), que equipo, su numero de serie, cuanto se pago, quien
--   lo registro y que tecnico lo reviso.
--   ANTES: no habia como registrar la compra de un usado.
--   DESPUES: cada compra deja constancia y suma 1 al stock del producto usado.
--   PARA QUE: evitar comprar equipos robados y dejar prueba de quien vendio.
--
-- Las reglas que miran OTRAS tablas (serie ya registrada, maximo 2 compras
-- por persona en 30 dias, que el producto sea USADO) las hace el procedimiento
-- SP_COMPRAR_USADO. Las que solo miran la fila se quedan aqui como CHECK.
--
-- MINI-LECCION: UNIQUE sobre el numero de serie
--   UQ_COMPRA_USADO_SERIE impide comprar dos veces la misma consola, aunque
--   dos cajeros lo intenten a la vez. Es la ultima barrera.
CREATE TABLE COMPRA_USADO(
ID_COMPRA_USADO INTEGER GENERATED BY DEFAULT AS IDENTITY
CONSTRAINT PK_COMPRA_USADO PRIMARY KEY,
ID_CLIENTE INTEGER NOT NULL,
ID_PRODUCTO INTEGER NOT NULL,
NUMERO_SERIE VARCHAR(30) NOT NULL,
MONTO_PAGADO D_MONEDA NOT NULL,
DECLARA_PROCEDENCIA D_BOOLEANO,
ID_USUARIO_REGISTRA INTEGER NOT NULL,
ID_TECNICO_REVISA INTEGER NOT NULL,
ID_TURNO INTEGER NOT NULL,
FECHA D_FECHA_HORA,
CONSTRAINT UQ_COMPRA_USADO_SERIE UNIQUE (NUMERO_SERIE),
CONSTRAINT FK_COMPRA_USADO_CLIENTE
FOREIGN KEY (ID_CLIENTE) REFERENCES CLIENTE (ID_CLIENTE)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_COMPRA_USADO_PRODUCTO
FOREIGN KEY (ID_PRODUCTO) REFERENCES PRODUCTO (ID_PRODUCTO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_COMPRA_USADO_USUARIO_REGISTRA
FOREIGN KEY (ID_USUARIO_REGISTRA) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_COMPRA_USADO_USUARIO_TECNICO
FOREIGN KEY (ID_TECNICO_REVISA) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_COMPRA_USADO_CAJA_TURNO
FOREIGN KEY (ID_TURNO) REFERENCES CAJA_TURNO (ID_TURNO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT CHK_COMPRA_USADO_SERIE CHECK (TRIM(NUMERO_SERIE) <> ''),
CONSTRAINT CHK_COMPRA_USADO_MONTO CHECK (MONTO_PAGADO > 0),
-- "Declaro que el equipo es mio y no es robado": no se compra sin esto.
CONSTRAINT CHK_COMPRA_USADO_PROCEDENCIA CHECK (DECLARA_PROCEDENCIA = TRUE),
-- Separacion de funciones: quien compra no es quien revisa el equipo.
CONSTRAINT CHK_COMPRA_USADO_TECNICO CHECK (ID_TECNICO_REVISA <> ID_USUARIO_REGISTRA)
);
COMMIT;

-- ============================================================
-- PARTE 6: VISTAS (la app lee solo por aqui)
-- ============================================================
--
-- EN CRISTIANO:
--   Una vista es una ventanita que muestra solo lo que se debe ver.
--   ANTES: no habia donde ver el cuadre de la caja, los conteos ni las
--          compras de usados.
--   DESPUES: hay cinco ventanas nuevas. La mas importante es V_CAJA_TURNO:
--          calcula sola cuanto DEBERIA haber en caja.
--   PARA QUE: que la pantalla muestre lo nuevo sin tocar las tablas.
--
-- V_CAJA_TURNO: el cuadre. Solo cuenta EFECTIVO (las tarjetas, Yape y
-- transferencias no estan en el cajon). Las ventas ANULADAS no suman.
-- COALESCE(x, 0) = "si no hay nada, vale 0".
-- DIFERENCIA = contado - esperado. Negativa = falta plata. Vacia = caja abierta.
CREATE VIEW V_CAJA_TURNO AS
SELECT T.ID_TURNO, T.ID_USUARIO, U.NOMBRE_COMPLETO AS CAJERO,
       T.FECHA_APERTURA, T.MONTO_INICIAL, T.ESTADO,
       T.FECHA_CIERRE, T.MONTO_CONTADO,
       T.ID_USUARIO_SUPERVISA, S.NOMBRE_COMPLETO AS SUPERVISOR, T.OBSERVACION,
       COALESCE(V.TOTAL, 0) AS VENTAS_EFECTIVO,
       COALESCE(O.TOTAL, 0) AS SERVICIOS_EFECTIVO,
       COALESCE(C.TOTAL, 0) AS COMPRAS_USADOS,
       CAST(T.MONTO_INICIAL + COALESCE(V.TOTAL, 0) + COALESCE(O.TOTAL, 0)
            - COALESCE(C.TOTAL, 0) AS DECIMAL(12,2)) AS ESPERADO,
       CAST(T.MONTO_CONTADO - (T.MONTO_INICIAL + COALESCE(V.TOTAL, 0)
            + COALESCE(O.TOTAL, 0) - COALESCE(C.TOTAL, 0)) AS DECIMAL(12,2)) AS DIFERENCIA
FROM CAJA_TURNO T
INNER JOIN USUARIO U ON U.ID_USUARIO = T.ID_USUARIO
LEFT JOIN USUARIO S ON S.ID_USUARIO = T.ID_USUARIO_SUPERVISA
-- Ventas emitidas y pagadas en efectivo, por turno.
LEFT JOIN (SELECT VT.ID_TURNO, CAST(SUM(D.SUBTOTAL) AS DECIMAL(12,2)) AS TOTAL
           FROM VENTA VT
           INNER JOIN VENTA_PRODUCTO D ON D.ID_VENTA = VT.ID_VENTA
           WHERE VT.ESTADO = 'EMITIDA' AND VT.METODO_PAGO = 'EFECTIVO'
           GROUP BY VT.ID_TURNO) V ON V.ID_TURNO = T.ID_TURNO
-- Ordenes del taller entregadas y cobradas en efectivo, por turno.
LEFT JOIN (SELECT OS.ID_TURNO_COBRO AS ID_TURNO,
                  CAST(SUM(SV.PRECIO_COBRADO) AS DECIMAL(12,2)) AS TOTAL
           FROM ORDEN_SERVICIO OS
           INNER JOIN ORDEN_SERVICIO_TIPO_SERVICIO SV ON SV.ID_ORDEN = OS.ID_ORDEN
           WHERE OS.ESTADO = 'ENTREGADO' AND OS.METODO_PAGO = 'EFECTIVO'
           GROUP BY OS.ID_TURNO_COBRO) O ON O.ID_TURNO = T.ID_TURNO
-- Lo que se pago a particulares por equipos usados: SALE del cajon.
LEFT JOIN (SELECT CU.ID_TURNO, CAST(SUM(CU.MONTO_PAGADO) AS DECIMAL(12,2)) AS TOTAL
           FROM COMPRA_USADO CU
           GROUP BY CU.ID_TURNO) C ON C.ID_TURNO = T.ID_TURNO;

-- REPORTE: cierres de caja que no cuadraron (falta o sobra plata).
CREATE VIEW V_RPT_DIFERENCIAS_CAJA AS
SELECT ID_TURNO, CAJERO, FECHA_APERTURA, FECHA_CIERRE, ESPERADO, MONTO_CONTADO,
       DIFERENCIA, SUPERVISOR, OBSERVACION
FROM V_CAJA_TURNO
WHERE ESTADO = 'CERRADA' AND DIFERENCIA <> 0;

-- Cabecera de los conteos, con cuantas lineas tienen y cuantas con diferencia.
CREATE VIEW V_CONTEO_INVENTARIO AS
SELECT C.ID_CONTEO, C.FECHA, C.ESTADO,
       C.ID_USUARIO_CUENTA, UC.NOMBRE_COMPLETO AS CONTADOR,
       C.ID_USUARIO_APRUEBA, UA.NOMBRE_COMPLETO AS APROBADOR,
       C.FECHA_APROBACION, C.OBSERVACION,
       COALESCE(L.LINEAS, 0) AS LINEAS,
       COALESCE(L.CON_DIFERENCIA, 0) AS CON_DIFERENCIA
FROM CONTEO_INVENTARIO C
INNER JOIN USUARIO UC ON UC.ID_USUARIO = C.ID_USUARIO_CUENTA
LEFT JOIN USUARIO UA ON UA.ID_USUARIO = C.ID_USUARIO_APRUEBA
LEFT JOIN (SELECT ID_CONTEO, COUNT(*) AS LINEAS,
                  SUM(IIF(DIFERENCIA <> 0, 1, 0)) AS CON_DIFERENCIA
           FROM CONTEO_INVENTARIO_PRODUCTO
           GROUP BY ID_CONTEO) L ON L.ID_CONTEO = C.ID_CONTEO;

-- Lineas de un conteo: producto, lo que decia el sistema y lo que se conto.
CREATE VIEW V_DETALLE_CONTEO AS
SELECT L.ID_CONTEO, L.ID_PRODUCTO, P.CODIGO, P.NOMBRE AS PRODUCTO, P.PLATAFORMA,
       L.STOCK_SISTEMA, L.CANTIDAD_CONTADA, L.DIFERENCIA, L.MOTIVO
FROM CONTEO_INVENTARIO_PRODUCTO L
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = L.ID_PRODUCTO;

-- Compras de usados con el nombre de quien vendio (con DNI) y quien reviso.
CREATE VIEW V_COMPRA_USADO AS
SELECT CU.ID_COMPRA_USADO, CU.FECHA, CU.ID_CLIENTE,
       C.NOMBRES || ' ' || C.APELLIDOS AS VENDEDOR_PARTICULAR, C.DNI,
       CU.ID_PRODUCTO, P.CODIGO, P.NOMBRE AS PRODUCTO, P.PLATAFORMA,
       CU.NUMERO_SERIE, CU.MONTO_PAGADO,
       CU.ID_USUARIO_REGISTRA, UR.NOMBRE_COMPLETO AS REGISTRO,
       CU.ID_TECNICO_REVISA, UT.NOMBRE_COMPLETO AS TECNICO,
       CU.ID_TURNO
FROM COMPRA_USADO CU
INNER JOIN CLIENTE C ON C.ID_CLIENTE = CU.ID_CLIENTE
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = CU.ID_PRODUCTO
INNER JOIN USUARIO UR ON UR.ID_USUARIO = CU.ID_USUARIO_REGISTRA
INNER JOIN USUARIO UT ON UT.ID_USUARIO = CU.ID_TECNICO_REVISA;
COMMIT;

-- ============================================================
-- PARTE 7: PROCEDIMIENTOS
-- ============================================================
--
-- EN CRISTIANO:
--   Un procedimiento es una receta guardada dentro de la base. La app solo
--   puede pedir "haz la receta".
--   ANTES: se podia vender sin tener caja abierta y no habia recetas para
--          caja, conteo ni compra de usados.
--   DESPUES: vender y entregar un servicio exigen caja abierta, y hay seis
--          recetas nuevas.
--   PARA QUE: que las reglas las haga cumplir la base, no solo la pantalla.
--
-- Todas siguen la plantilla de 4 pasos del curso:
--   1) quien lo hace  2) reglas que un CHECK no ve  3) escribir  4) devolver el ID
--
-- Dos procedimientos de F10/F11 se VUELVEN A CREAR (CREATE OR ALTER) con
-- una pieza mas: el turno. V010 y V011 no se editan (BD-MOD-05).
-- SP_CONVERTIR_PEDIDO_EN_VENTA NO se recrea: llama a SP_CREAR_VENTA, asi que
-- hereda la regla del turno sin tocarlo.

SET TERM ^ ;

-- --------------------------------------------------------
-- CAJA (A8)
-- --------------------------------------------------------

-- Abrir la caja del dia con un monto inicial (el sencillo).
-- El indice unico parcial tambien frena dos aperturas a la vez.
CREATE OR ALTER PROCEDURE SP_ABRIR_CAJA (
P_MONTO_INICIAL DECIMAL(12,2)
)
RETURNS (ID_TURNO INTEGER)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
BEGIN
  -- PASO 1: quien lo hace
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- PASO 2: una sola caja abierta por persona
  IF (EXISTS (SELECT 1 FROM CAJA_TURNO
              WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA')) THEN
    EXCEPTION E_CAJA_YA_ABIERTA;

  -- PASO 3 y 4: escribir y devolver el ID del turno
  INSERT INTO CAJA_TURNO (ID_USUARIO, MONTO_INICIAL)
  VALUES (:V_ID_USUARIO, :P_MONTO_INICIAL)
  RETURNING ID_TURNO INTO :ID_TURNO;
END^

-- Cerrar la caja: se cuenta el efectivo y el sistema compara con lo esperado.
--   diferencia hasta S/ 5.00 (en mas o en menos) .... se cierra sola
--   diferencia de mas de S/ 5.00 ..................... exige observacion y
--        un supervisor DISTINTO (P_ID_AUTORIZA, cuya clave verifico el backend)
-- Devuelve el esperado y la diferencia para mostrarlos en pantalla.
CREATE OR ALTER PROCEDURE SP_CERRAR_CAJA (
P_MONTO_CONTADO DECIMAL(12,2),
P_OBSERVACION VARCHAR(200) DEFAULT NULL,
P_ID_AUTORIZA INTEGER DEFAULT NULL
)
RETURNS (ESPERADO DECIMAL(12,2), DIFERENCIA DECIMAL(12,2))
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_TURNO INTEGER;
DECLARE VARIABLE V_AUTORIZA INTEGER;
BEGIN
  -- PASO 1: quien lo hace
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- PASO 2: debe tener una caja abierta; el esperado lo calcula la vista
  SELECT ID_TURNO FROM CAJA_TURNO
  WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA'
  INTO :V_ID_TURNO;
  IF (V_ID_TURNO IS NULL) THEN EXCEPTION E_CAJA_NO_ABIERTA;

  SELECT ESPERADO FROM V_CAJA_TURNO WHERE ID_TURNO = :V_ID_TURNO INTO :ESPERADO;
  DIFERENCIA = P_MONTO_CONTADO - ESPERADO;

  -- Diferencia grande: hace falta explicarla y que la firme otra persona.
  V_AUTORIZA = NULL;
  IF (ABS(DIFERENCIA) > 5) THEN
  BEGIN
    IF (P_OBSERVACION IS NULL OR TRIM(P_OBSERVACION) = '') THEN
      EXCEPTION E_OBSERVACION_REQUERIDA;
    -- Rol supervisor/admin, activo y distinto de quien cierra.
    EXECUTE PROCEDURE SP_VALIDAR_AUTORIZADOR (:P_ID_AUTORIZA, :V_ID_USUARIO);
    V_AUTORIZA = P_ID_AUTORIZA;
  END

  -- PASO 3: cerrar. "AND ESTADO = 'ABIERTA'" evita cerrar dos veces.
  UPDATE CAJA_TURNO SET ESTADO = 'CERRADA', FECHA_CIERRE = CURRENT_TIMESTAMP,
    MONTO_CONTADO = :P_MONTO_CONTADO, ID_USUARIO_SUPERVISA = :V_AUTORIZA,
    OBSERVACION = :P_OBSERVACION
  WHERE ID_TURNO = :V_ID_TURNO AND ESTADO = 'ABIERTA';
  IF (ROW_COUNT = 0) THEN EXCEPTION E_CAJA_NO_ABIERTA;
  -- PASO 4: ESPERADO y DIFERENCIA ya quedaron en los parametros de salida
END^

-- RECREADO (viene de V011): ahora tambien exige caja abierta y guarda el turno.
-- Lo unico nuevo es el bloque "A8". SP_CONVERTIR_PEDIDO_EN_VENTA lo hereda.
CREATE OR ALTER PROCEDURE SP_CREAR_VENTA (
P_ID_CLIENTE INTEGER,
P_METODO_PAGO VARCHAR(13),
P_ACEPTA_POLITICA BOOLEAN DEFAULT NULL
)
RETURNS (ID_VENTA INTEGER, NUMERO_BOLETA VARCHAR(13))
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_TURNO INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- A8: sin caja abierta no se vende (el dinero necesita un turno donde caer).
  SELECT ID_TURNO FROM CAJA_TURNO
  WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA'
  INTO :V_ID_TURNO;
  IF (V_ID_TURNO IS NULL) THEN EXCEPTION E_CAJA_NO_ABIERTA;

  -- A6: el cliente acepto "no se aceptan devoluciones".
  IF (P_ACEPTA_POLITICA IS NOT TRUE) THEN EXCEPTION E_POLITICA_NO_ACEPTADA;

  NUMERO_BOLETA = 'B001-' || LPAD(NEXT VALUE FOR SEQ_BOLETA, 8, '0');

  INSERT INTO VENTA (NUMERO_BOLETA, ID_CLIENTE, ID_USUARIO, METODO_PAGO,
    ACEPTA_POLITICA, ID_TURNO)
  VALUES (:NUMERO_BOLETA, :P_ID_CLIENTE, :V_ID_USUARIO, :P_METODO_PAGO,
    TRUE, :V_ID_TURNO)
  RETURNING ID_VENTA INTO :ID_VENTA;
END^

-- RECREADO (viene de V010): al ENTREGAR una orden se cobra, asi que tambien
-- exige caja abierta y guarda en que turno se cobro. Lo demas queda igual.
CREATE OR ALTER PROCEDURE SP_CAMBIAR_ESTADO_ORDEN (
P_ID_ORDEN INTEGER,
P_NUEVO_ESTADO VARCHAR(13),
P_METODO_PAGO VARCHAR(13)
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_TECNICO INTEGER;
DECLARE VARIABLE V_ESTADO VARCHAR(13);
DECLARE VARIABLE V_DIAGNOSTICO VARCHAR(500);
DECLARE VARIABLE V_ID_TURNO INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  SELECT ID_TECNICO, ESTADO, DIAGNOSTICO FROM ORDEN_SERVICIO
  WHERE ID_ORDEN = :P_ID_ORDEN INTO :V_ID_TECNICO, :V_ESTADO, :V_DIAGNOSTICO;
  IF (V_ESTADO IS NULL) THEN EXCEPTION E_ACCESO_DENEGADO;
  IF (V_ROL = 'TECNICO' AND V_ID_TECNICO <> V_ID_USUARIO) THEN EXCEPTION E_ACCESO_DENEGADO;

  -- Cada linea es un paso permitido: desde, hacia y quien.
  IF (NOT (
       (V_ESTADO = 'RECIBIDO' AND P_NUEVO_ESTADO = 'DIAGNOSTICADO' AND V_ROL IN ('TECNICO', 'ADMIN'))
    OR (V_ESTADO = 'DIAGNOSTICADO' AND P_NUEVO_ESTADO = 'EN_PROCESO')
    OR (V_ESTADO IN ('RECIBIDO', 'DIAGNOSTICADO') AND P_NUEVO_ESTADO = 'CANCELADO')
    OR (V_ESTADO = 'EN_PROCESO' AND P_NUEVO_ESTADO = 'LISTO' AND V_ROL IN ('TECNICO', 'ADMIN'))
    OR (V_ESTADO = 'LISTO' AND P_NUEVO_ESTADO = 'ENTREGADO'
        AND V_ROL IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')
        AND P_METODO_PAGO IS NOT NULL)
  )) THEN EXCEPTION E_TRANSICION_INVALIDA;

  IF (P_NUEVO_ESTADO = 'DIAGNOSTICADO' AND V_DIAGNOSTICO IS NULL) THEN
    EXCEPTION E_DIAGNOSTICO_REQUERIDO;

  -- A8: entregar = cobrar, y el cobro necesita un turno de caja abierto.
  V_ID_TURNO = NULL;
  IF (P_NUEVO_ESTADO = 'ENTREGADO') THEN
  BEGIN
    SELECT ID_TURNO FROM CAJA_TURNO
    WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA'
    INTO :V_ID_TURNO;
    IF (V_ID_TURNO IS NULL) THEN EXCEPTION E_CAJA_NO_ABIERTA;
  END

  -- Fecha, pago y turno solo se llenan al entregar.
  UPDATE ORDEN_SERVICIO SET ESTADO = :P_NUEVO_ESTADO,
    FECHA_ENTREGA = IIF(:P_NUEVO_ESTADO = 'ENTREGADO', CURRENT_TIMESTAMP, NULL),
    METODO_PAGO = IIF(:P_NUEVO_ESTADO = 'ENTREGADO', :P_METODO_PAGO, NULL),
    ID_TURNO_COBRO = :V_ID_TURNO
  WHERE ID_ORDEN = :P_ID_ORDEN;
END^

-- --------------------------------------------------------
-- CONTEO FISICO (A9)
-- --------------------------------------------------------

-- El almacenero empieza un conteo nuevo (queda EN_CURSO).
CREATE OR ALTER PROCEDURE SP_INICIAR_CONTEO
RETURNS (ID_CONTEO INTEGER)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'ALMACENERO') THEN EXCEPTION E_ACCESO_DENEGADO;

  INSERT INTO CONTEO_INVENTARIO (ID_USUARIO_CUENTA)
  VALUES (:V_ID_USUARIO)
  RETURNING ID_CONTEO INTO :ID_CONTEO;
END^

-- El almacenero anota cuantas unidades de un producto conto.
-- La FOTO del stock se toma AQUI, en el momento de contar.
-- UPDATE OR INSERT = "si la linea ya existe, la corrige; si no, la crea"
-- (asi puede recontar un producto sin que se duplique).
CREATE OR ALTER PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO (
P_ID_CONTEO INTEGER,
P_ID_PRODUCTO INTEGER,
P_CONTADA INTEGER,
P_MOTIVO VARCHAR(200) DEFAULT NULL
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_CUENTA INTEGER;
DECLARE VARIABLE V_ESTADO VARCHAR(9);
DECLARE VARIABLE V_STOCK INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'ALMACENERO') THEN EXCEPTION E_ACCESO_DENEGADO;

  -- Solo se cuenta en SU conteo y mientras sigue EN_CURSO.
  SELECT ID_USUARIO_CUENTA, ESTADO FROM CONTEO_INVENTARIO
  WHERE ID_CONTEO = :P_ID_CONTEO INTO :V_CUENTA, :V_ESTADO;
  IF (V_CUENTA IS DISTINCT FROM V_ID_USUARIO) THEN EXCEPTION E_ACCESO_DENEGADO;
  IF (V_ESTADO IS DISTINCT FROM 'EN_CURSO') THEN EXCEPTION E_TRANSICION_INVALIDA;

  SELECT STOCK FROM PRODUCTO WHERE ID_PRODUCTO = :P_ID_PRODUCTO INTO :V_STOCK;
  IF (V_STOCK IS NULL) THEN EXCEPTION E_PRODUCTO_INACTIVO;

  -- Si lo contado no coincide con el sistema, hay que decir por que (el CHECK
  -- de la tabla tambien lo exige, pero aqui el mensaje sale claro).
  IF (P_CONTADA <> V_STOCK AND (P_MOTIVO IS NULL OR TRIM(P_MOTIVO) = '')) THEN
    EXCEPTION E_OBSERVACION_REQUERIDA;

  UPDATE OR INSERT INTO CONTEO_INVENTARIO_PRODUCTO
    (ID_CONTEO, ID_PRODUCTO, STOCK_SISTEMA, CANTIDAD_CONTADA, MOTIVO)
  VALUES (:P_ID_CONTEO, :P_ID_PRODUCTO, :V_STOCK, :P_CONTADA, :P_MOTIVO)
  MATCHING (ID_CONTEO, ID_PRODUCTO);
END^

-- El supervisor aprueba o rechaza el conteo.
--   Si APRUEBA: cada diferencia se suma (o resta) al stock del producto.
--   Si RECHAZA: el stock no se toca.
-- Primero se revisa "quien conto no aprueba" (E_CONTEO_PROPIO) y despues el rol.
--
-- DIFERENCIA CON EL PLAN (se avisa): el plan decia "STOCK = CANTIDAD_CONTADA".
-- Aqui se hace STOCK = STOCK + DIFERENCIA. Si nadie vendio entre el conteo y
-- la aprobacion, da lo mismo. Si SI hubo ventas, esta forma no las "borra", y
-- ademas es la que cuadra con la formula de calidad_datos.sql (suma de ajustes).
CREATE OR ALTER PROCEDURE SP_RESOLVER_CONTEO (
P_ID_CONTEO INTEGER,
P_APROBAR BOOLEAN,
P_OBSERVACION VARCHAR(200) DEFAULT NULL
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_CUENTA INTEGER;
DECLARE VARIABLE V_ESTADO VARCHAR(9);
DECLARE VARIABLE V_ID_PRODUCTO INTEGER;
DECLARE VARIABLE V_DIFERENCIA INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;

  SELECT ID_USUARIO_CUENTA, ESTADO FROM CONTEO_INVENTARIO
  WHERE ID_CONTEO = :P_ID_CONTEO INTO :V_CUENTA, :V_ESTADO;
  IF (V_ESTADO IS DISTINCT FROM 'EN_CURSO') THEN EXCEPTION E_TRANSICION_INVALIDA;

  -- Separacion de funciones: quien conto no lo aprueba.
  IF (V_CUENTA = V_ID_USUARIO) THEN EXCEPTION E_CONTEO_PROPIO;

  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'SUPERVISOR') THEN EXCEPTION E_ACCESO_DENEGADO;

  -- Un conteo vacio no se resuelve; "aprobar" debe ser SI o NO.
  IF (P_APROBAR IS NULL
      OR NOT EXISTS (SELECT 1 FROM CONTEO_INVENTARIO_PRODUCTO
                     WHERE ID_CONTEO = :P_ID_CONTEO)) THEN
    EXCEPTION E_TRANSICION_INVALIDA;

  -- Primero se cierra el conteo (asi no se resuelve dos veces).
  UPDATE CONTEO_INVENTARIO SET ESTADO = IIF(:P_APROBAR, 'APROBADO', 'RECHAZADO'),
    ID_USUARIO_APRUEBA = :V_ID_USUARIO, FECHA_APROBACION = CURRENT_TIMESTAMP,
    OBSERVACION = :P_OBSERVACION
  WHERE ID_CONTEO = :P_ID_CONTEO AND ESTADO = 'EN_CURSO';
  IF (ROW_COUNT = 0) THEN EXCEPTION E_TRANSICION_INVALIDA;

  IF (P_APROBAR) THEN
    FOR SELECT ID_PRODUCTO, DIFERENCIA FROM CONTEO_INVENTARIO_PRODUCTO
        WHERE ID_CONTEO = :P_ID_CONTEO AND DIFERENCIA <> 0
        INTO :V_ID_PRODUCTO, :V_DIFERENCIA
    DO
    BEGIN
      -- "Solo si no queda negativo": si no alcanza, se deshace TODO.
      UPDATE PRODUCTO SET STOCK = STOCK + :V_DIFERENCIA
      WHERE ID_PRODUCTO = :V_ID_PRODUCTO AND STOCK + :V_DIFERENCIA >= 0;
      IF (ROW_COUNT = 0) THEN EXCEPTION E_STOCK_INSUFICIENTE;
    END
END^

-- --------------------------------------------------------
-- COMPRA DE USADOS (A10)
-- --------------------------------------------------------

-- La tienda le compra un equipo usado a una persona. Se paga desde la caja.
-- Reglas (todas miran otras tablas, por eso no son CHECK):
--   - la persona tiene DNI y declara que el equipo es suyo
--   - el producto es de condicion USADO
--   - lo revisa un TECNICO activo
--   - la serie no esta a nombre de OTRA persona (EQUIPO) ni se compro antes
--   - maximo 2 compras por persona (por DNI) en los ultimos 30 dias,
--     contra los "reducidores" que venden equipos robados de a muchos
CREATE OR ALTER PROCEDURE SP_COMPRAR_USADO (
P_ID_CLIENTE INTEGER,
P_ID_PRODUCTO INTEGER,
P_NUMERO_SERIE VARCHAR(30),
P_MONTO DECIMAL(12,2),
P_DECLARA BOOLEAN,
P_ID_TECNICO INTEGER
)
RETURNS (ID_COMPRA_USADO INTEGER)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_TURNO INTEGER;
DECLARE VARIABLE V_DNI CHAR(8);
DECLARE VARIABLE V_CONDICION VARCHAR(6);
DECLARE VARIABLE V_ROL_TECNICO VARCHAR(10);
DECLARE VARIABLE V_SERIE VARCHAR(30);
DECLARE VARIABLE V_RECIENTES INTEGER;
BEGIN
  -- PASO 1: quien lo hace, y con caja abierta (el pago sale de ella)
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  SELECT ID_TURNO FROM CAJA_TURNO
  WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA'
  INTO :V_ID_TURNO;
  IF (V_ID_TURNO IS NULL) THEN EXCEPTION E_CAJA_NO_ABIERTA;

  -- PASO 2: reglas que un CHECK no puede ver
  IF (P_DECLARA IS NOT TRUE) THEN EXCEPTION E_PROCEDENCIA_NO_DECLARADA;

  -- Cliente con DNI (si no existe o no tiene DNI, V_DNI queda vacio).
  SELECT DNI FROM CLIENTE WHERE ID_CLIENTE = :P_ID_CLIENTE INTO :V_DNI;
  IF (V_DNI IS NULL) THEN EXCEPTION E_DNI_REQUERIDO;

  SELECT CONDICION FROM PRODUCTO WHERE ID_PRODUCTO = :P_ID_PRODUCTO INTO :V_CONDICION;
  IF (V_CONDICION IS DISTINCT FROM 'USADO') THEN EXCEPTION E_PRODUCTO_NO_USADO;

  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :P_ID_TECNICO AND ACTIVO INTO :V_ROL_TECNICO;
  IF (V_ROL_TECNICO IS DISTINCT FROM 'TECNICO') THEN EXCEPTION E_NO_ES_TECNICO;

  -- La serie se guarda en MAYUSCULAS y sin espacios sobrantes, para que
  -- "abc123" y "ABC123 " cuenten como la misma.
  V_SERIE = UPPER(TRIM(P_NUMERO_SERIE));
  IF (V_SERIE IS NULL OR V_SERIE = '') THEN EXCEPTION E_SERIE_SOSPECHOSA;

  -- Serie sospechosa: ya figura como equipo de OTRA persona, o ya se compro.
  IF (EXISTS (SELECT 1 FROM EQUIPO
              WHERE UPPER(NUMERO_SERIE) = :V_SERIE AND ID_CLIENTE <> :P_ID_CLIENTE)
      OR EXISTS (SELECT 1 FROM COMPRA_USADO WHERE NUMERO_SERIE = :V_SERIE)) THEN
    EXCEPTION E_SERIE_SOSPECHOSA;

  -- Maximo 2 compras a la misma persona en 30 dias.
  SELECT COUNT(*) FROM COMPRA_USADO
  WHERE ID_CLIENTE = :P_ID_CLIENTE AND FECHA >= DATEADD(-30 DAY TO CURRENT_TIMESTAMP)
  INTO :V_RECIENTES;
  IF (V_RECIENTES >= 2) THEN EXCEPTION E_LIMITE_COMPRAS_USADO;

  -- PASO 3 y 4: escribir, sumar 1 al stock y devolver el ID
  INSERT INTO COMPRA_USADO (ID_CLIENTE, ID_PRODUCTO, NUMERO_SERIE, MONTO_PAGADO,
    DECLARA_PROCEDENCIA, ID_USUARIO_REGISTRA, ID_TECNICO_REVISA, ID_TURNO)
  VALUES (:P_ID_CLIENTE, :P_ID_PRODUCTO, :V_SERIE, :P_MONTO,
    TRUE, :V_ID_USUARIO, :P_ID_TECNICO, :V_ID_TURNO)
  RETURNING ID_COMPRA_USADO INTO :ID_COMPRA_USADO;

  UPDATE PRODUCTO SET STOCK = STOCK + 1 WHERE ID_PRODUCTO = :P_ID_PRODUCTO;
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 8: TRIGGERS DE AUDITORIA
-- ============================================================
--
-- EN CRISTIANO:
--   Un trigger es una camara de seguridad que se enciende sola.
--   ANTES: nada anotaba quien abrio o cerro una caja, quien aprobo un conteo
--          ni quien compro un usado.
--   DESPUES: todo eso queda en AUDITORIA con el usuario que lo hizo.
--   PARA QUE: poder revisar despues quien hizo cada cosa.
SET TERM ^ ;

-- Abrir y cerrar caja. Al cerrar anota cuanto se conto y quien superviso.
CREATE OR ALTER TRIGGER TR_CAJA_TURNO_AUDITORIA FOR CAJA_TURNO
ACTIVE AFTER INSERT OR UPDATE
AS
BEGIN
  IF (INSERTING OR OLD.ESTADO IS DISTINCT FROM NEW.ESTADO) THEN
    INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_ANTERIOR,
      VALOR_NUEVO, ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
    VALUES ('CAJA_TURNO', IIF(INSERTING, 'INSERT', 'UPDATE'), NEW.ID_TURNO,
      'estado=' || COALESCE(OLD.ESTADO, '-'),
      'estado=' || NEW.ESTADO || '; inicial=' || NEW.MONTO_INICIAL
        || '; contado=' || COALESCE(CAST(NEW.MONTO_CONTADO AS VARCHAR(20)), '-')
        || '; supervisa=' || COALESCE(CAST(NEW.ID_USUARIO_SUPERVISA AS VARCHAR(11)), '-'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
      RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
END^

-- Iniciar, aprobar o rechazar un conteo.
CREATE OR ALTER TRIGGER TR_CONTEO_INVENTARIO_AUDITORIA FOR CONTEO_INVENTARIO
ACTIVE AFTER INSERT OR UPDATE
AS
BEGIN
  IF (INSERTING OR OLD.ESTADO IS DISTINCT FROM NEW.ESTADO) THEN
    INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_ANTERIOR,
      VALOR_NUEVO, ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
    VALUES ('CONTEO_INVENTARIO', IIF(INSERTING, 'INSERT', 'UPDATE'), NEW.ID_CONTEO,
      'estado=' || COALESCE(OLD.ESTADO, '-'),
      'estado=' || NEW.ESTADO || '; cuenta=' || NEW.ID_USUARIO_CUENTA
        || '; aprueba=' || COALESCE(CAST(NEW.ID_USUARIO_APRUEBA AS VARCHAR(11)), '-'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
      RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
END^

-- Cada compra de un usado. NO se anota el DNI: queda el ID del cliente.
CREATE OR ALTER TRIGGER TR_COMPRA_USADO_AUDITORIA FOR COMPRA_USADO
ACTIVE AFTER INSERT
AS
BEGIN
  INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_NUEVO,
    ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
  VALUES ('COMPRA_USADO', 'INSERT', NEW.ID_COMPRA_USADO,
    'cliente=' || NEW.ID_CLIENTE || '; producto=' || NEW.ID_PRODUCTO
      || '; serie=' || NEW.NUMERO_SERIE || '; monto=' || NEW.MONTO_PAGADO
      || '; tecnico=' || NEW.ID_TECNICO_REVISA,
    RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP'),
    RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
    RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 9: PERMISOS (GRANT)
-- ============================================================
--
-- EN CRISTIANO:
--   Un permiso es una llave: dice quien puede abrir que puerta.
--   ANTES: nadie tenia llave de lo nuevo.
--   DESPUES: la app interna usa las vistas y recetas nuevas; el reporte de
--          diferencias de caja es solo del pool de reportes; cada trigger
--          puede escribir en la auditoria.
--   Los procedimientos recreados (SP_CREAR_VENTA y SP_CAMBIAR_ESTADO_ORDEN)
--   CONSERVAN su permiso.
GRANT SELECT ON V_CAJA_TURNO TO ROLE R_APP_INTERNA;
GRANT SELECT ON V_CONTEO_INVENTARIO TO ROLE R_APP_INTERNA;
GRANT SELECT ON V_DETALLE_CONTEO TO ROLE R_APP_INTERNA;
GRANT SELECT ON V_COMPRA_USADO TO ROLE R_APP_INTERNA;
GRANT SELECT ON V_RPT_DIFERENCIAS_CAJA TO ROLE R_REPORTES;
GRANT EXECUTE ON PROCEDURE SP_ABRIR_CAJA TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_CERRAR_CAJA TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_INICIAR_CONTEO TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_RESOLVER_CONTEO TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_COMPRAR_USADO TO ROLE R_APP_INTERNA;
GRANT INSERT ON AUDITORIA TO TRIGGER TR_CAJA_TURNO_AUDITORIA;
GRANT INSERT ON AUDITORIA TO TRIGGER TR_CONTEO_INVENTARIO_AUDITORIA;
GRANT INSERT ON AUDITORIA TO TRIGGER TR_COMPRA_USADO_AUDITORIA;
COMMIT;

-- ============================================================
-- PARTE 10: DOS PRODUCTOS USADOS DE EJEMPLO
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: los usados que ya existen (CON003, CON006...) tienen stock y
--          historia; no sirven para probar la compra desde cero.
--   DESPUES: hay dos productos USADO nuevos, con stock 0. Al comprar un
--          equipo, su stock sube a 1.
--   PARA QUE: probar la compra de usados sin ensuciar los datos viejos.
INSERT INTO PRODUCTO (CODIGO, NOMBRE, CATEGORIA, PLATAFORMA, CONDICION, PRECIO_COMPRA, PRECIO_VENTA, PRECIO_OFERTA)
VALUES ('CON010', 'PlayStation 5 Disc 825GB usada', 'CONSOLA', 'PS5', 'USADO', 1200.00, 1699.00, NULL);
INSERT INTO PRODUCTO (CODIGO, NOMBRE, CATEGORIA, PLATAFORMA, CONDICION, PRECIO_COMPRA, PRECIO_VENTA, PRECIO_OFERTA)
VALUES ('MAN009', 'Mando DualSense usado', 'MANDO', 'PS5', 'USADO', 150.00, 229.00, NULL);
COMMIT;

-- ============================================================
-- PARTE 11: DICCIONARIO (COMMENT ON, nunca se quitan)
-- ============================================================
--
-- EN CRISTIANO:
--   Son etiquetas con explicacion pegadas en cada cosa nueva, como el
--   rotulo de una caja. Sirven para el diccionario de datos del PDF.
COMMENT ON DOMAIN D_ESTADO_CAJA IS 'Estado de un turno de caja: ABIERTA o CERRADA';
COMMENT ON DOMAIN D_ESTADO_CONTEO IS 'Estado de un conteo: EN_CURSO, APROBADO o RECHAZADO';

COMMENT ON COLUMN VENTA.ID_TURNO IS 'Turno de caja donde se cobro; vacio solo en las ventas anteriores a la v1.1';
COMMENT ON COLUMN ORDEN_SERVICIO.ID_TURNO_COBRO IS 'Turno de caja donde se cobro al entregar; vacio si aun no se entrega';

COMMENT ON TABLE CAJA_TURNO IS 'Turno de caja de un cajero: apertura con sencillo y cierre con el efectivo contado';
COMMENT ON COLUMN CAJA_TURNO.ID_TURNO IS 'Numero del turno';
COMMENT ON COLUMN CAJA_TURNO.ID_USUARIO IS 'Cajero que abrio la caja';
COMMENT ON COLUMN CAJA_TURNO.FECHA_APERTURA IS 'Cuando se abrio la caja';
COMMENT ON COLUMN CAJA_TURNO.MONTO_INICIAL IS 'Sencillo con el que empieza el turno';
COMMENT ON COLUMN CAJA_TURNO.ESTADO IS 'ABIERTA o CERRADA';
COMMENT ON COLUMN CAJA_TURNO.FECHA_CIERRE IS 'Cuando se cerro; vacio mientras esta abierta';
COMMENT ON COLUMN CAJA_TURNO.MONTO_CONTADO IS 'Efectivo contado al cerrar; vacio mientras esta abierta';
COMMENT ON COLUMN CAJA_TURNO.ID_USUARIO_SUPERVISA IS 'Supervisor que firmo un cierre con diferencia mayor a S/ 5.00; nunca el cajero';
COMMENT ON COLUMN CAJA_TURNO.OBSERVACION IS 'Explicacion de la diferencia de caja';

COMMENT ON TABLE CONTEO_INVENTARIO IS 'Conteo fisico del inventario: lo cuenta el almacenero y lo aprueba un supervisor';
COMMENT ON COLUMN CONTEO_INVENTARIO.ID_CONTEO IS 'Numero del conteo';
COMMENT ON COLUMN CONTEO_INVENTARIO.ID_USUARIO_CUENTA IS 'Almacenero que hizo el conteo';
COMMENT ON COLUMN CONTEO_INVENTARIO.FECHA IS 'Cuando se inicio el conteo';
COMMENT ON COLUMN CONTEO_INVENTARIO.ESTADO IS 'EN_CURSO, APROBADO o RECHAZADO';
COMMENT ON COLUMN CONTEO_INVENTARIO.ID_USUARIO_APRUEBA IS 'Supervisor que resolvio; nunca quien conto; vacio mientras esta en curso';
COMMENT ON COLUMN CONTEO_INVENTARIO.FECHA_APROBACION IS 'Cuando se resolvio; vacio mientras esta en curso';
COMMENT ON COLUMN CONTEO_INVENTARIO.OBSERVACION IS 'Comentario del supervisor al resolver';

COMMENT ON TABLE CONTEO_INVENTARIO_PRODUCTO IS 'Linea de un conteo: lo que decia el sistema y lo que se conto de un producto';
COMMENT ON COLUMN CONTEO_INVENTARIO_PRODUCTO.ID_CONTEO IS 'Conteo al que pertenece la linea';
COMMENT ON COLUMN CONTEO_INVENTARIO_PRODUCTO.ID_PRODUCTO IS 'Producto contado';
COMMENT ON COLUMN CONTEO_INVENTARIO_PRODUCTO.STOCK_SISTEMA IS 'Foto del stock del sistema en el momento de contar';
COMMENT ON COLUMN CONTEO_INVENTARIO_PRODUCTO.CANTIDAD_CONTADA IS 'Unidades que el almacenero conto';
COMMENT ON COLUMN CONTEO_INVENTARIO_PRODUCTO.DIFERENCIA IS 'Calculada: contado menos sistema; positiva = sobra, negativa = falta';
COMMENT ON COLUMN CONTEO_INVENTARIO_PRODUCTO.MOTIVO IS 'Por que hay diferencia; obligatorio si la hay';

COMMENT ON TABLE COMPRA_USADO IS 'Compra de un equipo usado a una persona: DNI, serie, declaracion y revision del tecnico';
COMMENT ON COLUMN COMPRA_USADO.ID_COMPRA_USADO IS 'Numero de la compra';
COMMENT ON COLUMN COMPRA_USADO.ID_CLIENTE IS 'Persona que vendio el equipo; debe tener DNI';
COMMENT ON COLUMN COMPRA_USADO.ID_PRODUCTO IS 'Producto USADO que se compro';
COMMENT ON COLUMN COMPRA_USADO.NUMERO_SERIE IS 'Serie del equipo; no se compra dos veces la misma';
COMMENT ON COLUMN COMPRA_USADO.MONTO_PAGADO IS 'Soles pagados a la persona; salen de la caja';
COMMENT ON COLUMN COMPRA_USADO.DECLARA_PROCEDENCIA IS 'La persona declara que el equipo es suyo y no es robado; siempre verdadero';
COMMENT ON COLUMN COMPRA_USADO.ID_USUARIO_REGISTRA IS 'Vendedor o supervisor que registro y pago';
COMMENT ON COLUMN COMPRA_USADO.ID_TECNICO_REVISA IS 'Tecnico que reviso el equipo; distinto de quien registra';
COMMENT ON COLUMN COMPRA_USADO.ID_TURNO IS 'Turno de caja del que salio el pago';
COMMENT ON COLUMN COMPRA_USADO.FECHA IS 'Cuando se registro la compra';

COMMENT ON VIEW V_CAJA_TURNO IS 'Turnos de caja con lo esperado (inicial + efectivo cobrado - usados pagados) y la diferencia';
COMMENT ON VIEW V_RPT_DIFERENCIAS_CAJA IS 'Cierres de caja que no cuadraron';
COMMENT ON VIEW V_CONTEO_INVENTARIO IS 'Conteos con cantidad de lineas y de lineas con diferencia';
COMMENT ON VIEW V_DETALLE_CONTEO IS 'Lineas de un conteo con el producto';
COMMENT ON VIEW V_COMPRA_USADO IS 'Compras de usados con la persona, el producto, la serie y el tecnico';

COMMENT ON PROCEDURE SP_ABRIR_CAJA IS 'Abre la caja del usuario con un monto inicial; una sola abierta por persona';
COMMENT ON PROCEDURE SP_CERRAR_CAJA IS 'Cierra la caja con el efectivo contado; si la diferencia pasa de S/ 5.00 exige observacion y supervisor';
COMMENT ON PROCEDURE SP_INICIAR_CONTEO IS 'El almacenero empieza un conteo fisico';
COMMENT ON PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO IS 'El almacenero anota lo contado de un producto y se guarda la foto del stock';
COMMENT ON PROCEDURE SP_RESOLVER_CONTEO IS 'Un supervisor aprueba (ajusta el stock) o rechaza el conteo; nunca quien conto';
COMMENT ON PROCEDURE SP_COMPRAR_USADO IS 'Compra un equipo usado a una persona con DNI; revisa serie, limite de 2 en 30 dias y tecnico';
COMMIT;

-- ============================================================
-- PARTE 12: ANOTAR ESTA VERSION Y CONFIRMAR
-- ============================================================
--
-- EN CRISTIANO:
--   Es firmar el cuaderno: "hoy se hizo la version 12".
--   ANTES: el cuaderno llegaba hasta V011.
--   DESPUES: dice tambien V012. COMMIT es guardar todo para siempre.
INSERT INTO SCHEMA_VERSION (VERSION, DESCRIPCION)
VALUES ('V012', 'Caja, conteo fisico y compra de usados');

COMMIT;
