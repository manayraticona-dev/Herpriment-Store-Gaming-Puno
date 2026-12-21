# Seguridad, explicada en simple

**Idea central:** la seguridad no depende solo de la página. Hay tres puertas: la web (comodidad), la API (decide) y la base de datos (última palabra).

## 1. Usuarios y roles (RBAC, `BD-SEG-01`)

RBAC = cada usuario tiene solo los permisos de su rol.

| Usuario de Firebird | Lo usa | Puede |
|---|---|---|
| `SYSDBA` | Solo la instalación | Crear los usuarios del servidor |
| `TIENDA_OWNER` | Yo, desde `isql` | Es dueño de la base; corre las migraciones y los respaldos completos |
| `APP_PUBLICA` | Visitantes | Ver el catálogo y registrarse |
| `APP_CLIENTE` | Compradores | Ver lo suyo y hacer pedidos |
| `APP_INTERNA` | Login y personal | Vistas y procedimientos internos |
| `REPORTES` | Reportes del admin | Solo las vistas `V_RPT_*` |
| `BACKUP_OP` | Respaldo incremental | Herramientas de respaldo |

La app **nunca** entra como `SYSDBA` ni como dueño. Prueba: [evidencias/permisos.md](evidencias/permisos.md).

**Frase:** "Si roban la clave pública, solo pueden ver el catálogo."

## 2. Vistas y procedimientos (`BD-SEG-01` y `02`)

- **Vista:** una ventana que muestra algunas columnas y esconde la tabla. El vendedor ve el teléfono tapado y no ve el costo.
- **Procedimiento:** un botón guardado en la base. La app lo ejecuta, pero no puede escribir en las tablas.
- **Consultas con `?`:** lo que escribe el usuario viaja aparte del SQL, así que nunca se ejecuta como orden (contra inyección SQL).

**Frase:** "La app mira por ventanas y aprieta botones; no toca las tablas."

## 3. Los riesgos OWASP (`SEC-02`)

OWASP = la lista conocida de ataques web más comunes.

| Riesgo | En simple | Defensa aquí |
|---|---|---|
| Inyección SQL | Escribir SQL en un formulario | `?` en todos los repositorios; procedimientos sin SQL del usuario |
| XSS | Colar un script en la página | React escapa el texto; cabecera CSP (solo scripts propios) |
| CSRF | Otra web envía formularios a tu nombre | Token en `X-CSRF-Token` y cookie `SameSite=Strict` |
| IDOR | Cambiar un número para ver lo ajeno | El usuario sale de la sesión; lo ajeno responde 404; el procedimiento vuelve a revisar |
| Control de acceso | Entrar donde no toca | Sin sesión 401, otro rol 403 (`middlewares/auth.js`) |
| Fuerza bruta | Probar miles de claves | Bloqueo tras 5 fallos (15 min) y límite de intentos por IP |
| SSRF | Que el servidor visite una URL del atacante | No aplica: el servidor no abre URLs del usuario |

Límites por IP: login 10 cada 15 min, MFA 5 cada 15 min, registro 5 por hora, pedidos 10 por hora.

## 4. Contraseñas, sesión y MFA (`SEC-01`)

- **scrypt:** se guarda una huella (hash), no la clave. No se puede recuperar.
- **Sesión:** cookie que JavaScript no puede leer; vence a los 30 minutos sin uso o a las 8 horas.
- **MFA (TOTP):** el `ADMIN` escribe además un código de 6 dígitos del celular, que cambia cada 30 segundos.
- **OAuth y JWT:** no aplican: no hay inicio con terceros y la sesión del servidor ya vence.

**Frase:** "El administrador necesita algo que sabe y algo que tiene."

## 5. Secretos y cifrado (`SEC-03`, `BD-SEG-03`)

