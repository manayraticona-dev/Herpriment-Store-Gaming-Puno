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

## Desnormalización: ninguna

Las columnas `COMPUTED BY` (`SUBTOTAL`) no se guardan: Firebird las calcula al leerlas.

`PRECIO_UNITARIO` y `PRECIO_COBRADO` **no** son datos repetidos: son el precio del momento. Si mañana sube el producto, las boletas viejas no cambian.

**Frase:** "Cada dato está en un solo lugar; lo que se puede calcular no se guarda."
