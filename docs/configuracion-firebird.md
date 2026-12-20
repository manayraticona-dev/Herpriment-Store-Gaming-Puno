# Configuración de Firebird antes de crear la base

Pasos para preparar **una computadora nueva**. Si la base ya existe, no los repitas.

Orden para recordar: **carpeta → cifrado → alias → reiniciar → usuarios → crear base → comprobar**.

## ¿Para qué sirve todo esto?

Para dejar el servidor **listo y seguro antes de guardar el primer dato**. Es como preparar el local antes de abrir la tienda: dónde va la mercadería, las cerraduras y quién tiene llave.

| Paso | Finalidad | Si no se hace |
|---|---|---|
| Carpeta | Tener la base y los respaldos en un lugar ordenado | La base no se puede crear en esa ruta |
| Cifrado | Que nadie lea los datos mientras viajan | No queda exigido por escrito ni puedo mostrarlo |
| Alias | No depender de la ruta real del archivo | `localhost:herpriment` no existe |
| Reiniciar | Que Firebird lea los cambios | Sigue con la configuración anterior |
| Usuarios | Que cada parte entre con su cuenta y permisos | Todo se haría con `SYSDBA`, que puede hacer cualquier cosa |
| Crear base | Tener el archivo donde irán las tablas | No hay dónde guardar |
| Comprobar | Demostrar que el cifrado funciona | Solo supondría que funciona |

**En una frase:** "Primero aseguro el servidor y después creo la base."

Antes: tener **Firebird 5** instalado. Los pasos 1 a 4 se hacen en **PowerShell como administrador**.

## 1. Crear la carpeta

```powershell
New-Item -ItemType Directory -Force D:\FirebirdData\herpriment\backups
```

Aquí viven la base y los respaldos. La ruta no tiene espacios para evitar problemas.

## 2. Activar el cifrado (`firebird.conf`)

```powershell
notepad "C:\Program Files\Firebird\Firebird_5_0\firebird.conf"
```

Escribir **sin `#`** al inicio (`#` significa "línea desactivada") y guardar:

```text
WireCrypt = Required
AuthServer = Srp256
```

| Línea | En simple |
|---|---|
| `WireCrypt = Required` | Lo que viaja entre el programa y Firebird va cifrado |
| `AuthServer = Srp256` | Al iniciar sesión, la contraseña no se envía por la red |

## 3. Crear el alias (`databases.conf`)

```powershell
notepad "C:\Program Files\Firebird\Firebird_5_0\databases.conf"
```

Agregar al final y guardar:

```text
herpriment = D:\FirebirdData\herpriment\HERPRIMENT_STORE.FDB
{
    DefaultDbCachePages = 2048
}
herpriment_restore = D:\FirebirdData\herpriment\HERPRIMENT_RESTORE_TEST.FDB
herpriment_replica = D:\FirebirdData\herpriment\HERPRIMENT_REPLICA.FDB
```

- Un **alias** es un apodo de la ruta del archivo: se escribe `localhost:herpriment` y no la ruta completa.
- `DefaultDbCachePages = 2048`: cuánta base se guarda en memoria (unos 32 MB).
- `herpriment_restore` es para probar la restauración y `herpriment_replica` para la réplica.

## 4. Reiniciar Firebird

```powershell
Restart-Service FirebirdServerDefaultInstance
```

Firebird lee su configuración **solo al arrancar**. Sin reiniciar, no se entera de los cambios.

## 5. Crear los usuarios

Abrir **Firebird ISQL Tool** y entrar como `SYSDBA` (el administrador):

```sql
CONNECT 'localhost:employee' USER 'SYSDBA' PASSWORD '<clave de SYSDBA>';
CREATE OR ALTER USER TIENDA_OWNER PASSWORD '<su clave>' USING PLUGIN Srp;
GRANT CREATE DATABASE TO USER TIENDA_OWNER;
COMMIT;
```

`employee` es la base de ejemplo que trae Firebird. Los otros 5 usuarios se crean igual, con las líneas de [`sql/V000__usuarios_servidor.ejemplo.sql`](../sql/V000__usuarios_servidor.ejemplo.sql).

## 6. Crear la base

```sql
CREATE DATABASE 'localhost:herpriment'
USER 'TIENDA_OWNER' PASSWORD '<su clave>'
PAGE_SIZE 16384
DEFAULT CHARACTER SET UTF8;
```

## 7. Comprobar

```sql
SELECT RDB$GET_CONTEXT('SYSTEM','WIRE_ENCRYPTED') FROM RDB$DATABASE;
```

Debe salir `TRUE`: la conexión está cifrada.

## Frase para el docente

"Antes de crear la base activé el cifrado, definí un alias y creé un usuario dueño; no uso SYSDBA para el proyecto."

> No escribas contraseñas reales en este archivo.