- Las claves están solo en `.env` (no se sube a Git). `V000` con contraseñas tampoco se sube.
- `WireCrypt = Required`: lo que viaja entre la API y Firebird va cifrado.
- Los respaldos se cifran con AES-256 ([backup-restore.md](backup-restore.md)).
- La cookie lleva `secure: false` porque es local; con HTTPS va en `true`.

## 6. Auditoría (`BD-SEG-04`)

Seis triggers anotan los cambios importantes: valor anterior y nuevo, usuario de la app, usuario de Firebird y dos IP. Nunca guardan el hash ni el secreto TOTP.

**Frase:** "Nadie puede saltarse el registro: lo escribe la base, no la app."

## 6.1 Garantías y separación de funciones (F11)

Quien recibe el reclamo, quien lo diagnostica y quien autoriza el cambio son **tres personas distintas**:

| Paso | Lo hace | La base lo exige con |
|---|---|---|
| Recibir el reclamo | VENDEDOR, SUPERVISOR o ADMIN | `SP_CREAR_RECLAMO_GARANTIA`: solo producto nuevo y físico, venta emitida y hasta 30 días |
| Diagnosticar | TÉCNICO | `SP_DIAGNOSTICAR_GARANTIA`: `E_NO_ES_TECNICO` para otro rol |
| Autorizar el cambio | SUPERVISOR o ADMIN, con su clave | `SP_CAMBIAR_POR_GARANTIA` y `CHK_RECLAMO_GARANTIA_AUTORIZA`: no puede ser el técnico |

La clave del supervisor la verifica el backend con `scrypt` (igual que el login) y cuenta los intentos fallidos. El trigger `TR_RECLAMO_GARANTIA_AUDITORIA` deja el rastro de cada paso.

**Prueba antes de entregar (A6):** consolas y mandos se prueban frente al cliente (`VENTA_PRODUCTO.PROBADO`) y el cliente acepta la política (`VENTA.ACEPTA_POLITICA`). Los exige `SP_CREAR_VENTA`; si falta algo responde `E_PRUEBA_REQUERIDA` o `E_POLITICA_NO_ACEPTADA`. La casilla de la pantalla es comodidad; la regla la pone la base.

**Frase:** "Nadie se controla a sí mismo: el que recibe no diagnostica y el técnico no autoriza su propio cambio."

## 6.2 Caja, conteo y usados: separación de funciones (F12)

| Control | Lo hace | La base lo exige con |
|---|---|---|
| Vender o entregar con cobro | Cajero con turno abierto | `E_CAJA_NO_ABIERTA` en `SP_CREAR_VENTA` y `SP_CAMBIAR_ESTADO_ORDEN`; `UQ_CAJA_TURNO_ABIERTO` (un turno abierto por cajero) |
| Cerrar con diferencia mayor a S/ 5.00 | El cajero **más** otro supervisor con su clave | `E_OBSERVACION_REQUERIDA`, `E_AUTORIZACION_INVALIDA` y `CHK_CAJA_TURNO_SUPERVISA` (no firma su propia caja) |
| Contar inventario | ALMACENERO (conteo a ciegas en la pantalla) | `SP_INICIAR_CONTEO`, `SP_REGISTRAR_CONTEO_PRODUCTO` |
| Aprobar el ajuste de stock | SUPERVISOR o ADMIN distinto de quien contó | `E_CONTEO_PROPIO` y `CHK_CONTEO_INVENTARIO_PROPIO` |
| Comprar un usado | VENDEDOR o SUPERVISOR con caja abierta; técnico distinto | `CHK_COMPRA_USADO_TECNICO`, `E_PROCEDENCIA_NO_DECLARADA`, `E_SERIE_SOSPECHOSA`, `E_LIMITE_COMPRAS_USADO` (2 por DNI en 30 días) |

Los tres triggers (`TR_CAJA_TURNO_AUDITORIA`, `TR_CONTEO_INVENTARIO_AUDITORIA`, `TR_COMPRA_USADO_AUDITORIA`) dejan el rastro. **En cristiano:** el que maneja el dinero no se revisa a sí mismo, el que cuenta no aprueba y el que paga un usado no es quien lo revisa.

