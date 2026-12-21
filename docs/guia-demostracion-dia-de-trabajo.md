# Guía de demostración: UN DÍA DE TRABAJO en la tienda (versión corta)

Cuenta una sola historia, de la mañana a la noche, en unos **25 a 30 minutos**: el cliente pide, el almacenero recibe y cuenta, el vendedor abre caja y vende, llega un equipo al taller, vuelve una garantía, se anula una venta, se cierra la caja, el supervisor revisa y el cliente se va borrando su cuenta.

Omite las pruebas extra (período de prueba, bloqueo por intentos, usados, abandono a 90 días). Para eso está la [guía completa](guia-demostracion-completa.md).

> Hazla **en orden**: cada escena usa lo que dejó la anterior.

---

## Antes de empezar

1. Backup hecho. API y web encendidas (si la API estaba abierta de antes, ciérrala con `Ctrl+C` y vuelve a `npm run dev`).
2. Abre la web en `http://localhost:5173`. Usa una ventana normal y otra privada para tener dos cuentas abiertas.
3. Cuentas (las claves las tienes tú): `vendedor1`, `supervisor1`, `almacenero1`, `tecnico1`. El administrador no hace falta aquí.
4. Datos que inventas ahora y anotas:
   - **Usuario, correo y clave** del cliente nuevo.
   - **DNI** `71234567` y **teléfono** `987654321` (usa otro DNI si ese ya existe).
   - **Equipo del taller:** `PlayStation 5`, serie `DEMO-0001` (si ya existe, otra).
5. Productos: **Mando DualSense blanco `MAN001`** (S/ 289), **PlayStation 5 Digital `CON002`** (S/ 1949), **PlayStation 5 Slim `CON001`** (stock 2).

---

## ESCENA 1. Mañana: el cliente descubre la tienda y pide por la web

**Cuenta:** visitante → *Cliente nuevo*.

1. **Catálogo:** filtra por plataforma y busca `Mando`. Abre un producto en oferta (precio tachado, sin costo).
2. **Registro:** llena los datos. Intenta enviar **sin marcar** "Acepto que Herpriment Store use mis datos…": no deja. Márcala y registra.
   - *Decir:* "Ley 29733: sin consentimiento no hay cuenta; la contraseña se guarda con hash y sal."
3. En **Catálogo** agrega al carrito **1 × `MAN001`** y **1 × `ACC011`** (audífonos) → **Carrito** → **Continuar con el pedido**.
4. Pide **DNI** y **teléfono** (solo la primera vez) → guárdalos → **Confirmar pedido**.
   - *Debe pasar:* "Pedido N.° … registrado. Queda pendiente. Recójalo y páguelo en la tienda".

## ESCENA 2. El almacenero recibe y cuenta

**Cuenta:** `almacenero1`.

1. **Entradas:** producto `MAN001`, un proveedor, cantidad `5`, costo `180` → **Registrar entrada**.
   - *Debe pasar:* "Entrada registrada: el stock aumentó".
   - *Decir:* "Quien recibe la mercadería no vende."
2. **Conteo:** si hay un conteo en curso tuyo, **Ver**; si no, **Iniciar un conteo nuevo**.
3. Anota un producto con **menos cantidad de la que crees** (por ejemplo `ACC011`, cuenta `4`, motivo "Faltan 2") y otro **exacto**.
   - *Debe pasar:* una línea con la **diferencia en rojo**. No ves el stock del sistema mientras cuentas (conteo a ciegas) y **no hay botón de aprobar**.

## ESCENA 3. Abre la tienda: el vendedor abre su caja

**Cuenta:** `vendedor1`.

1. **Caja:** agrega `MAN001` → **Confirmar venta (F9)** → marca la prueba y la política → confirma.
   - *Debe pasar:* **"Abra su caja antes de cobrar"**. Sin caja no se cobra.
2. **Mi caja** → sencillo `100` → **Abrir caja**.
   - *Debe pasar:* "Caja abierta" y "Debería haber en caja S/ 100.00".

## ESCENA 4. El cliente va a pagar su pedido

**Cuenta:** `vendedor1`.

