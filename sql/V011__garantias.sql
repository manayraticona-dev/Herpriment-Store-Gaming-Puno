-- Herpriment Store - V011: prueba al entregar, politica y garantias (version 1.1.0, fase F11)
--
-- QUE HACE:
--   (A6) Obliga a probar consolas y mandos frente al cliente y a que el
--        cliente acepte la politica "No se aceptan devoluciones".
--   (A7) Crea los reclamos de garantia: 30 dias, solo productos NUEVOS y
--        FISICOS, solo por falla de fabrica, y se resuelve con un CAMBIO
--        por otro igual. Nunca se devuelve dinero.
--
-- POR QUE ASI (criterios del PDF):
--   BD-MOD-01 (tabla nueva en 3FN), BD-MOD-02 (llaves y restricciones),
--   BD-MOD-06 (nulos justificados), BD-MOD-05 (V010 NO se edita; esto es
--   un archivo nuevo), FUN-01 y FUN-02 (flujo completo).
--
-- COMO EXPLICARLO:
--   "No hay devoluciones por arrepentimiento porque el producto se prueba
--    frente al cliente y queda registrado. Si hay garantia de 30 dias por
--    falla de fabrica en productos nuevos, como pide el Codigo de Proteccion
--    al Consumidor, y el reclamo se ata a la linea exacta de la boleta con
--    una llave foranea compuesta."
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
--   ANTES: no existia el concepto de "reclamo de garantia".
--   DESPUES: hay dos listas cerradas (los estados de un reclamo y los motivos
--          por los que se rechaza) y cuatro carteles de STOP nuevos.
--   PARA QUE: que el reclamo solo pueda tener valores que tienen sentido, y
--          que el sistema explique POR QUE no se puede.
--
-- Estados del reclamo, en orden:
--   RECIBIDO  -> el vendedor lo anoto, falta que el tecnico lo mire.
--   PROCEDE   -> el tecnico confirmo falla de fabrica.
--   RECHAZADO -> el tecnico dijo que no es falla de fabrica (con motivo).
--   CAMBIADO  -> el supervisor autorizo y se entrego otro igual.
CREATE DOMAIN D_ESTADO_GARANTIA AS VARCHAR(9)
CHECK (VALUE IN ('RECIBIDO','PROCEDE','RECHAZADO','CAMBIADO'));

CREATE DOMAIN D_MOTIVO_RECHAZO AS VARCHAR(14)
CHECK (VALUE IN ('MAL_USO','SIN_FALLA','FUERA_DE_PLAZO','SIN_GARANTIA'));

CREATE EXCEPTION E_PRUEBA_REQUERIDA 'Las consolas y los mandos deben probarse frente al cliente antes de venderlos.';
CREATE EXCEPTION E_POLITICA_NO_ACEPTADA 'El cliente debe aceptar la politica: no se aceptan devoluciones.';
CREATE EXCEPTION E_GARANTIA_NO_APLICA 'Este producto no tiene garantia: solo aplica a productos nuevos y fisicos de una venta vigente.';
CREATE EXCEPTION E_GARANTIA_VENCIDA 'La garantia de 30 dias ya vencio.';
COMMIT;

-- ============================================================
-- PARTE 2: COLUMNAS NUEVAS EN TABLAS QUE YA EXISTEN
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: la boleta no decia si el cliente acepto la politica, ni la linea
--          decia si el producto se probo.
--   DESPUES: hay dos casilleros nuevos con SI/NO. Las ventas viejas quedan
--          en NO (porque en esa epoca no se pedia). Las nuevas siempre SI.
--   PARA QUE: dejar constancia escrita de que el cliente fue informado y vio
--          el producto funcionando.
--
-- Son D_BOOLEANO (verdadero/falso, nunca vacio, por defecto FALSE), asi que
-- no hay nulos que justificar (BD-MOD-06).
--
-- LIMITE HONESTO: la base no puede obligar con un CHECK a que "toda venta
-- nueva tenga la politica aceptada", porque no distingue ventas viejas de
-- nuevas (eso llega en la F12 con ID_TURNO). Por ahora lo exige el
-- procedimiento SP_CREAR_VENTA. En la F12 se agrega el CHECK.
ALTER TABLE VENTA ADD ACEPTA_POLITICA D_BOOLEANO;
ALTER TABLE VENTA_PRODUCTO ADD PROBADO D_BOOLEANO;
COMMIT;

