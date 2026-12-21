-- Herpriment Store - V013: etica en el taller y datos personales (version 1.1.0, fase F13)
--
-- QUE HACE:
--   (A11) Etica en el taller:
--         - el cliente DECLARA que el equipo es suyo (sin declaracion no hay orden);
--         - la orden recuerda desde cuando esta LISTA (FECHA_LISTO) y cuando se
--           le aviso al cliente por ultima vez (FECHA_ULTIMO_AVISO);
--         - un equipo que lleva 90 dias LISTO y con al menos un aviso puede
--           marcarse ABANDONADO (solo SUPERVISOR o ADMIN). Si el cliente vuelve,
--           la orden pasa de ABANDONADO a ENTREGADO.
--   (A12) Datos personales (Ley 29733):
--         - el registro web exige que el cliente ACEPTE el uso de sus datos;
--         - "eliminar mi cuenta" = ANONIMIZAR: el nombre pasa a 'ANONIMIZADO', el
--           DNI, telefono y correo se borran, la cuenta se desactiva. Las VENTAS
--           se quedan (son documentos contables).
--
-- POR QUE ASI (criterios del PDF):
--   BD-SEG-03 (proteccion de datos personales), BD-SEG-04 (quien puede hacer
--   que), BD-MOD-02 (CHECK y restricciones), BD-MOD-06 (nulos justificados),
--   BD-MOD-05 (V012 NO se edita; esto es un archivo nuevo), SEC-02, FUN-01.
--
-- COMO EXPLICARLO:
--   "La tienda no repara un equipo sin que el cliente declare que es suyo. Y si
--    alguien pide borrar sus datos, se anonimiza: la persona desaparece, pero las
--    ventas quedan, porque son documentos contables."
--
-- COMO SE APLICA:
--   En isql, conectado como TIENDA_OWNER a 'localhost:herpriment'.
--   Se pega por PARTES (cada parte dice "PARTE n"). Si una parte da error,
--   se detiene y se me avisa; NO se sigue con la siguiente.
--   ANTES: backup nuevo hecho.
--
-- DECISIONES (se avisaron antes de empezar):
--   1) Al anonimizar, tambien se TACHA el DNI y el nombre de usuario en las
--      filas viejas de la auditoria (la fila se queda; solo cambia ese texto).
--   2) Las ordenes que ya estan LISTO reciben FECHA_LISTO = hoy: los 90 dias
--      se cuentan desde esta version.
--   3) Hay un ayudante interno SP_ANONIMIZAR_INTERNO que nadie puede llamar
--      directo; los dos procedimientos publicos lo usan (no repiten codigo).
--   4) DECLARA_PROPIEDAD es BOOLEAN que acepta vacio (no D_BOOLEANO): vacio =
--      orden anterior a la v1.1. Asi el CHECK puede exigir TRUE a las nuevas.
--
-- ============================================================
-- PARTE 1: ESTADO NUEVO 'ABANDONADO' Y EXCEPCIONES
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: una orden terminaba ENTREGADA o CANCELADA; un equipo olvidado
--          quedaba LISTO para siempre.
--   DESPUES: existe el estado ABANDONADO y hay cuatro carteles de STOP nuevos.
--   PARA QUE: que el sistema explique POR QUE no se puede hacer algo.
--
-- La lista cerrada de estados se cambia sin tocar los datos (como el D_ROL de F10).
ALTER DOMAIN D_ESTADO_ORDEN DROP CONSTRAINT;
ALTER DOMAIN D_ESTADO_ORDEN ADD
CHECK (VALUE IN ('RECIBIDO','DIAGNOSTICADO','EN_PROCESO','LISTO','ENTREGADO','CANCELADO','ABANDONADO'));
COMMIT;

CREATE EXCEPTION E_PROPIEDAD_NO_DECLARADA 'El cliente debe declarar que el equipo es suyo.';
CREATE EXCEPTION E_ABANDONO_NO_PERMITIDO 'Solo se abandona una orden LISTO con 90 dias o mas y con al menos un aviso al cliente.';
CREATE EXCEPTION E_CONSENTIMIENTO_REQUERIDO 'Debe aceptar el uso de sus datos personales para registrarse.';
CREATE EXCEPTION E_TIENE_PENDIENTES 'No se puede eliminar la cuenta: hay un pedido, una reparacion o una garantia en curso.';
COMMIT;

-- ============================================================
-- PARTE 2: COLUMNAS NUEVAS EN ORDEN_SERVICIO (A11)
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: la orden no decia si el cliente juro que el equipo es suyo, ni
--          desde cuando esperaba que lo recojan, ni si se le aviso.
--   DESPUES: tres casilleros nuevos y reglas (CHECK) que dicen cuando pueden
--          estar vacios.
--   PARA QUE: poder demostrar la declaracion y contar los 90 dias.
--
-- NULOS JUSTIFICADOS (BD-MOD-06):
--   DECLARA_PROPIEDAD vacio = orden anterior a la v1.1 (antes no se preguntaba).
--     Las nuevas siempre llevan TRUE: lo exige SP_CREAR_ORDEN y el CHECK.
--   FECHA_LISTO vacio = la orden aun no llego a LISTO (o es una ENTREGADA vieja).
--   FECHA_ULTIMO_AVISO vacio = todavia no se le aviso al cliente.
ALTER TABLE ORDEN_SERVICIO ADD DECLARA_PROPIEDAD BOOLEAN;
ALTER TABLE ORDEN_SERVICIO ADD FECHA_LISTO TIMESTAMP WITH TIME ZONE;
ALTER TABLE ORDEN_SERVICIO ADD FECHA_ULTIMO_AVISO TIMESTAMP WITH TIME ZONE;
COMMIT;