1. **Pedidos** → PENDIENTE → el del *Cliente nuevo* (su DNI) → **Ver** → **EFECTIVO** → **Convertir en venta**.
2. En **"Antes de cobrar"** marca "Probado frente al cliente" y "El cliente aceptó la política" → confirmar.
   - *Debe pasar:* "Pedido convertido en la boleta …". Mira la boleta en **Ventas** → **Imprimir**.
   - *Decir:* "No se aceptan devoluciones por 'ya no me gustó'; por eso el mando se prueba delante del cliente."

## ESCENA 5. Otro cliente va directo a la tienda y pide descuento

**Cuenta:** `vendedor1` y `supervisor1`.

1. **Caja:** deja "Cliente varios", agrega `CON002`.
2. **Descuento por unidad:** `100` (sin aviso) → `300` ("Pide supervisor") → `500` ("Supera el 20 %" y el botón se desactiva).
   - *Decir:* "Hasta 10 % libre; de 10 a 20 % firma el supervisor; más de 20 % nunca."
3. Déjalo en `300` → **Confirmar venta (F9)** → ventana de la política/prueba → aparece **"Llame al supervisor"**.
4. **Fraude 1:** escribe `vendedor1` y su propia clave → **rechazado** ("debe ser de un supervisor… distinto a usted").
5. `supervisor1` escribe **su** usuario y **su** clave → la venta se guarda con el descuento.
6. **Error de stock:** agrega `CON001` con cantidad `3` (hay 2) → aviso "Solo hay 2"; no se guarda nada.

## ESCENA 6. Llega un equipo al taller

**Cuenta:** `vendedor1` → `tecnico1` → `vendedor1`.

1. `vendedor1` → **Taller** → **Recepción**: busca el DNI del *Cliente nuevo*; registra el equipo (`PS5`, `PlayStation 5`, serie `DEMO-0001`); falla "No enciende"; marca el servicio **Flasheo**.
2. Aparecen **dos casillas**: el riesgo (garantía oficial, daño) y "El cliente declara que el equipo es suyo y que no es robado". **Prueba a guardar sin marcarlas**: no deja. Márcalas, técnico `Ivan Quispe` → **Guardar orden** → sale el **ticket** (puedes imprimirlo).
   - *Decir:* "Sin declaración de propiedad no se recibe el equipo; la base lo exige (`E_PROPIEDAD_NO_DECLARADA`)."
3. `tecnico1` → **Taller** (solo ve sus órdenes) → **Ver** la orden → escribe diagnóstico → **Guardar diagnóstico** → ajusta el precio si quieres → **Pasar a EN PROCESO** → **Pasar a LISTO**.
4. `vendedor1` → **Taller** → **Órdenes** → **Ver** → **Registrar aviso al cliente**.
   - *Debe pasar:* "Aviso al cliente anotado"; se ve "Listo desde… · Último aviso…". Un vendedor **no ve** "Marcar abandonado" (solo supervisor o admin).
5. El cliente vuelve: método **EFECTIVO** → **Pasar a ENTREGADO**. El efectivo suma a la caja.

## ESCENA 7. Vuelve por la garantía del mando

**Cuenta:** `vendedor1` → `tecnico1` → `supervisor1`.

1. `vendedor1` → **Garantía** → "Recibir un reclamo" → la boleta del pedido web → en el **mando** escribe "No se conecta" → **Recibir reclamo** (estado **RECIBIDO**).
2. **Primer caso: se rechaza.** En esa misma boleta recibe otro reclamo, ahora para los audífonos `ACC011`, con "Se me cayó". `tecnico1` → **Diagnosticar** → **No procede** → motivo `MAL_USO` → estado **RECHAZADO**.
3. **Segundo caso: se admite.** `tecnico1` → el reclamo del mando → **Sí, procede** → diagnóstico "Falla de fábrica" → **PROCEDE**.
4. `vendedor1` → **Autorizar cambio**: primero con `vendedor1` (**rechazado**); luego `supervisor1` con su clave.
   - *Debe pasar:* "Cambio autorizado: se descontó 1 del stock". Estado **CAMBIADO**. **No se devuelve dinero.**
   - *Decir:* "Recibe uno, confirma otro y autoriza un tercero. Solo productos nuevos y físicos, 30 días, falla de fábrica."

## ESCENA 8. Se anula una venta

