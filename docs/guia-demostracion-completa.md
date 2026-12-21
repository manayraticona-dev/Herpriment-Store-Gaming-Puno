# Guía de demostración COMPLETA (v1.1: todo lo que hace el sistema)

Sirve para recorrer **todas** las funciones, en orden, como una historia de la tienda. Dura entre 60 y 80 minutos si no te apuras. La versión corta, de un solo "día de trabajo", está en [guia-demostracion-dia-de-trabajo.md](guia-demostracion-dia-de-trabajo.md).

> **Importante:** el orden importa. Las partes dependen unas de otras (por ejemplo, sin abrir la caja no se puede vender, y sin vender no hay boleta para reclamar la garantía). Si te saltas una parte, te falta lo que la siguiente necesita.

---

## 0. Antes de empezar

### 0.1 Preparación (una sola vez)

1. Haz un backup (ya lo hiciste hoy: `.\sql\mantenimiento\backup.bat`).
2. Enciende la API y la web, cada una en su terminal:

```powershell
cd api-tienda; npm run dev
```

```powershell
cd frontend-tienda; npm run dev
```

3. Abre la web en `http://localhost:5173`. Si la API ya estaba abierta de antes, ciérrala con `Ctrl+C` y vuelve a encenderla (así carga el código nuevo).
4. Usa **dos navegadores o una ventana normal y otra privada**, para tener dos cuentas abiertas a la vez sin cerrar sesión.

### 0.2 Cuentas que vas a usar

| Cuenta | Rol | Para qué la usas |
|---|---|---|
| `vendedor1` (Carmen Ruelas) | Vendedor | Abre caja, vende, recibe equipos en el taller, compra usados |
| `supervisor1` (Rosa Condori) | Supervisor | Firma descuentos, anulaciones, garantías, cierres de caja y conteos |
| `almacenero1` | Almacenero | Recibe mercadería y cuenta el inventario |
| `tecnico1` (Ivan Quispe) | Técnico | Diagnostica reparaciones y garantías |
| `admin` | Administrador | Usuarios, productos, reportes, auditoría (pide código del celular) |
| *Cliente nuevo* | Comprador | Lo creas tú en la Parte 1 |

Las claves las tienes tú; **no las escribas en ningún archivo**.

### 0.3 Datos de ejemplo que se usan

| Producto | Código | Detalle |
|---|---|---|
| Mando DualSense blanco | `MAN001` | Nuevo, S/ 289, stock 5. Es "mando": pide casilla "probado" |
| PlayStation 5 Digital | `CON002` | Nuevo, S/ 1949, stock 5. Es "consola": pide "probado" |
| PlayStation 5 Slim 1TB | `CON001` | Nuevo, S/ 2399, **stock 2** (sirve para probar el exceso de stock) |
| Audifonos gamer con micrófono | `ACC011` | Nuevo, S/ 95, accesorio |
| Mando DualSense usado | `MAN009` | **Usado**: no tiene garantía; también es producto de "compra de usados" |
| Beat Saber | `JUE013` | Stock 0 (aparece agotado) |

**Datos que tú inventas** (anótalos para no confundirte):
- DNI del cliente nuevo: 8 dígitos que no existan en la base, por ejemplo `71234567`.
- Teléfono: 9 dígitos que empiezan en 9, por ejemplo `987654321`.
- Equipo del taller: modelo y serie inventados, por ejemplo `PlayStation 5` y serie `DEMO-0001` (la serie no se puede repetir).

### 0.4 Cómo se cambia de cuenta

Botón **Salir** (arriba a la derecha) y luego **Entrar**. El administrador, además de la clave, pone el código de 6 dígitos de Google Authenticator.

---

## PARTE 1. El cliente conoce la tienda (sin cuenta)

**Cuenta:** ninguna (visitante). Cierra sesión si hay una abierta.

1. **Inicio.** Mira la portada, la mascota y los consejos de la esquina.
   - *Decir:* "Es una tienda de videojuegos de Puno: vende, repara consolas y compra usados."
