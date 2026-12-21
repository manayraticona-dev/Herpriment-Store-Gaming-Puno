# 18 consultas: álgebra relacional y SQL

El SQL completo, para copiar en `isql`, está en [`sql/consultas_algebra.sql`](../sql/consultas_algebra.sql), con la misma numeración.

| Operador | Se lee | En SQL |
|---|---|---|
| `sigma(condicion)[R]` | filtrar filas | `WHERE` |
| `proyeccion(A, B)[R]` | elegir columnas | `SELECT A, B` |
| `R {join(R.X = S.Y)} S` | unir tablas | `JOIN ... ON` |
| `R - S` | lo que está en R y no en S | `NOT IN` |
| `R U S` / `R INTERSECCION S` | en una u otra / en las dos | `UNION` / `IN` |
| `R / S` | los de R relacionados con **todo** S | `GROUP BY ... HAVING COUNT(DISTINCT)` |
| `(grupo) G (SUM(x))[R]` | agrupar y calcular | `GROUP BY` |
| `RHO(P1)[R]` | renombrar (copia de la tabla) | alias |

Abreviaturas usadas abajo:

- `EMITIDAS = sigma(ESTADO = 'EMITIDA')[VENTA]`
- `ENTREGADAS = sigma(ESTADO = 'ENTREGADO')[ORDEN_SERVICIO]`
- `REALES = sigma(DNI <> '00000000')[CLIENTE]` (quita a "Cliente varios"; un comprador web sin DNI todavía también cuenta)
- `PRECIO_FINAL` = el precio de oferta si existe; si no, el de venta.

Los resultados son los de una copia de la base con los datos de prueba. `datos_masivos.sql` usa números al azar, así que las cantidades pueden variar un poco en la tuya.

---

## 1. Productos de PS5 con precio final mayor a 200 (σ y π)
`proyeccion(CODIGO, NOMBRE, PRECIO_FINAL)[sigma(PLATAFORMA = 'PS5' and PRECIO_FINAL > 200)[PRODUCTO]]`

**Resultado:** 6 filas (CON001, CON002, JUE001, JUE002…).

## 2. Boletas con el nombre del cliente y del vendedor (⋈)
`proyeccion(NUMERO_BOLETA, NOMBRES, APELLIDOS, NOMBRE_COMPLETO)[(VENTA {join(VENTA.ID_CLIENTE = CLIENTE.ID_CLIENTE)} CLIENTE) {join(VENTA.ID_USUARIO = USUARIO.ID_USUARIO)} USUARIO]`

**Resultado:** una fila por boleta (el SQL muestra solo 10).

## 3. Productos que nunca se vendieron (diferencia)
`proyeccion(ID_PRODUCTO)[PRODUCTO] - proyeccion(ID_PRODUCTO)[EMITIDAS {join(EMITIDAS.ID_VENTA = VENTA_PRODUCTO.ID_VENTA)} VENTA_PRODUCTO]`

**Resultado:** 0 filas con los datos de prueba (todo se vendió alguna vez). Un producto recién creado aparece aquí.

## 4. Compradores web que nunca hicieron un pedido (diferencia)
`proyeccion(ID_CLIENTE)[sigma(ID_USUARIO no es NULL)[CLIENTE]] - proyeccion(ID_CLIENTE)[PEDIDO_WEB]`

**Resultado:** 0 filas con los datos de prueba. Al registrar una cuenta nueva sin pedir, aparece.

## 5. Clientes que compraron o repararon (unión)
`proyeccion(ID_CLIENTE)[REALES {join(REALES.ID_CLIENTE = EMITIDAS.ID_CLIENTE)} EMITIDAS] U proyeccion(ID_CLIENTE)[EQUIPO {join(EQUIPO.ID_EQUIPO = ENTREGADAS.ID_EQUIPO)} ENTREGADAS]`

**Resultado:** unas 50 filas.

## 6. Clientes que compraron y repararon (intersección)
Igual que la 5, cambiando `U` por `INTERSECCION`. Firebird no tiene `INTERSECT`: en SQL se escribe con dos `IN`.

