# Diccionario de datos

Sacado de la propia base con las tablas del sistema (`RDB$`). Para verlo en vivo: [`sql/diccionario.sql`](../sql/diccionario.sql).
Las descripciones son los `COMMENT ON` de `sql/V003__comentarios_diccionario.sql`.

**Frase:** "El diccionario vive dentro de la base; este documento solo lo imprime."

## Dominios

| Dominio | Regla |
|---|---|
| `D_BOOLEANO` | (sin CHECK; fija tipo y valor por defecto) |
| `D_CANTIDAD` | `CHECK (VALUE > 0)` |
| `D_CATEGORIA` | `CHECK (VALUE IN ('CONSOLA','VIDEOJUEGO','MANDO','ACCESORIO'))` |
| `D_CONDICION` | `CHECK (VALUE IN ('NUEVO','USADO'))` |
| `D_DNI` | `CHECK (VALUE SIMILAR TO '[0-9]{8}')` |
| `D_EMAIL` | `CHECK (VALUE LIKE '%_@_%._%')` |
| `D_ESTADO_ORDEN` | `CHECK (VALUE IN ('RECIBIDO','DIAGNOSTICADO','EN_PROCESO','LISTO','ENTREGADO','CANCELADO'))` |
| `D_ESTADO_PEDIDO` | `CHECK (VALUE IN ('PENDIENTE','CONVERTIDO','CANCELADO'))` |
| `D_ESTADO_VENTA` | `CHECK (VALUE IN ('EMITIDA','ANULADA'))` |
| `D_FECHA_HORA` | (sin CHECK; fija tipo y valor por defecto) |
| `D_FORMATO` | `CHECK (VALUE IN ('FISICO','DIGITAL'))` |
| `D_METODO_PAGO` | `CHECK (VALUE IN ('EFECTIVO','TARJETA','YAPE_PLIN','TRANSFERENCIA'))` |
| `D_MONEDA` | `CHECK (VALUE >= 0)` |
| `D_NOMBRE` | `CHECK (TRIM(VALUE) <> '')` |
| `D_PLATAFORMA` | `CHECK (VALUE IN ('PS5','PS4','XBOX_SERIES','XBOX_ONE','SWITCH','SWITCH_2','PC','VR','MULTI'))` |
| `D_ROL` | `CHECK (VALUE IN ('ADMIN','VENDEDOR','TECNICO','CLIENTE'))` |
| `D_RUC` | `CHECK (VALUE SIMILAR TO '(10\|20)[0-9]{9}')` |
| `D_STOCK` | `CHECK (VALUE >= 0)` |
| `D_TELEFONO` | `CHECK (VALUE SIMILAR TO '9[0-9]{8}')` |

## USUARIO

Cuentas para entrar al sistema, de todos los roles

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_USUARIO` | INTEGER | No |  | Identificador automatico |  |
| `NOMBRE_USUARIO` | VARCHAR(30) | No |  | Nombre para iniciar sesion, en minusculas |  |
| `HASH_CLAVE` | VARCHAR(200) | No |  | Huella scrypt de la contrasena, nunca la contrasena |  |
| `ROL` | `D_ROL` (VARCHAR(8)) | No |  | ADMIN, VENDEDOR, TECNICO o CLIENTE |  |
| `NOMBRE_COMPLETO` | `D_NOMBRE` (VARCHAR(100)) | Sí |  | Nombre del trabajador; NULL si es CLIENTE | Solo los trabajadores; el nombre del comprador va en `CLIENTE` (`CHK_USUARIO_NOMBRE_ROL`) |
| `SECRETO_TOTP` | VARCHAR(32) | Sí |  | Secreto del segundo factor; solo para ADMIN | Solo el `ADMIN` usa segundo factor (`CHK_USUARIO_TOTP`) |
| `INTENTOS_FALLIDOS` | SMALLINT | No | 0 | Contrasenas equivocadas seguidas |  |
| `BLOQUEADO_HASTA` | TIMESTAMP WITH TIME ZONE | Sí |  | Fin del bloqueo; NULL si no esta bloqueado | Solo tiene fecha si la cuenta está bloqueada |
| `ACTIVO` | `D_BOOLEANO` (BOOLEAN) | No | TRUE | FALSE si la cuenta esta desactivada |  |
| `FECHA_CREACION` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando se creo la cuenta |  |

**Restricciones**

- `CHK_USUARIO_FORMATO` · `CHECK (NOMBRE_USUARIO SIMILAR TO '[a-z0-9_.]{4,30}')`
- `CHK_USUARIO_INTENTOS` · `CHECK (INTENTOS_FALLIDOS >= 0)`
- `CHK_USUARIO_NOMBRE_ROL` · `CHECK ((ROL <> 'CLIENTE' AND NOMBRE_COMPLETO IS NOT NULL) OR (ROL = 'CLIENTE' AND NOMBRE_COMPLETO IS NULL))`
- `CHK_USUARIO_TOTP` · `CHECK ((ROL = 'ADMIN' AND SECRETO_TOTP IS NOT NULL) OR (ROL <> 'ADMIN' AND SECRETO_TOTP IS NULL))`
- `PK_USUARIO` · PRIMARY KEY (ID_USUARIO)
- `UQ_USUARIO_NOMBRE_USUARIO` · UNIQUE (NOMBRE_USUARIO)

## CLIENTE

Compradores de mostrador y de la web

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_CLIENTE` | INTEGER | No |  | Identificador automatico |  |
| `ID_USUARIO` | INTEGER | Sí |  | Cuenta web; NULL si solo compra en mostrador | Relación 1 a 1 opcional: quien compra en mostrador no tiene cuenta (`CHK_CLIENTE_IDENTIDAD`) |
| `DNI` | `D_DNI` (CHAR(8)) | Sí |  | DNI de 8 digitos; el cliente web lo completa al hacer su primer pedido | El comprador web lo da recién en su primer pedido (`CHK_CLIENTE_IDENTIDAD`) |
| `NOMBRES` | `D_NOMBRE` (VARCHAR(100)) | No |  | Nombres |  |
| `APELLIDOS` | `D_NOMBRE` (VARCHAR(100)) | No |  | Apellidos |  |
| `TELEFONO` | `D_TELEFONO` (VARCHAR(9)) | Sí |  | Celular, opcional | Dato opcional |
| `EMAIL` | `D_EMAIL` (VARCHAR(100)) | Sí |  | Correo en minusculas, opcional | Dato opcional |
| `FECHA_REGISTRO` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando se registro |  |
| `ACEPTA_DATOS` | `D_BOOLEANO` | No | FALSE | **F13 (A12):** el cliente acepto el uso de sus datos personales (Ley 29733) | FALSE en el cliente de mostrador (no firma nada digital) y en las fichas anteriores a la v1.1 |
| `FECHA_CONSENTIMIENTO` | TIMESTAMP WITH TIME ZONE | Sí |  | **F13:** cuando acepto | Solo existe si `ACEPTA_DATOS` es TRUE (`CHK_CLIENTE_CONSENTIMIENTO`) |
| `ANONIMIZADO` | `D_BOOLEANO` | No | FALSE | **F13:** la cuenta fue eliminada: se borraron DNI, telefono y correo, pero la fila y las ventas se conservan | Las ventas son documentos contables y no se pueden borrar |

