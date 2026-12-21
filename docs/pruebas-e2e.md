# Pruebas de punta a punta (E2E), a mano

E2E = probar como lo haría una persona: pantalla → API → base de datos.
Se hacen a mano; automatizarlas (Playwright) quedó fuera por tiempo (`ARQ-03`).

## Resultado del 14/12/2026

Las 20 pasaron en una **copia desechable** de la base, ejecutadas por Claude (asistente de IA) llamando a la API. En el navegador se comprobó que las pantallas del personal cargan sin errores, una venta en Caja y la vista de impresión. El resto de clics en pantalla no se repitió a mano.

**Para repetirlas a mano:** API y web encendidas (`npm run dev` en cada carpeta). Usuarios de demostración: `admin`, `vendedor1`, `tecnico1` y una cuenta de comprador nueva.
**Al probar:** marca el resultado (✅ o ❌) y, si puedes, guarda la captura en `evidencias/` como `e2e_10.png`.

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| E2E-01 | Catálogo → filtrar por PS5 → página 2 | Solo PS5; la paginación funciona | ✅ |
| E2E-02 | Abrir un producto en oferta | Precio tachado y precio final; no aparece el costo | ✅ |
| E2E-03 | Registrarse y repetir el mismo usuario | La primera entra; la segunda dice que ya existe | ✅ |
| E2E-04 | Con la cuenta nueva de prueba, fallar la clave 5 veces | Mensaje de cuenta bloqueada | ✅ |
| E2E-05 | Entrar como `admin` | Pide el código del celular | ✅ |
| E2E-06 | Comprador: agregar al carrito → checkout → DNI → confirmar | Muestra el número de pedido, pendiente | ✅ |
| E2E-07 | Mi cuenta → cancelar ese pedido (o crear otro) | Queda cancelado | ✅ |
| E2E-08 | Mi cuenta → Reparaciones | Lista propia o aviso de que no hay | ✅ |
| E2E-09 | Caja: registrar un cliente con DNI de 7 dígitos y luego de 8 | El primero se rechaza; el segundo se guarda | ✅ |
| E2E-10 | Caja: vender 1 producto (`F2` buscar, `F9` cobrar); luego pedir más que el stock | Sale la boleta; el exceso no guarda nada | ✅ |
| E2E-11 | Ventas → abrir la boleta → Imprimir | Vista de impresión en blanco y negro, sin menús | ✅ |
| E2E-12 | Como `admin`, anular esa venta con motivo | Queda anulada y el stock vuelve | ✅ |
| E2E-13 | Pedidos web: convertir uno y cancelar otro | Uno genera boleta; el otro pide motivo | ✅ |
| E2E-14 | Taller → Recepción con Flasheo, sin marcar el riesgo y luego marcándolo | Sin la casilla no guarda; con ella sale el ticket | ✅ |
| E2E-15 | Como `tecnico1`: diagnóstico → cambiar estado | Solo aparecen los botones válidos | ✅ |
| E2E-16 | Stock → buscar un producto | Muestra el stock exacto | ✅ |
| E2E-17 | Usuarios → crear un vendedor, bloquearlo y desbloquearlo | Cambia su estado | ✅ |
| E2E-18 | Productos → oferta menor que el costo | La rechaza con un mensaje claro | ✅ |
| E2E-19 | Entradas → ingresar 2 unidades | El stock sube en 2 | ✅ |
| E2E-20 | Reportes y luego Auditoría | Cargan; aparece el cambio de E2E-19 o E2E-12 con antes y después | ✅ |

## F11: prueba al entregar y garantías (20/12/2026)

