# Herpriment Store Gaming Puno

Sistema web para una tienda de videojuegos de Puno: catálogo y pedidos web, venta en mostrador, taller de servicio técnico y administración.
Proyecto final del curso **Base de Datos I**.

## Qué incluye

- **Comprador:** catálogo con filtros, carrito, pedido web, "mi cuenta" y estado de sus reparaciones.
- **Vendedor:** caja con boleta (abre y cierra su turno), clientes, pedidos web, recepción de equipos, garantías y compra de usados.
- **Técnico:** sus órdenes de servicio, diagnóstico y stock.
- **Almacenero (v1.1):** recibe la mercadería y cuenta el inventario; no vende.
- **Supervisor (v1.1):** aprueba descuentos de 10 % a 20 %, anulaciones, cambios por garantía, conteos y cierres de caja con diferencia.
- **Administrador:** productos, proveedores, precios, usuarios (con período de prueba de 30 días), reportes y auditoría (con código de 6 dígitos en el celular).

**Novedades de la v1.1.0:** separación de funciones (nadie se controla a sí mismo), tope de descuento, anulación el mismo día con aprobación, prueba del equipo y política de garantía, caja por turnos, conteo físico, compra de usados, ética en el taller y datos personales (Ley 29733). Detalle en [docs/informe-cambios-v1.1.pdf](docs/informe-cambios-v1.1.pdf).

## Ficha técnica

| Campo | Valor |
|---|---|
| Versión | v1.1.0 |
| Cliente | Herpriment Store Gaming (Puno) |
| Arquitectura | Monolito modular en capas: web (SPA) + API REST + base de datos |
| Entorno evaluado | QA / local (laptop con Windows 11) |
| Backend | Node.js 24 + Express 5 |
| Frontend | React 19 + Vite + Tailwind CSS v4 |
| Base de datos | Firebird 5.0.4 |
| Base de datos (modelo) | 19 tablas de negocio; migraciones `V000` a `V014` |
| Pruebas automáticas | 81 unitarias en verde |
| Volumen de datos de prueba | ~8.2 MB, ~18 500 registros |

## Carpetas

```
sql/              Base de datos: migraciones V0xx, mantenimiento, respaldo y réplica
api-tienda/       API: routes -> services -> repositories
frontend-tienda/  Web
docs/             Modelo, diccionario, consultas, seguridad, historias, guía y evidencias
.github/          Integración continua y Dependabot
```

## La base de datos en resumen

- La app **lee de vistas** y **escribe con procedimientos almacenados**; nunca toca una tabla directamente.
- Cada parte entra con **su propio usuario de Firebird** y el mínimo de permisos. La app no usa `SYSDBA`.
- Todas las consultas usan parámetros `?`.
- Los cambios importantes quedan en **auditoría** (quién, cuándo, desde qué IP, antes y después).
- Conexión cifrada, respaldos cifrados con AES-256, restauración probada y réplica.

## Instalación

Necesitas **Firebird 5**, **Node.js 24** y **Git**, en Windows.

### 1. Configurar Firebird (PowerShell como administrador)

En `firebird.conf`, sin `#`:

```
WireCrypt = Required
AuthServer = Srp256
```

En `databases.conf`, al final:

```
herpriment = D:\FirebirdData\herpriment\HERPRIMENT_STORE.FDB
{
    DefaultDbCachePages = 2048
}
herpriment_restore = D:\FirebirdData\herpriment\HERPRIMENT_RESTORE_TEST.FDB
herpriment_replica = D:\FirebirdData\herpriment\HERPRIMENT_REPLICA.FDB
```

Crear la carpeta de datos y reiniciar el servicio:

```powershell
New-Item -ItemType Directory -Force D:\FirebirdData\herpriment\backups
```

```powershell
Restart-Service FirebirdServerDefaultInstance
```

Si usas otra ruta, cámbiala también en `sql/migrar.bat`.