**Restricciones**

- `CHK_CLIENTE_IDENTIDAD` · `CHECK (DNI IS NOT NULL OR ID_USUARIO IS NOT NULL OR ANONIMIZADO = TRUE)` (F13 agrego la ultima condicion)
- `CHK_CLIENTE_CONSENTIMIENTO` · `ACEPTA_DATOS = TRUE` con fecha, o `FALSE` sin fecha (F13)
- `CHK_CLIENTE_ANONIMO` · si `ANONIMIZADO = TRUE`: DNI, telefono y correo vacios y nombres = 'ANONIMIZADO' (F13)
- `FK_CLIENTE_USUARIO` · FOREIGN KEY (ID_USUARIO) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_CLIENTE` · PRIMARY KEY (ID_CLIENTE)
- `UQ_CLIENTE_DNI` · UNIQUE (DNI)
- `UQ_CLIENTE_EMAIL` · UNIQUE (EMAIL)
- `UQ_CLIENTE_USUARIO` · UNIQUE (ID_USUARIO)

## PROVEEDOR

Empresas que venden mercaderia a la tienda

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_PROVEEDOR` | INTEGER | No |  | Identificador automatico |  |
| `RUC` | `D_RUC` (CHAR(11)) | No |  | RUC de 11 digitos |  |
| `RAZON_SOCIAL` | `D_NOMBRE` (VARCHAR(100)) | No |  | Nombre legal |  |
| `TELEFONO` | `D_TELEFONO` (VARCHAR(9)) | Sí |  | Celular, opcional | Dato opcional |
| `EMAIL` | `D_EMAIL` (VARCHAR(100)) | Sí |  | Correo, opcional | Dato opcional |
| `ACTIVO` | `D_BOOLEANO` (BOOLEAN) | No | TRUE | FALSE si ya no se le compra |  |

**Restricciones**

- `PK_PROVEEDOR` · PRIMARY KEY (ID_PROVEEDOR)
- `UQ_PROVEEDOR_RAZON_SOCIAL` · UNIQUE (RAZON_SOCIAL)
- `UQ_PROVEEDOR_RUC` · UNIQUE (RUC)

## PRODUCTO

Consolas, videojuegos, mandos y accesorios

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_PRODUCTO` | INTEGER | No |  | Identificador automatico |  |
| `CODIGO` | VARCHAR(10) | No |  | Codigo legible, por ejemplo CON001 |  |
| `NOMBRE` | `D_NOMBRE` (VARCHAR(100)) | No |  | Nombre del producto |  |
| `DESCRIPCION` | VARCHAR(300) | Sí |  | Detalle, opcional | Dato opcional |
| `CATEGORIA` | `D_CATEGORIA` (VARCHAR(12)) | No |  | CONSOLA, VIDEOJUEGO, MANDO o ACCESORIO |  |
| `PLATAFORMA` | `D_PLATAFORMA` (VARCHAR(12)) | No |  | Plataforma: PS5, SWITCH, PC, etc. |  |
| `CONDICION` | `D_CONDICION` (VARCHAR(6)) | No | 'NUEVO' | NUEVO o USADO |  |
| `FORMATO` | `D_FORMATO` (VARCHAR(7)) | No | 'FISICO' | FISICO o DIGITAL (codigo prepagado) |  |
| `PRECIO_COMPRA` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Ultimo costo pagado; oculto a vendedores y publico |  |
| `PRECIO_VENTA` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Precio de lista, con IGV incluido |  |
| `PRECIO_OFERTA` | `D_MONEDA` (DECIMAL(12,2)) | Sí |  | Precio rebajado; NULL si no esta en oferta | Solo si el producto está en oferta (`CHK_PRODUCTO_OFERTA`) |
| `STOCK` | `D_STOCK` (INTEGER) | No | 0 | Unidades disponibles |  |
| `STOCK_MINIMO` | `D_STOCK` (INTEGER) | No | 1 | Nivel que avisa que hay que reponer |  |
| `ACTIVO` | `D_BOOLEANO` (BOOLEAN) | No | TRUE | FALSE si ya no se vende |  |
| `FECHA_REGISTRO` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando se registro |  |

**Restricciones**

- `CHK_PRODUCTO_CODIGO` · `CHECK (CODIGO SIMILAR TO '[A-Z]{3}[0-9]{3,7}')`
- `CHK_PRODUCTO_DIGITAL_NUEVO` · `CHECK (FORMATO = 'FISICO' OR CONDICION = 'NUEVO')`
- `CHK_PRODUCTO_FORMATO` · `CHECK (CATEGORIA = 'VIDEOJUEGO' OR FORMATO = 'FISICO')`
- `CHK_PRODUCTO_OFERTA` · `CHECK (PRECIO_OFERTA IS NULL OR (PRECIO_OFERTA < PRECIO_VENTA AND PRECIO_OFERTA >= PRECIO_COMPRA))`
- `CHK_PRODUCTO_PRECIO` · `CHECK (PRECIO_VENTA >= PRECIO_COMPRA)`
- `PK_PRODUCTO` · PRIMARY KEY (ID_PRODUCTO)
- `UQ_PRODUCTO_CODIGO` · UNIQUE (CODIGO)
- `UQ_PRODUCTO_LOGICO` · UNIQUE (NOMBRE, PLATAFORMA, CONDICION, FORMATO)

## ENTRADA_INVENTARIO

Compras: cada producto que ingresa a la tienda

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_ENTRADA` | INTEGER | No |  | Identificador automatico |  |
| `ID_PRODUCTO` | INTEGER | No |  | Producto que ingreso |  |
| `ID_PROVEEDOR` | INTEGER | No |  | A quien se le compro |  |
| `ID_USUARIO` | INTEGER | No |  | Quien registro la entrada |  |
| `CANTIDAD` | `D_CANTIDAD` (INTEGER) | No |  | Unidades recibidas |  |
| `COSTO_UNITARIO` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Costo por unidad |  |
| `FECHA` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando ingreso |  |
| `OBSERVACION` | VARCHAR(200) | Sí |  | Nota opcional | Dato opcional |

