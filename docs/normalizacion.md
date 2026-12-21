# Normalización (hasta 3FN)

Normalizar = acomodar las tablas para no repetir datos. Criterio del PDF: `BD-MOD-01`.

## 1FN: un valor por casilla, sin columnas repetidas

Los productos de una boleta van en `VENTA_PRODUCTO`, una fila por producto.

**Qué pasaría si no:** `VENTA(ID, PRODUCTO1, PRODUCTO2, PRODUCTO3)`. No entra un cuarto producto y sumar lo vendido obliga a mirar tres columnas.

## 2FN: en llaves compuestas, todo depende de la llave completa

Aplica a `VENTA_PRODUCTO`, `PEDIDO_WEB_PRODUCTO` y `ORDEN_SERVICIO_TIPO_SERVICIO`.
`PRECIO_UNITARIO` depende de (venta, producto): es el precio **de esa venta**.

**Qué pasaría si no:** guardar el nombre del producto en `VENTA_PRODUCTO` (depende solo del producto). Al corregir un nombre habría que cambiar miles de filas, y alguna quedaría distinta.

## 3FN: ningún dato depende de otro dato que no sea la llave

| Decisión | Qué pasaría si no |
|---|---|
| `ORDEN_SERVICIO` no guarda al cliente (orden → equipo → cliente) | La orden podría decir un cliente y el equipo otro |
| `VENTA` no guarda el total: se calcula | El total podría no coincidir con el detalle |
| `USUARIO` no repite el nombre del comprador | Habría que cambiarlo en dos tablas |
| `ENTRADA_INVENTARIO` no tiene cabecera con comprobante repetido | El mismo comprobante se escribiría en varias filas |
| `EQUIPO` está separado de la orden (número de serie → modelo) | El modelo se repetiría en cada reparación |
| `RECLAMO_GARANTIA` no repite al cliente ni al producto: salen de la línea de la boleta (F11) | El reclamo podría decir un cliente y la boleta otro |
| Los días de garantía restantes se calculan en la vista `V_RECLAMO_GARANTIA` (30 − días desde la venta) | El número quedaría viejo al día siguiente |

| `CAJA_TURNO` no guarda el efectivo esperado ni la diferencia: los calcula `V_CAJA_TURNO` (F12) | Si se guardaran, quedarian viejos al anular una venta o corregir un gasto |
| `CONTEO_INVENTARIO_PRODUCTO.DIFERENCIA` es `COMPUTED BY` (contada − sistema) (F12) | Podria no coincidir con las dos cifras que la forman |
| `COMPRA_USADO` no repite nombre ni DNI del vendedor: salen de `CLIENTE` (F12) | Un cambio de datos del cliente habria que hacerlo en dos tablas |

| `ORDEN_SERVICIO.FECHA_LISTO` y `FECHA_ULTIMO_AVISO` son hechos de la orden, no de otra tabla; los **dias en LISTO no se guardan**: los calcula `V_ORDENES_POR_ABANDONAR` (F13) | El numero quedaria viejo al dia siguiente |
| `CLIENTE.ACEPTA_DATOS` y `FECHA_CONSENTIMIENTO` dependen solo del cliente (F13) | Repetirlos en otra tabla podria dar dos fechas distintas de aceptacion |

**2FN (F12):** `CONTEO_INVENTARIO_PRODUCTO` tiene llave compuesta `(ID_CONTEO, ID_PRODUCTO)` y todas sus columnas dependen de las dos juntas (la foto del stock y lo contado son de ese producto en ese conteo), no de una sola.

**2FN (F11):** `RECLAMO_GARANTIA` tiene llave simple (`ID_RECLAMO`), así que no hay dependencias parciales. Su llave foránea es compuesta, pero eso no la vuelve llave compuesta.

## Desnormalización: ninguna

Las columnas `COMPUTED BY` (`SUBTOTAL`) no se guardan: Firebird las calcula al leerlas.

`PRECIO_UNITARIO` y `PRECIO_COBRADO` **no** son datos repetidos: son el precio del momento. Si mañana sube el producto, las boletas viejas no cambian.

**Frase:** "Cada dato está en un solo lugar; lo que se puede calcular no se guarda."