-- Las ordenes que YA estan LISTO empiezan a contar desde hoy (decision 2).
UPDATE ORDEN_SERVICIO SET FECHA_LISTO = CURRENT_TIMESTAMP WHERE ESTADO = 'LISTO';
COMMIT;

-- "Si lo declaro, fue TRUE": nunca se guarda un FALSE.
ALTER TABLE ORDEN_SERVICIO ADD CONSTRAINT CHK_ORDEN_SERVICIO_PROPIEDAD
CHECK (DECLARA_PROPIEDAD IS NULL OR DECLARA_PROPIEDAD = TRUE);

-- FECHA_LISTO: LISTO y ABANDONADO la llevan; ENTREGADO puede llevarla o no
-- (las viejas no); en cualquier otro estado esta vacia.
ALTER TABLE ORDEN_SERVICIO ADD CONSTRAINT CHK_ORDEN_SERVICIO_LISTO
CHECK ((ESTADO IN ('LISTO','ABANDONADO') AND FECHA_LISTO IS NOT NULL)
    OR ESTADO = 'ENTREGADO'
    OR (ESTADO NOT IN ('LISTO','ABANDONADO','ENTREGADO') AND FECHA_LISTO IS NULL));

-- Solo se avisa a un cliente cuando la orden ya estuvo LISTA.
ALTER TABLE ORDEN_SERVICIO ADD CONSTRAINT CHK_ORDEN_SERVICIO_AVISO
CHECK (FECHA_ULTIMO_AVISO IS NULL OR FECHA_LISTO IS NOT NULL);

-- Sin aviso al cliente no hay abandono (la base lo exige, no solo el procedimiento).
ALTER TABLE ORDEN_SERVICIO ADD CONSTRAINT CHK_ORDEN_SERVICIO_ABANDONO
CHECK (ESTADO <> 'ABANDONADO' OR FECHA_ULTIMO_AVISO IS NOT NULL);
COMMIT;

-- ============================================================
-- PARTE 3: COLUMNAS NUEVAS EN CLIENTE (A12)
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: no quedaba constancia de que el cliente acepto el uso de sus datos,
--          ni habia forma de "olvidar" a una persona sin romper las ventas.
--   DESPUES: la ficha guarda si acepto y cuando, y si fue anonimizada.
--   PARA QUE: cumplir la Ley 29733 (proteccion de datos personales).
--
-- MINI-LECCION: anonimizar NO es borrar
--   Borrar la fila de CLIENTE romperia las ventas (llave foranea) y las ventas
--   son documentos contables que se deben conservar. Anonimizar deja la fila,
--   pero SIN nada que identifique a la persona.
--
-- NULOS JUSTIFICADOS (BD-MOD-06):
--   ACEPTA_DATOS es FALSE en los clientes anteriores a la v1.1 y en los de
--   mostrador (no hubo registro digital). FECHA_CONSENTIMIENTO esta vacia
--   exactamente cuando ACEPTA_DATOS es FALSE.
ALTER TABLE CLIENTE ADD ACEPTA_DATOS D_BOOLEANO;
ALTER TABLE CLIENTE ADD FECHA_CONSENTIMIENTO TIMESTAMP WITH TIME ZONE;
ALTER TABLE CLIENTE ADD ANONIMIZADO D_BOOLEANO;
COMMIT;

ALTER TABLE CLIENTE ADD CONSTRAINT CHK_CLIENTE_CONSENTIMIENTO
CHECK ((ACEPTA_DATOS = TRUE AND FECHA_CONSENTIMIENTO IS NOT NULL)
    OR (ACEPTA_DATOS = FALSE AND FECHA_CONSENTIMIENTO IS NULL));

-- La regla de identidad se ajusta: un cliente anonimizado ya no tiene DNI ni cuenta
-- que lo identifique, y eso es valido.
ALTER TABLE CLIENTE DROP CONSTRAINT CHK_CLIENTE_IDENTIDAD;
ALTER TABLE CLIENTE ADD CONSTRAINT CHK_CLIENTE_IDENTIDAD
CHECK (DNI IS NOT NULL OR ID_USUARIO IS NOT NULL OR ANONIMIZADO = TRUE);

-- Un cliente anonimizado NO puede conservar ningun dato personal.
ALTER TABLE CLIENTE ADD CONSTRAINT CHK_CLIENTE_ANONIMO
CHECK (ANONIMIZADO = FALSE
    OR (DNI IS NULL AND TELEFONO IS NULL AND EMAIL IS NULL
        AND NOMBRES = 'ANONIMIZADO' AND APELLIDOS = 'ANONIMIZADO'));
COMMIT;

-- ============================================================
-- PARTE 4: VISTAS (la app lee solo por aqui)
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: las pantallas no podian ver FECHA_LISTO, los avisos ni el
--          consentimiento.
--   DESPUES: las vistas del taller y de "mi perfil" los muestran, y hay una
--          ventana nueva con las ordenes que esperan al cliente.
--   PARA QUE: que el supervisor vea cuales puede marcar como abandonadas.
--
-- Se vuelven a crear (CREATE OR ALTER = conservan su permiso) con las
-- columnas nuevas AL FINAL.
CREATE OR ALTER VIEW V_ORDEN_SERVICIO AS
SELECT O.ID_ORDEN, O.ID_EQUIPO, E.PLATAFORMA, E.MODELO, E.NUMERO_SERIE,
       E.ID_CLIENTE, C.DNI, C.NOMBRES || ' ' || C.APELLIDOS AS CLIENTE,
       O.ID_TECNICO, T.NOMBRE_COMPLETO AS TECNICO,
       O.ID_USUARIO_RECIBE, R.NOMBRE_COMPLETO AS RECIBE,
       O.FALLA_REPORTADA, O.DIAGNOSTICO, O.ESTADO, O.ACEPTA_RIESGO,
       O.GARANTIA_DIAS, O.METODO_PAGO, O.FECHA_RECEPCION, O.FECHA_ENTREGA,
       COALESCE(S.TOTAL, 0) AS TOTAL,
       DATEDIFF(DAY FROM CAST(O.FECHA_RECEPCION AS DATE)
                TO CAST(COALESCE(O.FECHA_ENTREGA, CURRENT_TIMESTAMP) AS DATE)) AS DIAS_EN_TALLER,
       O.DECLARA_PROPIEDAD, O.FECHA_LISTO, O.FECHA_ULTIMO_AVISO