**Restricciones**

- `CHK_ENTRADA_INVENTARIO_COSTO` · `CHECK (COSTO_UNITARIO > 0)`
- `FK_ENTRADA_INVENTARIO_PRODUCTO` · FOREIGN KEY (ID_PRODUCTO) → PRODUCTO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_ENTRADA_INVENTARIO_PROVEEDOR` · FOREIGN KEY (ID_PROVEEDOR) → PROVEEDOR, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_ENTRADA_INVENTARIO_USUARIO` · FOREIGN KEY (ID_USUARIO) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_ENTRADA_INVENTARIO` · PRIMARY KEY (ID_ENTRADA)

## VENTA

Cabecera de las boletas

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_VENTA` | INTEGER | No |  | Identificador automatico |  |
| `NUMERO_BOLETA` | VARCHAR(13) | No |  | Numero visible, por ejemplo B001-00000001 |  |
| `ID_CLIENTE` | INTEGER | No |  | Quien compro |  |
| `ID_USUARIO` | INTEGER | No |  | Vendedor |  |
| `FECHA` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Fecha y hora de la venta |  |
| `METODO_PAGO` | `D_METODO_PAGO` (VARCHAR(13)) | No |  | EFECTIVO, TARJETA, YAPE_PLIN o TRANSFERENCIA |  |
| `ESTADO` | `D_ESTADO_VENTA` (VARCHAR(7)) | No | 'EMITIDA' | EMITIDA o ANULADA |  |
| `FECHA_ANULACION` | TIMESTAMP WITH TIME ZONE | Sí |  | Solo si esta anulada | Solo si la venta está anulada (`CHK_VENTA_ANULACION`) |
| `MOTIVO_ANULACION` | VARCHAR(200) | Sí |  | Solo si esta anulada | Solo si está anulada (`CHK_VENTA_ANULACION`) |
| `ID_USUARIO_ANULA` | INTEGER | Sí |  | Quien anulo; solo si esta anulada | Solo si está anulada (`CHK_VENTA_ANULACION`) |
| `ACEPTA_POLITICA` | `D_BOOLEANO` | Sí |  | **F11:** el cliente acepto "no se aceptan devoluciones; garantia solo por falla de fabrica" | Las ventas anteriores a la v1.1 no la tienen. Hoy la exige `SP_CREAR_VENTA`; el `CHECK` llega en la F12 con `ID_TURNO` |

**Restricciones**

- `CHK_VENTA_ANULACION` · `CHECK ((ESTADO = 'EMITIDA' AND FECHA_ANULACION IS NULL AND MOTIVO_ANULACION IS NULL AND ID_USUARIO_ANULA IS NULL) OR (ESTADO = 'ANULADA' AND FECHA_ANULACION IS NOT NULL AND MOTIVO_ANULACION IS NOT NULL AND ID_USUARIO_ANULA IS NOT NULL))`
- `FK_VENTA_CLIENTE` · FOREIGN KEY (ID_CLIENTE) → CLIENTE, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_VENTA_USUARIO` · FOREIGN KEY (ID_USUARIO) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_VENTA_USUARIO_ANULA` · FOREIGN KEY (ID_USUARIO_ANULA) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_VENTA` · PRIMARY KEY (ID_VENTA)
- `UQ_VENTA_BOLETA` · UNIQUE (NUMERO_BOLETA)

## VENTA_PRODUCTO

Productos incluidos en cada boleta

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_VENTA` | INTEGER | No |  | Boleta |  |
| `ID_PRODUCTO` | INTEGER | No |  | Producto vendido |  |
| `CANTIDAD` | `D_CANTIDAD` (INTEGER) | No |  | Unidades |  |
| `PRECIO_UNITARIO` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Precio del momento de la venta |  |
| `DESCUENTO` | `D_MONEDA` (DECIMAL(12,2)) | No | 0 | Rebaja por unidad |  |
| `SUBTOTAL` | TIPO 26 calculada: `(CANTIDAD * (PRECIO_UNITARIO - DESCUENTO))` | calculada |  | Calculado: cantidad por (precio menos descuento) |  |
| `PROBADO` | `D_BOOLEANO` | Sí |  | **F11:** se probo frente al cliente; obligatorio en `CONSOLA` y `MANDO` | Las lineas anteriores a la v1.1 no lo tienen; el procedimiento lo exige en las nuevas |

