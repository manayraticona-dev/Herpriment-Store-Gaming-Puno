# Comprobación de la Fase 5: backend (API)

Criterios del PDF: **ARQ-01/04, SEC-01/02/03, FUN-02/04, BD-SEG-02, BD-PER-03/04**.

## 1. Pruebas automáticas previas (14/12/2026, en una copia desechable de la base)

| Qué se probó | Resultado |
|---|---|
| Catálogo sin stock ni costo; texto `x' OR '1'='1` en el buscador | 0 filas, sin error |
| Admin pide código del celular (TOTP, vector RFC 6238) | Correcto |
| 5 claves malas y luego la buena | `423` cuenta bloqueada |
| Venta con una línea sin stock | `409` y no se guardó nada (ACID) |
| Comprador pide el pedido de otro | `404` (IDOR) |
| Vendedor intenta crear usuarios o anular ventas | `403` |
| `APP_PUBLICA` hace `SELECT` sobre `PRODUCTO` | Sin permiso |
| 9 reportes y auditoría con usuario e IP | Correcto |
| Cambio sin token CSRF | `403` |
| Venta enviando un precio falso (S/ 1) | Se cobra el precio de la base |
| 11.º intento de login desde la misma IP | `429` y `ALERTA_FUERZA_BRUTA` en el log |
| Página de Swagger en el navegador (agrega el token sola) | Correcto |
| `npm run lint` | Sin errores ni avisos |

**Comprobado por el estudiante (14/12/2026):** `GET /salud` con `cifrado: true`, login de `vendedor1` (`200`) y venta `B001-00005205` por S/ 289.00 (op. gravada 244.92, IGV 44.08).

## 2. Pruebas en el navegador (`http://localhost:3000/api/docs`)

Arrancar la API (terminal de VS Code, dentro de `api-tienda`):

```
npm run dev
```

En cada fila: abrir el endpoint, **Try it out**, **Execute**.

| Paso | Endpoint | Resultado esperado | Captura | Para qué sirve |
|---|---|---|---|---|
| 1. Entrar | `GET /salud` | `cifrado: true` | `f5_salud.png` | La API llega a la base y viaja cifrado |
| 1. Entrar | `POST /auth/login` (admin) y `POST /auth/mfa` | `requiereMfa`, luego el usuario | `f5_login.png` | Clave más código del celular |
| 2. Vender | `GET /catalogo` | productos sin costo ni stock | (opcional) | Lo que ve el público |
| 2. Vender | `POST /ventas` | `201` con número de boleta | `f5_venta.png` | La app envía producto y cantidad; el precio lo pone la base |
| 3. Proteger | `POST /auth/login` de `vendedor2` con clave mala 5 veces y luego la buena | `423` | `f5_bloqueo.png` | Frena a quien adivina claves (queda 15 minutos bloqueado) |
| 3. Proteger | Entrar como `vendedor1` y pedir `GET /admin/reportes/{nombre}` | `403` | `f5_permisos.png` | Cada rol hace solo lo suyo |
| 3. Proteger | Entrar como `admin` y pedir el mismo reporte | filas del reporte | `f5_reporte.png` | Reportes solo para el administrador |

Hay un límite de 10 intentos de login cada 15 minutos. Si aparece `429`, detener la API (`Ctrl+C`) y arrancarla de nuevo.