2. **Catálogo** (menú). Prueba los filtros: categoría, plataforma, condición, formato, y el buscador (el nombre *empieza con*, por ejemplo `Mando`).
   - *Debe pasar:* la lista cambia y tiene paginación.
   - *Decir:* "Los filtros son de lista blanca y llegan a la base con parámetros `?`: no se puede inyectar SQL."
3. Abre **un producto en oferta**.
   - *Debe pasar:* precio tachado y precio final; **nunca aparece el costo**.
   - *Decir:* "El visitante usa una vista que esconde el costo y el margen."
4. **Servicio** (menú).
   - *Debe pasar:* los cuatro servicios y el aviso de que flasheo y liberación pueden anular la garantía del fabricante.
5. Baja al pie de la página y pulsa **Política de privacidad**.
   - *Decir:* "Ley 29733: la persona ve qué datos se guardan y cómo se eliminan."
6. Escribe en la barra una dirección que no existe, por ejemplo `/inventada`.
   - *Debe pasar:* página "Esa página no existe".
7. **Opcional, accesibilidad:** el botón de la luna cambia a modo oscuro; el copo apaga la nieve.

## PARTE 2. El cliente se registra (A12: consentimiento)

**Cuenta:** ninguna → se crea la cuenta *Cliente nuevo*.

1. Menú **Registro**. Llena nombres, apellidos, usuario (minúsculas, 4 a 30), correo y contraseña (8 o más, con letra y número). **Anota el usuario y la contraseña.**
2. **Error a mostrar:** intenta enviar **sin marcar** la casilla "Acepto que Herpriment Store use mis datos…".
   - *Debe pasar:* el navegador no deja enviar. (Si alguien saltara la pantalla, la API responde 400 y la base lanza `E_CONSENTIMIENTO_REQUERIDO`.)
3. Marca la casilla y pulsa **Registrarme**.
   - *Debe pasar:* entras directamente con la cuenta nueva.
   - *Decir:* "La contraseña se guarda con hash y sal (scrypt), nunca en claro. El consentimiento queda con su fecha."
4. Entra a **Mi cuenta**.
   - *Debe pasar:* aparece "Aceptó el uso de sus datos personales el …" y el DNI dice "se pedirá en su primer pedido".

## PARTE 3. (Movida) Seguridad al entrar

El bloqueo por 5 intentos y el código del celular del administrador se muestran **al final**, en la Parte 14, con una cuenta de prueba que el administrador puede desbloquear. Así no te quedas sin la cuenta del cliente a mitad de la historia.

## PARTE 4. El cliente arma un pedido web

**Cuenta:** *Cliente nuevo* (entra con su usuario y clave).

1. **Catálogo** → agrega al carrito: **1 × Mando DualSense blanco (MAN001)** y **1 × Audifonos gamer (ACC011)**. Mira que la mascota avisa "¡Anotado!".
2. **Carrito** (menú) → cambia cantidades si quieres → **Continuar con el pedido**.
3. Primera vez: pide **DNI** y **Teléfono**. Pon `71234567` y `987654321` → **Guardar datos**.
   - *Debe pasar:* después aparece el resumen del pedido.
   - *Decir:* "Los datos personales se piden recién cuando hacen falta."
4. **Confirmar pedido**.
   - *Debe pasar:* "Pedido N.° … registrado. Queda pendiente. Recójalo y páguelo en la tienda."
5. **Mi cuenta** → "Mis pedidos": ves el pedido **PENDIENTE** y el botón **Cancelar**. **No lo canceles**; el vendedor lo usará en la Parte 6.
   - *Decir:* "El precio lo pone la base: la web solo manda producto y cantidad."

**Para la historia:** este cliente podría ir directamente a la tienda en lugar de pedir por web. Eso lo verás en la Parte 6 (venta de mostrador).

## PARTE 5. El almacenero recibe mercadería y cuenta el almacén

**Cuenta:** `almacenero1`.

### 5.1 Recibir mercadería

