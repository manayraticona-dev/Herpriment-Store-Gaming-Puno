-- Herpriment Store - diccionario de datos sacado de la propia base
-- QUÉ HACE: lista cada tabla y columna con su tipo, nulo y descripcion.
-- POR QUÉ ASÍ: BD-MOD-04; el diccionario sale de la base, no se escribe de memoria.
-- CÓMO EXPLICARLO: "Firebird guarda la lista de sus tablas en tablas propias (RDB$) y yo las consulto".
-- Conectado como TIENDA_OWNER.

-- ============================================
-- 1) COLUMNAS
-- ============================================
-- RDB$RELATION_FIELDS = columnas de cada tabla.
-- RDB$FIELDS          = el tipo de cada una (o su dominio).
SELECT CAST(TRIM(C.RDB$RELATION_NAME) AS VARCHAR(30)) AS TABLA,
       CAST(TRIM(C.RDB$FIELD_NAME) AS VARCHAR(30)) AS COLUMNA,
       CAST(IIF(C.RDB$FIELD_SOURCE STARTING WITH 'RDB$', '-', TRIM(C.RDB$FIELD_SOURCE)) AS VARCHAR(17)) AS DOMINIO,
       CAST(CASE T.RDB$FIELD_TYPE
              WHEN 7  THEN IIF(T.RDB$FIELD_SUB_TYPE = 0, 'SMALLINT', 'DECIMAL')
              WHEN 8  THEN IIF(T.RDB$FIELD_SUB_TYPE = 0, 'INTEGER', 'DECIMAL')
              WHEN 16 THEN IIF(T.RDB$FIELD_SUB_TYPE = 0, 'BIGINT', 'DECIMAL(' || T.RDB$FIELD_PRECISION || ',' || (-T.RDB$FIELD_SCALE) || ')')
              WHEN 14 THEN 'CHAR(' || T.RDB$CHARACTER_LENGTH || ')'
              WHEN 37 THEN 'VARCHAR(' || T.RDB$CHARACTER_LENGTH || ')'
              WHEN 23 THEN 'BOOLEAN'
              WHEN 29 THEN 'TIMESTAMP WITH TIME ZONE'
              WHEN 26 THEN 'DECIMAL'
              ELSE 'TIPO ' || T.RDB$FIELD_TYPE
            END AS VARCHAR(25)) AS TIPO,
       IIF(COALESCE(C.RDB$NULL_FLAG, T.RDB$NULL_FLAG, 0) = 1, 'NO', 'SI') AS NULO,
       CAST(C.RDB$DESCRIPTION AS VARCHAR(100)) AS DESCRIPCION
FROM RDB$RELATION_FIELDS C
INNER JOIN RDB$FIELDS T ON T.RDB$FIELD_NAME = C.RDB$FIELD_SOURCE
INNER JOIN RDB$RELATIONS R ON R.RDB$RELATION_NAME = C.RDB$RELATION_NAME
WHERE COALESCE(R.RDB$SYSTEM_FLAG, 0) = 0 AND R.RDB$VIEW_BLR IS NULL
ORDER BY C.RDB$RELATION_NAME, C.RDB$FIELD_POSITION;

-- ============================================
-- 2) RESTRICCIONES (PK, FK, UNIQUE y CHECK)
-- ============================================
SELECT CAST(TRIM(RDB$RELATION_NAME) AS VARCHAR(30)) AS TABLA,
       CAST(TRIM(RDB$CONSTRAINT_TYPE) AS VARCHAR(12)) AS TIPO,
       CAST(TRIM(RDB$CONSTRAINT_NAME) AS VARCHAR(45)) AS NOMBRE
FROM RDB$RELATION_CONSTRAINTS
WHERE RDB$CONSTRAINT_TYPE <> 'NOT NULL'
ORDER BY RDB$RELATION_NAME, RDB$CONSTRAINT_TYPE, RDB$CONSTRAINT_NAME;