**Cuenta:** `vendedor1` → `supervisor1`.

1. **Ventas** → la boleta de mostrador de la Escena 5 (de hoy) → **Anular venta** → motivo "Cliente se arrepintió".
2. Con `vendedor1` y su clave: **rechazado**. Con `supervisor1`: "Venta anulada y stock devuelto".
   - *Decir:* "Nunca se borra: cambia a ANULADA, repone stock y queda en auditoría. Solo el mismo día y con otra persona."

## ESCENA 9. Cierre del día: la caja

**Cuenta:** `vendedor1` → `supervisor1`.

1. `vendedor1` → **Mi caja**: mira cómo se arma el esperado (sencillo + ventas − usados).
2. Escribe un efectivo contado **S/ 10 menor** al esperado. Sin observación: "explíquela". Pon "Faltan S/ 10" → aparece **"Llame al supervisor"**.
3. Con `vendedor1`: **rechazado**. Con `supervisor1`: **"Caja cerrada"**, diferencia en rojo y "Firmó: Rosa Condori".
   - *Decir:* "El esperado y la diferencia no se guardan: los calcula la base. Si pasa de S/ 5 firma otra persona."

## ESCENA 10. El supervisor revisa todo y da su visto bueno

**Cuenta:** `supervisor1`.

1. **Panel** → mira:
   - **Cierres de caja con diferencia** (la alerta de posible robo o error).
   - **Conteos de inventario por aprobar** → **Revisar** el de la Escena 2.
   - **Garantías por autorizar** (ahora en 0) y **Equipos esperando al cliente**.
2. En el conteo:
   - **Si hay sospecha de fraude o robo:** observación "Revisar cámaras" → **Rechazar** → el stock **no** cambia.
   - **Si todo está en orden:** **Aprobar y ajustar el stock** → **APROBADO** con tu nombre y el stock baja en la diferencia.
   - *(Si quieres ver los dos casos, haz dos conteos: uno se rechaza y otro se aprueba.)*
   - *Decir:* "Quien cuenta no aprueba su propio conteo; queda quién contó, quién aprobó y por qué."

## ESCENA 11. Fin: el cliente borra su cuenta

**Cuenta:** *Cliente nuevo*.

1. **Mi cuenta:** ve sus pedidos (CONVERTIDO) y su reparación (ENTREGADO) con la línea de tiempo.
2. Baja a **Eliminar mi cuenta**, escribe una **clave equivocada**: "La contraseña no es correcta".
3. Con la **clave correcta**: mensaje de cuenta eliminada y vuelves a la portada. Intenta **Entrar** otra vez: no entra.
   - *Si dice* "No se puede eliminar la cuenta: hay un pedido, una reparación o una garantía en curso", es **correcto**: significa que quedó algo abierto (un reclamo, un pedido o una orden). Ciérralo y repite. Es la regla `E_TIENE_PENDIENTES`.
   - *Decir:* "Se anonimiza, no se borra: las boletas son documentos contables. Nombre 'ANONIMIZADO', sin DNI, teléfono ni correo."

---

## Qué se logró en el día (para cerrar la exposición)

| Escena | Se mostró | Control |
|---|---|---|
| 1 | Catálogo seguro, registro con consentimiento | SEC-01, SEC-02, A12 |
| 2 | Recibir y contar mercadería, conteo a ciegas | A1, A9 |
| 3 | Sin caja no se cobra | A8 |
| 4 | Pedido web → boleta; prueba y política | A6 |
| 5 | Descuentos 10/20, supervisor, autoautorización, stock | A3 |
| 6 | Taller: propiedad, riesgo, diagnóstico, aviso, entrega | A11 |
| 7 | Garantía rechazada y admitida | A7 |
| 8 | Anulación con otra persona | A4 |
| 9 | Cierre con diferencia y firma | A8 |
| 10 | Aprobar o rechazar el conteo; alertas del Panel | A9 |
| 11 | Eliminar cuenta por anonimización | A12 |

**Lo que NO muestra esta guía corta** (está en la completa): compra de usados, período de prueba, bloqueo por intentos, MFA del admin, usuarios, productos, reportes, auditoría y el **abandono a 90 días** (necesita un paso en `isql`).