1. Menú **Entradas**.
2. Llena: producto = `MAN001 · Mando DualSense blanco`, proveedor (cualquiera), cantidad `5`, costo unitario `180`, observación "Reposición demo" → **Registrar entrada**.
   - *Debe pasar:* "Entrada registrada: el stock aumentó" y aparece en la tabla con tu nombre en "Registró".
   - *Decir:* "Quien recibe la mercadería no es quien vende: así se evitan los faltantes escondidos (A1)."

### 5.2 Contar el almacén (conteo a ciegas)

1. Menú **Conteo**.
2. Si ya existe un conteo **EN CURSO** tuyo (el N.° 4 de pruebas anteriores), pulsa su **Ver**. Si no, pulsa **Iniciar un conteo nuevo**.
3. En el formulario "Anotar" elige un producto, por ejemplo `ACC011 · Audifonos gamer`, y escribe una **cantidad menor** a la que crees que hay (por ejemplo 4) con motivo "Faltan 2 (posible pérdida)".
   - *Debe pasar:* la línea aparece con **Sistema**, **Contado** y una **Diferencia en rojo**.
   - *Notar:* mientras anotas **no ves el stock del sistema** (conteo "a ciegas"), para que no copies el número.
4. Anota un segundo producto **sin diferencia** (la cantidad exacta) para ver que queda en cero.
5. Mira que **no hay botón de aprobar**: el almacenero no aprueba su propio conteo.
   - *Decir:* "Si falta mercadería, nadie la arregla a escondidas: queda la diferencia, el motivo, quién contó y quién aprobó (A9)."

## PARTE 6. El vendedor abre su caja y atiende (A8, A3, A6)

**Cuenta:** `vendedor1`.

### 6.1 Sin caja no se vende

1. Menú **Caja** → busca un producto (tecla `F2`): `MAN001` → **Agregar** → **Confirmar venta (F9)** → en la ventana "Antes de cobrar" marca la prueba y la política → confirma.
   - *Debe pasar:* error **"Abra su caja antes de cobrar o pagar en efectivo"** (`E_CAJA_NO_ABIERTA`).
   - *Decir:* "Sin turno abierto no se cobra; lo exige la base."

### 6.2 Abrir caja

1. Menú **Mi caja** → "Sencillo inicial" = `100` → **Abrir caja**.
   - *Debe pasar:* "Caja abierta: ya puede cobrar" y el resumen dice **Debería haber en caja S/ 100.00**.
2. Mientras la caja está abierta, el formulario de apertura desaparece: no se puede tener dos cajas abiertas por cajero (índice único parcial en la base).

### 6.3 Convertir el pedido web (el cliente va a pagarlo)

1. Menú **Pedidos** → estado PENDIENTE → busca el pedido del *Cliente nuevo* (aparece su DNI `71234567`) → **Ver**.
2. Elige método de pago **EFECTIVO** → **Convertir en venta**.
3. Ventana **"Antes de cobrar"**: marca "Probado frente al cliente (todas las consolas y mandos…)" y "El cliente aceptó la política" → **Confirmar**.
   - *Debe pasar:* "Pedido convertido en la boleta …".
   - *Decir:* "No se aceptan devoluciones por 'ya no me gustó'; por eso el mando se prueba delante del cliente y queda registrado."
4. Menú **Ventas** → abre esa boleta → **Imprimir**: vista en blanco y negro, sin menús.

### 6.4 Venta de mostrador con descuento (cliente que va directo a la tienda)

1. Menú **Caja** → cliente: déjalo vacío (**Cliente varios**) o busca el DNI `70000001`.
2. Agrega `CON002` (PlayStation 5 Digital).
3. **Descuento por unidad:**
   - Pon `100` (≈ 5 %). *Debe pasar:* sin avisos (hasta 10 % lo da el vendedor solo).
   - Pon `300` (≈ 15 %). *Debe pasar:* aparece **"Pide supervisor"** en ámbar.
   - Pon `500` (≈ 26 %). *Debe pasar:* aparece **"Supera el 20 %"** en rojo y el botón de cobrar **se desactiva**.
   - *Decir:* "De 0 a 10 % libre; de 10 a 20 % con la clave del supervisor; más de 20 % nunca (A3)."