FROM ORDEN_SERVICIO O
INNER JOIN EQUIPO E ON E.ID_EQUIPO = O.ID_EQUIPO
INNER JOIN CLIENTE C ON C.ID_CLIENTE = E.ID_CLIENTE
INNER JOIN USUARIO T ON T.ID_USUARIO = O.ID_TECNICO
INNER JOIN USUARIO R ON R.ID_USUARIO = O.ID_USUARIO_RECIBE
LEFT JOIN (SELECT ID_ORDEN, CAST(SUM(PRECIO_COBRADO) AS DECIMAL(12,2)) AS TOTAL
           FROM ORDEN_SERVICIO_TIPO_SERVICIO
           GROUP BY ID_ORDEN) S ON S.ID_ORDEN = O.ID_ORDEN;

-- Ordenes LISTO que esperan al cliente. PUEDE_ABANDONAR es verdadero cuando
-- ya cumplio las dos reglas: 90 dias o mas y al menos un aviso.
-- (El telefono no se muestra: la vista de clientes lo tapa a proposito.)
CREATE VIEW V_ORDENES_POR_ABANDONAR AS
SELECT O.ID_ORDEN, E.PLATAFORMA, E.MODELO, E.NUMERO_SERIE,
       C.NOMBRES || ' ' || C.APELLIDOS AS CLIENTE,
       O.FECHA_LISTO, O.FECHA_ULTIMO_AVISO,
       DATEDIFF(DAY FROM CAST(O.FECHA_LISTO AS DATE) TO CURRENT_DATE) AS DIAS_EN_LISTO,
       IIF(DATEDIFF(DAY FROM CAST(O.FECHA_LISTO AS DATE) TO CURRENT_DATE) >= 90
           AND O.FECHA_ULTIMO_AVISO IS NOT NULL, TRUE, FALSE) AS PUEDE_ABANDONAR
FROM ORDEN_SERVICIO O
INNER JOIN EQUIPO E ON E.ID_EQUIPO = O.ID_EQUIPO
INNER JOIN CLIENTE C ON C.ID_CLIENTE = E.ID_CLIENTE
WHERE O.ESTADO = 'LISTO';

-- El reporte de pendientes ya no cuenta las ordenes abandonadas.
CREATE OR ALTER VIEW V_RPT_ORDENES_PENDIENTES AS
SELECT O.ID_ORDEN, E.MODELO, E.NUMERO_SERIE, O.ESTADO,
       U.NOMBRE_COMPLETO AS TECNICO, O.FECHA_RECEPCION,
       DATEDIFF(DAY FROM CAST(O.FECHA_RECEPCION AS DATE) TO CURRENT_DATE) AS DIAS
FROM ORDEN_SERVICIO O
INNER JOIN EQUIPO E ON E.ID_EQUIPO = O.ID_EQUIPO
INNER JOIN USUARIO U ON U.ID_USUARIO = O.ID_TECNICO
WHERE O.ESTADO NOT IN ('ENTREGADO', 'CANCELADO', 'ABANDONADO');

-- "Mi perfil" ahora dice si acepto el uso de sus datos y cuando.
CREATE OR ALTER VIEW V_MI_PERFIL AS
SELECT C.ID_USUARIO, C.ID_CLIENTE, C.NOMBRES, C.APELLIDOS, C.EMAIL,
       IIF(C.DNI IS NULL, FALSE, TRUE) AS TIENE_DNI,
       IIF(C.DNI IS NULL, NULL, '*****' || RIGHT(C.DNI, 3)) AS DNI_OCULTO,
       C.ACEPTA_DATOS, C.FECHA_CONSENTIMIENTO
FROM CLIENTE C
WHERE C.ID_USUARIO IS NOT NULL;
COMMIT;

-- ============================================================
-- PARTE 5: PROCEDIMIENTOS DEL TALLER (A11)
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: se podia abrir una orden sin ninguna declaracion, y una orden
--          LISTO se quedaba esperando sin limite.
--   DESPUES: la orden exige la declaracion; al pasar a LISTO guarda la fecha;
--          hay recetas para anotar un aviso y para marcar el abandono.
--   PARA QUE: que la regla la haga cumplir la base, no solo la pantalla.
--
-- Plantilla de 4 pasos del curso: 1) quien lo hace  2) reglas que un CHECK no
-- ve  3) escribir  4) devolver. V010 y V012 no se editan: se recrean aqui.
SET TERM ^ ;

