-- Herpriment Store - V009: indices
-- Las PK, FK y UNIQUE ya tienen indice automatico: aqui no se repiten.

-- COMPUESTO (dos columnas): reportes de ventas EMITIDAS entre dos fechas.
CREATE INDEX IX_VENTA_ESTADO_FECHA ON VENTA (ESTADO, FECHA);

-- DESCENDENTE: "las ultimas ventas" (ORDER BY FECHA DESC).
CREATE DESCENDING INDEX IX_VENTA_FECHA_DESC ON VENTA (FECHA);

-- Filtros del catalogo por categoria y plataforma.
CREATE INDEX IX_PRODUCTO_CATEGORIA_PLATAFORMA ON PRODUCTO (CATEGORIA, PLATAFORMA);

-- Buscador por nombre: NO se crea indice aqui. La regla UQ_PRODUCTO_LOGICO
-- ya creo uno que empieza por NOMBRE, y STARTING WITH lo usa. Otro indice
-- sobre NOMBRE seria un duplicado (BD-PER-01). CONTAINING no puede usarlo,
-- porque busca en cualquier parte del texto.

-- PARCIALES: solo guardan las filas que cumplen el WHERE.

-- Seccion "Ofertas": solo los productos que tienen oferta.
CREATE INDEX IX_PRODUCTO_OFERTA ON PRODUCTO (PRECIO_OFERTA)
WHERE PRECIO_OFERTA IS NOT NULL;

-- Pedidos pendientes: regla de "maximo 3" y bandeja del vendedor.
CREATE INDEX IX_PEDIDO_WEB_PENDIENTE ON PEDIDO_WEB (ID_CLIENTE)
WHERE ESTADO = 'PENDIENTE';

-- Bandeja del taller por estado.
CREATE INDEX IX_ORDEN_SERVICIO_ESTADO ON ORDEN_SERVICIO (ESTADO);

-- Pantalla de auditoria (por fecha) e historial de un registro.
CREATE INDEX IX_AUDITORIA_FECHA ON AUDITORIA (FECHA);
CREATE INDEX IX_AUDITORIA_TABLA_REGISTRO ON AUDITORIA (TABLA_AFECTADA, ID_REGISTRO);

-- ============================================
-- ANOTAR ESTA VERSION Y CONFIRMAR
-- ============================================
INSERT INTO SCHEMA_VERSION (VERSION, DESCRIPCION)
VALUES ('V009', 'Indices');

COMMIT;
