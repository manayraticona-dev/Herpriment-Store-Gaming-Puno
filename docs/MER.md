# MER: Herpriment Store Gaming Puno

## Notacion Chen (rombos y ovalos)

![MER en notacion Chen](MER.png)

Para editarlo: abrir `MER.drawio` en draw.io.

## Notacion pata de gallo (la misma base)

```mermaid
erDiagram
    USUARIO |o--o| CLIENTE : "cuenta web"
    USUARIO ||--o{ ENTRADA_INVENTARIO : registra
    PROVEEDOR ||--o{ ENTRADA_INVENTARIO : abastece
    PRODUCTO ||--o{ ENTRADA_INVENTARIO : ingresa
    CLIENTE ||--o{ VENTA : compra
    USUARIO ||--o{ VENTA : vende
    USUARIO |o--o{ VENTA : anula
    USUARIO |o--o{ VENTA : USUARIO_VENTA_AUTORIZA
    VENTA ||--|{ VENTA_PRODUCTO : contiene
    PRODUCTO ||--o{ VENTA_PRODUCTO : "se vende en"
    USUARIO |o--o{ VENTA_PRODUCTO : USUARIO_VENTA_PRODUCTO_AUTORIZA
    VENTA_PRODUCTO ||--o{ RECLAMO_GARANTIA : VENTA_PRODUCTO_RECLAMO_GARANTIA
    USUARIO ||--o{ RECLAMO_GARANTIA : USUARIO_RECLAMO_RECIBE
    USUARIO |o--o{ RECLAMO_GARANTIA : USUARIO_RECLAMO_TECNICO
    USUARIO |o--o{ RECLAMO_GARANTIA : USUARIO_RECLAMO_AUTORIZA
    CLIENTE ||--o{ PEDIDO_WEB : hace
    VENTA |o--o| PEDIDO_WEB : "nace de"
    USUARIO |o--o{ PEDIDO_WEB : cierra
    PEDIDO_WEB ||--|{ PEDIDO_WEB_PRODUCTO : contiene
    PRODUCTO ||--o{ PEDIDO_WEB_PRODUCTO : "se pide en"
    CLIENTE ||--o{ EQUIPO : posee
    EQUIPO ||--o{ ORDEN_SERVICIO : recibe
    USUARIO ||--o{ ORDEN_SERVICIO : repara
    USUARIO ||--o{ ORDEN_SERVICIO : recepciona
    ORDEN_SERVICIO ||--|{ ORDEN_SERVICIO_TIPO_SERVICIO : incluye
    TIPO_SERVICIO ||--o{ ORDEN_SERVICIO_TIPO_SERVICIO : "se aplica en"
    USUARIO ||--o{ CAJA_TURNO : USUARIO_CAJA_TURNO_CAJERO
    USUARIO |o--o{ CAJA_TURNO : USUARIO_CAJA_TURNO_SUPERVISA
    CAJA_TURNO |o--o{ VENTA : CAJA_TURNO_VENTA
    CAJA_TURNO |o--o{ ORDEN_SERVICIO : CAJA_TURNO_ORDEN_SERVICIO
    CAJA_TURNO ||--o{ COMPRA_USADO : CAJA_TURNO_COMPRA_USADO
    USUARIO ||--o{ CONTEO_INVENTARIO : USUARIO_CONTEO_INVENTARIO_CUENTA
    USUARIO |o--o{ CONTEO_INVENTARIO : USUARIO_CONTEO_INVENTARIO_APRUEBA
    CONTEO_INVENTARIO ||--|{ CONTEO_INVENTARIO_PRODUCTO : contiene
    PRODUCTO ||--o{ CONTEO_INVENTARIO_PRODUCTO : "se cuenta en"
    CLIENTE ||--o{ COMPRA_USADO : "vende un usado"
    PRODUCTO ||--o{ COMPRA_USADO : "se compra usado"
    USUARIO ||--o{ COMPRA_USADO : USUARIO_COMPRA_USADO_REGISTRA
    USUARIO ||--o{ COMPRA_USADO : USUARIO_COMPRA_USADO_TECNICO

    USUARIO {
        INTEGER ID_USUARIO PK
        VARCHAR NOMBRE_USUARIO UK
        VARCHAR HASH_CLAVE
        D_ROL ROL
        D_NOMBRE NOMBRE_COMPLETO
        VARCHAR SECRETO_TOTP
        SMALLINT INTENTOS_FALLIDOS
        TIMESTAMP_TZ BLOQUEADO_HASTA
        D_BOOLEANO ACTIVO
        D_FECHA_HORA FECHA_CREACION
        DATE EN_PRUEBA_HASTA
    }
    CLIENTE {
        INTEGER ID_CLIENTE PK
        INTEGER ID_USUARIO FK, UK
        D_DNI DNI UK
        D_NOMBRE NOMBRES
        D_NOMBRE APELLIDOS
        D_TELEFONO TELEFONO
        D_EMAIL EMAIL UK
        D_FECHA_HORA FECHA_REGISTRO
        D_BOOLEANO ACEPTA_DATOS
        TIMESTAMP_TZ FECHA_CONSENTIMIENTO
        D_BOOLEANO ANONIMIZADO
    }
    PROVEEDOR {
        INTEGER ID_PROVEEDOR PK
        D_RUC RUC UK
        D_NOMBRE RAZON_SOCIAL UK
        D_TELEFONO TELEFONO
        D_EMAIL EMAIL
        D_BOOLEANO ACTIVO
    }
    PRODUCTO {
        INTEGER ID_PRODUCTO PK
        VARCHAR CODIGO UK
        D_NOMBRE NOMBRE
        VARCHAR DESCRIPCION
        D_CATEGORIA CATEGORIA
        D_PLATAFORMA PLATAFORMA
        D_CONDICION CONDICION
        D_FORMATO FORMATO
        D_MONEDA PRECIO_COMPRA
        D_MONEDA PRECIO_VENTA
        D_MONEDA PRECIO_OFERTA
        D_STOCK STOCK
        D_STOCK STOCK_MINIMO
        D_BOOLEANO ACTIVO
        D_FECHA_HORA FECHA_REGISTRO
        D_UBICACION UBICACION
    }
    ENTRADA_INVENTARIO {
        INTEGER ID_ENTRADA PK
        INTEGER ID_PRODUCTO FK
        INTEGER ID_PROVEEDOR FK
        INTEGER ID_USUARIO FK
        D_CANTIDAD CANTIDAD
        D_MONEDA COSTO_UNITARIO
        D_FECHA_HORA FECHA
        VARCHAR OBSERVACION
    }
    VENTA {
        INTEGER ID_VENTA PK
        VARCHAR NUMERO_BOLETA UK
        INTEGER ID_CLIENTE FK
        INTEGER ID_USUARIO FK
        D_FECHA_HORA FECHA
        D_METODO_PAGO METODO_PAGO
        D_ESTADO_VENTA ESTADO
        TIMESTAMP_TZ FECHA_ANULACION
        VARCHAR MOTIVO_ANULACION
        INTEGER ID_USUARIO_ANULA FK
        INTEGER ID_USUARIO_AUTORIZA_ANULACION FK
        D_BOOLEANO ACEPTA_POLITICA
        INTEGER ID_TURNO FK
    }
    VENTA_PRODUCTO {
        INTEGER ID_VENTA PK, FK
        INTEGER ID_PRODUCTO PK, FK
        D_CANTIDAD CANTIDAD
        D_MONEDA PRECIO_UNITARIO
        D_MONEDA DESCUENTO
        CALCULADO SUBTOTAL
        INTEGER ID_USUARIO_AUTORIZA FK
        D_BOOLEANO PROBADO
    }
    RECLAMO_GARANTIA {
        INTEGER ID_RECLAMO PK
        INTEGER ID_VENTA FK
        INTEGER ID_PRODUCTO FK
        VARCHAR FALLA_REPORTADA
        INTEGER ID_USUARIO_RECIBE FK
        INTEGER ID_TECNICO FK
        VARCHAR DIAGNOSTICO
        D_ESTADO_GARANTIA ESTADO
        D_MOTIVO_RECHAZO MOTIVO_RECHAZO
        INTEGER ID_USUARIO_AUTORIZA FK
        D_FECHA_HORA FECHA_RECLAMO
        TIMESTAMP_TZ FECHA_CIERRE
    }
    PEDIDO_WEB {
        INTEGER ID_PEDIDO PK
        INTEGER ID_CLIENTE FK
        D_FECHA_HORA FECHA
        D_ESTADO_PEDIDO ESTADO
        INTEGER ID_VENTA FK, UK
        INTEGER ID_USUARIO_CIERRA FK
        TIMESTAMP_TZ FECHA_CIERRE
        VARCHAR MOTIVO_CANCELACION
    }
    PEDIDO_WEB_PRODUCTO {
        INTEGER ID_PEDIDO PK, FK
        INTEGER ID_PRODUCTO PK, FK
        D_CANTIDAD CANTIDAD
        D_MONEDA PRECIO_UNITARIO
        CALCULADO SUBTOTAL
    }
    TIPO_SERVICIO {
        INTEGER ID_TIPO_SERVICIO PK
        VARCHAR NOMBRE UK
        VARCHAR DESCRIPCION
        D_MONEDA PRECIO_BASE
        D_BOOLEANO REQUIERE_ACEPTACION_RIESGO
        D_BOOLEANO ACTIVO
    }
    EQUIPO {
        INTEGER ID_EQUIPO PK
        INTEGER ID_CLIENTE FK
        D_PLATAFORMA PLATAFORMA
        VARCHAR MODELO
        VARCHAR NUMERO_SERIE UK
        VARCHAR ESTADO_FISICO
        D_FECHA_HORA FECHA_REGISTRO
    }
    ORDEN_SERVICIO {
        INTEGER ID_ORDEN PK
        INTEGER ID_EQUIPO FK
        INTEGER ID_TECNICO FK
        INTEGER ID_USUARIO_RECIBE FK
        VARCHAR FALLA_REPORTADA
        VARCHAR DIAGNOSTICO
        D_ESTADO_ORDEN ESTADO
        D_BOOLEANO ACEPTA_RIESGO
        BOOLEAN DECLARA_PROPIEDAD
        SMALLINT GARANTIA_DIAS
        D_METODO_PAGO METODO_PAGO
        D_FECHA_HORA FECHA_RECEPCION
        TIMESTAMP_TZ FECHA_ENTREGA
        TIMESTAMP_TZ FECHA_LISTO
        TIMESTAMP_TZ FECHA_ULTIMO_AVISO
        INTEGER ID_TURNO_COBRO FK
    }
    ORDEN_SERVICIO_TIPO_SERVICIO {
        INTEGER ID_ORDEN PK, FK
        INTEGER ID_TIPO_SERVICIO PK, FK
        D_MONEDA PRECIO_COBRADO
        VARCHAR OBSERVACION
    }
    CAJA_TURNO {
        INTEGER ID_TURNO PK
        INTEGER ID_USUARIO FK
        D_FECHA_HORA FECHA_APERTURA
        D_MONEDA MONTO_INICIAL
        D_ESTADO_CAJA ESTADO
        TIMESTAMP_TZ FECHA_CIERRE
        D_MONEDA MONTO_CONTADO
        INTEGER ID_USUARIO_SUPERVISA FK
        VARCHAR OBSERVACION
    }
    CONTEO_INVENTARIO {
        INTEGER ID_CONTEO PK
        INTEGER ID_USUARIO_CUENTA FK
        D_FECHA_HORA FECHA
        D_ESTADO_CONTEO ESTADO
        INTEGER ID_USUARIO_APRUEBA FK
        TIMESTAMP_TZ FECHA_APROBACION
        VARCHAR OBSERVACION
    }
    CONTEO_INVENTARIO_PRODUCTO {
        INTEGER ID_CONTEO PK, FK
        INTEGER ID_PRODUCTO PK, FK
        D_STOCK STOCK_SISTEMA
        D_STOCK CANTIDAD_CONTADA
        CALCULADO DIFERENCIA
        VARCHAR MOTIVO
    }
    COMPRA_USADO {
        INTEGER ID_COMPRA_USADO PK
        INTEGER ID_CLIENTE FK
        INTEGER ID_PRODUCTO FK
        VARCHAR NUMERO_SERIE UK
        D_MONEDA MONTO_PAGADO
        D_BOOLEANO DECLARA_PROCEDENCIA
        INTEGER ID_USUARIO_REGISTRA FK
        INTEGER ID_TECNICO_REVISA FK
        INTEGER ID_TURNO FK
        D_FECHA_HORA FECHA
    }
    AUDITORIA {
        BIGINT ID_AUDITORIA PK
        VARCHAR TABLA_AFECTADA
        VARCHAR OPERACION
        VARCHAR ID_REGISTRO
        VARCHAR VALOR_ANTERIOR
        VARCHAR VALOR_NUEVO
        INTEGER ID_USUARIO_APP
        VARCHAR IP_ORIGEN
        VARCHAR IP_CONEXION
        VARCHAR USUARIO_BD
        D_FECHA_HORA FECHA
    }
```