-- ============================================================
-- PARTE 3: TABLA NUEVA RECLAMO_GARANTIA
-- ============================================================
--
-- EN CRISTIANO:
--   Es la hoja donde se anota cada reclamo: que se rompio, quien lo recibio,
--   que dijo el tecnico y quien autorizo el cambio.
--   ANTES: no habia donde guardar un reclamo.
--   DESPUES: hay una tabla, y cada reclamo apunta a UNA linea de UNA boleta.
--
-- MINI-LECCION: llave foranea COMPUESTA
--   QUE ES: una llave foranea hecha con DOS columnas a la vez.
--   POR QUE: la linea de una boleta se identifica con (ID_VENTA, ID_PRODUCTO)
--     (esa es la llave primaria de VENTA_PRODUCTO). Si el reclamo apuntara
--     solo al producto, se podria reclamar algo que esa boleta nunca incluyo.
--   COMO EXPLICARLO: "el reclamo no puede nombrar un producto que no estaba
--     en esa boleta; la base lo rechaza sola".
--
-- MINI-LECCION: 3FN (tercera forma normal)
--   La tabla NO repite al cliente ni el nombre del producto: se obtienen
--   desde la linea de la boleta. Tampoco guarda los dias restantes de
--   garantia: se calculan en la vista.
--
-- NULOS JUSTIFICADOS (BD-MOD-06): ID_TECNICO, DIAGNOSTICO, MOTIVO_RECHAZO,
-- ID_USUARIO_AUTORIZA y FECHA_CIERRE estan vacios mientras el reclamo no
-- llega a esa etapa. El CHECK CHK_RECLAMO_GARANTIA_ESTADO dice EXACTAMENTE
-- cuando cada uno debe estar lleno o vacio.
CREATE TABLE RECLAMO_GARANTIA(
ID_RECLAMO INTEGER GENERATED BY DEFAULT AS IDENTITY
CONSTRAINT PK_RECLAMO_GARANTIA PRIMARY KEY,
ID_VENTA INTEGER NOT NULL,
ID_PRODUCTO INTEGER NOT NULL,
FALLA_REPORTADA VARCHAR(300) NOT NULL,
ID_USUARIO_RECIBE INTEGER NOT NULL,
ID_TECNICO INTEGER,
DIAGNOSTICO VARCHAR(500),
ESTADO D_ESTADO_GARANTIA DEFAULT 'RECIBIDO' NOT NULL,
MOTIVO_RECHAZO D_MOTIVO_RECHAZO,
ID_USUARIO_AUTORIZA INTEGER,
FECHA_RECLAMO D_FECHA_HORA,
FECHA_CIERRE TIMESTAMP WITH TIME ZONE,
-- La llave foranea compuesta (dos columnas) hacia la linea de la boleta.
CONSTRAINT FK_RECLAMO_GARANTIA_VENTA_PRODUCTO
FOREIGN KEY (ID_VENTA, ID_PRODUCTO) REFERENCES VENTA_PRODUCTO (ID_VENTA, ID_PRODUCTO)
ON DELETE NO ACTION ON UPDATE CASCADE,
-- Tres papeles distintos que juega USUARIO: recibe, diagnostica y autoriza.
CONSTRAINT FK_RECLAMO_GARANTIA_USUARIO_RECIBE
FOREIGN KEY (ID_USUARIO_RECIBE) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_RECLAMO_GARANTIA_USUARIO_TECNICO
FOREIGN KEY (ID_TECNICO) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT FK_RECLAMO_GARANTIA_USUARIO_AUTORIZA
FOREIGN KEY (ID_USUARIO_AUTORIZA) REFERENCES USUARIO (ID_USUARIO)
ON DELETE NO ACTION ON UPDATE CASCADE,
CONSTRAINT CHK_RECLAMO_GARANTIA_FALLA
CHECK (TRIM(FALLA_REPORTADA) <> ''),
-- Cada estado dice que casilleros estan llenos y cuales vacios.
CONSTRAINT CHK_RECLAMO_GARANTIA_ESTADO
CHECK ((ESTADO = 'RECIBIDO' AND ID_TECNICO IS NULL AND DIAGNOSTICO IS NULL
        AND MOTIVO_RECHAZO IS NULL AND ID_USUARIO_AUTORIZA IS NULL
        AND FECHA_CIERRE IS NULL)
    OR (ESTADO = 'PROCEDE' AND ID_TECNICO IS NOT NULL AND DIAGNOSTICO IS NOT NULL
        AND MOTIVO_RECHAZO IS NULL AND ID_USUARIO_AUTORIZA IS NULL
        AND FECHA_CIERRE IS NULL)
    OR (ESTADO = 'RECHAZADO' AND ID_TECNICO IS NOT NULL AND DIAGNOSTICO IS NOT NULL
        AND MOTIVO_RECHAZO IS NOT NULL AND ID_USUARIO_AUTORIZA IS NULL
        AND FECHA_CIERRE IS NOT NULL)
    OR (ESTADO = 'CAMBIADO' AND ID_TECNICO IS NOT NULL AND DIAGNOSTICO IS NOT NULL
        AND MOTIVO_RECHAZO IS NULL AND ID_USUARIO_AUTORIZA IS NOT NULL
        AND FECHA_CIERRE IS NOT NULL)),
-- Separacion de funciones: quien autoriza el cambio NO es el tecnico.
-- (OJO: el plan decia "IS DISTINCT FROM", pero con dos vacios eso da FALSO
--  y rechazaria todo reclamo nuevo. Con "IS NULL OR <>" queda bien.)
CONSTRAINT CHK_RECLAMO_GARANTIA_AUTORIZA
CHECK (ID_USUARIO_AUTORIZA IS NULL OR ID_USUARIO_AUTORIZA <> ID_TECNICO)
);
COMMIT;

