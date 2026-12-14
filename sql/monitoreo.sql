-- Herpriment Store - monitoreo (como TIENDA_OWNER)
-- La foto de las tablas MON$ queda fija hasta hacer COMMIT.

COMMIT;

-- "Quien esta conectado ahora, y si su conexion va cifrada"
SELECT MON$ATTACHMENT_ID AS ID,
       CAST(TRIM(MON$USER) AS VARCHAR(15)) AS USUARIO,
       CAST(TRIM(MON$REMOTE_ADDRESS) AS VARCHAR(25)) AS DESDE,
       MON$WIRE_ENCRYPTED AS CIFRADO
FROM MON$ATTACHMENTS
WHERE MON$SYSTEM_FLAG = 0
ORDER BY MON$ATTACHMENT_ID;

-- "Transacciones activas, de la mas antigua a la mas nueva"
SELECT T.MON$TRANSACTION_ID AS TRANSACCION,
       CAST(TRIM(A.MON$USER) AS VARCHAR(15)) AS USUARIO,
       T.MON$TIMESTAMP AS INICIO
FROM MON$TRANSACTIONS T
INNER JOIN MON$ATTACHMENTS A ON A.MON$ATTACHMENT_ID = T.MON$ATTACHMENT_ID
WHERE T.MON$STATE = 1
ORDER BY T.MON$TIMESTAMP;

-- "Consultas que se estan ejecutando en este momento"
SELECT CAST(TRIM(A.MON$USER) AS VARCHAR(15)) AS USUARIO,
       CAST(SUBSTRING(S.MON$SQL_TEXT FROM 1 FOR 60) AS VARCHAR(60)) AS CONSULTA
FROM MON$STATEMENTS S
INNER JOIN MON$ATTACHMENTS A ON A.MON$ATTACHMENT_ID = S.MON$ATTACHMENT_ID
WHERE S.MON$STATE = 1;

-- "Volumen de datos (para la ficha tecnica): tamano y filas"
SELECT CAST(D.MON$PAGES * D.MON$PAGE_SIZE / 1048576.0 AS DECIMAL(10,1)) AS TAMANO_MB,
       (SELECT COUNT(*) FROM VENTA) + (SELECT COUNT(*) FROM VENTA_PRODUCTO)
       + (SELECT COUNT(*) FROM PEDIDO_WEB) + (SELECT COUNT(*) FROM PEDIDO_WEB_PRODUCTO)
       + (SELECT COUNT(*) FROM ORDEN_SERVICIO)
       + (SELECT COUNT(*) FROM ORDEN_SERVICIO_TIPO_SERVICIO)
       + (SELECT COUNT(*) FROM CLIENTE) + (SELECT COUNT(*) FROM EQUIPO)
       + (SELECT COUNT(*) FROM PRODUCTO) + (SELECT COUNT(*) FROM ENTRADA_INVENTARIO)
       + (SELECT COUNT(*) FROM USUARIO) + (SELECT COUNT(*) FROM AUDITORIA) AS REGISTROS
FROM MON$DATABASE D;

-- ============================================
-- OPCIONAL: ver un bloqueo (se necesitan DOS ventanas de isql)
-- ============================================
-- Ventana 1 (no hacer COMMIT todavia):
--   UPDATE PRODUCTO SET STOCK = STOCK WHERE CODIGO = 'MAN001';
-- Ventana 2 (NO WAIT = "si esta ocupado, no esperes, avisa"):
--   COMMIT;
--   SET TRANSACTION NO WAIT;
--   UPDATE PRODUCTO SET STOCK = STOCK WHERE CODIGO = 'MAN001';
--   Debe salir un error de conflicto de bloqueo (lock conflict / deadlock).
-- Al terminar, en las DOS ventanas:
--   ROLLBACK;
