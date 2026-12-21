-- Herpriment Store - F12: comprobaciones para pegar en isql y sacar las capturas f12_*.png
--
-- COMO USARLO:
--   Se pega PASO por PASO (cada "PASO n"). Despues de cada paso se saca la captura que dice.
--   Los pasos 2 a 10 se hacen conectado como APP_INTERNA con su rol (como en F10 y F11).
--   NUNCA se escribe la clave en el chat ni en el repositorio: se escribe solo en isql.
--
--   Cada intento que debe FALLAR termina con ROLLBACK; para empezar limpio el siguiente.
--   "Poner el contexto" = decirle a la base QUIEN esta operando (la nota adhesiva de la
--   transaccion). Cambie el numero 7 por el ID del usuario que toque en cada paso.
--
-- ============================================================
-- PASO 1 (como TIENDA_OWNER): ver que V012 quedo aplicada
-- CAPTURA f12_01.png  (versiones + las tablas nuevas)
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD '<su clave>';
SELECT VERSION, DESCRIPCION FROM SCHEMA_VERSION ORDER BY VERSION;
SHOW TABLE CAJA_TURNO;
SHOW TABLE COMPRA_USADO;
SHOW INDEX UQ_CAJA_TURNO_ABIERTO;

-- ============================================================
-- PASO 2 (como APP_INTERNA): conseguir los IDs que se usan abajo
-- Anote: un VENDEDOR, un SUPERVISOR, un ALMACENERO y un TECNICO.
-- ============================================================
-- CONNECT 'localhost:herpriment' USER 'APP_INTERNA' PASSWORD '<su clave>' ROLE R_APP_INTERNA;
SELECT ID_USUARIO, NOMBRE, ROL FROM V_USUARIO_ADMIN ORDER BY ROL, ID_USUARIO;
-- Un cliente con DNI (el que vende el usado), y sus equipos con serie:
SELECT ID_CLIENTE, DNI, NOMBRES, APELLIDOS FROM V_CLIENTE ROWS 5;
SELECT ID_CLIENTE, NUMERO_SERIE FROM V_EQUIPO ROWS 5;
-- Los dos productos usados de ejemplo (y un producto nuevo barato para vender):
SELECT ID_PRODUCTO, CODIGO, NOMBRE, STOCK FROM V_PRODUCTO_VENTA WHERE CODIGO IN ('CON010', 'MAN009');
SELECT FIRST 1 ID_PRODUCTO, CODIGO, PRECIO_FINAL, STOCK FROM V_PRODUCTO_VENTA
WHERE CATEGORIA = 'VIDEOJUEGO' AND CONDICION = 'NUEVO' AND FORMATO = 'FISICO' AND STOCK > 5
ORDER BY PRECIO_FINAL;

-- ============================================================
-- PASO 3: vender SIN caja abierta  ->  debe dar E_CAJA_NO_ABIERTA
-- CAPTURA f12_02.png
-- (VENDEDOR = el ID del vendedor del paso 2; el vendedor NO debe tener caja abierta)
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CREAR_VENTA (1, 'EFECTIVO', TRUE);
ROLLBACK;

-- ============================================================
-- PASO 4: abrir caja con S/ 100  y despues intentar abrir OTRA  ->  E_CAJA_YA_ABIERTA
-- CAPTURA f12_03.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ABRIR_CAJA (100);
COMMIT;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ABRIR_CAJA (50);
ROLLBACK;

-- ============================================================
-- PASO 5: hacer una venta en efectivo y mirar lo que "deberia haber"
-- (cambie 24 por el ID_PRODUCTO del producto barato del paso 2)
-- CAPTURA f12_04.png  (la fila ESPERADO = 100 + la venta)
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CREAR_VENTA (1, 'EFECTIVO', TRUE);
-- Anote el ID_VENTA que devolvio y use ese numero abajo (en lugar de 9999):
EXECUTE PROCEDURE SP_AGREGAR_DETALLE_VENTA (9999, 24, 1, 0, NULL, TRUE);
COMMIT;

SELECT ID_TURNO, CAJERO, MONTO_INICIAL, VENTAS_EFECTIVO, SERVICIOS_EFECTIVO,
       COMPRAS_USADOS, ESPERADO, ESTADO
FROM V_CAJA_TURNO WHERE ESTADO = 'ABIERTA';

-- ============================================================
-- PASO 6: cerrar con S/ 10 de FALTANTE
--   6a) sin observacion         -> E_OBSERVACION_REQUERIDA
--   6b) con observacion, sin supervisor  -> E_AUTORIZACION_INVALIDA
-- CAPTURA f12_05.png
-- (ESPERADO - 10 = el efectivo "contado"; aqui se escribe 999.00 de ejemplo: cambielo)
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CERRAR_CAJA (999.00, NULL, NULL);
ROLLBACK;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CERRAR_CAJA (999.00, 'Faltan S/ 10', NULL);
ROLLBACK;