-- RECREADO (viene de V010): suma la declaracion de propiedad.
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
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('VENDEDOR', 'SUPERVISOR', 'TECNICO', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  -- A11: sin declaracion de propiedad no se recibe el equipo.
  IF (P_DECLARA_PROPIEDAD IS NOT TRUE) THEN EXCEPTION E_PROPIEDAD_NO_DECLARADA;

  IF (NOT EXISTS (SELECT 1 FROM USUARIO
                  WHERE ID_USUARIO = :P_ID_TECNICO AND ROL = 'TECNICO' AND ACTIVO)) THEN
    EXCEPTION E_NO_ES_TECNICO;

  INSERT INTO ORDEN_SERVICIO (ID_EQUIPO, ID_TECNICO, ID_USUARIO_RECIBE,
    FALLA_REPORTADA, ACEPTA_RIESGO, GARANTIA_DIAS, DECLARA_PROPIEDAD)
  VALUES (:P_ID_EQUIPO, :P_ID_TECNICO, :V_ID_USUARIO, :P_FALLA,
    COALESCE(:P_ACEPTA_RIESGO, FALSE), COALESCE(:P_GARANTIA_DIAS, 30), TRUE)
  RETURNING ID_ORDEN INTO :ID_ORDEN;
END^

-- RECREADO (viene de V012): al pasar a LISTO guarda FECHA_LISTO, y una orden
-- ABANDONADA puede pasar a ENTREGADO si el cliente vuelve (paga y recoge).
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
  -- LISTO > ABANDONADO NO esta aqui: se hace solo con SP_MARCAR_ABANDONADO.
  IF (NOT (
       (V_ESTADO = 'RECIBIDO' AND P_NUEVO_ESTADO = 'DIAGNOSTICADO' AND V_ROL IN ('TECNICO', 'ADMIN'))
    OR (V_ESTADO = 'DIAGNOSTICADO' AND P_NUEVO_ESTADO = 'EN_PROCESO')
    OR (V_ESTADO IN ('RECIBIDO', 'DIAGNOSTICADO') AND P_NUEVO_ESTADO = 'CANCELADO')
    OR (V_ESTADO = 'EN_PROCESO' AND P_NUEVO_ESTADO = 'LISTO' AND V_ROL IN ('TECNICO', 'ADMIN'))
    OR (V_ESTADO IN ('LISTO', 'ABANDONADO') AND P_NUEVO_ESTADO = 'ENTREGADO'
        AND V_ROL IN ('VENDEDOR', 'SUPERVISOR', 'ADMIN')
        AND P_METODO_PAGO IS NOT NULL)
  )) THEN EXCEPTION E_TRANSICION_INVALIDA;

  IF (P_NUEVO_ESTADO = 'DIAGNOSTICADO' AND V_DIAGNOSTICO IS NULL) THEN
    EXCEPTION E_DIAGNOSTICO_REQUERIDO;

  -- Entregar = cobrar, y el cobro necesita un turno de caja abierto.
  V_ID_TURNO = NULL;
  IF (P_NUEVO_ESTADO = 'ENTREGADO') THEN
  BEGIN
    SELECT ID_TURNO FROM CAJA_TURNO
    WHERE ID_USUARIO = :V_ID_USUARIO AND ESTADO = 'ABIERTA'
    INTO :V_ID_TURNO;
    IF (V_ID_TURNO IS NULL) THEN EXCEPTION E_CAJA_NO_ABIERTA;
  END

  -- A11: FECHA_LISTO se guarda al pasar a LISTO y despues no se toca.
  UPDATE ORDEN_SERVICIO SET ESTADO = :P_NUEVO_ESTADO,
    FECHA_ENTREGA = IIF(:P_NUEVO_ESTADO = 'ENTREGADO', CURRENT_TIMESTAMP, NULL),
    METODO_PAGO = IIF(:P_NUEVO_ESTADO = 'ENTREGADO', :P_METODO_PAGO, NULL),
    ID_TURNO_COBRO = :V_ID_TURNO,
    FECHA_LISTO = IIF(:P_NUEVO_ESTADO = 'LISTO', CURRENT_TIMESTAMP, FECHA_LISTO)
  WHERE ID_ORDEN = :P_ID_ORDEN;
END^

-- Anota que se llamo al cliente. Solo en ordenes LISTO.
-- Lo hace quien atiende al publico (no el tecnico).
CREATE OR ALTER PROCEDURE SP_REGISTRAR_AVISO_ORDEN (
P_ID_ORDEN INTEGER
)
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

  -- "AND ESTADO = 'LISTO'": si la orden no esta LISTO no hay a quien avisar.
  UPDATE ORDEN_SERVICIO SET FECHA_ULTIMO_AVISO = CURRENT_TIMESTAMP
  WHERE ID_ORDEN = :P_ID_ORDEN AND ESTADO = 'LISTO';
  IF (ROW_COUNT = 0) THEN EXCEPTION E_TRANSICION_INVALIDA;
END^

-- Marca una orden como ABANDONADA. Solo SUPERVISOR o ADMIN, y solo si:
--   - la orden esta LISTO
--   - lleva 90 dias o mas desde FECHA_LISTO
--   - tiene al menos un aviso al cliente
-- Un abandono no borra nada: el equipo y la historia quedan registrados.
CREATE OR ALTER PROCEDURE SP_MARCAR_ABANDONADO (
P_ID_ORDEN INTEGER
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ESTADO VARCHAR(13);
DECLARE VARIABLE V_FECHA_LISTO TIMESTAMP WITH TIME ZONE;
DECLARE VARIABLE V_AVISO TIMESTAMP WITH TIME ZONE;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS NULL OR V_ROL NOT IN ('SUPERVISOR', 'ADMIN')) THEN
    EXCEPTION E_ACCESO_DENEGADO;

  SELECT ESTADO, FECHA_LISTO, FECHA_ULTIMO_AVISO FROM ORDEN_SERVICIO
  WHERE ID_ORDEN = :P_ID_ORDEN INTO :V_ESTADO, :V_FECHA_LISTO, :V_AVISO;

  IF (V_ESTADO IS DISTINCT FROM 'LISTO' OR V_FECHA_LISTO IS NULL OR V_AVISO IS NULL
      OR DATEDIFF(DAY FROM CAST(V_FECHA_LISTO AS DATE) TO CURRENT_DATE) < 90) THEN
    EXCEPTION E_ABANDONO_NO_PERMITIDO;

  UPDATE ORDEN_SERVICIO SET ESTADO = 'ABANDONADO'
  WHERE ID_ORDEN = :P_ID_ORDEN AND ESTADO = 'LISTO';
  IF (ROW_COUNT = 0) THEN EXCEPTION E_ABANDONO_NO_PERMITIDO;
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 6: PROCEDIMIENTOS DE DATOS PERSONALES (A12)
-- ============================================================
--
-- EN CRISTIANO:
--   ANTES: cualquiera podia registrarse sin aceptar nada, y no habia forma de
--          pedir que olviden mis datos.
--   DESPUES: el registro exige el consentimiento y hay una receta para
--          anonimizar la cuenta.
--   PARA QUE: cumplir la Ley 29733 sin romper las ventas.
--
-- QUE HACE ANONIMIZAR (en orden):
--   1) Revisa que no haya nada en curso (pedido pendiente, reparacion abierta,
--      garantia en curso): E_TIENE_PENDIENTES.
--   2) Tacha el DNI y el nombre de usuario en la auditoria vieja.
--   3) Deja la ficha como 'ANONIMIZADO' sin DNI, telefono ni correo.
--   4) Desactiva la cuenta y le cambia el nombre a anon_<id>.
--   Las ventas NO se tocan.
SET TERM ^ ;