4. Vuelve a `300` → **Confirmar venta (F9)** → ventana "Antes de cobrar" (marca la prueba de la consola y la política) → **Confirmar**.
5. Aparece la ventana **"Llame al supervisor"**. Primero la **prueba de fraude**: escribe el usuario **`vendedor1`** y su propia clave.
   - *Debe pasar:* **rechazado**: "La autorización no es válida: debe ser de un supervisor o administrador distinto a usted".
6. Ahora pide a `supervisor1` que escriba **su** usuario y **su** clave en la misma ventana.
   - *Debe pasar:* la venta se guarda y la boleta muestra el descuento.
   - *Decir:* "Quien da el descuento y quien lo autoriza son personas distintas, y la base guarda quién autorizó."

### 6.5 Errores de la venta

1. **Exceso de stock:** agrega `CON001` (stock 2), pon cantidad `3`.
   - *Debe pasar:* aviso rojo "Solo hay 2". Si lo envías igualmente, la base responde "No hay stock suficiente" y **no guarda nada** (todo o nada).
2. **Producto agotado:** busca `JUE013`: el botón **Agregar** está desactivado.

### 6.6 Compra de un equipo usado (A10)

1. Menú **Usados**.
2. Busca el DNI `70000002` → elige producto `MAN009 · Mando DualSense usado`, serie inventada (por ejemplo `USADO-DEMO-01`), monto `120`, técnico `Ivan Quispe`.
3. **Primero sin marcar** "La persona declara que el equipo es suyo y no es robado" → **Registrar**.
   - *Debe pasar:* rechazado (`E_PROCEDENCIA_NO_DECLARADA`).
4. Marca la casilla → **Registrar**.
   - *Debe pasar:* "Compra registrada: el pago sale de su caja y el stock subió en 1". La caja esperada **baja** S/ 120.
5. **Serie sospechosa:** repite con DNI `70000002` y la serie `SN-000154` (pertenece a un equipo de un cliente del taller).
   - *Debe pasar:* "Ese número de serie ya está registrado a nombre de otra persona…" (`E_SERIE_SOSPECHOSA`).
6. **Tope por persona:** con un **mismo DNI**, la **tercera** compra en 30 días da "Esa persona ya vendió 2 equipos usados…". *(Si ese DNI ya se usó en pruebas anteriores, el tope puede saltar antes: es normal.)*
   - *Decir:* "Defensa antirrobo: DNI del que vende, serie única, declaración de procedencia, revisión del técnico y máximo 2 por persona en 30 días."

## PARTE 7. El cliente deja una reparación en el taller (A11)

**Cuenta:** `vendedor1` (recibe) → `tecnico1` (repara).

### 7.1 Recepción

1. `vendedor1` → **Taller** → pestaña **Recepción**.
2. **1. Cliente:** DNI `71234567` → **Buscar** (es el *Cliente nuevo*).
3. **2. Equipo:** el cliente no tiene equipos → llena Plataforma `PS5`, Modelo `PlayStation 5`, Serie `DEMO-0001`, Estado físico "Rayones" → **Registrar equipo nuevo**. (Si la serie ya existe, usa otra.)
4. **3. Orden:** Falla "No enciende"; marca el servicio **Flasheo (S/ 120)**.
   - *Debe pasar:* aparecen **dos casillas**: la amarilla del riesgo (anula la garantía oficial, riesgo de daño, la tienda no responde) y la azul "El cliente declara que el equipo es suyo y que no es robado ni de procedencia ilegal".
5. **Primero intenta Guardar sin marcar** la casilla azul (o la amarilla).
   - *Debe pasar:* no deja guardar.
6. Marca ambas, elige técnico `Ivan Quispe`, garantía `30` → **Guardar orden**.
   - *Debe pasar:* sale el **ticket** con el número de orden, el cliente, el equipo, la falla, el total estimado y la frase de propiedad. Botón **Imprimir**.
   - *Decir:* "Sin declaración de propiedad no se recibe el equipo; si alguien se saltara la pantalla, la API responde 400 y la base lanza `E_PROPIEDAD_NO_DECLARADA`."
   - **Anota el número de orden** (lo llamamos *orden DEMO*).