**Resultado:** unas 50 filas (con estos datos, casi todos hicieron las dos cosas).

## 7. Ingresos por categoría (𝒢)
`(CATEGORIA) G (SUM(SUBTOTAL) AS INGRESO)[(EMITIDAS {join(EMITIDAS.ID_VENTA = VENTA_PRODUCTO.ID_VENTA)} VENTA_PRODUCTO) {join(VENTA_PRODUCTO.ID_PRODUCTO = PRODUCTO.ID_PRODUCTO)} PRODUCTO]`

**Resultado:** 4 filas, una por categoría; `CONSOLA` es la que más ingresa.

## 8. Técnicos con más de 20 órdenes entregadas (𝒢 con HAVING)
`sigma(ENTREGADAS_N > 20)[(NOMBRE_COMPLETO) G (COUNT(ID_ORDEN) AS ENTREGADAS_N)[USUARIO {join(USUARIO.ID_USUARIO = ENTREGADAS.ID_TECNICO)} ENTREGADAS]]`

El `HAVING` es una selección **después** de agrupar.

**Resultado:** 2 filas (los dos técnicos).

## 9. Ingresos por tipo de servicio (𝒢)
`(NOMBRE) G (SUM(PRECIO_COBRADO) AS INGRESO)[(TIPO_SERVICIO {join(TIPO_SERVICIO.ID_TIPO_SERVICIO = OSTS.ID_TIPO_SERVICIO)} RHO(OSTS)[ORDEN_SERVICIO_TIPO_SERVICIO]) {join(OSTS.ID_ORDEN = ENTREGADAS.ID_ORDEN)} ENTREGADAS]`

**Resultado:** 4 filas, una por servicio.

## 10. Clientes que compraron en todas las categorías (división)
`A = proyeccion(ID_CLIENTE, CATEGORIA)[((REALES {join(REALES.ID_CLIENTE = EMITIDAS.ID_CLIENTE)} EMITIDAS) {join(EMITIDAS.ID_VENTA = VENTA_PRODUCTO.ID_VENTA)} VENTA_PRODUCTO) {join(VENTA_PRODUCTO.ID_PRODUCTO = PRODUCTO.ID_PRODUCTO)} PRODUCTO]`

`A / proyeccion(CATEGORIA)[PRODUCTO]`

**En simple:** cuento cuántas categorías distintas compró cada cliente; si es igual al total de categorías, compró en todas.

**Resultado:** unas 25 filas.

## 11. Técnicos que hicieron todos los tipos de servicio (división)
`B = proyeccion(ID_TECNICO, ID_TIPO_SERVICIO)[sigma(ESTADO = 'LISTO' or ESTADO = 'ENTREGADO')[ORDEN_SERVICIO] {Join} ORDEN_SERVICIO_TIPO_SERVICIO]`

`B / proyeccion(ID_TIPO_SERVICIO)[TIPO_SERVICIO]`

**Resultado:** 1 fila (Técnico Uno; el Dos no hace liberaciones).

## 12. El producto más caro, sin `MAX` (ρ, X, −)
`proyeccion(PRECIO_VENTA)[PRODUCTO] - proyeccion(P1.PRECIO_VENTA)[sigma(P1.PRECIO_VENTA < P2.PRECIO_VENTA)[RHO(P1)[PRODUCTO] X RHO(P2)[PRODUCTO]]]`

**En simple:** comparo cada precio con todos. Los que pierden contra alguien no son el máximo; los quito y queda el mayor.

**Resultado:** PlayStation 5 Slim 1TB, 2399.00.

## 13. El servicio más barato, sin `MIN`
`proyeccion(PRECIO_BASE)[TIPO_SERVICIO] - proyeccion(T1.PRECIO_BASE)[sigma(T1.PRECIO_BASE > T2.PRECIO_BASE)[RHO(T1)[TIPO_SERVICIO] X RHO(T2)[TIPO_SERVICIO]]]`