- **v1.1 (F10):** `D_ROL` suma `SUPERVISOR` y `ALMACENERO` (valores de `USUARIO.ROL`, no son tablas). `USUARIO.EN_PRUEBA_HASTA` marca los 30 dias de prueba. `VENTA.ID_USUARIO_AUTORIZA_ANULACION` y `VENTA_PRODUCTO.ID_USUARIO_AUTORIZA` guardan quien aprobo una anulacion o un descuento mayor al 10 %. `PRODUCTO.UBICACION` (`TIENDA` o `ALMACEN`).
- `MER.png` y `MER.drawio` (notacion Chen) ya incluyen lo de la F10: rombos `USUARIO_VENTA_AUTORIZA` y `USUARIO_VENTA_PRODUCTO_AUTORIZA`, y los ovalos `EN_PRUEBA_HASTA` y `UBICACION`. `USUARIO_VENTA_PRODUCTO_AUTORIZA` une a `USUARIO` con la relacion `VENTA_PRODUCTO` (que ya tiene atributos y genera tabla).
- **v1.2 (F11):** tabla nueva `RECLAMO_GARANTIA` (garantia de 30 dias, A7), atada a la linea exacta de la boleta con una llave foranea compuesta `(ID_VENTA, ID_PRODUCTO)` hacia `VENTA_PRODUCTO`. Tres relaciones con `USUARIO`: quien recibe, el tecnico que diagnostica y el supervisor que autoriza (el CHECK exige que el que autoriza no sea el tecnico). `VENTA.ACEPTA_POLITICA` y `VENTA_PRODUCTO.PROBADO` registran la prueba frente al cliente (A6). Dominios nuevos: `D_ESTADO_GARANTIA` y `D_MOTIVO_RECHAZO`.
- `MER.drawio` (Chen) ya incluye lo de la F11: entidad `RECLAMO_GARANTIA`, rombos `VENTA_PRODUCTO_RECLAMO_GARANTIA`, `USUARIO_RECLAMO_RECIBE`, `USUARIO_RECLAMO_TECNICO` y `USUARIO_RECLAMO_AUTORIZA`, y los ovalos `PROBADO` y `ACEPTA_POLITICA`. El PNG `MER v1.2 (con F11).png` se genero a partir de `MER.drawio` (los PNG anteriores se conservan para comparar).
- **v1.3 (F12):** 4 tablas nuevas (el MER pasa de 15 a **19** tablas). `CAJA_TURNO` (A8): el turno de un cajero, con sencillo inicial, efectivo contado al cerrar y, si la diferencia pasa de S/ 5.00, el supervisor que firmo (el CHECK exige que no sea el cajero). Un indice unico parcial (`UQ_CAJA_TURNO_ABIERTO`) permite un solo turno ABIERTO por cajero. El efectivo esperado y la diferencia **no se guardan**: los calcula la vista `V_CAJA_TURNO`. `VENTA.ID_TURNO` y `ORDEN_SERVICIO.ID_TURNO_COBRO` dicen en que turno se cobro (vacios solo en lo anterior a la v1.1); el CHECK `CHK_VENTA_POLITICA` exige politica aceptada en toda venta con turno.
- `CONTEO_INVENTARIO` (A9) es la cabecera del conteo fisico (cuenta el almacenero, aprueba otro usuario) y `CONTEO_INVENTARIO_PRODUCTO` es la relacion N:M conteo-producto, con la foto del stock (`STOCK_SISTEMA`), lo contado y `DIFERENCIA` calculada. `COMPRA_USADO` (A10) registra la compra de un equipo usado a una persona con DNI: serie unica, declaracion de procedencia y tecnico que lo reviso (distinto de quien registra). Dominios nuevos: `D_ESTADO_CAJA` y `D_ESTADO_CONTEO`.
- **v1.4 (F13):** no hay tablas nuevas (siguen **19**). Cambian dos tablas. `ORDEN_SERVICIO` suma `DECLARA_PROPIEDAD` (el cliente declara que el equipo es suyo; `NULL` solo en las ordenes anteriores a la v1.1, y el CHECK exige `TRUE` en las nuevas), `FECHA_LISTO` (desde cuando el equipo espera al cliente) y `FECHA_ULTIMO_AVISO` (cuando se le aviso por ultima vez); el estado `ABANDONADO` pasa a ser valido, pero solo si hubo aviso y pasaron 90 dias desde `FECHA_LISTO`. `CLIENTE` suma `ACEPTA_DATOS`, `FECHA_CONSENTIMIENTO` y `ANONIMIZADO` (Ley 29733: consentimiento al registrarse y eliminacion de cuenta por anonimizacion; un cliente anonimizado conserva su fila y sus ventas pero sin DNI, telefono ni correo). No hay relaciones nuevas.
- `MER v1.4 (con F13).png` (tambien es `MER.png`) dibuja los 6 atributos nuevos en **verde**; `MER v1.4 (con F13) - solo F13.png` muestra solo esas dos tablas y sus atributos nuevos (fuente: `MER F13 detalle.drawio`).
- `MER.drawio` (Chen) ya incluye lo de la F12: entidades `CAJA_TURNO`, `CONTEO_INVENTARIO` y `COMPRA_USADO`; el rombo con atributos `CONTEO_INVENTARIO_PRODUCTO` (N:M); y los rombos `USUARIO_CAJA_TURNO_CAJERO`, `USUARIO_CAJA_TURNO_SUPERVISA`, `CAJA_TURNO_VENTA`, `CAJA_TURNO_ORDEN_SERVICIO`, `CAJA_TURNO_COMPRA_USADO`, `USUARIO_CONTEO_INVENTARIO_CUENTA`, `USUARIO_CONTEO_INVENTARIO_APRUEBA`, `CLIENTE_COMPRA_USADO`, `PRODUCTO_COMPRA_USADO`, `USUARIO_COMPRA_USADO_REGISTRA` y `USUARIO_COMPRA_USADO_TECNICO`. En el dibujo completo (`MER v1.3 (con F12).png`, que tambien es `MER.png`) **todo lo nuevo de la F12 va en rojo**, para distinguirlo de lo que ya existia. `MER v1.3 (con F12) - solo F12.png` muestra solo las 4 tablas nuevas y las 5 tablas viejas con las que se relacionan (en gris), y se lee mejor; su fuente es `MER F12 detalle.drawio`. Los PNG anteriores se conservan para comparar.
- `AUDITORIA` no tiene relaciones a proposito: el rastro sobrevive aunque se borre el registro.
- `SCHEMA_VERSION` y `AUDITORIA_HISTORICO` son tablas tecnicas y no van en el MER.