### 7.2 Reparación

1. Cierra sesión y entra como `tecnico1` → **Taller** (ve **solo sus órdenes**; no ve "Recepción").
2. Abre la *orden DEMO* con **Ver** → escribe un **Diagnóstico** ("Falla de fuente") → **Guardar diagnóstico**. La orden pasa a DIAGNOSTICADO.
3. En el servicio escribe un nuevo precio (por ejemplo `150`) → **Ajustar precio**.
4. Pulsa **Pasar a EN PROCESO** y luego **Pasar a LISTO**.
   - *Debe pasar:* la orden queda **LISTO** y aparece "Listo desde … (0 días)".
   - *Notar:* el técnico **no** ve el botón de entregar ni el de abandono.

### 7.3 Avisar al cliente y entregar

1. Entra como `vendedor1` → **Taller** → **Órdenes** → *orden DEMO* → **Ver**.
2. Pulsa **Registrar aviso al cliente**.
   - *Debe pasar:* "Aviso al cliente anotado" y se ve "Último aviso al cliente: …".
   - *Decir:* "El aviso queda con su fecha; sin aviso no hay abandono."
3. **No entregues todavía** (la usamos en la Parte 12 para el abandono). Si prefieres cerrar la historia aquí, usa el método de pago `EFECTIVO` y **Pasar a ENTREGADO**: el efectivo suma a la caja.

> **Camino corto del cliente:** si quieres que este cliente termine sin pendientes (para borrar su cuenta al final), **entrega** esta orden ahora. Si quieres mostrar abandono, usa **otra orden** para eso (repite 7.1 con otra serie) y deja ésa sin entregar.

## PARTE 8. Garantía: el cliente vuelve (A7)

**Cuenta:** `vendedor1` → `tecnico1` → `supervisor1`.

Necesitas **una boleta con un producto nuevo y físico**: la del pedido web (mando `MAN001`) sirve.

### 8.1 Reclamo que sí procede

1. `vendedor1` → **Garantía** → "Recibir un reclamo" → elige la boleta del *Cliente nuevo* → en el mando escribe la falla "No se conecta" → **Recibir reclamo**.
   - *Debe pasar:* "Reclamo recibido: ahora lo diagnostica el técnico". Estado **RECIBIDO**, con los días restantes (de 30).
2. **Producto sin garantía:** en cualquier boleta cuyo producto sea **usado** (`MAN009` o `CON010`), el botón no aparece y dice "Sin garantía: solo productos nuevos y físicos".
3. `tecnico1` → **Garantía** → **Diagnosticar** → "Sí, procede el cambio" + diagnóstico "Falla de fábrica" → **Guardar**. Estado **PROCEDE**.
4. `vendedor1` → **Garantía** → **Autorizar cambio** → en la ventana, **primero** intenta con `vendedor1` y su clave.
   - *Debe pasar:* rechazado (necesita otro, supervisor).
5. Ahora `supervisor1` escribe su usuario y clave.
   - *Debe pasar:* "Cambio autorizado: se descontó 1 del stock". Estado **CAMBIADO**, "Autorizó: Rosa Condori". **No se devuelve dinero**.
   - *Decir:* "Tres personas distintas: recibe, confirma la falla y autoriza el cambio."

### 8.2 Reclamo que se rechaza

1. Recibe otro reclamo (otra boleta nueva o el audífono `ACC011`) con la falla "Se me cayó".
2. `tecnico1` → **Diagnosticar** → **No procede** → Motivo `MAL_USO` → **Guardar**.
   - *Debe pasar:* estado **RECHAZADO** con el motivo. Ya no hay siguiente paso.
   - *Decir:* "Solo la falla de fábrica comprobada por el taller da derecho al cambio."

## PARTE 9. Anular una venta (A4)

**Cuenta:** `vendedor1` → `supervisor1`.

