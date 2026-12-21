-- Herpriment Store - V014: controles "a ciegas" (mini-fase despues de F13)
--
-- QUE HACE (solo procedimientos, excepciones y permisos; NO cambia tablas ni columnas):
--   1) CONTEO A CIEGAS: el almacenero cuenta cada producto UNA sola vez y la respuesta
--      es igual coincida o no con el sistema (ya no se le pide "motivo" solo cuando falla,
--      porque eso le avisaba si acerto).
--   2) CAJA A CIEGAS: si el cierre de caja tiene diferencia de mas de S/ 5.00, el
--      procedimiento NO lanza error: responde "requiere supervisor" sin decir cuanto es
--      el esperado, y deja anotado el intento. Despues de un intento rechazado, ese turno
--      ya no se puede cerrar sin supervisor, aunque el cajero pruebe otro monto.
--   3) TELEFONO OBLIGATORIO EN EL TALLER: no se crea una orden si el cliente no tiene
--      telefono (sin telefono no se le puede avisar que su equipo esta listo).
--
-- POR QUE ASI (criterios del PDF):
--   BD-SEG-01 / BD-SEG-04 (quien puede hacer que, separacion de funciones),
--   BD-MOD-06 (el rastro queda en AUDITORIA), BD-MOD-05 (V012 y V013 NO se editan:
--   esto es un archivo nuevo), FUN-01, SEC-01 / SEC-02.
--
-- COMO EXPLICARLO:
--   "El que cuenta no ve lo que dice el sistema, y el cajero no ve cuanto deberia haber:
--    si se equivoca por mas de S/ 5.00, solo escucha 'llame al supervisor'. Asi nadie
--    puede copiar el numero correcto. Lo calcula y lo decide la base, no la pantalla."
--
-- COMO SE APLICA:
--   Con sql\migrar.bat (ya incluye V014). Si prefieres isql: conectado como
--   TIENDA_OWNER a 'localhost:herpriment', pegar por PARTES. ANTES: backup hecho.
--
-- DECISION (se aviso antes de empezar):
--   El CHECK de la tabla CONTEO_INVENTARIO_PRODUCTO sigue pidiendo "motivo" cuando hay
--   diferencia. Como no se toca la tabla, si el almacenero no escribe motivo el
--   procedimiento guarda 'Sin motivo indicado' (solo lo ve el supervisor).

-- ============================================================
-- PARTE 1: CARTELES NUEVOS (EXCEPCIONES)
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: no habia cartel para "este producto ya se conto" ni para "falta telefono".
--   DESPUES: hay dos carteles de STOP nuevos.
--   PARA QUE: que el sistema explique por que no deja seguir.
CREATE OR ALTER EXCEPTION E_PRODUCTO_YA_CONTADO 'Ese producto ya se conto en este conteo; no se puede corregir.';
CREATE OR ALTER EXCEPTION E_TELEFONO_REQUERIDO 'El cliente debe tener telefono para recibir su equipo: sin el no se le puede avisar.';
COMMIT;

-- ============================================================
-- PARTE 2: PROCEDIMIENTOS
-- ============================================================
--
-- EN CRISTIANO:
--   Un procedimiento es una receta guardada dentro de la base.
--   ANTES: contar mal avisaba al almacenero; un cierre de caja con faltante
--          gritaba un error que confirmaba que el cajero estaba lejos del numero.
--   DESPUES: la respuesta es siempre la misma y la base lleva la cuenta.
--   PARA QUE: que nadie pueda probar numeros hasta acertar.
--
-- Plantilla de 4 pasos del curso: 1) quien  2) reglas  3) escribir  4) devolver.
SET TERM ^ ;

