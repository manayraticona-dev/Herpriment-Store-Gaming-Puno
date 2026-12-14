# Comprobación de la Fase 3: índices, planes, calidad y monitoreo

**Estado: ejecutado en `herpriment`. Fase 3 comprobada.** Volumen: 8.2 MB y 18 544 registros. Resultado real del índice: sin él, 5 203 ventas leídas y 7 419 `Fetches`; con él, 408 y 2 516.

Criterios del PDF: **BD-PER-01** (índices), **BD-PER-02** (planes), **BD-PER-03** (transacciones y bloqueos) y **BD-MOD-06** (calidad de datos).

Antes de empezar, en Firebird ISQL Tool (reemplazar `CLAVE`, no escribirla en este archivo):

```sql
CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD 'CLAVE';
```

```sql
SHELL CLS;
```

`SHELL CLS;` limpia la pantalla, para que **la contraseña no salga en las capturas**.

Cada archivo se abre con el Bloc de notas, se copia y se pega en `isql`.

## 1. Índices: `sql/V009__indices.sql`

Pegar todo el archivo y después `sql/indices_existentes.sql`.

- [x] No sale ningún error.
- [x] Los índices `MANUAL` son 8: tres de `VENTA` y `PRODUCTO` compuestos o descendente, dos `PARCIAL` y los de órdenes y auditoría.

Captura: `f3_indices.png` (la parte donde se ven `PRODUCTO` y `VENTA`).

## 2. Datos masivos: `sql/datos_masivos.sql`

Pegar todo el archivo **una sola vez**. Tarda unos segundos.

- [x] La última tabla muestra cerca de `5200` ventas, `300` pedidos, `800` órdenes y `6` triggers activos.

Captura: la misma `f3_calidad.png` (los totales salen arriba).

## 3. Calidad de datos: `sql/calidad_datos.sql`

- [x] Las 12 filas dicen `0` problemas.

Captura: `f3_calidad.png`

## 4. Planes: `sql/evidencias_planes.sql` (paso por paso)

Los números cambian un poco porque los datos son al azar. En la prueba salió:

| | Sin índice | Con índice |
|---|---|---|
| Plan de `VENTA` | `NATURAL` | `INDEX (IX_VENTA_ESTADO_FECHA)` |
| Ventas leídas | unas 5 200 (todas) | unas 410 (las del mes) |
| `Fetches` | unos 7 500 | unos 2 500 |

- [x] Paso 1: `VENTA NATURAL`. Captura: `f3_plan_natural.png`
- [x] Paso 2: `VENTA INDEX`. Captura: `f3_plan_indice.png`
- [x] Paso 3: `STARTING WITH` usa índice y `CONTAINING` sale `NATURAL`. Se ve en `f3_plan_indice.png`.
- Paso 4 (opcional, sin captura): muestra el plan de los demás índices.

## 5. Monitoreo: `sql/monitoreo.sql`

- [x] Se ve el usuario conectado y `CIFRADO` en verdadero.
- [x] Anotar el tamaño en MB y los registros (van en la ficha técnica).

Captura: `f3_monitoreo.png`

Opcional (no se hizo): la demostración de bloqueo con dos ventanas (al final del archivo). Captura: `f3_bloqueo.png`.

## Si algo falla

- `datos_masivos.sql` se guarda completo o no guarda nada. Si falla, las últimas líneas igual vuelven a encender la auditoría. Comprobar `TRIGGERS_ACTIVOS = 6`.
- Si dice que `web001` ya existe, los datos ya estaban cargados: no hay que repetirlo.