**Restricciones**

- `CHK_VENTA_PRODUCTO_DESCUENTO` · `CHECK (DESCUENTO >= 0 AND DESCUENTO < PRECIO_UNITARIO)`
- `CHK_VENTA_PRODUCTO_PRECIO` · `CHECK (PRECIO_UNITARIO > 0)`
- `FK_VENTA_PRODUCTO_PRODUCTO` · FOREIGN KEY (ID_PRODUCTO) → PRODUCTO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_VENTA_PRODUCTO_VENTA` · FOREIGN KEY (ID_VENTA) → VENTA, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_VENTA_PRODUCTO` · PRIMARY KEY (ID_VENTA, ID_PRODUCTO)

## PEDIDO_WEB

Pedidos hechos por internet, se pagan en tienda

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_PEDIDO` | INTEGER | No |  | Identificador automatico |  |
| `ID_CLIENTE` | INTEGER | No |  | Quien pidio |  |
| `FECHA` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando se pidio |  |
| `ESTADO` | `D_ESTADO_PEDIDO` (VARCHAR(10)) | No | 'PENDIENTE' | PENDIENTE, CONVERTIDO o CANCELADO |  |
| `ID_VENTA` | INTEGER | Sí |  | Venta generada; solo si fue CONVERTIDO | Solo si el pedido se convirtió en venta (`CHK_PEDIDO_WEB_VENTA`) |
| `ID_USUARIO_CIERRA` | INTEGER | Sí |  | Quien lo convirtio o cancelo | Aún no existe mientras está pendiente (`CHK_PEDIDO_WEB_CIERRE`) |
| `FECHA_CIERRE` | TIMESTAMP WITH TIME ZONE | Sí |  | Cuando se convirtio o cancelo | Aún no existe mientras está pendiente (`CHK_PEDIDO_WEB_CIERRE`) |
| `MOTIVO_CANCELACION` | VARCHAR(200) | Sí |  | Obligatorio si fue CANCELADO | Solo si se cancela (`CHK_PEDIDO_WEB_MOTIVO`) |

**Restricciones**

- `CHK_PEDIDO_WEB_CIERRE` · `CHECK ((ESTADO = 'PENDIENTE' AND FECHA_CIERRE IS NULL AND ID_USUARIO_CIERRA IS NULL) OR (ESTADO <> 'PENDIENTE' AND FECHA_CIERRE IS NOT NULL AND ID_USUARIO_CIERRA IS NOT NULL))`
- `CHK_PEDIDO_WEB_MOTIVO` · `CHECK (ESTADO <> 'CANCELADO' OR MOTIVO_CANCELACION IS NOT NULL)`
- `CHK_PEDIDO_WEB_VENTA` · `CHECK ((ESTADO = 'CONVERTIDO' AND ID_VENTA IS NOT NULL) OR (ESTADO <> 'CONVERTIDO' AND ID_VENTA IS NULL))`
- `FK_PEDIDO_WEB_CLIENTE` · FOREIGN KEY (ID_CLIENTE) → CLIENTE, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_PEDIDO_WEB_USUARIO` · FOREIGN KEY (ID_USUARIO_CIERRA) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_PEDIDO_WEB_VENTA` · FOREIGN KEY (ID_VENTA) → VENTA, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_PEDIDO_WEB` · PRIMARY KEY (ID_PEDIDO)
- `UQ_PEDIDO_WEB_VENTA` · UNIQUE (ID_VENTA)

## PEDIDO_WEB_PRODUCTO

Productos incluidos en cada pedido web

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_PEDIDO` | INTEGER | No |  | Pedido |  |
| `ID_PRODUCTO` | INTEGER | No |  | Producto pedido |  |
| `CANTIDAD` | `D_CANTIDAD` (INTEGER) | No |  | Unidades, maximo 5 |  |
| `PRECIO_UNITARIO` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Precio que vio el cliente |  |
| `SUBTOTAL` | TIPO 26 calculada: `(CANTIDAD * PRECIO_UNITARIO)` | calculada |  | Calculado: cantidad por precio |  |

**Restricciones**

- `CHK_PEDIDO_WEB_PRODUCTO_MAXIMO` · `CHECK (CANTIDAD <= 5)`
- `CHK_PEDIDO_WEB_PRODUCTO_PRECIO` · `CHECK (PRECIO_UNITARIO > 0)`
- `FK_PEDIDO_WEB_PRODUCTO_PEDIDO` · FOREIGN KEY (ID_PEDIDO) → PEDIDO_WEB, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_PEDIDO_WEB_PRODUCTO_PRODUCTO` · FOREIGN KEY (ID_PRODUCTO) → PRODUCTO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_PEDIDO_WEB_PRODUCTO` · PRIMARY KEY (ID_PEDIDO, ID_PRODUCTO)

## TIPO_SERVICIO

Catalogo de servicios del taller

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_TIPO_SERVICIO` | INTEGER | No |  | Identificador automatico |  |
| `NOMBRE` | VARCHAR(40) | No |  | Nombre del servicio |  |
| `DESCRIPCION` | VARCHAR(300) | Sí |  | Detalle, opcional | Dato opcional |
| `PRECIO_BASE` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Precio inicial |  |
| `REQUIERE_ACEPTACION_RIESGO` | `D_BOOLEANO` (BOOLEAN) | No | FALSE | TRUE si el cliente debe aceptar el riesgo |  |
| `ACTIVO` | `D_BOOLEANO` (BOOLEAN) | No | TRUE | FALSE si ya no se ofrece |  |