-- ============================================================
-- PARTE 4: VISTAS (la app lee solo por aqui)
-- ============================================================
--
-- EN CRISTIANO:
--   Una vista es una ventanita que muestra solo lo que se debe ver.
--   ANTES: las ventanas de la boleta no decian nada de prueba ni politica.
--   DESPUES: se agregan esos datos y nacen dos ventanas nuevas: la lista
--          de reclamos (con los dias de garantia que le quedan) y un
--          reporte de reclamos por producto.
--   PARA QUE: que la pantalla muestre lo nuevo sin tocar las tablas.
--
-- Las dos vistas de la boleta: se agrega una columna al final.
CREATE OR ALTER VIEW V_VENTA_RESUMEN AS
SELECT V.ID_VENTA, V.NUMERO_BOLETA, V.FECHA, V.ID_CLIENTE, C.DNI,
       C.NOMBRES || ' ' || C.APELLIDOS AS CLIENTE,
       V.ID_USUARIO, U.NOMBRE_COMPLETO AS VENDEDOR, V.METODO_PAGO, V.ESTADO,
       V.FECHA_ANULACION, V.MOTIVO_ANULACION,
       COALESCE(T.TOTAL, 0) AS TOTAL,
       CAST(COALESCE(T.TOTAL, 0) / 1.18 AS DECIMAL(12,2)) AS OP_GRAVADA,
       COALESCE(T.TOTAL, 0) - CAST(COALESCE(T.TOTAL, 0) / 1.18 AS DECIMAL(12,2)) AS IGV,
       V.ID_USUARIO_AUTORIZA_ANULACION,
       A.NOMBRE_COMPLETO AS AUTORIZO_ANULACION,
       V.ACEPTA_POLITICA
FROM VENTA V
INNER JOIN CLIENTE C ON C.ID_CLIENTE = V.ID_CLIENTE
INNER JOIN USUARIO U ON U.ID_USUARIO = V.ID_USUARIO
LEFT JOIN USUARIO A ON A.ID_USUARIO = V.ID_USUARIO_AUTORIZA_ANULACION
LEFT JOIN (SELECT ID_VENTA, CAST(SUM(SUBTOTAL) AS DECIMAL(12,2)) AS TOTAL
           FROM VENTA_PRODUCTO
           GROUP BY ID_VENTA) T ON T.ID_VENTA = V.ID_VENTA;

-- Lineas de la boleta: ahora dicen si se probo, y de que tipo y estado es
-- el producto (la pantalla de garantias lo usa para saber si aplica).
CREATE OR ALTER VIEW V_DETALLE_VENTA AS
SELECT D.ID_VENTA, D.ID_PRODUCTO, P.CODIGO, P.NOMBRE, P.PLATAFORMA,
       D.CANTIDAD, D.PRECIO_UNITARIO, D.DESCUENTO, D.SUBTOTAL,
       D.ID_USUARIO_AUTORIZA, A.NOMBRE_COMPLETO AS AUTORIZO_DESCUENTO,
       D.PROBADO, P.CATEGORIA, P.CONDICION, P.FORMATO
FROM VENTA_PRODUCTO D
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = D.ID_PRODUCTO
LEFT JOIN USUARIO A ON A.ID_USUARIO = D.ID_USUARIO_AUTORIZA;

-- Lista de reclamos. Los dias restantes SE CALCULAN (no se guardan, 3FN):
-- 30 menos los dias que pasaron desde la venta.
-- DATEDIFF(DAY FROM fecha1 TO fecha2) = cuantos dias hay de una a otra.
CREATE VIEW V_RECLAMO_GARANTIA AS
SELECT R.ID_RECLAMO, R.ID_VENTA, R.ID_PRODUCTO, VT.NUMERO_BOLETA,
       C.NOMBRES || ' ' || C.APELLIDOS AS CLIENTE, C.DNI,
       P.CODIGO, P.NOMBRE AS PRODUCTO, P.PLATAFORMA,
       R.FALLA_REPORTADA, R.ESTADO, R.DIAGNOSTICO, R.MOTIVO_RECHAZO,
       R.ID_USUARIO_RECIBE, UR.NOMBRE_COMPLETO AS RECIBIO,
       R.ID_TECNICO, UT.NOMBRE_COMPLETO AS TECNICO,
       R.ID_USUARIO_AUTORIZA, UA.NOMBRE_COMPLETO AS AUTORIZO,
       R.FECHA_RECLAMO, R.FECHA_CIERRE,
       30 - DATEDIFF(DAY FROM CAST(VT.FECHA AS DATE) TO CURRENT_DATE) AS DIAS_GARANTIA_RESTANTES
FROM RECLAMO_GARANTIA R
INNER JOIN VENTA VT ON VT.ID_VENTA = R.ID_VENTA
INNER JOIN CLIENTE C ON C.ID_CLIENTE = VT.ID_CLIENTE
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = R.ID_PRODUCTO
INNER JOIN USUARIO UR ON UR.ID_USUARIO = R.ID_USUARIO_RECIBE
LEFT JOIN USUARIO UT ON UT.ID_USUARIO = R.ID_TECNICO
LEFT JOIN USUARIO UA ON UA.ID_USUARIO = R.ID_USUARIO_AUTORIZA;

-- REPORTE: reclamos por producto y como terminaron.
-- IIF(condicion, 1, 0) sumado = "cuantos cumplen la condicion".
CREATE VIEW V_RPT_GARANTIAS AS
SELECT P.ID_PRODUCTO, P.CODIGO, P.NOMBRE AS PRODUCTO, P.PLATAFORMA,
       COUNT(*) AS RECLAMOS,
       SUM(IIF(R.ESTADO IN ('RECIBIDO', 'PROCEDE'), 1, 0)) AS EN_TRAMITE,
       SUM(IIF(R.ESTADO = 'RECHAZADO', 1, 0)) AS RECHAZADOS,
       SUM(IIF(R.ESTADO = 'CAMBIADO', 1, 0)) AS CAMBIADOS
