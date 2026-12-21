-- Herpriment Store - las 18 consultas de algebra relacional
-- QUÉ HACE: el SQL de cada consulta de docs/consultas-algebra.md.
-- POR QUÉ ASÍ: muestra cada operador del algebra con el estilo de clase.
-- CÓMO EXPLICARLO: "cada SELECT es la traduccion de su expresion de algebra".
-- Conectado como TIENDA_OWNER. Copiar y pegar una consulta a la vez.

-- ============================================
-- 1) "Productos de PS5 con precio final mayor a 200"   (seleccion y proyeccion)
-- ============================================
SELECT CODIGO, NOMBRE, COALESCE(PRECIO_OFERTA, PRECIO_VENTA) AS PRECIO_FINAL
FROM PRODUCTO
WHERE PLATAFORMA = 'PS5' AND COALESCE(PRECIO_OFERTA, PRECIO_VENTA) > 200;

-- ============================================
-- 2) "Boletas con el nombre del cliente y del vendedor"   (join)
-- ============================================
-- ROWS 10 solo para no llenar la pantalla: quitarlo para ver todas.
SELECT V.NUMERO_BOLETA, C.NOMBRES, C.APELLIDOS, U.NOMBRE_COMPLETO AS VENDEDOR
FROM VENTA V
INNER JOIN CLIENTE C ON C.ID_CLIENTE = V.ID_CLIENTE
INNER JOIN USUARIO U ON U.ID_USUARIO = V.ID_USUARIO
ORDER BY V.ID_VENTA ROWS 10;

-- ============================================
-- 3) "Productos que nunca se vendieron"   (diferencia)
-- ============================================
SELECT CODIGO, NOMBRE
FROM PRODUCTO
WHERE ID_PRODUCTO NOT IN (SELECT D.ID_PRODUCTO
                          FROM VENTA_PRODUCTO D
                          INNER JOIN VENTA V ON V.ID_VENTA = D.ID_VENTA
                          WHERE V.ESTADO = 'EMITIDA');

-- ============================================
-- 4) "Compradores web que nunca hicieron un pedido"   (diferencia)
-- ============================================
SELECT ID_CLIENTE, NOMBRES, APELLIDOS
FROM CLIENTE
WHERE ID_USUARIO IS NOT NULL
  AND ID_CLIENTE NOT IN (SELECT ID_CLIENTE FROM PEDIDO_WEB);

-- ============================================
-- 5) "Clientes que compraron o repararon un equipo"   (union)
-- ============================================
SELECT C.ID_CLIENTE, C.NOMBRES, C.APELLIDOS
FROM CLIENTE C
INNER JOIN VENTA V ON V.ID_CLIENTE = C.ID_CLIENTE
WHERE V.ESTADO = 'EMITIDA' AND C.DNI IS DISTINCT FROM '00000000'
UNION
SELECT C.ID_CLIENTE, C.NOMBRES, C.APELLIDOS
FROM CLIENTE C
INNER JOIN EQUIPO E ON E.ID_CLIENTE = C.ID_CLIENTE
INNER JOIN ORDEN_SERVICIO O ON O.ID_EQUIPO = E.ID_EQUIPO
WHERE O.ESTADO = 'ENTREGADO';

-- ============================================
-- 6) "Clientes que compraron y tambien repararon"   (interseccion)
-- ============================================
-- Firebird no tiene INTERSECT: se escribe con IN.
SELECT ID_CLIENTE, NOMBRES, APELLIDOS
FROM CLIENTE
WHERE DNI IS DISTINCT FROM '00000000'
  AND ID_CLIENTE IN (SELECT ID_CLIENTE FROM VENTA WHERE ESTADO = 'EMITIDA')
  AND ID_CLIENTE IN (SELECT E.ID_CLIENTE
                     FROM EQUIPO E
                     INNER JOIN ORDEN_SERVICIO O ON O.ID_EQUIPO = E.ID_EQUIPO
                     WHERE O.ESTADO = 'ENTREGADO');