Hechas en el navegador con la web y la API reales. Capturas: `evidencias/f11_07.png` a `f11_10.png`; las de la base, `f11_01.png` a `f11_06.png`.

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| E2E-21 | Caja → agregar un mando → Confirmar venta | Sale la ventana "Antes de cobrar" con una casilla "Probado" por el mando y la política; "Cobrar" está apagado | ✅ |
| E2E-22 | Marcar las dos casillas y cobrar | Boleta emitida (B001-00005233 y B001-00005234) con el texto de la política al pie | ✅ |
| E2E-23 | Garantía → elegir la boleta → recibir el reclamo | Reclamo `RECIBIDO`; solo se pueden reclamar productos nuevos y físicos | ✅ |
| E2E-24 | Entrar como técnico → Diagnosticar → "Sí procede" | Estado `PROCEDE`; el técnico no ve el botón de autorizar | ✅ |
| E2E-25 | Entrar como supervisor → Autorizar cambio con la clave de otra persona | Estado `CAMBIADO` y el stock del producto baja en 1 | ✅ |
| E2E-26 | `calidad_datos.sql` | Todas las filas dan 0 con la fórmula nueva de stock | ✅ |
| E2E-27 | Panel del supervisor | Muestra "Garantías por autorizar" (0 cuando no hay) | ✅ |

**Sin probar a mano:** el reclamo de un producto usado, el de 31 días y el rechazo con motivo se comprobaron en `isql` (`f11_01` a `f11_06`), no en pantalla. Pruebas unitarias: 59 de 59 en verde.

## F12: caja, conteo y usados (20/12/2026)

Comprobaciones en `isql` con `docs/evidencias/f12_comprobaciones.sql` (capturas `evidencias/f12_01.png` a `f12_12.png`) y en pantalla. **Estado: comprobado en `isql` el 21/12/2026 sobre la base real** (`V012` aplicada; las filas E2E-28 a E2E-34 pasaron). Las pruebas en pantalla se hicieron el mismo día (tabla de abajo). Pruebas unitarias: 68 de 68 en verde.

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| E2E-28 | Vendedor sin caja abierta → intentar cobrar | `E_CAJA_NO_ABIERTA` | ✅ (isql) |
| E2E-29 | Mi caja → abrir con S/ 100; abrir otra vez | La segunda da `E_CAJA_YA_ABIERTA` | ✅ (isql) |
| E2E-30 | Vender y cerrar contando S/ 10 menos | Pide observación y supervisor; con la clave de otra persona cierra | ✅ (isql) |
| E2E-31 | Almacenero cuenta un producto con diferencia; intenta aprobar él mismo | `E_CONTEO_PROPIO`; el supervisor aprueba y el stock cambia | ✅ (isql) |
| E2E-32 | Usados → tres compras con el mismo DNI | La tercera da `E_LIMITE_COMPRAS_USADO` | ✅ (isql) |
| E2E-33 | Usados → serie de un equipo de otro cliente | `E_SERIE_SOSPECHOSA` | ✅ (isql) |
| E2E-34 | `calidad_datos.sql` | Todas las filas dan 0 con la fórmula nueva (entradas + usados − vendidas − cambios + ajustes) | ✅ (isql) |


**Hallazgo al aplicar `V012`:** el código `MAN006` ya existía (Mando Pro Switch 2) y el `INSERT` del mando usado falló sin aviso; se cambió a `MAN009`. El usado de ejemplo en la base es `CON010` (ID 45) y `MAN009` (ID 47).

**En pantalla (21/12/2026, web y API reales; capturas `evidencias/f12_13.png` a `f12_19.png`):**

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| E2E-35 | Vendedor → Mi caja → abrir con S/ 100 | "Caja abierta: ya puede cobrar"; el resumen dice "Debería haber en caja S/ 100.00" y el historial muestra los turnos anteriores (`f12_13`) | ✅ |
| E2E-36 | Vendedor → Usados → DNI 70000004, mando usado, serie, S/ 120, técnico, declaración → Registrar | "Compra registrada: el pago sale de su caja y el stock subió en 1"; aparece en el historial (`f12_14`) | ✅ |
| E2E-37 | Almacenero → Conteo → ver el conteo 1 y empezar el conteo 2 con un producto con diferencia | Se ve el conteo, el formulario para anotar y la diferencia en rojo (`f12_15` a `f12_17`) | ✅ |
| E2E-38 | Supervisor → Panel | Muestra "Conteos por aprobar (1)" y "Cierres de caja con diferencia" (`f12_18`) | ✅ |
| E2E-39 | Supervisor → Revisar → Aprobar y ajustar | El conteo pasa a APROBADO con "Aprobó Rosa Condori" y el stock baja en 20 (`f12_19`) | ✅ |

