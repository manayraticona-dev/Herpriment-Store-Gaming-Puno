# Historias de usuario (`FUN-01`)

Cada historia se sigue hasta: **pantalla → endpoint → base de datos → prueba**.
Los endpoints llevan el prefijo `/api/v1`. Las pruebas `E2E-xx` están en [pruebas-e2e.md](pruebas-e2e.md).

**Frase:** "Cada historia de usuario está trazada a su pantalla, su endpoint y su procedimiento."

| ID | Como… quiero… | Se acepta si… | Pantalla | Endpoint | Vista o procedimiento | Prueba |
|---|---|---|---|---|---|---|
| HU-01 | visitante, ver el catálogo con filtros | filtra por plataforma y categoría, y pagina | `/catalogo` | `GET /catalogo` | `V_CATALOGO_PUBLICO` | E2E-01 |
| HU-02 | visitante, ver un producto y las ofertas | muestra precio final y disponibilidad, nunca el costo | `/`, `/producto/:id` | `GET /catalogo/:id`, `/catalogo/ofertas` | `V_CATALOGO_PUBLICO` | E2E-02 |
| HU-03 | visitante, crear mi cuenta | rechaza usuario o correo repetido | `/registro` | `POST /auth/registro` | `SP_REGISTRAR_CLIENTE_WEB` | E2E-03 |
| HU-04 | usuario, iniciar sesión | tras 5 claves malas la cuenta se bloquea | `/login` | `POST /auth/login` | `V_USUARIO_AUTH`, `SP_REGISTRAR_INTENTO_LOGIN` | E2E-04, integración |
| HU-05 | administrador, usar un segundo factor | sin el código de 6 dígitos no entra | `/mfa` | `POST /auth/mfa` | `V_USUARIO_AUTH` | E2E-05 |
| HU-06 | comprador, hacer un pedido web | pide DNI la primera vez; máximo 5 por producto | `/carrito`, `/checkout` | `PUT /mi-cuenta/datos-pedido`, `POST /mi-cuenta/pedidos` | `SP_COMPLETAR_DATOS_CLIENTE`, `SP_CREAR_PEDIDO_WEB`, `SP_AGREGAR_DETALLE_PEDIDO` | E2E-06 |
| HU-07 | comprador, ver y cancelar mis pedidos | solo veo los míos; cancelo uno pendiente | `/mi-cuenta` | `GET /mi-cuenta/pedidos`, `PATCH …/:id/cancelar` | `V_MIS_PEDIDOS`, `SP_CANCELAR_PEDIDO_CLIENTE` | E2E-07, integración (IDOR) |
| HU-08 | comprador, seguir mis reparaciones | veo estado, servicios y garantía | `/mi-cuenta` | `GET /mi-cuenta/reparaciones` | `V_MIS_REPARACIONES` | E2E-08 |
| HU-09 | vendedor, buscar y registrar clientes | busca por DNI y valida 8 dígitos | `/trabajo/caja` | `GET/POST/PUT /clientes` | `V_CLIENTE`, `SP_GUARDAR_CLIENTE` | E2E-09 |
| HU-10 | vendedor, registrar una venta | precio desde la base; sin stock no guarda nada | `/trabajo/caja` | `POST /ventas` | `SP_CREAR_VENTA`, `SP_AGREGAR_DETALLE_VENTA` | E2E-10, unitaria, integración (ACID) |
| HU-11 | vendedor, ver ventas e imprimir la boleta | muestra op. gravada, IGV y total | `/trabajo/ventas` | `GET /ventas`, `/ventas/:id` | `V_VENTA_RESUMEN`, `V_DETALLE_VENTA` | E2E-11 |
| HU-12 | administrador, anular una venta | pide motivo y devuelve el stock | `/trabajo/ventas` | `PATCH /ventas/:id/anular` | `SP_ANULAR_VENTA` | E2E-12 |
| HU-13 | vendedor, atender pedidos web | convierte en venta o cancela con motivo | `/trabajo/pedidos` | `POST /pedidos-web/:id/convertir`, `PATCH …/cancelar` | `V_BANDEJA_PEDIDOS`, `SP_CONVERTIR_PEDIDO_EN_VENTA`, `SP_CANCELAR_PEDIDO_TIENDA` | E2E-13 |
| HU-14 | vendedor o técnico, recibir un equipo | exige aceptar el riesgo en flasheo o liberación | `/trabajo/taller` (Recepción) | `POST /equipos`, `POST /ordenes` | `SP_GUARDAR_EQUIPO`, `SP_CREAR_ORDEN`, `SP_AGREGAR_SERVICIO_ORDEN` | E2E-14 |
| HU-15 | técnico, diagnosticar y avanzar mis órdenes | solo veo las mías y solo cambios de estado válidos | `/trabajo/taller` | `PATCH /ordenes/:id/diagnostico`, `…/precio`, `…/estado` | `SP_REGISTRAR_DIAGNOSTICO`, `SP_AJUSTAR_PRECIO_SERVICIO`, `SP_CAMBIAR_ESTADO_ORDEN` | E2E-15, unitaria |
| HU-16 | personal, consultar el stock | se ve el stock exacto, sin el costo | `/trabajo/stock` | `GET /productos` | `V_PRODUCTO_VENTA` | E2E-16 |
| HU-17 | administrador, gestionar trabajadores | crea, bloquea y desactiva; no a sí mismo | `/admin/usuarios` | `GET/POST /admin/usuarios`, `PATCH …/estado` | `SP_CREAR_TRABAJADOR`, `SP_CAMBIAR_ESTADO_USUARIO` | E2E-17 |
| HU-18 | administrador, mantener productos y proveedores | la oferta no baja del costo; desactiva en vez de borrar | `/admin/productos`, `/admin/proveedores` | `GET/POST/PUT /admin/productos`, `/admin/proveedores` | `SP_GUARDAR_PRODUCTO`, `SP_CAMBIAR_ESTADO_PRODUCTO`, `SP_GUARDAR_PROVEEDOR` | E2E-18 |
| HU-19 | administrador, ingresar mercadería | suma stock y actualiza el costo | `/admin/entradas` | `GET/POST /admin/entradas` | `SP_REGISTRAR_ENTRADA` | E2E-19 |
| HU-20 | administrador, ver reportes y auditoría | filtra por tabla y fecha; muestra antes y después | `/admin/reportes`, `/admin/auditoria` | `GET /admin/reportes/:nombre`, `/admin/auditoria` | `V_RPT_*`, `V_AUDITORIA` | E2E-20 |

"Unitaria" e "integración" son las pruebas automáticas de `api-tienda/test/`.
