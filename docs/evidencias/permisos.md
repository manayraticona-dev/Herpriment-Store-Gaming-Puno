# Comprobación de la Fase 2: permisos y auditoría

**Estado: ejecutado.** Todas las pruebas dieron el resultado esperado. La base se reconstruyó con `sql/reiniciar.bat` (`f2_reconstruccion.png`).

Criterios del PDF: **BD-SEG-01** (roles y mínimo privilegio) y **BD-SEG-04** (auditoría).

Antes: `V004` a `V008` aplicados y los usuarios demo insertados.
En cada `CONNECT`, reemplazar `CLAVE` por la contraseña de ese usuario (no escribirla en este archivo).

## 1. APP_INTERNA: no puede tocar tablas, sí usar vistas

```sql
CONNECT 'localhost:herpriment' USER 'APP_INTERNA' PASSWORD 'CLAVE';
SELECT COUNT(*) FROM PRODUCTO;
SELECT COUNT(*) FROM V_PRODUCTO_VENTA;
```

- [x] La primera **falla** con `no permission for SELECT access to TABLE PRODUCTO`.
- [x] La segunda devuelve `43`.

Captura: `f2_sin_permiso.png`

## 2. Venta de prueba con los procedimientos

Seguir en la misma conexión y **no hacer `COMMIT` hasta el paso 2.5**: la "nota adhesiva" (contexto) dura lo que dura la transacción.

### 2.1 Entra mercadería (como admin)

```sql
SET LIST ON;
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP',
         (SELECT CAST(ID_USUARIO AS VARCHAR(20)) FROM V_USUARIO_ADMIN WHERE NOMBRE_USUARIO = 'admin')),
       RDB$SET_CONTEXT('USER_TRANSACTION', 'IP_ORIGEN', '192.168.1.50')
FROM RDB$DATABASE;

EXECUTE PROCEDURE SP_REGISTRAR_ENTRADA(
  (SELECT ID_PRODUCTO FROM V_PRODUCTO_VENTA WHERE CODIGO = 'MAN001'),
  (SELECT ID_PROVEEDOR FROM V_PROVEEDOR WHERE RUC = '20100000001'),
  5, 225.00, 'Entrada de prueba');
```

`192.168.1.50` es una IP de ejemplo: en el sistema la pondrá el backend.

### 2.2 El vendedor vende 2 mandos

```sql
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP',
         (SELECT CAST(ID_USUARIO AS VARCHAR(20)) FROM V_USUARIO_ADMIN WHERE NOMBRE_USUARIO = 'vendedor1'))
FROM RDB$DATABASE;

EXECUTE PROCEDURE SP_CREAR_VENTA(
  (SELECT ID_CLIENTE FROM V_CLIENTE WHERE DNI = '70000001'), 'EFECTIVO');

EXECUTE PROCEDURE SP_AGREGAR_DETALLE_VENTA(
  (SELECT MAX(ID_VENTA) FROM V_VENTA_RESUMEN),
  (SELECT ID_PRODUCTO FROM V_PRODUCTO_VENTA WHERE CODIGO = 'MAN001'),
  2, 10.00);

SELECT NUMERO_BOLETA, CLIENTE, VENDEDOR, TOTAL, OP_GRAVADA, IGV FROM V_VENTA_RESUMEN;
SELECT CODIGO, STOCK FROM V_PRODUCTO_VENTA WHERE CODIGO = 'MAN001';
```

- [x] Total `558.00`, operación gravada `472.88`, IGV `85.12`.
- [x] Stock de `MAN001`: `3`.

Captura: `f2_venta.png`

### 2.3 Las reglas se defienden (las tres deben fallar)

```sql
EXECUTE PROCEDURE SP_AGREGAR_DETALLE_VENTA(
  (SELECT MAX(ID_VENTA) FROM V_VENTA_RESUMEN),
  (SELECT ID_PRODUCTO FROM V_PRODUCTO_VENTA WHERE CODIGO = 'MAN001'),
  1, 100.00);

EXECUTE PROCEDURE SP_AGREGAR_DETALLE_VENTA(
  (SELECT MAX(ID_VENTA) FROM V_VENTA_RESUMEN),
  (SELECT ID_PRODUCTO FROM V_PRODUCTO_VENTA WHERE CODIGO = 'MAN001'),
  50, 0);

EXECUTE PROCEDURE SP_ANULAR_VENTA(
  (SELECT MAX(ID_VENTA) FROM V_VENTA_RESUMEN), 'Prueba de anulacion');
```

