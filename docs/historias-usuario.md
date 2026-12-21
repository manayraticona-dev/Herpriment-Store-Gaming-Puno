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
| HU-12 | supervisor o administrador, aprobar la anulación de una venta | pide motivo, solo ventas de hoy y la aprueba otra persona (v1.1) | `/trabajo/ventas` | `PATCH /ventas/:id/anular` | `SP_ANULAR_VENTA` | E2E-12, `f10_*` |
| HU-13 | vendedor, atender pedidos web | convierte en venta o cancela con motivo | `/trabajo/pedidos` | `POST /pedidos-web/:id/convertir`, `PATCH …/cancelar` | `V_BANDEJA_PEDIDOS`, `SP_CONVERTIR_PEDIDO_EN_VENTA`, `SP_CANCELAR_PEDIDO_TIENDA` | E2E-13 |
| HU-14 | vendedor o técnico, recibir un equipo | exige aceptar el riesgo en flasheo o liberación | `/trabajo/taller` (Recepción) | `POST /equipos`, `POST /ordenes` | `SP_GUARDAR_EQUIPO`, `SP_CREAR_ORDEN`, `SP_AGREGAR_SERVICIO_ORDEN` | E2E-14 |
| HU-15 | técnico, diagnosticar y avanzar mis órdenes | solo veo las mías y solo cambios de estado válidos | `/trabajo/taller` | `PATCH /ordenes/:id/diagnostico`, `…/precio`, `…/estado` | `SP_REGISTRAR_DIAGNOSTICO`, `SP_AJUSTAR_PRECIO_SERVICIO`, `SP_CAMBIAR_ESTADO_ORDEN` | E2E-15, unitaria |
| HU-16 | personal, consultar el stock | se ve el stock exacto, sin el costo | `/trabajo/stock` | `GET /productos` | `V_PRODUCTO_VENTA` | E2E-16 |
| HU-17 | administrador, gestionar trabajadores | crea, bloquea y desactiva; no a sí mismo | `/admin/usuarios` | `GET/POST /admin/usuarios`, `PATCH …/estado` | `SP_CREAR_TRABAJADOR`, `SP_CAMBIAR_ESTADO_USUARIO` | E2E-17 |
| HU-18 | administrador, mantener productos y proveedores | la oferta no baja del costo; desactiva en vez de borrar | `/admin/productos`, `/admin/proveedores` | `GET/POST/PUT /admin/productos`, `/admin/proveedores` | `SP_GUARDAR_PRODUCTO`, `SP_CAMBIAR_ESTADO_PRODUCTO`, `SP_GUARDAR_PROVEEDOR` | E2E-18 |
| HU-19 | almacenero, ingresar mercadería | suma stock y actualiza el costo; el vendedor y el admin ya no pueden (v1.1) | `/almacen/entradas` | `GET/POST /almacen/entradas` | `SP_REGISTRAR_ENTRADA` | E2E-19, `f10_01`, `f10_02` |
| HU-20 | administrador, ver reportes y auditoría | filtra por tabla y fecha; muestra antes y después | `/admin/reportes`, `/admin/auditoria` | `GET /admin/reportes/:nombre`, `/admin/auditoria` | `V_RPT_*`, `V_AUDITORIA` | E2E-20 |
| HU-21 | almacenero, ser quien recibe la mercadería | el vendedor y el admin reciben `E_ACCESO_DENEGADO` al registrar entradas (A1) | `/almacen/entradas` | `POST /almacen/entradas` | `SP_REGISTRAR_ENTRADA` | `f10_01`, `f10_02`, prueba de integración |
| HU-22 | supervisor, aprobar lo delicado con mi clave | existe el rol y entra a `/supervisor`; la base verifica que esté activo (A2) | `/supervisor` | `GET /supervisor/*` | `SP_VALIDAR_AUTORIZADOR` | `f10_11` |
| HU-23 | vendedor, dar descuento con tope | hasta 10 % libre; de 10 % a 20 % con la clave del supervisor; más de 20 % nunca; nadie se autoriza a sí mismo (A3) | `/trabajo/caja` (ventana "Llame al supervisor") | `POST /ventas` | `SP_AGREGAR_DETALLE_VENTA` | `f10_04`, `f10_05`, `f10_09`, unitarias |
| HU-24 | administrador, dar de alta a un trabajador nuevo con período de prueba | 30 días sin descuentos y con reporte de sus operaciones (A5) | `/admin/usuarios`, `/supervisor` | `POST /admin/usuarios`, `PATCH /admin/usuarios/:id/terminar-prueba`, `GET /supervisor/en-prueba` | `SP_CREAR_TRABAJADOR`, `SP_TERMINAR_PRUEBA`, `V_RPT_OPERACIONES_EN_PRUEBA` | `f10_08`, `f10_11`, `f10_12` |
| HU-25 | vendedor, probar el equipo frente al cliente | consolas y mandos exigen "Probado"; el cliente acepta la política (A6) | `/trabajo/caja` (ventana "Antes de cobrar") | `POST /ventas` | `SP_CREAR_VENTA`, `SP_AGREGAR_DETALLE_VENTA` | E2E-21, E2E-22 |
| HU-26 | cliente con falla de fábrica, cambiar mi producto | solo nuevos y físicos, hasta 30 días; técnico diagnostica y supervisor autoriza; nunca se devuelve dinero (A7) | `/trabajo/garantias` | `GET/POST /garantias`, `PATCH /garantias/:id/diagnostico`, `PATCH /garantias/:id/cambio` | `SP_CREAR_RECLAMO_GARANTIA`, `SP_DIAGNOSTICAR_GARANTIA`, `SP_CAMBIAR_POR_GARANTIA` | E2E-23 a E2E-25 |
| HU-27 | vendedor, abrir y cerrar mi caja | no vende sin turno abierto; si la diferencia pasa de S/ 5.00 firma un supervisor (A8) | `/trabajo/mi-caja` | `POST /caja/abrir`, `POST /caja/cerrar`, `GET /caja/actual` | `SP_ABRIR_CAJA`, `SP_CERRAR_CAJA`, `V_CAJA_TURNO` | E2E-28 a E2E-30, E2E-35 |
| HU-28 | almacenero, contar el inventario | cuenta y el supervisor aprueba; quien contó no aprueba (A9) | `/almacen/conteo`, `/supervisor` | `POST /almacen/conteos`, `PUT /almacen/conteos/:id/productos/:idProducto`, `PATCH /almacen/conteos/:id/resolver` | `SP_INICIAR_CONTEO`, `SP_REGISTRAR_CONTEO_PRODUCTO`, `SP_RESOLVER_CONTEO` | E2E-31, E2E-37 a E2E-39 |
| HU-29 | vendedor, comprar un equipo usado a un particular | pide DNI, serie, declaración y técnico distinto; máximo 2 compras por DNI en 30 días (A10) | `/trabajo/usados` | `GET/POST /usados` | `SP_COMPRAR_USADO`, `V_COMPRA_USADO` | E2E-32, E2E-33, E2E-36 |
| HU-30 | vendedor o técnico, recibir un equipo con ética | el cliente declara que el equipo es suyo y el flasheo avisa del riesgo (A11) | `/trabajo/taller` (Recepción) | `POST /ordenes` | `SP_CREAR_ORDEN` | E2E-40 |
| HU-31 | supervisor, marcar un equipo como abandonado | solo con aviso al cliente y 90 días o más en LISTO (A11) | `/trabajo/taller`, `/supervisor` | `PATCH /ordenes/:id/aviso`, `PATCH /ordenes/:id/abandonar` | `SP_REGISTRAR_AVISO_ORDEN`, `SP_MARCAR_ABANDONADO`, `V_ORDENES_POR_ABANDONAR` | E2E-41 a E2E-44 |
| HU-32 | cliente, dar mi consentimiento y eliminar mi cuenta | casilla obligatoria al registrarse; al eliminar se anonimiza y las ventas se quedan (A12, Ley 29733) | `/registro`, `/privacidad`, `/mi-cuenta` | `POST /auth/registro`, `DELETE /mi-cuenta` | `SP_REGISTRAR_CLIENTE_WEB`, `SP_ANONIMIZAR_MI_CUENTA` | E2E-45 a E2E-47 |

"Unitaria" e "integración" son las pruebas automáticas de `api-tienda/test/`.