**Restricciones**

- `CHK_TIPO_SERVICIO_PRECIO` · `CHECK (PRECIO_BASE > 0)`
- `PK_TIPO_SERVICIO` · PRIMARY KEY (ID_TIPO_SERVICIO)
- `UQ_TIPO_SERVICIO_NOMBRE` · UNIQUE (NOMBRE)

## EQUIPO

Aparatos que los clientes llevan al taller

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_EQUIPO` | INTEGER | No |  | Identificador automatico |  |
| `ID_CLIENTE` | INTEGER | No |  | Propietario |  |
| `PLATAFORMA` | `D_PLATAFORMA` (VARCHAR(12)) | No |  | Plataforma del aparato |  |
| `MODELO` | VARCHAR(60) | No |  | Modelo |  |
| `NUMERO_SERIE` | VARCHAR(30) | No |  | Numero de serie, no se repite |  |
| `ESTADO_FISICO` | VARCHAR(200) | Sí |  | Rayones o golpes al recibirlo, opcional | Dato opcional |
| `FECHA_REGISTRO` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando se registro |  |

**Restricciones**

- `CHK_EQUIPO_PLATAFORMA` · `CHECK (PLATAFORMA <> 'MULTI')`
- `FK_EQUIPO_CLIENTE` · FOREIGN KEY (ID_CLIENTE) → CLIENTE, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_EQUIPO` · PRIMARY KEY (ID_EQUIPO)
- `UQ_EQUIPO_NUMERO_SERIE` · UNIQUE (NUMERO_SERIE)

## ORDEN_SERVICIO

Trabajos del taller sobre un equipo

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_ORDEN` | INTEGER | No |  | Identificador automatico |  |
| `ID_EQUIPO` | INTEGER | No |  | Equipo atendido |  |
| `ID_TECNICO` | INTEGER | No |  | Tecnico asignado |  |
| `ID_USUARIO_RECIBE` | INTEGER | No |  | Quien recibio el equipo |  |
| `FALLA_REPORTADA` | VARCHAR(300) | No |  | Lo que cuenta el cliente |  |
| `DIAGNOSTICO` | VARCHAR(500) | Sí |  | Lo que encontro el tecnico; NULL al inicio | Aún no existe al recibir el equipo (`CHK_ORDEN_SERVICIO_DIAGNOSTICO`) |
| `ESTADO` | `D_ESTADO_ORDEN` (VARCHAR(13)) | No | 'RECIBIDO' | Etapa de la orden |  |
| `ACEPTA_RIESGO` | `D_BOOLEANO` (BOOLEAN) | No | FALSE | El cliente acepto el riesgo de flasheo o liberacion |  |
| `GARANTIA_DIAS` | SMALLINT | No | 30 | Dias de garantia, de 0 a 180 |  |
| `METODO_PAGO` | `D_METODO_PAGO` (VARCHAR(13)) | Sí |  | Se llena al entregar | Se paga al entregar (`CHK_ORDEN_SERVICIO_ENTREGA`) |
| `FECHA_RECEPCION` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando ingreso el equipo |  |
| `FECHA_ENTREGA` | TIMESTAMP WITH TIME ZONE | Sí |  | Cuando se entrego; NULL si sigue en la tienda | Aún no se entrega (`CHK_ORDEN_SERVICIO_ENTREGA`) |
| `DECLARA_PROPIEDAD` | BOOLEAN | Sí |  | **F13 (A11):** el cliente declara que el equipo es suyo y no es robado | NULL = orden anterior a la v1.1; en las nuevas el CHECK exige TRUE (`CHK_ORDEN_SERVICIO_PROPIEDAD`) |
| `FECHA_LISTO` | TIMESTAMP WITH TIME ZONE | Sí |  | **F13:** desde cuando el equipo esta LISTO esperando al cliente; de aqui se cuentan los 90 dias | Solo existe desde LISTO (`CHK_ORDEN_SERVICIO_LISTO`) |
| `FECHA_ULTIMO_AVISO` | TIMESTAMP WITH TIME ZONE | Sí |  | **F13:** cuando se le aviso al cliente por ultima vez | Sin aviso no hay abandono (`CHK_ORDEN_SERVICIO_AVISO`, `_ABANDONO`) |

**Restricciones**

- `CHK_ORDEN_SERVICIO_DIAGNOSTICO` · `CHECK (ESTADO IN ('RECIBIDO','CANCELADO') OR DIAGNOSTICO IS NOT NULL)`
- `CHK_ORDEN_SERVICIO_ENTREGA` · `CHECK ((ESTADO = 'ENTREGADO' AND FECHA_ENTREGA IS NOT NULL AND METODO_PAGO IS NOT NULL) OR (ESTADO <> 'ENTREGADO' AND FECHA_ENTREGA IS NULL AND METODO_PAGO IS NULL))`
- `CHK_ORDEN_SERVICIO_FECHAS` · `CHECK (FECHA_ENTREGA IS NULL OR FECHA_ENTREGA >= FECHA_RECEPCION)`
- `CHK_ORDEN_SERVICIO_GARANTIA` · `CHECK (GARANTIA_DIAS BETWEEN 0 AND 180)`
- F13: `CHK_ORDEN_SERVICIO_PROPIEDAD`, `CHK_ORDEN_SERVICIO_LISTO`, `CHK_ORDEN_SERVICIO_AVISO` y `CHK_ORDEN_SERVICIO_ABANDONO` (un equipo ABANDONADO exige aviso previo). `D_ESTADO_ORDEN` ahora admite `ABANDONADO`; solo `SP_MARCAR_ABANDONADO` lo pone (LISTO, con aviso, 90 dias o mas).
- `FK_ORDEN_SERVICIO_EQUIPO` · FOREIGN KEY (ID_EQUIPO) → EQUIPO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_ORDEN_SERVICIO_RECIBE` · FOREIGN KEY (ID_USUARIO_RECIBE) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_ORDEN_SERVICIO_TECNICO` · FOREIGN KEY (ID_TECNICO) → USUARIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_ORDEN_SERVICIO` · PRIMARY KEY (ID_ORDEN)