1. `vendedor1` → **Ventas** → abre una boleta **de hoy** (la de mostrador de la Parte 6.4) → **Anular venta** → motivo "Cliente se arrepintió en caja".
2. En la ventana de autorización pon **primero `vendedor1`** y su clave: **rechazado**.
3. Pon `supervisor1` y su clave.
   - *Debe pasar:* "Venta anulada y stock devuelto". La boleta queda **ANULADA**; el stock vuelve.
4. Abre una boleta de **otro día**: el botón de anular **no aparece**.
   - *Decir:* "La anulación nunca borra: cambia el estado, repone el stock y deja auditoría. Solo el mismo día y con otra persona."

## PARTE 10. Cerrar la caja (A8)

**Cuenta:** `vendedor1` (cierra) → `supervisor1` (firma si hay diferencia).

1. `vendedor1` → **Mi caja**. Mira el resumen: **sencillo + ventas en efectivo + servicios cobrados − usados pagados = Debería haber en caja**.
2. **Cierre que cuadra (opcional):** escribe exactamente el esperado → **Cerrar caja** → diferencia 0 (verde). *(Para ver el fraude abre otra caja antes.)*
3. **Cierre con faltante (el caso importante):** escribe un efectivo contado **S/ 10 menor** que el esperado.
   - Si no pones observación: "La diferencia es mayor a S/ 5.00: explíquela en la observación".
   - Pon observación "Faltan S/ 10" → aparece **"Llame al supervisor"**.
4. Prueba primero con `vendedor1`: **rechazado**. Luego `supervisor1` firma.
   - *Debe pasar:* "Caja cerrada"; el turno queda con la diferencia en **rojo** y "Firmó: Rosa Condori".
   - *Decir:* "El efectivo esperado y la diferencia no se guardan: los calcula la base, así que no se pueden falsear. Si pasa de S/ 5 firma otra persona."
5. Entra como `supervisor1` → **Panel** → "Cierres de caja con diferencia": ahí aparece el turno. **Esta es la alerta de posible robo o error.**

## PARTE 11. El supervisor revisa y aprueba el conteo (A9)

**Cuenta:** `supervisor1`.

1. **Panel** → "Conteos de inventario por aprobar" → el conteo de la Parte 5 → **Revisar**.
2. Mira las líneas: **Sistema / Contado / Diferencia (rojo) / Motivo**.
3. **Caso de fraude o error:** si la diferencia es sospechosa, escribe la observación "Revisar cámaras" y pulsa **Rechazar**.
   - *Debe pasar:* estado **RECHAZADO**; el stock **no cambia**.
4. **Caso normal:** para mostrar la aprobación, repite la Parte 5.2 con otro conteo y pulsa **Aprobar y ajustar el stock**.
   - *Debe pasar:* estado **APROBADO** con "Aprobó Rosa Condori" y el **stock baja** en la diferencia.
5. **Prueba de que el almacenero no aprueba:** entra como `almacenero1` y abre el conteo: **no hay botones** de aprobar o rechazar (la base también lo exige: `E_CONTEO_PROPIO`).

## PARTE 12. Equipo abandonado (A11, 90 días)

La pantalla lo habilita solo si el equipo lleva **90 días en LISTO y tiene aviso**. Como no vas a esperar 90 días, hay una **trampa de demostración** hecha por el dueño de la base.

**Cuenta:** `vendedor1` → `supervisor1`; y tú en `isql` como dueño de la base.

1. Ten una orden **LISTO con aviso** (la de la Parte 7 sin entregar).
2. `supervisor1` → **Panel** → "Equipos esperando al cliente": ahí está, con "0 días" y el botón **Avisar al cliente** (aún no abandonable).
3. `vendedor1` abre la orden en **Taller**: ve el aviso, pero **no** ve "Marcar abandonado".
4. **Simular 95 días** (esto lo haces tú en `isql`, no en la web). Conéctate como `TIENDA_OWNER` y ejecuta (cambia `NNNN` por el número de la orden):

```sql
UPDATE ORDEN_SERVICIO SET FECHA_LISTO = DATEADD(-95 DAY TO CURRENT_TIMESTAMP) WHERE ID_ORDEN = NNNN;
COMMIT;
```

