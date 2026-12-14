-- Herpriment Store - planes: la misma consulta sin indice y con indice
-- Como TIENDA_OWNER, despues de datos_masivos.sql.

-- ============================================
-- PASO 0: preparar (ejecutar la consulta una vez para "calentar")
-- ============================================
COMMIT;
SELECT COUNT(*) AS LINEAS, SUM(D.SUBTOTAL) AS TOTAL
FROM VENTA V
INNER JOIN VENTA_PRODUCTO D ON D.ID_VENTA = V.ID_VENTA
WHERE V.ESTADO = 'EMITIDA' AND V.FECHA >= DATEADD(-30 DAY TO CURRENT_DATE);

SET PLAN ON;
SET STATS ON;
SET PER_TAB ON;

-- ============================================
-- PASO 1: SIN indices en la fecha  (captura: f3_plan_natural.png)
-- ============================================
-- Se apagan los DOS indices que tienen FECHA: si queda uno, Firebird lo usa.
ALTER INDEX IX_VENTA_ESTADO_FECHA INACTIVE;
ALTER INDEX IX_VENTA_FECHA_DESC INACTIVE;
COMMIT;

-- "Lo vendido en los ultimos 30 dias (ventas emitidas)"
SELECT COUNT(*) AS LINEAS, SUM(D.SUBTOTAL) AS TOTAL
FROM VENTA V
INNER JOIN VENTA_PRODUCTO D ON D.ID_VENTA = V.ID_VENTA
WHERE V.ESTADO = 'EMITIDA' AND V.FECHA >= DATEADD(-30 DAY TO CURRENT_DATE);

-- ============================================
-- PASO 2: CON indices  (captura: f3_plan_indice.png)
-- ============================================
ALTER INDEX IX_VENTA_ESTADO_FECHA ACTIVE;
ALTER INDEX IX_VENTA_FECHA_DESC ACTIVE;
COMMIT;

-- "La misma consulta"
SELECT COUNT(*) AS LINEAS, SUM(D.SUBTOTAL) AS TOTAL
FROM VENTA V
INNER JOIN VENTA_PRODUCTO D ON D.ID_VENTA = V.ID_VENTA
WHERE V.ESTADO = 'EMITIDA' AND V.FECHA >= DATEADD(-30 DAY TO CURRENT_DATE);

-- ============================================
-- PASO 3: buscador por nombre  (captura: f3_plan_nombre.png)
-- ============================================
SET STATS OFF;
SET PER_TAB OFF;

-- "Productos cuyo nombre EMPIEZA con Mando" (usa un indice)
SELECT CODIGO, CAST(NOMBRE AS VARCHAR(40)) AS NOMBRE
FROM PRODUCTO WHERE NOMBRE STARTING WITH 'Mando';

-- "Productos cuyo nombre CONTIENE Mando" (lee toda la tabla)
SELECT CODIGO, CAST(NOMBRE AS VARCHAR(40)) AS NOMBRE
FROM PRODUCTO WHERE NOMBRE CONTAINING 'Mando';

-- ============================================
-- PASO 4: los otros indices  (captura: f3_plan_otros.png)
-- ============================================
SET PLAN OFF;
SET PLANONLY ON;

-- "Las ultimas ventas"
SELECT ID_VENTA FROM VENTA ORDER BY FECHA DESC ROWS 5;
-- "Catalogo filtrado por categoria y plataforma"
SELECT CODIGO FROM PRODUCTO WHERE CATEGORIA = 'MANDO' AND PLATAFORMA = 'PS5';
-- "Ofertas"
SELECT CODIGO FROM PRODUCTO WHERE PRECIO_OFERTA IS NOT NULL;
-- "Pedidos pendientes de un cliente"
SELECT COUNT(*) FROM PEDIDO_WEB WHERE ID_CLIENTE = 25 AND ESTADO = 'PENDIENTE';
-- "Ordenes listas para entregar"
SELECT COUNT(*) FROM ORDEN_SERVICIO WHERE ESTADO = 'LISTO';

SET PLANONLY OFF;
COMMIT;