## ORDEN_SERVICIO_TIPO_SERVICIO

Servicios incluidos en cada orden

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_ORDEN` | INTEGER | No |  | Orden |  |
| `ID_TIPO_SERVICIO` | INTEGER | No |  | Servicio realizado |  |
| `PRECIO_COBRADO` | `D_MONEDA` (DECIMAL(12,2)) | No |  | Precio final del servicio |  |
| `OBSERVACION` | VARCHAR(200) | Sí |  | Nota opcional | Dato opcional |

**Restricciones**

- `CHK_ORDEN_SERVICIO_TIPO_SERVICIO_PRECIO` · `CHECK (PRECIO_COBRADO > 0)`
- `FK_ORDEN_SERVICIO_TIPO_SERVICIO_ORDEN` · FOREIGN KEY (ID_ORDEN) → ORDEN_SERVICIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_ORDEN_SERVICIO_TIPO_SERVICIO_TIPO` · FOREIGN KEY (ID_TIPO_SERVICIO) → TIPO_SERVICIO, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `PK_ORDEN_SERVICIO_TIPO_SERVICIO` · PRIMARY KEY (ID_ORDEN, ID_TIPO_SERVICIO)

## AUDITORIA

Registro de cambios importantes

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_AUDITORIA` | BIGINT | No |  | Identificador automatico |  |
| `TABLA_AFECTADA` | VARCHAR(63) | No |  | Tabla que cambio |  |
| `OPERACION` | VARCHAR(6) | No |  | INSERT, UPDATE o DELETE |  |
| `ID_REGISTRO` | VARCHAR(30) | No |  | Llave de la fila que cambio |  |
| `VALOR_ANTERIOR` | VARCHAR(1000) | Sí |  | Como estaba antes | En un `INSERT` no hay valor anterior |
| `VALOR_NUEVO` | VARCHAR(1000) | Sí |  | Como quedo | En un `DELETE` no hay valor nuevo |
| `ID_USUARIO_APP` | INTEGER | Sí |  | Usuario de la pagina; NULL si se cambio fuera de ella | Vacío si el cambio se hizo fuera de la app |
| `IP_ORIGEN` | VARCHAR(45) | Sí |  | IP del navegador | Vacío si el cambio se hizo fuera de la app |
| `IP_CONEXION` | VARCHAR(45) | Sí |  | IP desde la que se conecto a Firebird | Vacío en una conexión local sin red |
| `USUARIO_BD` | VARCHAR(63) | No |  | Usuario de Firebird que hizo el cambio |  |
| `FECHA` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando ocurrio |  |

**Restricciones**

- `CHK_AUDITORIA_OPERACION` · `CHECK (OPERACION IN ('INSERT','UPDATE','DELETE'))`
- `PK_AUDITORIA` · PRIMARY KEY (ID_AUDITORIA)

## RECLAMO_GARANTIA

**F11 (A7).** Reclamo de garantia de 30 dias sobre una linea exacta de una boleta. Se resuelve con **cambio por otro igual**; nunca se devuelve dinero.

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_RECLAMO` | INTEGER | No |  | Numero del reclamo (automatico) |  |
| `ID_VENTA` | INTEGER | No |  | Boleta reclamada (con `ID_PRODUCTO` forma la llave foranea compuesta) |  |
| `ID_PRODUCTO` | INTEGER | No |  | Producto reclamado, de esa misma boleta |  |
| `FALLA_REPORTADA` | VARCHAR(300) | No |  | Lo que cuenta el cliente |  |
| `ID_USUARIO_RECIBE` | INTEGER | No |  | Quien recibe el reclamo en el mostrador |  |
| `ID_TECNICO` | INTEGER | Sí |  | Tecnico que diagnostica | Se asigna al diagnosticar (`CHK_RECLAMO_GARANTIA_ESTADO`) |
| `DIAGNOSTICO` | VARCHAR(500) | Sí |  | Lo que encontro el tecnico | Vacio mientras esta `RECIBIDO` |
| `ESTADO` | `D_ESTADO_GARANTIA` (VARCHAR(9)) | No | 'RECIBIDO' | RECIBIDO, PROCEDE, RECHAZADO o CAMBIADO |  |
| `MOTIVO_RECHAZO` | `D_MOTIVO_RECHAZO` (VARCHAR(14)) | Sí |  | MAL_USO, SIN_FALLA, FUERA_DE_PLAZO o SIN_GARANTIA | Solo si esta `RECHAZADO` |
| `ID_USUARIO_AUTORIZA` | INTEGER | Sí |  | Supervisor o admin que autorizo el cambio | Solo si esta `CAMBIADO` |
| `FECHA_RECLAMO` | `D_FECHA_HORA` | No | CURRENT_TIMESTAMP | Cuando se recibio |  |
| `FECHA_CIERRE` | TIMESTAMP WITH TIME ZONE | Sí |  | Cuando se rechazo o se cambio | Vacio mientras esta en tramite |

**Restricciones**