-- RECREADO (viene de V005): exige el consentimiento y guarda la fecha.
CREATE OR ALTER PROCEDURE SP_REGISTRAR_CLIENTE_WEB (
P_NOMBRE_USUARIO VARCHAR(30),
P_HASH_CLAVE VARCHAR(200),
P_NOMBRES VARCHAR(100),
P_APELLIDOS VARCHAR(100),
P_EMAIL VARCHAR(100),
P_ACEPTA_DATOS BOOLEAN DEFAULT NULL
)
RETURNS (ID_USUARIO INTEGER)
SQL SECURITY DEFINER
AS
BEGIN
  -- A12: sin consentimiento no hay cuenta.
  IF (P_ACEPTA_DATOS IS NOT TRUE) THEN EXCEPTION E_CONSENTIMIENTO_REQUERIDO;

  -- El rol va fijo: nadie puede registrarse como admin.
  INSERT INTO USUARIO (NOMBRE_USUARIO, HASH_CLAVE, ROL)
  VALUES (:P_NOMBRE_USUARIO, :P_HASH_CLAVE, 'CLIENTE')
  RETURNING ID_USUARIO INTO :ID_USUARIO;

  INSERT INTO CLIENTE (ID_USUARIO, NOMBRES, APELLIDOS, EMAIL, ACEPTA_DATOS, FECHA_CONSENTIMIENTO)
  VALUES (:ID_USUARIO, :P_NOMBRES, :P_APELLIDOS, :P_EMAIL, TRUE, CURRENT_TIMESTAMP);
END^

-- RECREADO (viene de V005): cuando la cuenta nueva se une a la ficha de
-- mostrador (VINCULADO), la ficha hereda el consentimiento de la cuenta.
-- Sin esto, la ficha quedaria con ACEPTA_DATOS = FALSE aunque la persona acepto.
CREATE OR ALTER PROCEDURE SP_COMPLETAR_DATOS_CLIENTE (
P_DNI VARCHAR(8),
P_TELEFONO VARCHAR(9)
)
RETURNS (ID_CLIENTE INTEGER, RESULTADO VARCHAR(10))
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_DNI_MIO VARCHAR(8);
DECLARE VARIABLE V_EMAIL_MIO VARCHAR(100);
DECLARE VARIABLE V_ACEPTA_MIO BOOLEAN;
DECLARE VARIABLE V_FECHA_MIA TIMESTAMP WITH TIME ZONE;
DECLARE VARIABLE V_ID_OTRO INTEGER;
DECLARE VARIABLE V_USUARIO_OTRO INTEGER;
DECLARE VARIABLE V_TELEFONO_OTRO VARCHAR(9);
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ID_CLIENTE, DNI, EMAIL, ACEPTA_DATOS, FECHA_CONSENTIMIENTO FROM CLIENTE
  WHERE ID_USUARIO = :V_ID_USUARIO
  INTO :ID_CLIENTE, :V_DNI_MIO, :V_EMAIL_MIO, :V_ACEPTA_MIO, :V_FECHA_MIA;
  IF (ID_CLIENTE IS NULL) THEN EXCEPTION E_ACCESO_DENEGADO;
  IF (P_DNI IS NULL OR P_TELEFONO IS NULL) THEN EXCEPTION E_DNI_REQUERIDO;

  -- Caso 1: ya tenia DNI. No se puede cambiar por otro.
  IF (V_DNI_MIO IS NOT NULL) THEN
  BEGIN
    IF (V_DNI_MIO <> P_DNI) THEN EXCEPTION E_DNI_NO_VERIFICABLE;
    UPDATE CLIENTE SET TELEFONO = :P_TELEFONO WHERE ID_CLIENTE = :ID_CLIENTE;
    RESULTADO = 'GUARDADO';
  END
  ELSE
  BEGIN
    SELECT ID_CLIENTE, ID_USUARIO, TELEFONO FROM CLIENTE WHERE DNI = :P_DNI
    INTO :V_ID_OTRO, :V_USUARIO_OTRO, :V_TELEFONO_OTRO;

    -- Caso 2: el DNI es nuevo en la tienda.
    IF (V_ID_OTRO IS NULL) THEN
    BEGIN
      UPDATE CLIENTE SET DNI = :P_DNI, TELEFONO = :P_TELEFONO
      WHERE ID_CLIENTE = :ID_CLIENTE;
      RESULTADO = 'GUARDADO';
    END
    -- Caso 3: es su ficha de mostrador (sin cuenta y mismo telefono).
    ELSE IF (V_USUARIO_OTRO IS NULL AND V_TELEFONO_OTRO IS NOT DISTINCT FROM P_TELEFONO) THEN
    BEGIN
      DELETE FROM CLIENTE WHERE ID_CLIENTE = :ID_CLIENTE;
      UPDATE CLIENTE SET ID_USUARIO = :V_ID_USUARIO, EMAIL = COALESCE(:V_EMAIL_MIO, EMAIL),
        ACEPTA_DATOS = :V_ACEPTA_MIO, FECHA_CONSENTIMIENTO = :V_FECHA_MIA
      WHERE ID_CLIENTE = :V_ID_OTRO;
      ID_CLIENTE = V_ID_OTRO;
      RESULTADO = 'VINCULADO';
    END
    -- Caso 4: no se puede comprobar que sea la misma persona.
    ELSE
      EXCEPTION E_DNI_NO_VERIFICABLE;
  END