### 2. Usuarios del servidor (una sola vez)

Copia `sql/V000__usuarios_servidor.ejemplo.sql` como `sql/V000__usuarios_servidor.sql`, reemplaza cada `<CAMBIAR>` y ejecútalo con `isql` como `SYSDBA`. Ese archivo no se sube a Git.

### 3. Crear la base

En la misma PowerShell:

```powershell
$env:ISC_USER = "TIENDA_OWNER"
```

```powershell
$env:ISC_PASSWORD = Read-Host "Clave de TIENDA_OWNER"
```

```powershell
.\sql\migrar.bat
```

### 4. Usuarios de demostración y datos de prueba

Genera el SQL de los usuarios (cambia los textos entre `<>` por tus claves: mínimo 8 caracteres, con letra y número):

```powershell
node api-tienda\scripts\crear-usuarios-demo.js <claveAdmin> <claveVendedores> <claveTecnicos> <claveComprador>
```

Pega el resultado en `isql`, conectado como `TIENDA_OWNER`. Después, también como `TIENDA_OWNER`, ejecuta **una sola vez** `sql/datos_masivos.sql`.

### 5. API

En `api-tienda/`, copia `.env.example` como `.env` y completa las claves. Luego:

```powershell
npm ci
```

```powershell
npm run dev
```

Documentación interactiva: http://localhost:3000/api/docs

### 6. Web

En otra terminal, dentro de `frontend-tienda/`:

```powershell
npm ci
```

```powershell
npm run dev
```

## Pruebas

| Comando | Carpeta | Qué revisa |
|---|---|---|
| `npm run lint` | ambas | Errores y complejidad (máximo 10) |
| `npm test` | `api-tienda` | Pruebas unitarias, sin base de datos |
| `npm run test:cobertura` | `api-tienda` | Igual, y falla si la cobertura baja de 70 % |
| `npm run test:integracion` | `api-tienda` | 4 reglas contra Firebird: transacción todo o nada, IDOR, permisos y bloqueo |
| `npm run build` | `frontend-tienda` | Que la web compile |

La prueba de bloqueo usa la cuenta reservada `prueba_bloqueo` (la crea ella misma, con una clave aleatoria que no se guarda).

En cada `push` y pull request, GitHub Actions ejecuta el linter, las pruebas unitarias, `npm audit` y la compilación. Dependabot revisa las librerías cada semana.

## Versiones y vuelta atrás

Cada versión estable lleva una etiqueta:

```powershell
git tag v1.0.0
```

```powershell
git push origin v1.0.0
```

- **Deshacer un cambio:** `git revert <commit>` crea un commit nuevo que lo anula.
- **Ver una versión anterior:** `git checkout v1.0.0`.
- **Base de datos:** vuelve atrás restaurando un respaldo (`docs/backup-restore.md`). Los cambios de estructura son siempre un archivo `V0xx` nuevo.

## Documentación

- [Guía de estudio](docs/guia-de-estudio.md)
- [Modelo entidad-relación](docs/MER.md) · [modelo relacional](docs/modelo-relacional.md) · [normalización](docs/normalizacion.md)
- [Diccionario de datos](docs/diccionario-datos.md)
- [Consultas y álgebra relacional](docs/consultas-algebra.md)
- [Seguridad](docs/seguridad.md)
- [Historias de usuario](docs/historias-usuario.md) · [pruebas E2E](docs/pruebas-e2e.md)
- [Respaldo y restauración](docs/backup-restore.md)
- [Réplica y failover](sql/replicacion/pasos.md)
- [Evidencias](docs/evidencias/)
- [Créditos de las imágenes](docs/creditos-imagenes.md)

## Avisos

- Las noticias y los lanzamientos de la portada son textos fijos (`frontend-tienda/src/datos/`): **verificar sus fechas antes de presentar**.
- Proyecto académico. Las marcas y nombres de consolas y juegos pertenecen a sus dueños.