**Resultado:** Mantenimiento y limpieza, 60.00.

## 14. Clientes con pedidos web convertidos en venta (subconsulta con `IN`)
`proyeccion(NOMBRES, APELLIDOS)[CLIENTE {Join} proyeccion(ID_CLIENTE)[sigma(ESTADO = 'CONVERTIDO')[PEDIDO_WEB]]]`

**Resultado:** 30 filas.

## 15. Productos activos con stock bajo y sin entradas en 90 días (`NOT IN`)
`BAJOS = proyeccion(ID_PRODUCTO)[sigma(ACTIVO = TRUE and STOCK <= STOCK_MINIMO)[PRODUCTO]]`

`BAJOS - proyeccion(ID_PRODUCTO)[sigma(FECHA >= hoy - 90 dias)[ENTRADA_INVENTARIO]]`

**Resultado:** unas 5 filas (cambia con cada carga de datos).

## 16. Productos nuevos vendidos que nunca tuvieron reclamo de garantía (diferencia, v1.1)
`VENDIDOS = proyeccion(ID_PRODUCTO)[EMITIDAS {join(EMITIDAS.ID_VENTA = VENTA_PRODUCTO.ID_VENTA)} VENTA_PRODUCTO]`

`proyeccion(CODIGO, NOMBRE)[sigma(CONDICION = 'NUEVO')[PRODUCTO] {join} (VENDIDOS - proyeccion(ID_PRODUCTO)[RECLAMO_GARANTIA])]`

**En simple:** tomo los productos que sí se vendieron y les quito los que alguna vez volvieron por garantía. Quedan los que nadie reclamó.

**Resultado:** 37 filas (casi todos los productos nuevos vendidos: solo se hizo un reclamo en la demostración). Captura: `evidencias/f14_16.png`.

## 17. Cajeros con más de un cierre con faltante (𝒢 con HAVING, v1.1)
`FALTANTES = sigma(ESTADO = 'CERRADA' and DIFERENCIA < 0)[V_CAJA_TURNO]`

`(CAJERO) G (COUNT(ID_TURNO) as CIERRES, SUM(DIFERENCIA) as TOTAL)[FALTANTES]` y luego `sigma(CIERRES > 1)[...]`

**En simple:** `V_CAJA_TURNO` es `CAJA_TURNO` con la columna calculada `DIFERENCIA` (contado menos esperado). Agrupo por cajero y me quedo con los que tienen más de un cierre en negativo. `WHERE` filtra los turnos; `HAVING` filtra a los cajeros.

**Resultado:** 1 fila: Carmen Ruelas, 2 cierres con faltante, total −20.00 (salen de las pruebas de caja de la F12). Captura: `evidencias/f14_17.png`.

## 18. Supervisores que aprobaron todos los tipos de operación (división, v1.1)
`A = proyeccion(ID_USUARIO_AUTORIZA, 'DESCUENTO')[VENTA_PRODUCTO] U proyeccion(ID_USUARIO_AUTORIZA_ANULACION, 'ANULACION')[VENTA] U proyeccion(ID_USUARIO_AUTORIZA, 'GARANTIA')[RECLAMO_GARANTIA]`

`A / {'DESCUENTO', 'ANULACION', 'GARANTIA'}` y luego se une con `sigma(ROL = 'SUPERVISOR')[USUARIO]`

**En simple:** armo una lista de pares (quién autorizó, qué tipo de operación). Si un supervisor aparece con los **tres** tipos, aprobó todo. En SQL se cuenta con `COUNT(DISTINCT TIPO) = 3`, igual que la división de la consulta 10.

**Resultado:** 0 filas: ningún supervisor aprobó los tres tipos de operación (descuento, anulación y garantía) con los datos de la demostración. Si uno hace los tres, aparece. Captura: `evidencias/f14_18.png`.

---

**Frase:** "Cada consulta SQL es la traducción de una expresión de álgebra: el `WHERE` es la sigma y el `SELECT` la proyección."