**Error encontrado en pantalla y corregido:** el motor devolvía el estado del conteo con un espacio al final (`'APROBADO '`), por lo que la pantalla decía "Rechazó" en un conteo aprobado y no mostraba el formulario de anotar en un conteo en curso. Se arregló en `repositories/almacenConteos.js` (se limpia el espacio) y se repitieron las capturas. Es la misma causa que ya se trataba con `.trim()` en `services/taller.js`.

**Límite conocido:** el sistema no impide pagar un usado con más dinero del que hay en la caja (en la prueba, S/ 120 con S/ 100 de sencillo dejó el turno en −20.00).

**Aviso:** desde la F12 el vendedor debe **abrir su caja** antes de vender; la prueba de integración `reglas.test.js` ya lo hace por su cuenta.

## F13: ética en el taller y datos personales (21/12/2026)

Comprobaciones en `isql` con `docs/evidencias/f13_comprobaciones.sql` (capturas `evidencias/f13_01.png` a `f13_14.png`) y en pantalla. Pruebas unitarias: 77 de 77 en verde. **Estado: `V013` aplicada en la base real el 21/12/2026. Las filas marcadas "(API)" se comprobaron llamando a la API real (que ejecuta los procedimientos de la base); el recorrido completo en `isql` (`f13_comprobaciones.sql`) queda opcional.** Capturas web: `f13_15` a `f13_22`.

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| E2E-40 | Recepción sin y con la declaración de propiedad (`f13_17`) | Sin ella 400; con ella guarda la orden | ✅ (API) |
| E2E-41 | Orden a LISTO | Se llena `FECHA_LISTO` | ✅ (las órdenes LISTO existentes la tienen; `f13_18`) |
| E2E-42 | Marcar abandonado con pocos dias, sin aviso, y como VENDEDOR | Vendedor: 403; supervisor sin aviso: 409; con aviso y 0 días: 409 | ✅ (API) |
| E2E-43 | Registrar aviso; ver `V_ORDENES_POR_ABANDONAR`; simular 95 dias; SUPERVISOR marca abandonado | Aviso registrado (`f13_19`) y panel del supervisor (`f13_20`); el paso final a ABANDONADO exige 90 días reales | ✅ parcial (falta simular 95 días en `isql`) |
| E2E-44 | ABANDONADO → ENTREGADO con medio de pago | Se entrega y queda en la auditoria | Pendiente (isql) |
| E2E-45 | Registrarse sin y con la casilla de datos | Sin ella 400; con ella guarda la fecha (`f13_15`, `f13_21`) | ✅ (API y pantalla) |
| E2E-46 | Anonimizar a un cliente con una orden abierta | `E_TIENE_PENDIENTES` | Pendiente (isql) |
| E2E-47 | Anonimizar a un cliente con ventas (ADMIN y desde *Mi cuenta*) | Clave mala 403; clave buena elimina y cierra sesión (`f13_21`, `f13_22`). Falta ver en `isql` la ficha y la auditoría | ✅ parcial |
| E2E-48 | `calidad_datos.sql` | Todas las filas en 0 (incluye las 3 nuevas) | Pendiente (isql) |

## Otras comprobaciones (`FUN-03`)

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| X-01 | Windows → Accesibilidad → Efectos visuales → apagar "Efectos de animación" y recargar | La web deja de moverse | Pendiente (la regla CSS existe) |
| X-02 | `npm run build`; arrancar la API, abrir `http://localhost:3000`, F12 → Lighthouse en `/` y `/catalogo` | 90 o más; guardar la captura | `/catalogo` en modo celular: rendimiento 80, accesibilidad 96, buenas prácticas 100 ([captura](evidencias/Lighthouse.png)). No llega a la meta de 90 en rendimiento |
