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

## Otras comprobaciones (`FUN-03`)

| ID | Pasos | Debe pasar | Resultado |
|---|---|---|---|
| X-01 | Windows → Accesibilidad → Efectos visuales → apagar "Efectos de animación" y recargar | La web deja de moverse | Pendiente (la regla CSS existe) |
| X-02 | `npm run build`; arrancar la API, abrir `http://localhost:3000`, F12 → Lighthouse en `/` y `/catalogo` | 90 o más; guardar la captura | `/catalogo` en modo celular: rendimiento 80, accesibilidad 96, buenas prácticas 100 ([captura](evidencias/Lighthouse.png)). No llega a la meta de 90 en rendimiento |