-- RECREADO (viene de V012): conteo a ciegas, una sola vez por producto.
--   - Se quita el UPDATE OR INSERT: contar de nuevo ya no se puede.
--   - Se quita E_OBSERVACION_REQUERIDA: el motivo es siempre opcional.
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
DECLARE VARIABLE V_MOTIVO VARCHAR(200);
BEGIN
  -- PASO 1: quien lo hace
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'ALMACENERO') THEN EXCEPTION E_ACCESO_DENEGADO;

  -- PASO 2: solo en SU conteo, mientras sigue EN_CURSO, y una sola vez por producto
  SELECT ID_USUARIO_CUENTA, ESTADO FROM CONTEO_INVENTARIO
  WHERE ID_CONTEO = :P_ID_CONTEO INTO :V_CUENTA, :V_ESTADO;
  IF (V_CUENTA IS DISTINCT FROM V_ID_USUARIO) THEN EXCEPTION E_ACCESO_DENEGADO;
  IF (V_ESTADO IS DISTINCT FROM 'EN_CURSO') THEN EXCEPTION E_TRANSICION_INVALIDA;

  IF (EXISTS (SELECT 1 FROM CONTEO_INVENTARIO_PRODUCTO
              WHERE ID_CONTEO = :P_ID_CONTEO AND ID_PRODUCTO = :P_ID_PRODUCTO)) THEN
    EXCEPTION E_PRODUCTO_YA_CONTADO;

  SELECT STOCK FROM PRODUCTO WHERE ID_PRODUCTO = :P_ID_PRODUCTO INTO :V_STOCK;
  IF (V_STOCK IS NULL) THEN EXCEPTION E_PRODUCTO_INACTIVO;

  -- Motivo opcional. Si hay diferencia y no escribio nada, el CHECK de la tabla
  -- igual lo pide: se pone un texto fijo (la respuesta al almacenero no cambia).
  V_MOTIVO = NULLIF(TRIM(P_MOTIVO), '');
  IF (P_CONTADA <> V_STOCK AND V_MOTIVO IS NULL) THEN
    V_MOTIVO = 'Sin motivo indicado';

  -- PASO 3: escribir (INSERT puro: la foto del stock se toma AQUI, una vez)
  INSERT INTO CONTEO_INVENTARIO_PRODUCTO
    (ID_CONTEO, ID_PRODUCTO, STOCK_SISTEMA, CANTIDAD_CONTADA, MOTIVO)
  VALUES (:P_ID_CONTEO, :P_ID_PRODUCTO, :V_STOCK, :P_CONTADA, :V_MOTIVO);
END^