-- ============================================================
-- PASO 7: cerrar con el SUPERVISOR (otra persona)  ->  se cierra
--   Despues, el reporte de cierres que no cuadraron.
-- (8 = el ID del supervisor; es el que la pantalla manda en P_ID_AUTORIZA)
-- CAPTURA f12_06.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CERRAR_CAJA (999.00, 'Faltan S/ 10', 8);
COMMIT;

SELECT ID_TURNO, CAJERO, ESPERADO, MONTO_CONTADO, DIFERENCIA, SUPERVISOR, OBSERVACION
FROM V_CAJA_TURNO WHERE ESTADO = 'CERRADA' ORDER BY ID_TURNO DESC ROWS 3;

-- ============================================================
-- PASO 8: conteo fisico. El ALMACENERO cuenta e intenta aprobar su propio conteo
--   -> E_CONTEO_PROPIO.  Despues el SUPERVISOR lo aprueba y el stock cambia.
-- (5 = ID del almacenero, 8 = ID del supervisor, 24 = un producto con stock)
-- CAPTURA f12_07.png (error)  y  f12_08.png (aprobado y stock nuevo)
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '5') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_INICIAR_CONTEO;
-- Anote el ID_CONTEO (abajo se usa 1: cambielo)
-- Si el sistema dice 10 y se contaron 8, el motivo es obligatorio:
EXECUTE PROCEDURE SP_REGISTRAR_CONTEO_PRODUCTO (1, 24, 8, 'Dos unidades danadas');
COMMIT;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '5') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_RESOLVER_CONTEO (1, TRUE, NULL);
ROLLBACK;

SELECT STOCK FROM V_PRODUCTO_VENTA WHERE ID_PRODUCTO = 24;
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '8') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_RESOLVER_CONTEO (1, TRUE, 'Conforme');
COMMIT;
SELECT STOCK FROM V_PRODUCTO_VENTA WHERE ID_PRODUCTO = 24;
SELECT * FROM V_DETALLE_CONTEO WHERE ID_CONTEO = 1;

-- ============================================================
-- PASO 9: compra de usados. El vendedor abre caja otra vez y compra 2 equipos;
--   el TERCERO del mismo cliente en 30 dias -> E_LIMITE_COMPRAS_USADO.
-- (7 = vendedor, 3 = cliente con DNI, 12 = ID de CON010, 6 = tecnico)
-- CAPTURA f12_09.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_ABRIR_CAJA (2000);
EXECUTE PROCEDURE SP_COMPRAR_USADO (3, 12, 'F12-SERIE-001', 900, TRUE, 6);
EXECUTE PROCEDURE SP_COMPRAR_USADO (3, 12, 'F12-SERIE-002', 850, TRUE, 6);
COMMIT;

SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_COMPRAR_USADO (3, 12, 'F12-SERIE-003', 800, TRUE, 6);
ROLLBACK;

-- ============================================================
-- PASO 10: serie que ya es de OTRA persona  ->  E_SERIE_SOSPECHOSA
--   (use una serie del paso 2 cuyo cliente NO sea el 4; aqui el vendedor
--    quiere comprarla diciendo que es del cliente 4)
-- CAPTURA f12_10.png
-- ============================================================
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_COMPRAR_USADO (4, 13, 'AQUI-LA-SERIE-DEL-PASO-2', 120, TRUE, 6);
ROLLBACK;

-- Para no dejar la caja del paso 9 abierta: mire su ESPERADO en V_CAJA_TURNO
-- (2000 - 900 - 850 = 250) y cierrela contando exactamente eso:
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP', '7') FROM RDB$DATABASE;
EXECUTE PROCEDURE SP_CERRAR_CAJA (250, NULL, NULL);
COMMIT;

-- ============================================================
-- PASO 11 (como TIENDA_OWNER): la calidad de datos con la formula nueva de stock
--   Pegue el contenido de sql/calidad_datos.sql  ->  todas las filas deben decir 0
-- CAPTURA f12_11.png
-- ============================================================

-- ============================================================
-- PASO 12 (como APP_INTERNA): todo quedo en la auditoria
-- CAPTURA f12_12.png
-- ============================================================
SELECT FIRST 12 ID_AUDITORIA, TABLA_AFECTADA, OPERACION, ID_REGISTRO, VALOR_NUEVO, USUARIO_APP
FROM V_AUDITORIA
WHERE TABLA_AFECTADA IN ('CAJA_TURNO', 'CONTEO_INVENTARIO', 'COMPRA_USADO')
ORDER BY ID_AUDITORIA DESC;