5. Recarga el **Panel** del supervisor: la orden ahora dice **95 días** y el botón **Marcar abandonado** aparece. Púlsalo y confirma.
   - *Debe pasar:* "Orden marcada como abandonada". Estado **ABANDONADO** (naranja).
6. **El cliente vuelve:** `vendedor1` → **Taller** → la orden → método de pago → **Pasar a ENTREGADO**. Se cobra y queda entregada.
   - *Decir:* "Un equipo solo se declara abandonado con aviso previo y 90 días; lo exige la base (`E_ABANDONO_NO_PERMITIDO`) y, aun así, el dueño puede recuperarlo pagando."
   - *Límite honesto:* el aviso lo anota una persona; el sistema no manda el mensaje.

## PARTE 13. El cliente elimina su cuenta (A12)

**Cuenta:** *Cliente nuevo*.

1. Entra → **Mi cuenta**. Mira "Mis pedidos" y "Mis reparaciones" (con la línea de tiempo de estados).
2. Baja a **Eliminar mi cuenta**. **Primero con algo pendiente** (por ejemplo, una orden LISTO sin entregar, o un pedido PENDIENTE o un reclamo en curso).
   - Escribe tu contraseña → **Eliminar mi cuenta** → confirma el mensaje.
   - *Debe pasar:* rechazado: "No se puede eliminar la cuenta: hay un pedido, una reparación o una garantía en curso" (`E_TIENE_PENDIENTES`).
3. **Con la clave equivocada** (sin pendientes): *"La contraseña no es correcta"*.
4. Deja todo cerrado (pedido convertido o cancelado, orden entregada, garantía cambiada o rechazada) y repite con la clave correcta.
   - *Debe pasar:* mensaje de cuenta eliminada y vuelves a la portada, sin sesión.
5. Intenta **Entrar** con ese usuario: no entra (la cuenta quedó desactivada).
6. Como `admin` → **Auditoría** → tabla **CLIENTE**: el registro aparece como **ANONIMIZADO**, **sin DNI**.
   - *Decir:* "Se anonimiza, no se borra: las boletas son documentos contables y se conservan. Los datos que identifican a la persona se borran, incluso el DNI en la auditoría vieja."
   - *Límites honestos:* se pierde el DNI de quien vendió un usado (rastro antirrobo) y el cliente de mostrador no firma consentimiento digital.

## PARTE 14. El administrador: lo que no se había mostrado

**Cuenta:** `admin` (clave + código del celular).

1. **Usuarios**: crea un trabajador (por ejemplo `vendedor_demo`, nombre, contraseña, rol VENDEDOR).
   - *Debe pasar:* sale con la etiqueta **En prueba hasta …** (30 días).
   - **Mostrar el período de prueba (A5):** entra como ese vendedor, abre su caja, vende un producto con **cualquier descuento mayor a 0**. *Debe pasar:* "Un trabajador en período de prueba no puede dar descuentos". Luego, con el admin, pulsa **Terminar prueba** y repite: ya puede dar hasta 10 %.
   - Prueba **Bloquear / Desbloquear** y **Desactivar / Activar**.
2. **Productos**: crea un producto o edita uno (el admin ve **costo y margen**); **Desactivar** lo oculta del catálogo.
3. **Proveedores**: crear/editar.
4. **Entradas**: el admin solo **revisa** quién recibió cada mercadería (no registra).
5. **Reportes**: indicadores (ventas del último día, stock bajo, órdenes sin entregar) y reportes con barras.
6. **Auditoría**: filtra por tabla (PRODUCTO, VENTA, PEDIDO_WEB, ORDEN_SERVICIO, USUARIO, CLIENTE) y por fechas. Verás **valor anterior y nuevo**, usuario de la app, usuario de Firebird e IP.
   - *Decir:* "Nadie puede saltarse el registro: lo escribe la base con triggers, no la app. Y nunca guarda el hash ni el secreto del MFA."