-- ============================================
-- 7) "Ingresos por categoria (ventas emitidas)"   (agrupacion)
-- ============================================
SELECT P.CATEGORIA, SUM(D.SUBTOTAL) AS INGRESO
FROM VENTA V
INNER JOIN VENTA_PRODUCTO D ON D.ID_VENTA = V.ID_VENTA
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = D.ID_PRODUCTO
WHERE V.ESTADO = 'EMITIDA'
GROUP BY P.CATEGORIA;

-- ============================================
-- 8) "Tecnicos con mas de 20 ordenes entregadas"   (agrupacion con HAVING)
-- ============================================
SELECT U.NOMBRE_COMPLETO, COUNT(O.ID_ORDEN) AS ENTREGADAS
FROM USUARIO U
INNER JOIN ORDEN_SERVICIO O ON O.ID_TECNICO = U.ID_USUARIO
WHERE O.ESTADO = 'ENTREGADO'
GROUP BY U.NOMBRE_COMPLETO
HAVING COUNT(O.ID_ORDEN) > 20;

-- ============================================
-- 9) "Ingresos por tipo de servicio"   (agrupacion)
-- ============================================
SELECT T.NOMBRE, SUM(D.PRECIO_COBRADO) AS INGRESO
FROM TIPO_SERVICIO T
INNER JOIN ORDEN_SERVICIO_TIPO_SERVICIO D ON D.ID_TIPO_SERVICIO = T.ID_TIPO_SERVICIO
INNER JOIN ORDEN_SERVICIO O ON O.ID_ORDEN = D.ID_ORDEN
WHERE O.ESTADO = 'ENTREGADO'
GROUP BY T.NOMBRE;

-- ============================================
-- 10) "Clientes que compraron en todas las categorias"   (division)
-- ============================================
SELECT C.ID_CLIENTE, C.NOMBRES, C.APELLIDOS
FROM CLIENTE C
INNER JOIN VENTA V ON V.ID_CLIENTE = C.ID_CLIENTE
INNER JOIN VENTA_PRODUCTO D ON D.ID_VENTA = V.ID_VENTA
INNER JOIN PRODUCTO P ON P.ID_PRODUCTO = D.ID_PRODUCTO
WHERE V.ESTADO = 'EMITIDA' AND C.DNI IS DISTINCT FROM '00000000'
GROUP BY C.ID_CLIENTE, C.NOMBRES, C.APELLIDOS
HAVING COUNT(DISTINCT P.CATEGORIA) = (SELECT COUNT(DISTINCT CATEGORIA) FROM PRODUCTO);

-- ============================================
-- 11) "Tecnicos que hicieron todos los tipos de servicio"   (division)
-- ============================================
SELECT U.ID_USUARIO, U.NOMBRE_COMPLETO
FROM USUARIO U
INNER JOIN ORDEN_SERVICIO O ON O.ID_TECNICO = U.ID_USUARIO
INNER JOIN ORDEN_SERVICIO_TIPO_SERVICIO D ON D.ID_ORDEN = O.ID_ORDEN
WHERE O.ESTADO IN ('LISTO', 'ENTREGADO')
GROUP BY U.ID_USUARIO, U.NOMBRE_COMPLETO
HAVING COUNT(DISTINCT D.ID_TIPO_SERVICIO) = (SELECT COUNT(*) FROM TIPO_SERVICIO);

-- ============================================
-- 12) "El producto mas caro, sin usar MAX"
-- ============================================
SELECT NOMBRE, PRECIO_VENTA
FROM PRODUCTO
WHERE PRECIO_VENTA NOT IN (SELECT P1.PRECIO_VENTA
                           FROM PRODUCTO P1, PRODUCTO P2
                           WHERE P1.PRECIO_VENTA < P2.PRECIO_VENTA);