FROM RECLAMO_GARANTIA R
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = R.ID_PRODUCTO
GROUP BY P.ID_PRODUCTO, P.CODIGO, P.NOMBRE, P.PLATAFORMA;
COMMIT;

-- ============================================================
-- PARTE 5: PROCEDIMIENTOS
-- ============================================================
--
-- EN CRISTIANO:
--   Un procedimiento es una receta guardada dentro de la base. La app solo
--   puede pedir "haz la receta".
--   ANTES: se podia vender una consola sin probarla y sin decirle nada al
--          cliente. No habia receta para reclamos.
--   DESPUES: vender exige la politica aceptada, y consolas y mandos exigen
--          "probado". Hay tres recetas nuevas: crear el reclamo, que el
--          tecnico diagnostique y que el supervisor autorice el cambio.
--   PARA QUE: que las reglas las haga cumplir la base, no solo la pantalla.
--
-- MINI-LECCION: parametro con DEFAULT
--   QUE ES: un parametro que puede omitirse; entonces vale lo que diga DEFAULT.
--   POR QUE LO USAMOS: los parametros nuevos van AL FINAL con DEFAULT NULL.
--     Asi el codigo viejo no se rompe de golpe (aunque, si no los envia, el
--     procedimiento responde con el cartel de STOP correspondiente).
--   (Esto cambia el orden que decia el plan: P_PROBADO va despues de
--    P_ID_AUTORIZA para no mover los parametros que ya existen.)
--
-- ORDEN: primero SP_CREAR_VENTA, porque SP_CONVERTIR_PEDIDO_EN_VENTA la usa.
-- SI da error "object is in use": avisame; el plan B es soltar y recrear
-- SP_CONVERTIR_PEDIDO_EN_VENTA.

SET TERM ^ ;

-- La cabecera de la boleta. NUEVO: P_ACEPTA_POLITICA. Sin SI, no hay venta.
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
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- A6: el cliente acepto "no se aceptan devoluciones".
  -- "IS NOT TRUE" cubre tanto FALSE como vacio.
  IF (P_ACEPTA_POLITICA IS NOT TRUE) THEN EXCEPTION E_POLITICA_NO_ACEPTADA;

  -- LPAD rellena con ceros: B001-00000001
  NUMERO_BOLETA = 'B001-' || LPAD(NEXT VALUE FOR SEQ_BOLETA, 8, '0');

  INSERT INTO VENTA (NUMERO_BOLETA, ID_CLIENTE, ID_USUARIO, METODO_PAGO, ACEPTA_POLITICA)
  VALUES (:NUMERO_BOLETA, :P_ID_CLIENTE, :V_ID_USUARIO, :P_METODO_PAGO, TRUE)
  RETURNING ID_VENTA INTO :ID_VENTA;
END^

