-- Herpriment Store - F13: comprobaciones para pegar en isql y sacar las capturas f13_*.png
--
-- COMO USARLO:
--   Se pega PASO por PASO (cada "PASO n"). Despues de cada paso se saca la captura que dice.
--   Los pasos de "APP_INTERNA" se hacen conectado con su rol (como en F10, F11 y F12).
--   NUNCA se escribe la clave en el chat ni en el repositorio: se escribe solo en isql.
--
--   Cada intento que debe FALLAR termina con ROLLBACK, para empezar limpio el siguiente.
--   "Poner el contexto" = decirle a la base QUIEN esta operando (la nota adhesiva de la
--   transaccion). IDs de los usuarios demo: vendedor1 = 2, supervisor1 = 41,
--   almacenero1 = 42, tecnico1 = 4, admin = 1.
--
-- ============================================================
-- PASO 1 (como TIENDA_OWNER): V013 aplicada y lo nuevo
-- CAPTURA f13_01.png
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD '<su clave>';
SELECT VERSION, DESCRIPCION FROM SCHEMA_VERSION ORDER BY VERSION;
SHOW DOMAIN D_ESTADO_ORDEN;
SELECT RDB$CONSTRAINT_NAME FROM RDB$RELATION_CONSTRAINTS
WHERE RDB$CONSTRAINT_NAME STARTING WITH 'CHK_ORDEN_SERVICIO_'
   OR RDB$CONSTRAINT_NAME STARTING WITH 'CHK_CLIENTE_';

-- ============================================================
-- PASO 2 (como APP_INTERNA): conseguir los IDs que se usan abajo
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'APP_INTERNA' PASSWORD '<su clave>' ROLE R_APP_INTERNA;
-- Un equipo (ID_EQUIPO y su ID_CLIENTE) y un servicio SIN riesgo:
SELECT FIRST 3 ID_EQUIPO, ID_CLIENTE, CLIENTE, MODELO FROM V_EQUIPO ORDER BY ID_EQUIPO DESC;
SELECT ID_TIPO_SERVICIO, NOMBRE, REQUIERE_ACEPTACION_RIESGO FROM V_TIPO_SERVICIO
WHERE REQUIERE_ACEPTACION_RIESGO = FALSE ROWS 3;

-- ============================================================
-- PASO 3: abrir una orden SIN la declaracion de propiedad -> E_PROPIEDAD_NO_DECLARADA
--         y despues CON la declaracion -> se crea.
-- (cambie 5 por un ID_EQUIPO del paso 2; 4 = tecnico1)
-- CAPTURA f13_02.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CREAR_ORDEN (5, 4, 'No enciende', FALSE, 30, NULL);
ROLLBACK;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CREAR_ORDEN (5, 4, 'No enciende', FALSE, 30, TRUE);
-- Anote el ID_ORDEN que devolvio (abajo se usa 9999: cambielo en TODOS los pasos).
COMMIT;

-- ============================================================
-- PASO 4: llevar la orden hasta LISTO. Al pasar a LISTO se guarda FECHA_LISTO.
-- (3 = un ID_TIPO_SERVICIO del paso 2)
-- CAPTURA f13_03.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_AGREGAR_SERVICIO_ORDEN (9999, 3);
COMMIT;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '4') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_REGISTRAR_DIAGNOSTICO (9999, 'Falla de fuente, se cambia');
EXECUTE PROCEDURE SP_CAMBIAR_ESTADO_ORDEN (9999, 'EN_PROCESO', NULL);
EXECUTE PROCEDURE SP_CAMBIAR_ESTADO_ORDEN (9999, 'LISTO', NULL);
COMMIT;

SELECT ID_ORDEN, ESTADO, DECLARA_PROPIEDAD, FECHA_LISTO, FECHA_ULTIMO_AVISO
FROM V_ORDEN_SERVICIO WHERE ID_ORDEN = 9999;

-- ============================================================
-- PASO 5: abandonar una orden con pocos dias (y sin aviso) -> E_ABANDONO_NO_PERMITIDO
--         (supervisor1 = 41). Tambien: el vendedor no puede -> E_ACCESO_DENEGADO.
-- CAPTURA f13_04.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '41') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_MARCAR_ABANDONADO (9999);
ROLLBACK;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_MARCAR_ABANDONADO (9999);
ROLLBACK;