END^

-- AYUDANTE INTERNO: hace la anonimizacion. NO se entrega a nadie (sin GRANT):
-- solo lo llaman los dos procedimientos de abajo, que antes revisan el rol.
-- (Igual que SP_VALIDAR_AUTORIZADOR.)
CREATE OR ALTER PROCEDURE SP_ANONIMIZAR_INTERNO (
P_ID_CLIENTE INTEGER
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_DNI VARCHAR(8);
DECLARE VARIABLE V_ID_USUARIO_CLI INTEGER;
DECLARE VARIABLE V_ANONIMO BOOLEAN;
DECLARE VARIABLE V_NOMBRE_USUARIO VARCHAR(30);
BEGIN
  SELECT DNI, ID_USUARIO, ANONIMIZADO FROM CLIENTE
  WHERE ID_CLIENTE = :P_ID_CLIENTE
  INTO :V_DNI, :V_ID_USUARIO_CLI, :V_ANONIMO;
  IF (V_ANONIMO IS NULL) THEN EXCEPTION E_ACCESO_DENEGADO;
  -- Ya estaba anonimizado: no hay nada mas que hacer.
  IF (V_ANONIMO) THEN EXCEPTION E_TRANSICION_INVALIDA;

  -- 1) Nada en curso: ni pedido pendiente, ni reparacion abierta, ni garantia en curso.
  IF (EXISTS (SELECT 1 FROM PEDIDO_WEB
              WHERE ID_CLIENTE = :P_ID_CLIENTE AND ESTADO = 'PENDIENTE')
      OR EXISTS (SELECT 1 FROM ORDEN_SERVICIO O
                 INNER JOIN EQUIPO E ON E.ID_EQUIPO = O.ID_EQUIPO
                 WHERE E.ID_CLIENTE = :P_ID_CLIENTE
                   AND O.ESTADO NOT IN ('ENTREGADO', 'CANCELADO', 'ABANDONADO'))
      OR EXISTS (SELECT 1 FROM RECLAMO_GARANTIA R
                 INNER JOIN VENTA V ON V.ID_VENTA = R.ID_VENTA
                 WHERE V.ID_CLIENTE = :P_ID_CLIENTE
                   AND R.ESTADO IN ('RECIBIDO', 'PROCEDE'))) THEN
    EXCEPTION E_TIENE_PENDIENTES;

  -- 2) Tachar el DNI en la auditoria vieja (decision 1). La fila se queda.
  IF (V_DNI IS NOT NULL) THEN
  BEGIN
    UPDATE AUDITORIA SET
      VALOR_ANTERIOR = REPLACE(VALOR_ANTERIOR, :V_DNI, 'ANONIMIZADO'),
      VALOR_NUEVO = REPLACE(VALOR_NUEVO, :V_DNI, 'ANONIMIZADO')
    WHERE TABLA_AFECTADA = 'CLIENTE'
      AND (VALOR_ANTERIOR CONTAINING :V_DNI OR VALOR_NUEVO CONTAINING :V_DNI);
    UPDATE AUDITORIA_HISTORICO SET
      VALOR_ANTERIOR = REPLACE(VALOR_ANTERIOR, :V_DNI, 'ANONIMIZADO'),
      VALOR_NUEVO = REPLACE(VALOR_NUEVO, :V_DNI, 'ANONIMIZADO')
    WHERE TABLA_AFECTADA = 'CLIENTE'
      AND (VALOR_ANTERIOR CONTAINING :V_DNI OR VALOR_NUEVO CONTAINING :V_DNI);
  END

  -- 3) La ficha: sin nada que identifique a la persona. Las ventas siguen
  --    apuntando a esta fila (por eso NO se borra).
  UPDATE CLIENTE SET NOMBRES = 'ANONIMIZADO', APELLIDOS = 'ANONIMIZADO',
    DNI = NULL, TELEFONO = NULL, EMAIL = NULL,
    ACEPTA_DATOS = FALSE, FECHA_CONSENTIMIENTO = NULL, ANONIMIZADO = TRUE
  WHERE ID_CLIENTE = :P_ID_CLIENTE;

  -- 4) La cuenta web: desactivada, sin clave utilizable y con otro nombre.
  IF (V_ID_USUARIO_CLI IS NOT NULL) THEN
  BEGIN
    SELECT NOMBRE_USUARIO FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO_CLI
    INTO :V_NOMBRE_USUARIO;
    UPDATE AUDITORIA SET
      VALOR_NUEVO = REPLACE(VALOR_NUEVO, 'usuario=' || :V_NOMBRE_USUARIO,
                            'usuario=anon_' || :V_ID_USUARIO_CLI)
    WHERE TABLA_AFECTADA = 'USUARIO' AND ID_REGISTRO = CAST(:V_ID_USUARIO_CLI AS VARCHAR(30));
    UPDATE USUARIO SET NOMBRE_USUARIO = 'anon_' || :V_ID_USUARIO_CLI,
      HASH_CLAVE = 'ANONIMIZADO', ACTIVO = FALSE, INTENTOS_FALLIDOS = 0,
      BLOQUEADO_HASTA = NULL
    WHERE ID_USUARIO = :V_ID_USUARIO_CLI;
  END
