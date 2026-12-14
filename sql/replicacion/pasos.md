# Réplica y failover (BD-SEG-06)

**Límite: 30 minutos.** Si algo no sale en ese tiempo, se aplica el plan B (al final).

**En simple:** la base principal escribe un *diario* de cambios cada 10 segundos y la *réplica* (una copia viva) lo lee y aplica sola. **Failover** = si la principal se daña, paso a usar la réplica.

**Atajo:** `.\sql\replicacion\replica.bat` (PowerShell como administrador) hace todos estos pasos y al final deja todo como estaba.

## 1. Carpetas del diario (PowerShell)

```powershell
New-Item -ItemType Directory -Force D:\FirebirdData\herpriment\diario, D:\FirebirdData\herpriment\diario_archivado
```

## 2. Configuración (PowerShell **como administrador**)

```powershell
notepad "C:\Program Files\Firebird\Firebird_5_0\replication.conf"
```

Pegar **al final** el contenido de `replication.conf.fragmento` y guardar. No borrar lo que ya tiene.

## 3. Publicar las tablas (isql, como `TIENDA_OWNER`)

```sql
CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD 'su clave';
ALTER DATABASE ENABLE PUBLICATION;
ALTER DATABASE INCLUDE ALL TO PUBLICATION;
COMMIT;
EXIT;
```

`PUBLICATION` = la lista de tablas cuyos cambios se copian (aquí, todas).

## 4. Crear la réplica (PowerShell con `ISC_USER` e `ISC_PASSWORD` de `TIENDA_OWNER`)

Carpeta de las herramientas, para escribir menos:

```powershell
$fb = "C:\Program Files\Firebird\Firebird_5_0"
```

Copia física de la base:

```powershell
& "$fb\nbackup.exe" -B 0 herpriment D:\FirebirdData\herpriment\copia_replica.nbk
```

Convertir la copia en una base (`-SEQ` conserva por dónde va el diario):

```powershell
& "$fb\nbackup.exe" -SEQ -R D:\FirebirdData\herpriment\HERPRIMENT_REPLICA.FDB D:\FirebirdData\herpriment\copia_replica.nbk
```

Marcarla como réplica de solo lectura:

```powershell
& "$fb\gfix.exe" -replica read_only localhost:herpriment_replica
```

Borrar la copia intermedia (no está cifrada):

```powershell
Remove-Item D:\FirebirdData\herpriment\copia_replica.nbk
```

## 5. Reiniciar Firebird (como administrador)

```powershell
Restart-Service FirebirdServerDefaultInstance
```

## 6. Demostrar que replica (isql)

En la principal:

```sql
CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD 'su clave';
INSERT INTO PROVEEDOR (RUC, RAZON_SOCIAL, ACTIVO) VALUES ('20999999999', 'PRUEBA REPLICA', FALSE);
COMMIT;
```

Esperar unos 30 segundos y mirar la réplica:

```sql
CONNECT 'localhost:herpriment_replica' USER 'TIENDA_OWNER' PASSWORD 'su clave';
SELECT RUC, RAZON_SOCIAL FROM PROVEEDOR WHERE RUC = '20999999999';
INSERT INTO PROVEEDOR (RUC, RAZON_SOCIAL, ACTIVO) VALUES ('20888888888', 'NO DEBE ENTRAR', FALSE);
```

El `SELECT` muestra la fila y el `INSERT` **falla**: es de solo lectura.

Si no aparece, mirar el archivo `C:\Program Files\Firebird\Firebird_5_0\replication.log`.

## 7. Failover (la réplica pasa a ser la principal)

Salir de isql (`EXIT;`) y en PowerShell:

```powershell
& "$fb\gfix.exe" -replica none localhost:herpriment_replica
```

En isql, ahora sí se puede escribir:

```sql
CONNECT 'localhost:herpriment_replica' USER 'TIENDA_OWNER' PASSWORD 'su clave';
INSERT INTO PROVEEDOR (RUC, RAZON_SOCIAL, ACTIVO) VALUES ('20888888888', 'DESPUES DEL FAILOVER', FALSE);
COMMIT;
```

La API (Fase 5) se apuntaría a la réplica cambiando en `api-tienda/.env`: `FB_DATABASE=herpriment_replica`.

## 8. Dejar todo como estaba (después de las capturas)

```sql
CONNECT 'localhost:herpriment' USER 'TIENDA_OWNER' PASSWORD 'su clave';
DELETE FROM PROVEEDOR WHERE RUC = '20999999999';
ALTER DATABASE DISABLE PUBLICATION;
COMMIT;
EXIT;
```

(Ese `DELETE` borra solo la fila de prueba que acabamos de crear, no un dato del negocio.)

`DISABLE PUBLICATION` evita que el diario crezca sin que nadie lo lea. Para volver a activarla se repiten los pasos 3, 4 y 5 (antes, borrar `HERPRIMENT_REPLICA.FDB` y vaciar las carpetas `diario` y `diario_archivado`).

Como `nbackup -B 0` del paso 4 empieza una cadena nueva de incrementales, hacer otra vez el nivel 0:

```powershell
.\sql\mantenimiento\backup.bat nivel0
```

## Plan B (si la réplica no sale en 30 minutos)

Anotar qué error salió (captura de `replication.log`) y demostrar la recuperación con los incrementales:

```powershell
.\sql\mantenimiento\restore.bat incremental
```

La base restaurada (`herpriment_restore`) es la que reemplazaría a la principal.