- `PK_RECLAMO_GARANTIA` · PRIMARY KEY (ID_RECLAMO)
- `FK_RECLAMO_GARANTIA_VENTA_PRODUCTO` · FOREIGN KEY (ID_VENTA, ID_PRODUCTO) → VENTA_PRODUCTO, **compuesta**, `ON DELETE NO ACTION ON UPDATE CASCADE`
- `FK_RECLAMO_GARANTIA_USUARIO_RECIBE`, `_TECNICO` y `_AUTORIZA` · tres llaves hacia USUARIO
- `CHK_RECLAMO_GARANTIA_FALLA` · la falla no puede estar vacia
- `CHK_RECLAMO_GARANTIA_ESTADO` · dice, estado por estado, que columnas van llenas y cuales vacias
- `CHK_RECLAMO_GARANTIA_AUTORIZA` · `ID_USUARIO_AUTORIZA IS NULL OR ID_USUARIO_AUTORIZA <> ID_TECNICO` (el tecnico no autoriza su propio cambio)

**Dominios nuevos:** `D_ESTADO_GARANTIA` (`RECIBIDO`, `PROCEDE`, `RECHAZADO`, `CAMBIADO`) y `D_MOTIVO_RECHAZO` (`MAL_USO`, `SIN_FALLA`, `FUERA_DE_PLAZO`, `SIN_GARANTIA`).

**Frase:** "El reclamo se ata a la linea exacta de la boleta con una llave foranea compuesta; asi no se puede reclamar algo que no se compro."

## CAJA_TURNO

**F12 (A8).** Turno de caja de un cajero: del momento en que abre con su sencillo hasta que cuenta el efectivo y cierra. El efectivo esperado y la diferencia **no se guardan**: los calcula la vista `V_CAJA_TURNO`.

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_TURNO` | INTEGER | No |  | Numero del turno (automatico) |  |
| `ID_USUARIO` | INTEGER | No |  | Cajero dueño del turno |  |
| `FECHA_APERTURA` | `D_FECHA_HORA` | No | CURRENT_TIMESTAMP | Cuando abrio |  |
| `MONTO_INICIAL` | `D_MONEDA` | No |  | Sencillo con el que abre |  |
| `ESTADO` | `D_ESTADO_CAJA` (VARCHAR(7)) | No | 'ABIERTA' | ABIERTA o CERRADA |  |
| `FECHA_CIERRE` | TIMESTAMP WITH TIME ZONE | Sí |  | Cuando cerro | Vacio mientras esta ABIERTA (`CHK_CAJA_TURNO_CIERRE`) |
| `MONTO_CONTADO` | `D_MONEDA` | Sí |  | Efectivo que conto el cajero al cerrar | Vacio mientras esta ABIERTA |
| `ID_USUARIO_SUPERVISA` | INTEGER | Sí |  | Supervisor que firmo el cierre | Solo cuando la diferencia pasa de S/ 5.00 |
| `OBSERVACION` | VARCHAR(200) | Sí |  | Explicacion de la diferencia | Solo cuando hay diferencia |

**Restricciones**

- `PK_CAJA_TURNO` · PRIMARY KEY (ID_TURNO)
- `FK_CAJA_TURNO_USUARIO` y `FK_CAJA_TURNO_USUARIO_SUPERVISA` · dos llaves hacia USUARIO
- `UQ_CAJA_TURNO_ABIERTO` · **indice unico parcial** (`WHERE ESTADO = 'ABIERTA'`): un solo turno abierto por cajero
- `CHK_CAJA_TURNO_CIERRE` · abierta sin cierre ni conteo; cerrada con los dos
- `CHK_CAJA_TURNO_SUPERVISA` · el supervisor no puede ser el mismo cajero
- `CHK_CAJA_TURNO_FECHAS` · el cierre no es anterior a la apertura

**Columnas nuevas en otras tablas:** `VENTA.ID_TURNO` y `ORDEN_SERVICIO.ID_TURNO_COBRO` (FK a `CAJA_TURNO`, vacias solo en lo anterior a la v1.1). `CHK_VENTA_POLITICA` (`ID_TURNO IS NULL OR ACEPTA_POLITICA = TRUE`) cierra el pendiente de la F11; `CHK_ORDEN_SERVICIO_TURNO_COBRO` solo permite turno de cobro si la orden esta `ENTREGADO`.

**Dominios nuevos:** `D_ESTADO_CAJA` (`ABIERTA`, `CERRADA`) y `D_ESTADO_CONTEO` (`EN_CURSO`, `APROBADO`, `RECHAZADO`).

**Frase:** "Cada turno cuadra solo: el sistema calcula cuanto efectivo deberia haber y una diferencia grande necesita la firma del supervisor."

## CONTEO_INVENTARIO

**F12 (A9).** Cabecera del conteo fisico: lo cuenta el almacenero y lo aprueba otra persona.

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_CONTEO` | INTEGER | No |  | Numero del conteo (automatico) |  |
| `ID_USUARIO_CUENTA` | INTEGER | No |  | Almacenero que cuenta |  |
| `FECHA` | `D_FECHA_HORA` | No | CURRENT_TIMESTAMP | Cuando empezo |  |
| `ESTADO` | `D_ESTADO_CONTEO` | No | 'EN_CURSO' | EN_CURSO, APROBADO o RECHAZADO |  |
| `ID_USUARIO_APRUEBA` | INTEGER | Sí |  | Quien lo resolvio | Vacio mientras esta EN_CURSO |
| `FECHA_APROBACION` | TIMESTAMP WITH TIME ZONE | Sí |  | Cuando se resolvio | Vacio mientras esta EN_CURSO |
| `OBSERVACION` | VARCHAR(200) | Sí |  | Comentario de quien resuelve | Es opcional |

**Restricciones:** `PK_CONTEO_INVENTARIO`; dos FK a USUARIO; `CHK_CONTEO_INVENTARIO_APROBACION` (los datos de resolucion solo van si ya no esta EN_CURSO); `CHK_CONTEO_INVENTARIO_PROPIO` (quien aprueba no es quien cuenta).

## CONTEO_INVENTARIO_PRODUCTO