-- ============================================================
-- PASO 6: anotar el aviso al cliente (el vendedor) y mirar la ventana de "por abandonar".
--         Sigue sin poder abandonarse: todavia no pasaron 90 dias.
-- CAPTURA f13_05.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_REGISTRAR_AVISO_ORDEN (9999);
COMMIT;

SELECT ID_ORDEN, CLIENTE, FECHA_LISTO, FECHA_ULTIMO_AVISO, DIAS_EN_LISTO, PUEDE_ABANDONAR
FROM V_ORDENES_POR_ABANDONAR WHERE ID_ORDEN = 9999;

-- ============================================================
-- PASO 7: no se puede anonimizar a un cliente con una orden abierta -> E_TIENE_PENDIENTES
--         (admin = 1; cambie 3 por el ID_CLIENTE del equipo del paso 3)
-- CAPTURA f13_06.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '1') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ANONIMIZAR_CLIENTE (3);
ROLLBACK;

-- ============================================================
-- PASO 8 (como TIENDA_OWNER): SIMULAR que pasaron 95 dias y abandonar.
--   Es solo para la prueba: se retrasa FECHA_LISTO a mano.
--   Despues, como APP_INTERNA, el supervisor la marca ABANDONADA.
-- CAPTURA f13_07.png
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD '<su clave>';
UPDATE ORDEN_SERVICIO SET FECHA_LISTO = DATEADD(-95 DAY TO CURRENT_TIMESTAMP)
WHERE ID_ORDEN = 9999;
COMMIT;

-- CONNECT 'localhost:herpriment' USER 'APP_INTERNA' PASSWORD '<su clave>' ROLE R_APP_INTERNA;
SELECT ID_ORDEN, DIAS_EN_LISTO, PUEDE_ABANDONAR FROM V_ORDENES_POR_ABANDONAR WHERE ID_ORDEN = 9999;
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '41') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_MARCAR_ABANDONADO (9999);
COMMIT;
SELECT ID_ORDEN, ESTADO FROM V_ORDEN_SERVICIO WHERE ID_ORDEN = 9999;

-- ============================================================
-- PASO 9: el cliente vuelve: ABANDONADO -> ENTREGADO (necesita caja abierta del vendedor).
--   Si da E_CAJA_NO_ABIERTA, primero:  EXECUTE PROCEDURE SP_ABRIR_CAJA (100);  y COMMIT;
--   Al final se muestra la auditoria de la orden (estado y aviso).
-- CAPTURA f13_08.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CAMBIAR_ESTADO_ORDEN (9999, 'ENTREGADO', 'EFECTIVO');
COMMIT;
SELECT ID_ORDEN, ESTADO, FECHA_ENTREGA FROM V_ORDEN_SERVICIO WHERE ID_ORDEN = 9999;
SELECT ID_AUDITORIA, OPERACION, VALOR_ANTERIOR, VALOR_NUEVO, USUARIO_APP
FROM V_AUDITORIA WHERE TABLA_AFECTADA = 'ORDEN_SERVICIO' AND ID_REGISTRO = '9999'
ORDER BY ID_AUDITORIA;

-- ============================================================
-- PASO 10 (como TIENDA_OWNER): el registro web exige el consentimiento.
--   10a) sin aceptar (NULL)   -> E_CONSENTIMIENTO_REQUERIDO
--   10b) aceptando (TRUE)     -> se crea; queda ACEPTA_DATOS = TRUE con fecha
--   (el "hash" es de relleno: esta cuenta de prueba no se usara para entrar)
-- CAPTURA f13_09.png
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD '<su clave>';
EXECUTE PROCEDURE SP_REGISTRAR_CLIENTE_WEB ('prueba.f13', 'sin-uso', 'Ana', 'Prueba', 'ana.f13@example.com', NULL);
ROLLBACK;

EXECUTE PROCEDURE SP_REGISTRAR_CLIENTE_WEB ('prueba.f13', 'sin-uso', 'Ana', 'Prueba', 'ana.f13@example.com', TRUE);
COMMIT;
SELECT ID_CLIENTE, ID_USUARIO, NOMBRES, ACEPTA_DATOS, FECHA_CONSENTIMIENTO
FROM CLIENTE WHERE EMAIL = 'ana.f13@example.com';