END^

-- El cliente pide eliminar SU cuenta. Solo puede anonimizarse a si mismo:
-- el cliente sale de la sesion, no se recibe como dato.
-- (El backend ya le pidio la contrasena otra vez.)
CREATE OR ALTER PROCEDURE SP_ANONIMIZAR_MI_CUENTA
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
DECLARE VARIABLE V_ID_CLIENTE INTEGER;
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'CLIENTE') THEN EXCEPTION E_ACCESO_DENEGADO;

  SELECT ID_CLIENTE FROM CLIENTE WHERE ID_USUARIO = :V_ID_USUARIO INTO :V_ID_CLIENTE;
  IF (V_ID_CLIENTE IS NULL) THEN EXCEPTION E_ACCESO_DENEGADO;

  EXECUTE PROCEDURE SP_ANONIMIZAR_INTERNO (:V_ID_CLIENTE);
END^

-- El ADMIN anonimiza a cualquier cliente (por ejemplo, un cliente de mostrador
-- que lo pide por escrito).
CREATE OR ALTER PROCEDURE SP_ANONIMIZAR_CLIENTE (
P_ID_CLIENTE INTEGER
)
SQL SECURITY DEFINER
AS
DECLARE VARIABLE V_ID_USUARIO INTEGER;
DECLARE VARIABLE V_ROL VARCHAR(10);
BEGIN
  V_ID_USUARIO = RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP');
  IF (V_ID_USUARIO IS NULL) THEN EXCEPTION E_SIN_USUARIO;
  SELECT ROL FROM USUARIO WHERE ID_USUARIO = :V_ID_USUARIO AND ACTIVO INTO :V_ROL;
  IF (V_ROL IS DISTINCT FROM 'ADMIN') THEN EXCEPTION E_ACCESO_DENEGADO;

  EXECUTE PROCEDURE SP_ANONIMIZAR_INTERNO (:P_ID_CLIENTE);
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 7: TRIGGERS DE AUDITORIA (dos recreados)
-- ============================================================
--
-- EN CRISTIANO:
--   Un trigger es una camara de seguridad que se enciende sola.
--   ANTES: la camara de CLIENTE anotaba el DNI viejo y nuevo (si copiaba el DNI
--          al anonimizar, la anonimizacion no serviria). La de ORDEN_SERVICIO
--          no anotaba los avisos al cliente.
--   DESPUES: al anonimizar anota 'ANONIMIZADO' en vez del DNI; los avisos
--          quedan registrados con quien los hizo.
--   PARA QUE: poder revisar despues quien hizo cada cosa, sin filtrar el DNI.
SET TERM ^ ;