-- Una linea de la boleta. NUEVO (A6): P_PROBADO. Consola o mando sin probar
-- = no se vende. Lo demas (descuentos, prueba de 30 dias) queda igual que en V010.
CREATE OR ALTER PROCEDURE SP_AGREGAR_DETALLE_VENTA (
P_ID_VENTA INTEGER,
P_ID_PRODUCTO INTEGER,
P_CANTIDAD INTEGER,
P_DESCUENTO DECIMAL(12,2),
P_ID_AUTORIZA INTEGER DEFAULT NULL,
P_PROBADO BOOLEAN DEFAULT NULL
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_EN_PRUEBA_HASTA DATE;
DECLARE VARIABLE V_ESTADO VARCHAR(7);
DECLARE VARIABLE V_PRECIO DECIMAL(12,2);
DECLARE VARIABLE V_ACTIVO BOOLEAN;
DECLARE VARIABLE V_CATEGORIA VARCHAR(12);
DECLARE VARIABLE V_DESCUENTO DECIMAL(12,2);
DECLARE VARIABLE V_AUTORIZA INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL, EN_PRUEBA_HASTA FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO
  INTO :V_ROL, :V_EN_PRUEBA_HASTA;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  SELECT ESTADO FROM VENTA WHERE ID_VENTA = :P_ID_VENTA INTO :V_ESTADO;
  IF (V_ESTADO IS DISTINCT FROM 'EMITIDA') THEN EXCEPTION E_VENTA_YA_ANULADA;

  SELECT COALESCE(PRECIO_OFERTA, PRECIO_VENTA), ACTIVO, CATEGORIA FROM PRODUCTO
  WHERE ID_PRODUCTO = :P_ID_PRODUCTO INTO :V_PRECIO, :V_ACTIVO, :V_CATEGORIA;
  IF (V_ACTIVO IS NOT TRUE) THEN EXCEPTION E_PRODUCTO_INACTIVO;

  -- A6: las consolas y los mandos se prueban frente al cliente.
  IF (V_CATEGORIA IN ('CONSOLA', 'MANDO') AND P_PROBADO IS NOT TRUE) THEN
    EXCEPTION E_PRUEBA_REQUERIDA;

  V_DESCUENTO = COALESCE(P_DESCUENTO, 0);

  -- Mas del 20 por ciento: nunca, ni con supervisor.
  IF (V_DESCUENTO > V_PRECIO * 0.20) THEN EXCEPTION E_DESCUENTO_EXCEDE_TOPE;

  -- Trabajador en prueba: ningun descuento.
  IF (V_DESCUENTO > 0 AND V_EN_PRUEBA_HASTA IS NOT NULL
      AND V_EN_PRUEBA_HASTA >= CURRENT_DATE) THEN
    EXCEPTION E_EN_PERIODO_PRUEBA;

  -- Entre 10 y 20 por ciento: hace falta un supervisor distinto de uno mismo.
  V_AUTORIZA = NULL;
  IF (V_DESCUENTO > V_PRECIO * 0.10) THEN
  BEGIN
    IF (P_ID_AUTORIZA IS NULL) THEN EXCEPTION E_DESCUENTO_REQUIERE_AUTORIZACION;
    EXECUTE PROCEDURE SP_VALIDAR_AUTORIZADOR (:P_ID_AUTORIZA, :V_ID_USUARIO);
    V_AUTORIZA = P_ID_AUTORIZA;
  END

  -- CONCURRENCIA: "resta solo si alcanza". Si dos cajeros venden la
  -- ultima unidad a la vez, solo uno lo logra.
  UPDATE PRODUCTO SET STOCK = STOCK - :P_CANTIDAD
  WHERE ID_PRODUCTO = :P_ID_PRODUCTO AND STOCK >= :P_CANTIDAD;
  IF (ROW_COUNT = 0) THEN EXCEPTION E_STOCK_INSUFICIENTE;

  INSERT INTO VENTA_PRODUCTO (ID_VENTA, ID_PRODUCTO, CANTIDAD, PRECIO_UNITARIO,
    DESCUENTO, ID_USUARIO_AUTORIZA, PROBADO)
  VALUES (:P_ID_VENTA, :P_ID_PRODUCTO, :P_CANTIDAD, :V_PRECIO, :V_DESCUENTO,
    :V_AUTORIZA, COALESCE(:P_PROBADO, FALSE));
END^

-- Convertir un pedido web en venta (el cliente lo recoge en tienda).
-- NUEVO: P_ACEPTA_POLITICA y P_PROBADO. Aqui P_PROBADO vale para TODAS las
-- consolas y mandos del pedido ("se probaron todos frente al cliente").
CREATE OR ALTER PROCEDURE SP_CONVERTIR_PEDIDO_EN_VENTA (
P_ID_PEDIDO INTEGER,
P_METODO_PAGO VARCHAR(13),
P_ACEPTA_POLITICA BOOLEAN DEFAULT NULL,
P_PROBADO BOOLEAN DEFAULT NULL
)
RETURNS (ID_VENTA INTEGER, NUMERO_BOLETA VARCHAR(13))
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ID_CLIENTE INTEGER;
DECLARE VARIABLE V_ESTADO VARCHAR(10);
DECLARE VARIABLE V_ID_PRODUCTO INTEGER;
DECLARE VARIABLE V_CANTIDAD INTEGER;
DECLARE VARIABLE V_PRECIO DECIMAL(12,2);
DECLARE VARIABLE V_CATEGORIA VARCHAR(12);
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;

  SELECT ID_CLIENTE, ESTADO FROM PEDIDO_WEB WHERE ID_PEDIDO = :P_ID_PEDIDO
  INTO :V_ID_CLIENTE, :V_ESTADO;
  IF (V_ESTADO IS DISTINCT FROM 'PENDIENTE') THEN EXCEPTION E_PEDIDO_NO_PENDIENTE;
  IF (NOT EXISTS (SELECT 1 FROM PEDIDO_WEB_PRODUCTO WHERE ID_PEDIDO = :P_ID_PEDIDO)) THEN
    EXCEPTION E_VENTA_SIN_DETALLE;

  -- Reutiliza el procedimiento de arriba (el revisa el rol y la politica).
  EXECUTE PROCEDURE SP_CREAR_VENTA (:V_ID_CLIENTE, :P_METODO_PAGO, :P_ACEPTA_POLITICA)
  RETURNING_VALUES :ID_VENTA, :NUMERO_BOLETA;

  -- Se respeta el precio que vio el cliente al pedir.
  FOR SELECT W.ID_PRODUCTO, W.CANTIDAD, W.PRECIO_UNITARIO, P.CATEGORIA
      FROM PEDIDO_WEB_PRODUCTO W
      INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = W.ID_PRODUCTO
      WHERE W.ID_PEDIDO = :P_ID_PEDIDO
      INTO :V_ID_PRODUCTO, :V_CANTIDAD, :V_PRECIO, :V_CATEGORIA
  DO
  BEGIN
    -- A6: lo mismo que en SP_AGREGAR_DETALLE_VENTA.
    IF (V_CATEGORIA IN ('CONSOLA', 'MANDO') AND P_PROBADO IS NOT TRUE) THEN
      EXCEPTION E_PRUEBA_REQUERIDA;

    UPDATE PRODUCTO SET STOCK = STOCK - :V_CANTIDAD
    WHERE ID_PRODUCTO = :V_ID_PRODUCTO AND STOCK >= :V_CANTIDAD;
    IF (ROW_COUNT = 0) THEN EXCEPTION E_STOCK_INSUFICIENTE;

    INSERT INTO VENTA_PRODUCTO (ID_VENTA, ID_PRODUCTO, CANTIDAD, PRECIO_UNITARIO, PROBADO)
    VALUES (:ID_VENTA, :V_ID_PRODUCTO, :V_CANTIDAD, :V_PRECIO,
      IIF(:V_CATEGORIA IN ('CONSOLA', 'MANDO'), TRUE, FALSE));
  END

  UPDATE PEDIDO_WEB SET ESTADO = 'CONVERTIDO', ID_VENTA = :ID_VENTA,
    ID_USUARIO_CIERRA = :V_ID_USUARIO, FECHA_CIERRE = CURRENT_TIMESTAMP
  WHERE ID_PEDIDO = :P_ID_PEDIDO AND ESTADO = 'PENDIENTE';
  IF (ROW_COUNT = 0) THEN EXCEPTION E_PEDIDO_NO_PENDIENTE;
END^

-- --------------------------------------------------------
-- GARANTIA (A7). Sigue la plantilla de 4 pasos del curso:
--   1) quien lo hace  2) reglas  3) escribir  4) devolver el ID
-- --------------------------------------------------------