-- RECREADO (viene de V012): cierre de caja a ciegas.
--   diferencia hasta S/ 5.00 .................. se cierra sola
--   diferencia de mas de S/ 5.00 sin supervisor .. NO cierra: anota el intento y
--        responde REQUIERE_SUPERVISOR = TRUE (sin decir el esperado ni la diferencia)
--   turno con un intento rechazado ............ desde ahi SIEMPRE pide supervisor,
--        aunque el cajero pruebe otro monto
--   con supervisor valido (P_ID_AUTORIZA) ..... cierra y devuelve esperado y diferencia
-- OJO: aqui NO se lanza un error al rechazar, porque un error deshace todo y el
-- intento no quedaria anotado.
CREATE OR ALTER PROCEDURE SP_CERRAR_CAJA (
P_MONTO_CONTADO DECIMAL(12,2),
P_OBSERVACION VARCHAR(200) DEFAULT NULL,
P_ID_AUTORIZA INTEGER DEFAULT NULL
)
RETURNS (REQUIERE_SUPERVISOR BOOLEAN, ESPERADO DECIMAL(12,2), DIFERENCIA DECIMAL(12,2))
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_TURNO INTEGER;
DECLARE VARIABLE V_ESPERADO DECIMAL(12,2);
DECLARE VARIABLE V_DIFERENCIA DECIMAL(12,2);
DECLARE VARIABLE V_YA_RECHAZADO BOOLEAN;
DECLARE VARIABLE V_AUTORIZA INTEGER;
BEGIN
  -- PASO 1: quien lo hace
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- PASO 2: debe tener caja abierta; el esperado lo calcula la vista
  SELECT ID_TURNO FROM CAJA_TURNO
  WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA'
  INTO :V_ID_TURNO;
  IF (V_ID_TURNO IS NULL) THEN EXCEPTION E_CAJA_NO_ABIERTA;

  SELECT ESPERADO FROM V_CAJA_TURNO WHERE ID_TURNO = :V_ID_TURNO INTO :V_ESPERADO;
  V_DIFERENCIA = P_MONTO_CONTADO - V_ESPERADO;

  -- ¿Ya hubo un intento rechazado en este turno? (queda en AUDITORIA)
  V_YA_RECHAZADO = EXISTS (SELECT 1 FROM AUDITORIA
                           WHERE TABLA_AFECTADA = 'CAJA_TURNO'
                             AND ID_REGISTRO = CAST(:V_ID_TURNO AS VARCHAR(30))
                             AND VALOR_NUEVO STARTING WITH 'cierre_rechazado');

  V_AUTORIZA = NULL;
  REQUIERE_SUPERVISOR = FALSE;
  IF (ABS(V_DIFERENCIA) > 5 OR V_YA_RECHAZADO) THEN
  BEGIN
    IF (P_ID_AUTORIZA IS NULL) THEN
    BEGIN
      -- Sin supervisor: no se cierra, se anota el intento (una sola vez) y se avisa.
      IF (NOT V_YA_RECHAZADO) THEN
        INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_NUEVO,
          ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
        VALUES ('CAJA_TURNO', 'UPDATE', :V_ID_TURNO,
          'cierre_rechazado; contado=' || :P_MONTO_CONTADO || '; esperado=' || :V_ESPERADO,
          :V_ID_USUARIO, RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
          RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
      REQUIERE_SUPERVISOR = TRUE;
      ESPERADO = NULL;
      DIFERENCIA = NULL;
      EXIT;
    END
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

  -- PASO 4: ya cerrada, ahora SI se devuelve esperado y diferencia
  ESPERADO = V_ESPERADO;
  DIFERENCIA = V_DIFERENCIA;
END^

-- RECREADO (viene de V013): ahora exige que el cliente tenga TELEFONO.
-- El telefono se busca a traves del equipo: EQUIPO -> CLIENTE.
-- Lo unico nuevo es el bloque "V014".
CREATE OR ALTER PROCEDURE SP_CREAR_ORDEN (
P_ID_EQUIPO INTEGER,
P_ID_TECNICO INTEGER,
P_FALLA VARCHAR(300),
P_ACEPTA_RIESGO BOOLEAN,
P_GARANTIA_DIAS SMALLINT,
P_DECLARA_PROPIEDAD BOOLEAN DEFAULT NULL
)
RETURNS (ID_ORDEN INTEGER)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_TELEFONO VARCHAR(9);
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- A11: sin declaracion de propiedad no se recibe el equipo.
  IF (P_DECLARA_PROPIEDAD IS NOT TRUE) THEN EXCEPTION E_PROPIEDAD_NO_DECLARADA;

  -- V014: sin telefono no se le puede avisar al cliente.
  SELECT C.TELEFONO FROM EQUIPO E
  INNER JOIN CLIENTE C ON C.ID_CLIENTE = E.ID_CLIENTE
  WHERE E.ID_EQUIPO = :P_ID_EQUIPO
  INTO :V_TELEFONO;
  IF (V_TELEFONO IS NULL) THEN EXCEPTION E_TELEFONO_REQUERIDO;

  IF (NOT EXISTS (SELECT 1 FROM USUARIO
                  WHERE ID_USUARIO = :P_ID_TECNICO AND ROL = 'TECNICO' AND ACTIVO)) THEN
    EXCEPTION E_NO_ES_TECNICO;

  INSERT INTO ORDEN_SERVICIO (ID_EQUIPO, ID_TECNICO, ID_USUARIO_RECIBE,
    FALLA_REPORTADA, ACEPTA_RIESGO, GARANTIA_DIAS, DECLARA_PROPIEDAD)
  VALUES (:P_ID_EQUIPO, :P_ID_TECNICO, :V_ID_USUARIO, :P_FALLA,
    COALESCE(:P_ACEPTA_RIESGO, FALSE), COALESCE(:P_GARANTIA_DIAS, 30), TRUE)
  RETURNING ID_ORDEN INTO :ID_ORDEN;
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 3: PERMISOS
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: los procedimientos ya tenian permiso de ejecucion.
--   DESPUES: se confirman, y SP_CERRAR_CAJA recibe permiso EXPLICITO para escribir
--          en AUDITORIA (igual que los triggers), porque ahora deja anotado el
--          intento de cierre rechazado.
--   PARA QUE: que cada pieza tenga solo el permiso que necesita (BD-SEG-04).
GRANT INSERT ON AUDITORIA TO PROCEDURE SP_CERRAR_CAJA;
GRANT EXECUTE ON PROCEDURE SP_CERRAR_CAJA TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_CREAR_ORDEN TO ROLE R_APP_INTERNA;
COMMIT;

COMMENT ON EXCEPTION E_PRODUCTO_YA_CONTADO IS 'Un producto se cuenta una sola vez por conteo';
COMMENT ON EXCEPTION E_TELEFONO_REQUERIDO IS 'No se crea una orden de servicio si el cliente no tiene telefono';
COMMENT ON PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO IS 'El almacenero anota lo contado de un producto, una sola vez y a ciegas (la respuesta no revela si coincide)';
COMMENT ON PROCEDURE SP_CERRAR_CAJA IS 'Cierra la caja a ciegas: con diferencia de mas de S/ 5.00 anota el intento y pide supervisor sin revelar el esperado';
COMMENT ON PROCEDURE SP_CREAR_ORDEN IS 'Crea la orden de servicio: exige declaracion de propiedad y telefono del cliente';
COMMIT;

-- ============================================================
-- PARTE 4: ANOTAR ESTA VERSION Y CONFIRMAR
-- ============================================================
--
-- EN CRISTIANO:
--   Es firmar el cuaderno: "hoy se hizo la version 14".
INSERT INTO SCHEMA_VERSION (VERSION, DESCRIPCION)
VALUES ('V014', 'Controles a ciegas: conteo, caja y telefono del taller');

COMMIT;