-- ============================================================
-- PASO 11 (como APP_INTERNA): preparar un cliente de mostrador con DNI y una VENTA,
--   para ver que al anonimizar la venta se queda.
--   (2 = vendedor1 con caja abierta; 24 = un producto barato con stock)
--   Anote el ID_CLIENTE que devuelve SP_GUARDAR_CLIENTE (abajo se usa 8888)
--   y el ID_VENTA (abajo se usa 7777).
-- CAPTURA f13_10.png
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'APP_INTERNA' PASSWORD '<su clave>' ROLE R_APP_INTERNA;
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '2') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_GUARDAR_CLIENTE (NULL, '70000099', 'Luis', 'Prueba', '999000099', 'luis.f13@example.com');
EXECUTE PROCEDURE SP_CREAR_VENTA (8888, 'EFECTIVO', TRUE);
EXECUTE PROCEDURE SP_AGREGAR_DETALLE_VENTA (7777, 24, 1, 0, NULL, TRUE);
COMMIT;
SELECT ID_CLIENTE, DNI, NOMBRES, APELLIDOS FROM V_CLIENTE WHERE ID_CLIENTE = 8888;
SELECT ID_VENTA, NUMERO_BOLETA, ID_CLIENTE, TOTAL FROM V_VENTA_RESUMEN WHERE ID_VENTA = 7777;

-- ============================================================
-- PASO 12 (como TIENDA_OWNER): dejar una huella vieja del DNI en la auditoria
--   (simula un cambio de DNI de hace tiempo), para ver que despues se tacha.
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD '<su clave>';
UPDATE CLIENTE SET DNI = '70000098' WHERE ID_CLIENTE = 8888;
UPDATE CLIENTE SET DNI = '70000099' WHERE ID_CLIENTE = 8888;
COMMIT;
SELECT COUNT(*) AS FILAS_CON_EL_DNI FROM AUDITORIA
WHERE TABLA_AFECTADA = 'CLIENTE' AND (VALOR_ANTERIOR CONTAINING '70000099' OR VALOR_NUEVO CONTAINING '70000099');

-- ============================================================
-- PASO 13 (como APP_INTERNA): el ADMIN anonimiza a ese cliente.
--   La venta SIGUE, la ficha queda 'ANONIMIZADO' y el DNI desaparece de la auditoria.
-- CAPTURA f13_11.png  (ficha + venta)  y  f13_12.png (auditoria sin DNI)
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'APP_INTERNA' PASSWORD '<su clave>' ROLE R_APP_INTERNA;
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '1') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ANONIMIZAR_CLIENTE (8888);
COMMIT;
SELECT ID_CLIENTE, DNI, NOMBRES, APELLIDOS, TELEFONO_OCULTO, EMAIL_OCULTO FROM V_CLIENTE WHERE ID_CLIENTE = 8888;
SELECT ID_VENTA, NUMERO_BOLETA, ID_CLIENTE, TOTAL FROM V_VENTA_RESUMEN WHERE ID_VENTA = 7777;
SELECT ID_AUDITORIA, OPERACION, VALOR_ANTERIOR, VALOR_NUEVO FROM V_AUDITORIA
WHERE TABLA_AFECTADA = 'CLIENTE' AND ID_REGISTRO = '8888' ORDER BY ID_AUDITORIA;

-- ============================================================
-- PASO 14 (como TIENDA_OWNER): el cliente web elimina SU cuenta (SP_ANONIMIZAR_MI_CUENTA).
--   (cambie 123 por el ID_USUARIO de la cuenta 'prueba.f13' del paso 10)
--   Despues: la cuenta queda desactivada con otro nombre, y no puede ser anonimizada dos veces.
-- CAPTURA f13_13.png
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD '<su clave>';
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '123') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ANONIMIZAR_MI_CUENTA;
COMMIT;
SELECT ID_USUARIO, NOMBRE_USUARIO, ACTIVO, HASH_CLAVE FROM USUARIO WHERE ID_USUARIO = 123;
SELECT ID_CLIENTE, NOMBRES, APELLIDOS, DNI, EMAIL, ACEPTA_DATOS, ANONIMIZADO FROM CLIENTE WHERE ID_USUARIO = 123;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '123') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ANONIMIZAR_MI_CUENTA;
ROLLBACK;

-- ============================================================
-- PASO 15: calidad de datos. Debe dar 0 en todas las filas
--   (pegar el contenido de sql/calidad_datos.sql, que ya trae las filas nuevas 13 a 15).
-- CAPTURA f13_14.png
-- ============================================================