-- PASO 1 DEL FLUJO: el vendedor (o el supervisor) anota el reclamo.
-- Solo aplica si: la venta esta EMITIDA, tiene hasta 30 dias, y el producto
-- es NUEVO y FISICO. Los usados y los codigos digitales NO tienen garantia.
-- Una linea con cantidad 2 permite hasta 2 reclamos (uno por unidad).
CREATE OR ALTER PROCEDURE SP_CREAR_RECLAMO_GARANTIA (
P_ID_VENTA INTEGER,
P_ID_PRODUCTO INTEGER,
P_FALLA VARCHAR(300)
)
RETURNS (ID_RECLAMO INTEGER)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ESTADO_VENTA VARCHAR(7);
DECLARE VARIABLE V_FECHA_VENTA DATE;
DECLARE VARIABLE V_CANTIDAD INTEGER;
DECLARE VARIABLE V_CONDICION VARCHAR(6);
DECLARE VARIABLE V_FORMATO VARCHAR(7);
DECLARE VARIABLE V_USADOS INTEGER;
BEGIN
  -- PASO 1: quien lo hace
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- PASO 2: reglas que un CHECK no puede ver (miran otras tablas)
  SELECT VT.ESTADO, CAST(VT.FECHA AS DATE), D.CANTIDAD, P.CONDICION, P.FORMATO
  FROM VENTA_PRODUCTO D
  INNER JOIN VENTA VT ON VT.ID_VENTA = D.ID_VENTA
  INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = D.ID_PRODUCTO
  WHERE D.ID_VENTA = :P_ID_VENTA AND D.ID_PRODUCTO = :P_ID_PRODUCTO
  INTO :V_ESTADO_VENTA, :V_FECHA_VENTA, :V_CANTIDAD, :V_CONDICION, :V_FORMATO;

  -- Si la linea no existe, todo queda vacio y tambien cae aqui.
  IF (V_ESTADO_VENTA IS DISTINCT FROM 'EMITIDA'
      OR V_CONDICION IS DISTINCT FROM 'NUEVO'
      OR V_FORMATO IS DISTINCT FROM 'FISICO') THEN
    EXCEPTION E_GARANTIA_NO_APLICA;

  -- 30 dias contados desde la fecha de la venta (el dia 30 todavia vale).
  IF (DATEDIFF(DAY FROM V_FECHA_VENTA TO CURRENT_DATE) > 30) THEN
    EXCEPTION E_GARANTIA_VENCIDA;

  -- Ya se reclamaron todas las unidades de esa linea (los rechazados no cuentan).
  SELECT COUNT(*) FROM RECLAMO_GARANTIA
  WHERE ID_VENTA = :P_ID_VENTA AND ID_PRODUCTO = :P_ID_PRODUCTO
    AND ESTADO <> 'RECHAZADO'
  INTO :V_USADOS;
  IF (V_USADOS >= V_CANTIDAD) THEN EXCEPTION E_GARANTIA_NO_APLICA;

  -- PASO 3 y 4: escribir y devolver el ID
  INSERT INTO RECLAMO_GARANTIA (ID_VENTA, ID_PRODUCTO, FALLA_REPORTADA, ID_USUARIO_RECIBE)
  VALUES (:P_ID_VENTA, :P_ID_PRODUCTO, :P_FALLA, :V_ID_USUARIO)
  RETURNING ID_RECLAMO INTO :ID_RECLAMO;
END^

-- PASO 2 DEL FLUJO: el tecnico revisa el producto y decide.
--   P_PROCEDE = TRUE  -> falla de fabrica confirmada (queda PROCEDE).
--   P_PROCEDE = FALSE -> se rechaza y hay que decir el motivo (queda RECHAZADO).
CREATE OR ALTER PROCEDURE SP_DIAGNOSTICAR_GARANTIA (
P_ID_RECLAMO INTEGER,
P_PROCEDE BOOLEAN,
P_DIAGNOSTICO VARCHAR(500),
P_MOTIVO_RECHAZO VARCHAR(14) DEFAULT NULL
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'TECNICO') THEN EXCEPTION E_NO_ES_TECNICO;

  IF (P_DIAGNOSTICO IS NULL OR TRIM(P_DIAGNOSTICO) = '') THEN
    EXCEPTION E_DIAGNOSTICO_REQUERIDO;
  IF (P_PROCEDE IS NULL) THEN EXCEPTION E_TRANSICION_INVALIDA;

  IF (P_PROCEDE) THEN
    UPDATE RECLAMO_GARANTIA SET ESTADO = 'PROCEDE', ID_TECNICO = :V_ID_USUARIO,
      DIAGNOSTICO = :P_DIAGNOSTICO
    WHERE ID_RECLAMO = :P_ID_RECLAMO AND ESTADO = 'RECIBIDO';
  ELSE
  BEGIN
    -- Un rechazo sin motivo no se acepta.
    IF (P_MOTIVO_RECHAZO IS NULL) THEN EXCEPTION E_DIAGNOSTICO_REQUERIDO;
    UPDATE RECLAMO_GARANTIA SET ESTADO = 'RECHAZADO', ID_TECNICO = :V_ID_USUARIO,
      DIAGNOSTICO = :P_DIAGNOSTICO, MOTIVO_RECHAZO = :P_MOTIVO_RECHAZO,
      FECHA_CIERRE = CURRENT_TIMESTAMP
    WHERE ID_RECLAMO = :P_ID_RECLAMO AND ESTADO = 'RECIBIDO';
  END
  -- Si no existia o ya no estaba RECIBIDO, no se toco ninguna fila.
  IF (ROW_COUNT = 0) THEN EXCEPTION E_TRANSICION_INVALIDA;