- [x] `E_DESCUENTO_EXCEDE_TOPE`
- [x] `E_STOCK_INSUFICIENTE`
- [x] `E_ACCESO_DENEGADO` (un vendedor no puede anular)

Captura: `f2_reglas.png`

### 2.4 El admin sí puede anular

```sql
SELECT RDB$SET_CONTEXT('USER_TRANSACTION', 'ID_USUARIO_APP',
         (SELECT CAST(ID_USUARIO AS VARCHAR(20)) FROM V_USUARIO_ADMIN WHERE NOMBRE_USUARIO = 'admin'))
FROM RDB$DATABASE;

EXECUTE PROCEDURE SP_ANULAR_VENTA(
  (SELECT MAX(ID_VENTA) FROM V_VENTA_RESUMEN), 'Prueba de anulacion');

SELECT CODIGO, STOCK FROM V_PRODUCTO_VENTA WHERE CODIGO = 'MAN001';
```

- [x] El stock vuelve a `5`.

### 2.5 Confirmar y mirar el rastro

```sql
COMMIT;

SELECT FECHA, TABLA_AFECTADA, OPERACION, VALOR_ANTERIOR, VALOR_NUEVO,
       USUARIO_APP, IP_ORIGEN, IP_CONEXION, USUARIO_BD
FROM V_AUDITORIA
WHERE TABLA_AFECTADA IN ('PRODUCTO', 'VENTA')
ORDER BY ID_AUDITORIA DESC;
```

- [x] Fila `VENTA`: de `EMITIDA` a `ANULADA`, con `USUARIO_APP = admin`.
- [x] Fila `PRODUCTO`: costo de `230.00` a `225.00`.
- [x] Las dos con `IP_ORIGEN`, `IP_CONEXION` y `USUARIO_BD = APP_INTERNA`.

Captura: `f2_auditoria.png`

## 3. APP_PUBLICA

```sql
CONNECT 'localhost:herpriment' USER 'APP_PUBLICA' PASSWORD 'CLAVE';
SELECT COUNT(*) FROM V_CATALOGO_PUBLICO;
SELECT COUNT(*) FROM PRODUCTO;
SELECT COUNT(*) FROM V_USUARIO_AUTH;
```

- [x] La primera funciona (`43`); las otras dos fallan por permiso.

## 4. APP_CLIENTE

```sql
CONNECT 'localhost:herpriment' USER 'APP_CLIENTE' PASSWORD 'CLAVE';
SELECT COUNT(*) FROM V_CATALOGO_PUBLICO;
SELECT COUNT(*) FROM V_CLIENTE;
EXECUTE PROCEDURE SP_ANULAR_VENTA(1, 'x');
```

- [x] La primera funciona; las otras dos fallan por permiso.

## 5. REPORTES

```sql
CONNECT 'localhost:herpriment' USER 'REPORTES' PASSWORD 'CLAVE';
SELECT COUNT(*) FROM V_RPT_STOCK_BAJO;
SELECT COUNT(*) FROM V_PRODUCTO_ADMIN;
```

- [x] La primera funciona; la segunda falla por permiso.

## 6. BACKUP_OP

```sql
CONNECT 'localhost:herpriment' USER 'BACKUP_OP' PASSWORD 'CLAVE';
SELECT COUNT(*) FROM PRODUCTO;
SELECT COUNT(*) FROM V_CATALOGO_PUBLICO;
```

- [x] Las dos fallan: solo sirve para respaldos (se prueba en la Fase 4).

Capturas de los pasos 3 a 6: `f2_otros_usuarios_publica.png`, `f2_otros_usuarios_cliente.png`, `f2_otros_usuarios_reportes.png` y `f2_otros_usuarios_backup.png`.