-- ============================================
-- 13) "El servicio mas barato, sin usar MIN"
-- ============================================
SELECT NOMBRE, PRECIO_BASE
FROM TIPO_SERVICIO
WHERE PRECIO_BASE NOT IN (SELECT T1.PRECIO_BASE
                          FROM TIPO_SERVICIO T1, TIPO_SERVICIO T2
                          WHERE T1.PRECIO_BASE > T2.PRECIO_BASE);

-- ============================================
-- 14) "Clientes con pedidos web convertidos en venta"   (subconsulta con IN)
-- ============================================
SELECT NOMBRES, APELLIDOS
FROM CLIENTE
WHERE ID_CLIENTE IN (SELECT ID_CLIENTE FROM PEDIDO_WEB WHERE ESTADO = 'CONVERTIDO');

-- ============================================
-- 15) "Productos activos con stock bajo y sin entradas en 90 dias"   (NOT IN)
-- ============================================
SELECT CODIGO, NOMBRE, STOCK, STOCK_MINIMO
FROM PRODUCTO
WHERE ACTIVO AND STOCK <= STOCK_MINIMO
  AND ID_PRODUCTO NOT IN (SELECT ID_PRODUCTO
                          FROM ENTRADA_INVENTARIO
                          WHERE FECHA >= DATEADD(-90 DAY TO CURRENT_TIMESTAMP));

-- ============================================
-- 16) "Productos nuevos vendidos que nunca tuvieron reclamo de garantia"   (diferencia, v1.1)
-- ============================================
SELECT P.CODIGO, P.NOMBRE
FROM PRODUCTO P
WHERE P.CONDICION = 'NUEVO'
  AND P.ID_PRODUCTO IN (SELECT D.ID_PRODUCTO
                        FROM VENTA_PRODUCTO D
                        INNER JOIN VENTA V ON V.ID_VENTA = D.ID_VENTA
                        WHERE V.ESTADO = 'EMITIDA')
  AND P.ID_PRODUCTO NOT IN (SELECT R.ID_PRODUCTO FROM RECLAMO_GARANTIA R);

-- ============================================
-- 17) "Cajeros con mas de un cierre con faltante"   (agrupar con HAVING, v1.1)
-- ============================================
-- V_CAJA_TURNO ya calcula DIFERENCIA = contado - esperado. Faltante = diferencia negativa.
SELECT CAJERO, COUNT(*) AS CIERRES_CON_FALTANTE, SUM(DIFERENCIA) AS TOTAL_FALTANTE
FROM V_CAJA_TURNO
WHERE ESTADO = 'CERRADA' AND DIFERENCIA < 0
GROUP BY CAJERO
HAVING COUNT(*) > 1;

-- ============================================
-- 18) "Supervisores que aprobaron todos los tipos de operacion"   (division, v1.1)
-- ============================================
-- Un par (quien autorizo, tipo) por cada aprobacion; si un supervisor tiene los 3 tipos, aprobo todo.
SELECT U.ID_USUARIO, U.NOMBRE_COMPLETO
FROM (SELECT ID_USUARIO_AUTORIZA AS ID_USUARIO, 'DESCUENTO' AS TIPO
      FROM VENTA_PRODUCTO WHERE ID_USUARIO_AUTORIZA IS NOT NULL
      UNION
      SELECT ID_USUARIO_AUTORIZA_ANULACION, 'ANULACION'
      FROM VENTA WHERE ID_USUARIO_AUTORIZA_ANULACION IS NOT NULL
      UNION
      SELECT ID_USUARIO_AUTORIZA, 'GARANTIA'
      FROM RECLAMO_GARANTIA WHERE ID_USUARIO_AUTORIZA IS NOT NULL) A
INNER JOIN USUARIO U ON U.ID_USUARIO = A.ID_USUARIO
WHERE U.ROL = 'SUPERVISOR'
GROUP BY U.ID_USUARIO, U.NOMBRE_COMPLETO
HAVING COUNT(DISTINCT A.TIPO) = 3;
