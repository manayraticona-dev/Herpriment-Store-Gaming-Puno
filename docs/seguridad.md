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

## 7. Límite honesto

Todos los compradores comparten la llave `APP_CLIENTE`. Que cada uno vea solo lo suyo lo garantizan:

1. la API, que toma el ID **de la sesión**, nunca de la URL;
2. los procedimientos, que **vuelven a verificar** que el pedido sea suyo.