**Frase:** "Cada turno cuadra solo y ninguna persona puede abrir, contar y aprobar sin que otra firme."

## 6.3 Ética en el taller y datos personales (F13, `BD-SEG-03`, `BD-SEG-04`, `SEC-02`, `FUN-01`)

**Ley 29733 (protección de datos personales):** la persona dueña de sus datos debe dar su consentimiento y poder pedir que los borren. **En cristiano:** al registrarse acepta el uso de sus datos (casilla obligatoria y política en `/privacidad`) y desde *Mi cuenta* puede eliminar su cuenta.

| Control | Lo hace | La base lo exige con |
|---|---|---|
| Registrarse | El cliente marca la casilla | `E_CONSENTIMIENTO_REQUERIDO` en `SP_REGISTRAR_CLIENTE_WEB`; `CHK_CLIENTE_CONSENTIMIENTO` |
| Recibir un equipo | Quien recepciona marca "el equipo es suyo" | `E_PROPIEDAD_NO_DECLARADA` y `CHK_ORDEN_SERVICIO_PROPIEDAD` |
| Avisar al cliente que su equipo esta listo | VENDEDOR, SUPERVISOR o ADMIN | `SP_REGISTRAR_AVISO_ORDEN` (solo en LISTO) |
| Marcar un equipo como abandonado | SUPERVISOR o ADMIN, con aviso y 90 dias o mas en LISTO | `E_ABANDONO_NO_PERMITIDO` y `CHK_ORDEN_SERVICIO_ABANDONO` |
| Eliminar la cuenta | El propio cliente, con su clave otra vez | `SP_ANONIMIZAR_MI_CUENTA`; si hay pedidos, reparaciones o garantias en curso: `E_TIENE_PENDIENTES` |

**Anonimizar y no borrar:** las ventas son documentos contables y deben conservarse. Por eso la ficha queda con nombres 'ANONIMIZADO', sin DNI, telefono ni correo (`CHK_CLIENTE_ANONIMO`), la cuenta se desactiva (`ACTIVO = FALSE`, clave invalida) y el usuario pasa a `anon_<id>`. En la auditoria vieja se tapa el DNI y el nombre de usuario anteriores (las filas se conservan).

**Frase:** "El cliente decide sobre sus datos, pero la boleta que ya se emitio no se puede borrar: se deja sin nombre."

## 7. Límite honesto

**Limites de la F13:**

- Al anonimizar a un cliente se borra el DNI de quien vendio un equipo usado: se pierde el rastro antirrobo de esa compra (queda el numero de serie).
- El cliente de mostrador no firma nada digital: `ACEPTA_DATOS` queda en FALSE; el consentimiento de mostrador seria en papel.
- El "aviso al cliente" lo anota una persona; el sistema no envia el mensaje por si solo.
- La anonimizacion no se puede deshacer, y el administrador la tiene en base de datos (`SP_ANONIMIZAR_CLIENTE`) pero no en pantalla.

**Política de la F11 (cerrado en la F12):** antes la base no distinguía ventas viejas de nuevas y solo el procedimiento exigía la política. Con `ID_TURNO` llegó `CHK_VENTA_POLITICA`: toda venta con turno debe tener la política aceptada. Las ventas anteriores a la v1.1 (sin turno) quedan fuera por diseño.

**Límite de la caja (F12):** si se anula una venta después de cerrar su turno, el esperado de ese turno cambia al recalcularse. No se bloquea; la anulación ya exige autorización y deja rastro en la auditoría.


Todos los compradores comparten la llave `APP_CLIENTE`. Que cada uno vea solo lo suyo lo garantizan:

1. la API, que toma el ID **de la sesión**, nunca de la URL;
2. los procedimientos, que **vuelven a verificar** que el pedido sea suyo.