CREATE OR ALTER TRIGGER TR_CLIENTE_AUDITORIA FOR CLIENTE
ACTIVE AFTER UPDATE OR DELETE
AS
DECLARE VARIABLE V_ANONIMIZANDO BOOLEAN;
BEGIN
  V_ANONIMIZANDO = (NEW.ANONIMIZADO IS TRUE AND OLD.ANONIMIZADO IS NOT TRUE);
  IF (DELETING OR OLD.ID_USUARIO IS DISTINCT FROM NEW.ID_USUARIO
      OR OLD.DNI IS DISTINCT FROM NEW.DNI
      OR OLD.ANONIMIZADO IS DISTINCT FROM NEW.ANONIMIZADO
      OR OLD.ACEPTA_DATOS IS DISTINCT FROM NEW.ACEPTA_DATOS) THEN
    INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_ANTERIOR,
      VALOR_NUEVO, ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
    VALUES ('CLIENTE', IIF(DELETING, 'DELETE', 'UPDATE'), OLD.ID_CLIENTE,
      'dni=' || IIF(:V_ANONIMIZANDO, 'ANONIMIZADO', COALESCE(OLD.DNI, '-'))
        || '; id_usuario=' || COALESCE(CAST(OLD.ID_USUARIO AS VARCHAR(11)), '-')
        || '; acepta_datos=' || CAST(OLD.ACEPTA_DATOS AS VARCHAR(5)),
      IIF(DELETING, NULL, 'dni=' || IIF(:V_ANONIMIZANDO, 'ANONIMIZADO', COALESCE(NEW.DNI, '-'))
        || '; id_usuario=' || COALESCE(CAST(NEW.ID_USUARIO AS VARCHAR(11)), '-')
        || '; acepta_datos=' || CAST(NEW.ACEPTA_DATOS AS VARCHAR(5))
        || IIF(:V_ANONIMIZANDO, '; anonimizado=true', '')),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
      RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
END^

CREATE OR ALTER TRIGGER TR_ORDEN_SERVICIO_AUDITORIA FOR ORDEN_SERVICIO
ACTIVE AFTER INSERT OR UPDATE
AS
BEGIN
  IF (INSERTING OR OLD.ESTADO IS DISTINCT FROM NEW.ESTADO
      OR OLD.FECHA_ULTIMO_AVISO IS DISTINCT FROM NEW.FECHA_ULTIMO_AVISO) THEN
    INSERT INTO AUDITORIA (TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_ANTERIOR,
      VALOR_NUEVO, ID_USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD)
    VALUES ('ORDEN_SERVICIO', IIF(INSERTING, 'INSERT', 'UPDATE'), NEW.ID_ORDEN,
      'estado=' || OLD.ESTADO,
      'estado=' || NEW.ESTADO
        || IIF(OLD.FECHA_ULTIMO_AVISO IS DISTINCT FROM NEW.FECHA_ULTIMO_AVISO,
               '; aviso al cliente registrado', ''),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP'),
      RDB$GET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN'),
      RDB$GET_CONTEXT('SYSTEM', 'CLIENT_ADDRESS'), CURRENT_USER);
END^

SET TERM ; ^
COMMIT;

-- ============================================================
-- PARTE 8: PERMISOS (GRANT)
-- ============================================================
--
-- EN CRISTIANO:
--   Un permiso es una llave: dice quien puede abrir que puerta.
--   ANTES: nadie tenia llave de lo nuevo.
--   DESPUES: la app interna usa los avisos, el abandono y la ventana de
--          ordenes por abandonar; el cliente solo puede anonimizar SU cuenta.
--   Los procedimientos recreados CONSERVAN su permiso. El ayudante
--   SP_ANONIMIZAR_INTERNO NO se entrega: es interno.
GRANT SELECT ON V_ORDENES_POR_ABANDONAR TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_REGISTRAR_AVISO_ORDEN TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_MARCAR_ABANDONADO TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_ANONIMIZAR_CLIENTE TO ROLE R_APP_INTERNA;
GRANT EXECUTE ON PROCEDURE SP_ANONIMIZAR_MI_CUENTA TO ROLE R_APP_CLIENTE;
COMMIT;

-- ============================================================
-- PARTE 9: DICCIONARIO (COMMENT ON, nunca se quitan)
-- ============================================================
--
-- EN CRISTIANO:
--   Son etiquetas con explicacion pegadas en cada cosa nueva, como el
--   rotulo de una caja. Sirven para el diccionario de datos del PDF.
COMMENT ON DOMAIN D_ESTADO_ORDEN IS 'Estado de una orden: RECIBIDO, DIAGNOSTICADO, EN_PROCESO, LISTO, ENTREGADO, CANCELADO o ABANDONADO';

COMMENT ON COLUMN ORDEN_SERVICIO.DECLARA_PROPIEDAD IS 'El cliente declara que el equipo es suyo; siempre verdadero; vacio solo en ordenes anteriores a la v1.1';
COMMENT ON COLUMN ORDEN_SERVICIO.FECHA_LISTO IS 'Desde cuando la orden espera que la recojan; vacio mientras no llego a LISTO';
COMMENT ON COLUMN ORDEN_SERVICIO.FECHA_ULTIMO_AVISO IS 'Ultima vez que se aviso al cliente; vacio si aun no se le aviso';

COMMENT ON COLUMN CLIENTE.ACEPTA_DATOS IS 'El cliente acepto el uso de sus datos (Ley 29733); falso en clientes anteriores a la v1.1 y de mostrador';
COMMENT ON COLUMN CLIENTE.FECHA_CONSENTIMIENTO IS 'Cuando acepto el uso de sus datos; vacio si no acepto';
COMMENT ON COLUMN CLIENTE.ANONIMIZADO IS 'Pidio eliminar su cuenta: sin DNI, telefono ni correo; sus ventas se conservan';

COMMENT ON VIEW V_ORDENES_POR_ABANDONAR IS 'Ordenes LISTO que esperan al cliente, con dias de espera y si ya pueden marcarse como abandonadas';

COMMENT ON PROCEDURE SP_CREAR_ORDEN IS 'Abre una orden de servicio; exige la declaracion de propiedad del equipo';
COMMENT ON PROCEDURE SP_CAMBIAR_ESTADO_ORDEN IS 'Cambia el estado de una orden; guarda FECHA_LISTO al pasar a LISTO; permite ABANDONADO a ENTREGADO';
COMMENT ON PROCEDURE SP_REGISTRAR_AVISO_ORDEN IS 'Anota que se aviso al cliente de una orden LISTO';
COMMENT ON PROCEDURE SP_MARCAR_ABANDONADO IS 'Supervisor o admin marca como abandonada una orden LISTO con 90 dias o mas y al menos un aviso';
COMMENT ON PROCEDURE SP_REGISTRAR_CLIENTE_WEB IS 'Registro del comprador; exige aceptar el uso de datos personales';
COMMENT ON PROCEDURE SP_COMPLETAR_DATOS_CLIENTE IS 'Checkout: guarda DNI y telefono; al unirse con la ficha de mostrador hereda el consentimiento';
COMMENT ON PROCEDURE SP_ANONIMIZAR_INTERNO IS 'Ayudante interno: anonimiza a un cliente y desactiva su cuenta; las ventas se conservan';
COMMENT ON PROCEDURE SP_ANONIMIZAR_MI_CUENTA IS 'El cliente elimina su propia cuenta por anonimizacion';
COMMENT ON PROCEDURE SP_ANONIMIZAR_CLIENTE IS 'El admin anonimiza a un cliente';
COMMIT;

-- ============================================================
-- PARTE 10: ANOTAR ESTA VERSION Y CONFIRMAR
-- ============================================================
--
-- EN CRISTIANO:
--   Es firmar el cuaderno: "hoy se hizo la version 13".
--   ANTES: el cuaderno llegaba hasta V012.
--   DESPUES: dice tambien V013. COMMIT es guardar todo para siempre.
INSERT INTO SCHEMA_VERSION (VERSION, DESCRIPCION)
VALUES ('V013', 'Etica en el taller y datos personales');

COMMIT;