**F12 (A9).** Tabla de la relacion N:M conteo–producto, con PK compuesta `(ID_CONTEO, ID_PRODUCTO)`.

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_CONTEO` | INTEGER | No |  | Conteo al que pertenece la linea |  |
| `ID_PRODUCTO` | INTEGER | No |  | Producto contado |  |
| `STOCK_SISTEMA` | `D_STOCK` | No |  | Foto del stock al contar |  |
| `CANTIDAD_CONTADA` | `D_STOCK` | No |  | Lo que conto el almacenero |  |
| `DIFERENCIA` | calculada: `(CANTIDAD_CONTADA - STOCK_SISTEMA)` | calculada |  | Sobrante o faltante |  |
| `MOTIVO` | VARCHAR(200) | Sí |  | Por que hay diferencia | Obligatorio solo si la diferencia no es 0 (`CHK_CONTEO_INVENTARIO_PRODUCTO_MOTIVO`) |

Al aprobar, `SP_RESOLVER_CONTEO` hace `STOCK = STOCK + DIFERENCIA`; asi no pisa ventas hechas entre el conteo y la aprobacion.

## COMPRA_USADO

**F12 (A10).** La tienda le compra un equipo usado a una persona (con DNI). Sube 1 el stock del producto usado.

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_COMPRA_USADO` | INTEGER | No |  | Numero de la compra (automatico) |  |
| `ID_CLIENTE` | INTEGER | No |  | Persona que vende (con DNI) |  |
| `ID_PRODUCTO` | INTEGER | No |  | Producto usado que entra |  |
| `NUMERO_SERIE` | VARCHAR | No |  | Serie del equipo (no se repite) |  |
| `MONTO_PAGADO` | `D_MONEDA` | No |  | Dinero que sale de la caja |  |
| `DECLARA_PROCEDENCIA` | `D_BOOLEANO` | No |  | El vendedor declara que el equipo es suyo (debe ser verdadero) |  |
| `ID_USUARIO_REGISTRA` | INTEGER | No |  | Quien registra la compra |  |
| `ID_TECNICO_REVISA` | INTEGER | No |  | Tecnico que reviso el equipo |  |
| `ID_TURNO` | INTEGER | No |  | Turno de caja del que salio el dinero |  |
| `FECHA` | `D_FECHA_HORA` | No | CURRENT_TIMESTAMP | Cuando se compro |  |

**Restricciones:** `PK_COMPRA_USADO`; `UQ_COMPRA_USADO_SERIE`; `CHK_COMPRA_USADO_SERIE` (serie no vacia); `CHK_COMPRA_USADO_MONTO` (mayor que 0); `CHK_COMPRA_USADO_PROCEDENCIA`; `CHK_COMPRA_USADO_TECNICO` (el tecnico no es quien registra); FK a CLIENTE, PRODUCTO, dos a USUARIO y una a CAJA_TURNO. `SP_COMPRAR_USADO` ademas limita a 2 compras por DNI en 30 dias (`E_LIMITE_COMPRAS_USADO`) y rechaza series de equipos de otro cliente (`E_SERIE_SOSPECHOSA`).

**Frase:** "Cada equipo usado queda con su serie, su vendedor con DNI y la firma de un tecnico distinto de quien paga."

## SCHEMA_VERSION

Scripts de migracion ya aplicados a la base

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `VERSION` | VARCHAR(10) | No |  | Numero del script, por ejemplo V001 |  |
| `DESCRIPCION` | VARCHAR(100) | No |  | Que hizo el script |  |
| `FECHA_APLICADA` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando se aplico |  |
| `APLICADO_POR` | VARCHAR(63) | No | CURRENT_USER | Usuario de Firebird que lo aplico |  |

**Restricciones**

- `PK_SCHEMA_VERSION` · PRIMARY KEY (VERSION)

## AUDITORIA_HISTORICO

Registros de auditoria antiguos, archivados

| Columna | Tipo o dominio | ¿NULL? | Por defecto | Descripción | ¿Por qué puede ser NULL? |
|---|---|---|---|---|---|
| `ID_AUDITORIA` | BIGINT | No |  | El mismo ID que tenia en AUDITORIA |  |
| `TABLA_AFECTADA` | VARCHAR(63) | No |  | Tabla que cambio |  |
| `OPERACION` | VARCHAR(6) | No |  | INSERT, UPDATE o DELETE |  |
| `ID_REGISTRO` | VARCHAR(30) | No |  | Llave de la fila que cambio |  |
| `VALOR_ANTERIOR` | VARCHAR(1000) | Sí |  | Como estaba antes | En un `INSERT` no hay valor anterior |
| `VALOR_NUEVO` | VARCHAR(1000) | Sí |  | Como quedo | En un `DELETE` no hay valor nuevo |
| `ID_USUARIO_APP` | INTEGER | Sí |  | Usuario de la pagina | Vacío si el cambio se hizo fuera de la app |
| `IP_ORIGEN` | VARCHAR(45) | Sí |  | IP del navegador | Vacío si el cambio se hizo fuera de la app |
| `IP_CONEXION` | VARCHAR(45) | Sí |  | IP desde la que se conecto a Firebird | Vacío en una conexión local sin red |
| `USUARIO_BD` | VARCHAR(63) | No |  | Usuario de Firebird que hizo el cambio |  |
| `FECHA` | `D_FECHA_HORA` (TIMESTAMP WITH TIME ZONE) | No | CURRENT_TIMESTAMP | Cuando ocurrio |  |

**Restricciones**

- `CHK_AUDITORIA_HISTORICO_OPERACION` · `CHECK (OPERACION IN ('INSERT','UPDATE','DELETE'))`
- `PK_AUDITORIA_HISTORICO` · PRIMARY KEY (ID_AUDITORIA)