END^

-- PASO 3 DEL FLUJO: un supervisor (o admin) AUTORIZA el cambio.
-- Quien llama (vendedor o supervisor) entrega la unidad nueva. P_ID_AUTORIZA
-- es el supervisor cuya clave verifico el backend; aqui se comprueba su rol,
-- que no sea la misma persona que llama y que NO sea el tecnico.
-- La unidad nueva sale del stock. La unidad fallada NO vuelve al stock (se
-- devuelve al proveedor).
CREATE OR ALTER PROCEDURE SP_CAMBIAR_POR_GARANTIA (
P_ID_RECLAMO INTEGER,
P_ID_AUTORIZA INTEGER
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_TECNICO INTEGER;
DECLARE VARIABLE V_ESTADO VARCHAR(9);
DECLARE VARIABLE V_ID_PRODUCTO INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- Rol supervisor/admin, activo y distinto de quien llama.
  EXECUTE PROCEDURE SP_VALIDAR_AUTORIZADOR (:P_ID_AUTORIZA, :V_ID_USUARIO);

  SELECT ESTADO, ID_TECNICO, ID_PRODUCTO FROM RECLAMO_GARANTIA
  WHERE ID_RECLAMO = :P_ID_RECLAMO
  INTO :V_ESTADO, :V_ID_TECNICO, :V_ID_PRODUCTO;
  IF (V_ESTADO IS DISTINCT FROM 'PROCEDE') THEN EXCEPTION E_TRANSICION_INVALIDA;

  -- Separacion de funciones: el tecnico no autoriza su propio diagnostico.
  IF (P_ID_AUTORIZA = V_ID_TECNICO) THEN EXCEPTION E_AUTORIZACION_INVALIDA;

  -- Primero se cierra el reclamo (asi no se cambia dos veces).
  UPDATE RECLAMO_GARANTIA SET ESTADO = 'CAMBIADO', ID_USUARIO_AUTORIZA = :P_ID_AUTORIZA,
    FECHA_CIERRE = CURRENT_TIMESTAMP
  WHERE ID_RECLAMO = :P_ID_RECLAMO AND ESTADO = 'PROCEDE';
  IF (ROW_COUNT = 0) THEN EXCEPTION E_TRANSICION_INVALIDA;

  -- "Resta solo si alcanza": si no hay otra unidad, se espera mercaderia.
  -- Si falla, se deshace TODO el procedimiento (el reclamo sigue en PROCEDE).
  UPDATE PRODUCTO SET STOCK = STOCK - 1
  WHERE ID_PRODUCTO = :V_ID_PRODUCTO AND STOCK >= 1;
  IF (ROW_COUNT = 0) THEN EXCEPTION E_STOCK_INSUFICIENTE;
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 6: TRIGGER DE AUDITORIA
-- ============================================================
--
-- EN CRISTIANO:
--   Un trigger es una camara de seguridad que se enciende sola.
--   ANTES: nada anotaba los reclamos.
--   DESPUES: cada reclamo nuevo y cada cambio de estado queda en AUDITORIA,
--          con quien lo hizo.
--   PARA QUE: poder revisar despues quien recibio, quien diagnostico y
--          quien autorizo.
SET TERM ^ ;

CREATE OR ALTER TRIGGER TR_RECLAMO_GARANTIA_AUDITORIA FOR RECLAMO_GARANTIA
ACTIVE AFTER INSERT OR UPDATE
AS
BEGIN
  IF (INSERTING OR OLD.ESTADO IS DISTINCT FROM NEW.ESTADO) THEN
    INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_ANTERIOR,
      VALOR_NUEVO, ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
    VALUES ('RECLAMO_GARANTIA', IIF(INSERTING, 'INSERT', 'UPDATE'), NEW.ID_RECLAMO,
      'estado=' || COALESCE(OLD.ESTADO, '-'),
      'estado=' || NEW.ESTADO
        || '; tecnico=' || COALESCE(CAST(NEW.ID_TECNICO AS VARCHAR(11)), '-')
        || '; autoriza=' || COALESCE(CAST(NEW.ID_USUARIO_AUTORIZA AS VARCHAR(11)), '-'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
      RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 7: PERMISOS (GRANT)
-- ============================================================
--
-- EN CRISTIANO:
--   Un permiso es una llave: dice quien puede abrir que puerta.
--   ANTES: nadie tenia llave de lo nuevo.
--   DESPUES: la app interna puede usar las vistas y recetas de garantia; el
--          reporte es solo para el pool de reportes; el trigger puede escribir
--          en la auditoria.
--   Los procedimientos recreados (SP_CREAR_VENTA, etc.) CONSERVAN su permiso.
GRANT SELECT ON V_RECLAMO_GARANTIA TO ROLE R_APP_INTERNA;
GRANT SELECT ON V_RPT_GARANTIAS TO ROLE R_REPORTES;
GRANT EXECUTE ON PROCEDURE SP_CREAR_RECLAMO_GARANTIA TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_DIAGNOSTICAR_GARANTIA TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_CAMBIAR_POR_GARANTIA TO ROLE R_APP_INTERNA;
GRANT INSERT ON AUDITORIA TO TRIGGER TR_RECLAMO_GARANTIA_AUDITORIA;
COMMIT;

-- ============================================================
-- PARTE 8: DICCIONARIO (COMMENT ON, nunca se quitan)
-- ============================================================
--
-- EN CRISTIANO:
--   Son etiquetas con explicacion pegadas en cada cosa nueva, como el
--   rotulo de una caja. Sirven para el diccionario de datos del PDF.
COMMENT ON COLUMN VENTA.ACEPTA_POLITICA IS 'El cliente acepto: no se aceptan devoluciones; garantia solo por falla de fabrica';
COMMENT ON COLUMN VENTA_PRODUCTO.PROBADO IS 'Se probo frente al cliente; obligatorio en consolas y mandos';
COMMENT ON DOMAIN D_ESTADO_GARANTIA IS 'Estado del reclamo: RECIBIDO, PROCEDE, RECHAZADO o CAMBIADO';
COMMENT ON DOMAIN D_MOTIVO_RECHAZO IS 'Por que se rechaza un reclamo: MAL_USO, SIN_FALLA, FUERA_DE_PLAZO o SIN_GARANTIA';
COMMENT ON TABLE RECLAMO_GARANTIA IS 'Reclamo de garantia de una linea de boleta; se resuelve con cambio por otro igual';
COMMENT ON COLUMN RECLAMO_GARANTIA.ID_RECLAMO IS 'Numero del reclamo';
COMMENT ON COLUMN RECLAMO_GARANTIA.ID_VENTA IS 'Boleta reclamada (con ID_PRODUCTO forma la llave foranea compuesta)';
COMMENT ON COLUMN RECLAMO_GARANTIA.ID_PRODUCTO IS 'Producto reclamado, de esa misma boleta';
COMMENT ON COLUMN RECLAMO_GARANTIA.FALLA_REPORTADA IS 'Lo que cuenta el cliente que falla';
COMMENT ON COLUMN RECLAMO_GARANTIA.ID_USUARIO_RECIBE IS 'Vendedor o supervisor que anoto el reclamo';
COMMENT ON COLUMN RECLAMO_GARANTIA.ID_TECNICO IS 'Tecnico que diagnostico; vacio hasta el diagnostico';
COMMENT ON COLUMN RECLAMO_GARANTIA.DIAGNOSTICO IS 'Resultado de la revision del tecnico; vacio hasta el diagnostico';
COMMENT ON COLUMN RECLAMO_GARANTIA.ESTADO IS 'RECIBIDO, PROCEDE, RECHAZADO o CAMBIADO';
COMMENT ON COLUMN RECLAMO_GARANTIA.MOTIVO_RECHAZO IS 'Solo si fue RECHAZADO';
COMMENT ON COLUMN RECLAMO_GARANTIA.ID_USUARIO_AUTORIZA IS 'Supervisor o admin que autorizo el cambio; nunca el tecnico';
COMMENT ON COLUMN RECLAMO_GARANTIA.FECHA_RECLAMO IS 'Cuando se anoto el reclamo';
COMMENT ON COLUMN RECLAMO_GARANTIA.FECHA_CIERRE IS 'Cuando se rechazo o se cambio; vacio mientras esta en tramite';
COMMENT ON VIEW V_RECLAMO_GARANTIA IS 'Reclamos con boleta, cliente, producto, personas y dias de garantia restantes';
COMMENT ON VIEW V_RPT_GARANTIAS IS 'Reclamos por producto: en tramite, rechazados y cambiados';
COMMENT ON PROCEDURE SP_CREAR_RECLAMO_GARANTIA IS 'Anota un reclamo: solo producto nuevo y fisico, venta emitida y hasta 30 dias';
COMMENT ON PROCEDURE SP_DIAGNOSTICAR_GARANTIA IS 'El tecnico confirma o rechaza la falla de fabrica';
COMMENT ON PROCEDURE SP_CAMBIAR_POR_GARANTIA IS 'Un supervisor autoriza el cambio por otro igual; resta 1 al stock';
COMMIT;

-- ============================================================
-- PARTE 9: ANOTAR ESTA VERSION Y CONFIRMAR
-- ============================================================
--
-- EN CRISTIANO:
--   Es firmar el cuaderno: "hoy se hizo la version 11".
--   ANTES: el cuaderno llegaba hasta V010.
--   DESPUES: dice tambien V011. COMMIT es guardar todo para siempre.
INSERT INTO SCHEMA_VERSION (VERSION, DESCRIPCION)
VALUES ('V011', 'Prueba al entregar, politica y garantias');

COMMIT;