7. **Seguridad rápida (opcional):**
   - Con una cuenta de **cliente**, escribe en la barra `/trabajo/caja`: aparece "No tiene permiso para ver esta pantalla" (RBAC en pantalla y, de verdad, en la API).
   - Con una cuenta de cliente, abre `/api/v1/mi-cuenta/pedidos/1` (un pedido que no es tuyo): responde que no existe (404; es la defensa contra **IDOR**: el usuario sale de la sesión, no de la dirección).
   - **Bloqueo por intentos fallidos:** cierra sesión y, con `vendedor_demo` (creado en el paso 1), escribe **5 veces una clave equivocada**. A la quinta: "Cuenta bloqueada hasta HH:MM", y aunque pongas la clave correcta sigue bloqueada. Entra como `admin` → **Usuarios** → **Desbloquear** y vuelve a probar: entra.
   - **Doble factor del administrador:** al entrar como `admin`, después de la clave pide el código de 6 dígitos de Google Authenticator.

---

## Lista de comprobación final

| Qué se mostró | Parte | Criterio |
|---|---|---|
| Catálogo, filtros, vistas sin costo, servicio, privacidad | 1 | FUN-01, BD-SEG-01 |
| Registro con consentimiento; hash; entrar | 2 | SEC-01, SEC-02, A12 |
| Bloqueo, MFA, RBAC, IDOR | 14 | SEC-01, SEC-02 |
| Carrito, pedido web, datos en el momento justo | 4 | FUN-01 |
| Entradas por almacenero; conteo a ciegas | 5 | A1, A9 |
| Caja obligatoria; abrir; pedido → venta; descuentos 10/20; supervisor | 6 | A3, A6, A8 |
| Errores: stock, agotado, política, autoautorización | 6 | BD-PER-03 |
| Compra de usados | 6.6 | A10 |
| Taller: propiedad, riesgo, ticket, diagnóstico, LISTO, aviso | 7 | A11 |
| Garantía: recibir, procede, rechazo, cambio | 8 | A6, A7 |
| Anulación con motivo y otra persona | 9 | A4 |
| Cierre de caja con diferencia y firma | 10 | A8 |
| Conteo: aprobar, rechazar | 11 | A9 |
| Abandono a los 90 días y entrega posterior | 12 | A11 |
| Eliminar cuenta (anonimizar) y auditoría | 13 | A12, BD-SEG-04 |
| Usuarios, período de prueba, productos, reportes, auditoría | 14 | A5, FUN-02 |

## Cosas que quizá no recordabas que existen

- **Período de prueba** de 30 días para trabajadores nuevos (sin descuentos) y su reporte en el Panel del supervisor.
- **MFA** del administrador y **bloqueo por intentos fallidos**.
- **Aprobación de dos personas** en descuentos, anulaciones, cierres de caja, garantías y conteos.
- **Auditoría automática** con triggers, e **historial** que se archiva.
- **Respaldos** completo e incremental y su recuperación (`docs/backup-restore.md`).
- **Boleta imprimible** con IGV, atajos `F2` y `F9`, modo oscuro, mascota con consejos y página 404.
- **Roles de Firebird** distintos para visitante, cliente, personal y reportes (la app nunca entra como SYSDBA).
- **Pruebas automáticas** (77 unitarias, más las de integración) y **OpenAPI** de la API.

## Si algo falla

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| "Error interno" al registrar o crear una orden | La API quedó con código viejo | `Ctrl+C` y `npm run dev` otra vez |
| No deja vender ni cobrar | No hay caja abierta | **Mi caja** → abrir |
| No aparece "Marcar abandonado" | Falta aviso o los 90 días | Parte 12, pasos 2 a 5 |
| "La serie ya existe" | Repetiste la serie del equipo | Usa otra |
| "DNI ya registrado" | Repetiste el DNI | Usa otro de 8 dígitos |
| La orden no sale en el Panel | No está LISTO | Que el técnico la pase a LISTO |
| El técnico no ve la orden | No es su técnico asignado | Asigna `Ivan Quispe` en la recepción |

**Capturas de respaldo** si algo falla en vivo: `docs/evidencias/f12_13.png` a `f12_19.png` y `f13_15.png` a `f13_22.png`.
